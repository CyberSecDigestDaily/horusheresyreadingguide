// Horus Heresy Reading Guide: the site, passkey accounts and sync, in one Cloudflare Worker.
//
// - Site: the static files come from this repo's GitHub Pages copy, cached at the edge for a minute, so a
//   push to main deploys them. The Worker itself is deployed separately (see README).
// - Accounts: a passkey is the only way in. Each reader has their own Durable Object, with its own SQLite
//   database holding their passkeys' public keys, session hashes and ticks. Deleting an account wipes it.
// - Sync: every tick carries the time it was made and the newest one per book wins. Changes are pushed over
//   a WebSocket to that reader's other open devices.
import { DurableObject } from 'cloudflare:workers';

const SITE = 'horusheresyreadingguide.co.uk';
// The site's files, from GitHub Pages, or straight from the repo if Pages is having a bad day.
const SOURCES = 'https://cybersecdigestdaily.github.io/horusheresyreadingguide https://raw.githubusercontent.com/CyberSecDigestDaily/horusheresyreadingguide/main';
const COOKIE = '__Host-hh';
const DAY = 864e5;
const SESSION_DAYS = 400;            // the longest a browser keeps a cookie; renewed as it's used
const CHALLENGE_MS = 10 * 60e3;
const LIMITS = { body: 64e3, ticks: 500, passkeys: 20, sessions: 40, sockets: 30, newPerIp: 20, newPerDay: 500 };
const RANK = { '': 0, l: 1, d: 2 };  // cleared, in progress, finished
const BAD_KEY = 'That passkey response couldn’t be checked. Try again.';
const GONE = 'That log has been deleted.';

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = {
  e(u8) { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  d(s) { return Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); },
};
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const sha256 = async (u8) => new Uint8Array(await crypto.subtle.digest('SHA-256', u8));
const hex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
const hashToken = async (token) => hex(await sha256(enc.encode(token)));
const newToken = () => b64.e(crypto.getRandomValues(new Uint8Array(32)));
const no = (status, error) => ({ status, error });   // a refusal, in a form that survives the trip out of a Durable Object
class Fail extends Error { constructor(status, message) { super(message); this.status = status; } }
const ok = (r) => { if (r.error) throw new Fail(r.status, r.error); return r; };

/* ---------- Passkeys (WebAuthn) ---------- */

// A challenge is signed rather than stored: kind, expiry, reader id, random bytes, then an HMAC over them.
const KINDS = { create: 1, login: 2, add: 3 };
const signingKey = (env) => crypto.subtle.importKey('raw', enc.encode(env.CHALLENGE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
async function issue(key, kind, uid) {
  const head = crypto.getRandomValues(new Uint8Array(41));
  head[0] = KINDS[kind];
  new DataView(head.buffer).setFloat64(1, Date.now() + CHALLENGE_MS);
  head.set(uid || new Uint8Array(16), 9);
  return b64.e(concat(head, new Uint8Array(await crypto.subtle.sign('HMAC', key, head))));
}
async function redeem(key, kind, challenge) {
  const raw = b64.d(challenge), head = raw.slice(0, 41);
  if (raw.length !== 73 || !(await crypto.subtle.verify('HMAC', key, raw.slice(41), head)) || head[0] !== KINDS[kind]) throw new Fail(400, BAD_KEY);
  const exp = new DataView(head.buffer).getFloat64(1);
  if (exp < Date.now()) throw new Fail(400, 'That took too long. Try again.');
  return { uid: b64.e(head.slice(9, 25)), exp, id: b64.e(head.slice(25)) };
}

// Just enough CBOR to read an attestation object and the public key inside it.
function cbor(u8, at = 0) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const read = (depth) => {
    if (depth > 8) throw new Fail(400, BAD_KEY);
    const b = dv.getUint8(at++), major = b >> 5;
    let n = b & 31;
    if (n === 24) n = dv.getUint8(at++);
    else if (n === 25) { n = dv.getUint16(at); at += 2; }
    else if (n === 26) { n = dv.getUint32(at); at += 4; }
    else if (n > 26) throw new Fail(400, BAD_KEY);
    if (major === 0) return n;
    if (major === 1) return -1 - n;
    if (major === 2 || major === 3) {
      if (at + n > u8.length) throw new Fail(400, BAD_KEY);
      const v = u8.slice(at, at + n); at += n;
      return major === 2 ? v : dec.decode(v);
    }
    if (major === 4) { const v = []; for (let i = 0; i < n; i++) v.push(read(depth + 1)); return v; }
    if (major === 5) { const v = new Map(); for (let i = 0; i < n; i++) { const k = read(depth + 1); v.set(k, read(depth + 1)); } return v; }
    if (major === 7) return n === 21;
    throw new Fail(400, BAD_KEY);
  };
  return read(0);
}

const ALGS = { '-7': { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, '-257': { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } };
const importKey = (alg, jwk) => crypto.subtle.importKey('jwk', jwk, ALGS[alg], false, ['verify']);
function toJwk(cose) {
  const alg = cose.get(3);
  if (cose.get(1) === 2 && alg === -7 && cose.get(-1) === 1) return { alg, jwk: { kty: 'EC', crv: 'P-256', x: b64.e(cose.get(-2)), y: b64.e(cose.get(-3)) } };
  if (cose.get(1) === 3 && alg === -257) return { alg, jwk: { kty: 'RSA', n: b64.e(cose.get(-1)), e: b64.e(cose.get(-2)) } };
  throw new Fail(400, 'This device makes a kind of passkey the guide can’t use.');
}
// ECDSA signatures arrive DER-wrapped; WebCrypto wants the two 32-byte numbers side by side.
function unwrapSignature(sig) {
  const out = new Uint8Array(64);
  let at = sig[1] & 0x80 ? 2 + (sig[1] & 0x7f) : 2;
  for (const end of [32, 64]) {
    const n = sig[at + 1];
    let v = sig.subarray(at + 2, at + 2 + n);
    while (v.length > 32 && v[0] === 0) v = v.subarray(1);
    if (sig[at] !== 2 || v.length > 32 || v.length === 0) throw new Fail(400, BAD_KEY);
    out.set(v, end - v.length); at += 2 + n;
  }
  return out;
}

// What the browser vouches for: the kind of ceremony, this site's address and a challenge we issued.
async function readClientData(cfg, key, kind, cred) {
  const raw = b64.d(cred.cdj), c = JSON.parse(dec.decode(raw));
  if (c.type !== (kind === 'login' ? 'webauthn.get' : 'webauthn.create') || c.origin !== cfg.origin || c.crossOrigin === true) throw new Fail(400, BAD_KEY);
  return { raw, ticket: await redeem(key, kind, c.challenge) };
}
// What the authenticator vouches for: this site, that someone was there, and (for a new passkey) its key.
async function readAuthData(cfg, ad) {
  const flags = ad[32], dv = new DataView(ad.buffer, ad.byteOffset, ad.byteLength);
  if (ad.length < 37 || hex(ad.subarray(0, 32)) !== hex(await sha256(enc.encode(cfg.rp))) || !(flags & 1)) throw new Fail(400, BAD_KEY);
  const out = { synced: flags & 8 ? 1 : 0, counter: dv.getUint32(33) };   // synced: made to be copied between devices
  if (flags & 64) {
    const n = dv.getUint16(53);
    Object.assign(out, { maker: hex(ad.subarray(37, 53)), id: b64.e(ad.subarray(55, 55 + n)), cose: cbor(ad, 55 + n) });
  }
  return out;
}
async function readNewPasskey(cfg, cred, device) {
  const a = await readAuthData(cfg, cbor(b64.d(cred.att)).get('authData'));
  if (!a.id || a.id !== cred.id || a.id.length > 1400) throw new Fail(400, BAD_KEY);
  const { alg, jwk } = toJwk(a.cose);
  await importKey(alg, jwk);
  return { id: a.id, alg, jwk: JSON.stringify(jwk), counter: a.counter, synced: a.synced, maker: MAKERS[a.maker] || '', device };
}
const MAKERS = {
  'fbfc3007154e4ecc8c0b6e020557d7bd': 'Apple Passwords', 'dd4ec289e01d41c9bb8970fa845d4bf2': 'Apple Passwords', 'ea9b8d664d011d213ce4b6b48cb575d4': 'Google Password Manager',
  '08987058cadc4b81b6e130de50dcbe96': 'Windows Hello', '9ddd1817af5a4672a2b93e3dd95000a9': 'Windows Hello', '6028b017b1d44c02b4b3afcdafc96bb2': 'Windows Hello',
  'adce000235bcc60a648b0b25f1f05503': 'Chrome on Mac', 'bada5566a7aa401fbd9645619a55120d': '1Password', 'd548826e79b4db40a3d811116f7e8349': 'Bitwarden',
  '50726f746f6e5061737350726f746f6e': 'Proton Pass', '53414d53554e47000000000000000000': 'Samsung Pass', '531126d6e717415c93203d9aa6981239': 'Dashlane',
  'b84e404815dc4dd08640f4f60813c8af': 'NordPass', 'fdb141b25d84443e8a354698c205a502': 'KeePassXC',
};

/* ---------- One reader ---------- */

export class Reader extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  all(query, ...args) { return this.sql.exec(query, ...args).toArray(); }
  // Nothing is written until an account is really made, so made-up ids cost no storage.
  exists() { return this.all("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'reader'").length > 0; }
  items() { return Object.fromEntries(this.all('SELECT id, s, t FROM ticks').map((r) => [r.id, [r.s, r.t]])); }
  state() { return { name: this.all('SELECT name FROM reader')[0].name, items: this.items(), now: Date.now() }; }
  tell(message, tag) { for (const ws of this.ctx.getWebSockets(tag)) { try { ws.send(JSON.stringify(message)); } catch {} } }
  hangUp(code, tag) { for (const ws of this.ctx.getWebSockets(tag)) { try { ws.close(code, 'signed out'); } catch {} } }

  addKey(k) {
    const now = Date.now();
    this.sql.exec('INSERT INTO passkeys (id, alg, jwk, counter, maker, device, synced, created, used) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', k.id, k.alg, k.jwk, k.counter, k.maker, k.device, k.synced, now, now);
  }
  addSession(h, passkey) {
    const now = Date.now();
    this.sql.exec('INSERT INTO sessions (h, passkey, seen) VALUES (?, ?, ?)', h, passkey, now);
    this.sql.exec('DELETE FROM sessions WHERE seen < ? OR h NOT IN (SELECT h FROM sessions ORDER BY seen DESC LIMIT ?)', now - SESSION_DAYS * DAY, LIMITS.sessions);
  }

  async create(name, key) {
    const token = newToken(), h = await hashToken(token);
    if (this.exists()) return no(409, 'That passkey was already set up. Sign in with it instead.');
    this.ctx.storage.transactionSync(() => {
      this.sql.exec(`CREATE TABLE reader (name TEXT NOT NULL, created INTEGER NOT NULL);
        CREATE TABLE passkeys (id TEXT PRIMARY KEY, alg INTEGER NOT NULL, jwk TEXT NOT NULL, counter INTEGER NOT NULL, maker TEXT NOT NULL, device TEXT NOT NULL, synced INTEGER NOT NULL, created INTEGER NOT NULL, used INTEGER NOT NULL);
        CREATE TABLE sessions (h TEXT PRIMARY KEY, passkey TEXT NOT NULL, seen INTEGER NOT NULL);
        CREATE TABLE ticks (id TEXT PRIMARY KEY, s TEXT NOT NULL, t INTEGER NOT NULL);
        CREATE TABLE spent (c TEXT PRIMARY KEY, exp INTEGER NOT NULL);`);
      this.sql.exec('INSERT INTO reader (name, created) VALUES (?, ?)', name, Date.now());
      this.addKey(key); this.addSession(h, key.id);
    });
    return { token, ...this.state() };
  }

  async login({ id, signed, sig, counter, ticket }) {
    if (!this.exists()) return no(410, GONE);
    const k = this.all('SELECT * FROM passkeys WHERE id = ?', id)[0];
    if (!k) return no(410, 'That passkey was removed from this log.');
    let genuine = false;
    try { genuine = await crypto.subtle.verify(ALGS[k.alg], await importKey(k.alg, JSON.parse(k.jwk)), k.alg === -7 ? unwrapSignature(sig) : sig, signed); } catch {}
    if (!genuine) return no(403, BAD_KEY);
    const token = newToken(), h = await hashToken(token), now = Date.now();
    // From here on nothing awaits, so two copies of the same sign-in can't both get through.
    if (!this.exists()) return no(410, GONE);
    this.sql.exec('DELETE FROM spent WHERE exp < ?', now);
    if (this.all('SELECT 1 FROM spent WHERE c = ?', ticket.id).length) return no(409, 'That sign-in was already used. Try again.');
    // A passkey tied to one device counts its uses, so a count that goes backwards means it was cloned.
    if (!k.synced && (counter || k.counter) && counter <= k.counter) return no(403, 'That passkey looks like a copy, so it was refused.');
    this.sql.exec('INSERT INTO spent (c, exp) VALUES (?, ?)', ticket.id, ticket.exp);
    this.sql.exec('UPDATE passkeys SET counter = ?, used = ? WHERE id = ?', counter, now, id);
    this.addSession(h, id);
    return { token, ...this.state() };
  }

  async session(token) {
    const h = await hashToken(token), now = Date.now();
    if (!this.exists()) return no(410, GONE);
    const s = this.all('SELECT passkey, seen FROM sessions WHERE h = ?', h)[0];
    if (!s || s.seen < now - SESSION_DAYS * DAY) return no(401, 'You’ve been signed out on this device.');
    const renew = s.seen < now - DAY;
    if (renew) this.sql.exec('UPDATE sessions SET seen = ? WHERE h = ?', now, h);
    return { h, passkey: s.passkey, renew };
  }

  async sync(token, changes) {
    const me = await this.session(token);
    if (me.error) return me;
    const now = Date.now(), have = this.items(), fresh = {};
    for (const [id, v] of Object.entries(changes)) {
      if (!/^[a-z0-9-]{1,40}$/.test(id) || !Array.isArray(v) || !Object.hasOwn(RANK, v[0]) || !Number.isFinite(v[1]) || v[1] < 1.5e12) continue;
      const s = v[0], t = Math.min(Math.floor(v[1]), now), cur = Object.hasOwn(have, id) ? have[id] : null;
      if (cur ? t < cur[1] || (t === cur[1] && RANK[s] <= RANK[cur[0]]) : Object.keys(have).length >= LIMITS.ticks) continue;
      this.sql.exec('INSERT INTO ticks (id, s, t) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET s = excluded.s, t = excluded.t', id, s, t);
      have[id] = fresh[id] = [s, t];
    }
    if (Object.keys(fresh).length) this.tell({ c: fresh });
    return { ...this.state(), renew: me.renew };
  }

  async account(token) {
    const me = await this.session(token);
    if (me.error) return me;
    return {
      ...this.all('SELECT name, created FROM reader')[0], current: me.passkey,
      devices: this.all('SELECT COUNT(*) AS n FROM sessions')[0].n,
      passkeys: this.all('SELECT id, maker, device, synced, created, used FROM passkeys ORDER BY created'),
    };
  }
  async addPasskey(token, key) {
    const me = await this.session(token);
    if (me.error) return me;
    if (this.all('SELECT 1 FROM passkeys WHERE id = ?', key.id).length) return no(409, 'That passkey is already on this log.');
    if (this.all('SELECT COUNT(*) AS n FROM passkeys')[0].n >= LIMITS.passkeys) return no(400, 'That’s the most passkeys one log can have. Remove one first.');
    this.addKey(key);
    return this.account(token);
  }
  // Removing a passkey also signs out every other device that used it to get in.
  async removePasskey(token, id) {
    const me = await this.session(token);
    if (me.error) return me;
    if (this.all('SELECT COUNT(*) AS n FROM passkeys')[0].n < 2) return no(400, 'That’s your only passkey. Add another first, or delete the log.');
    for (const s of this.all('SELECT h FROM sessions WHERE passkey = ? AND h <> ?', id, me.h)) this.hangUp(4401, s.h);
    this.sql.exec('DELETE FROM sessions WHERE passkey = ? AND h <> ?', id, me.h);
    this.sql.exec('DELETE FROM passkeys WHERE id = ?', id);
    return this.account(token);
  }
  async signOut(token, others) {
    const me = await this.session(token);
    if (me.error) return others ? me : {};
    for (const s of this.all(`SELECT h FROM sessions WHERE h ${others ? '<>' : '='} ?`, me.h)) this.hangUp(4401, s.h);
    this.sql.exec(`DELETE FROM sessions WHERE h ${others ? '<>' : '='} ?`, me.h);
    return others ? this.account(token) : {};
  }
  async destroy(token) {
    const me = await this.session(token);
    if (me.error) return me;
    this.hangUp(4410);
    await this.ctx.storage.deleteAll();
    return {};
  }

  // The live connection. Devices only listen on it; their own changes go through sync().
  async fetch(req) {
    const me = await this.session(readCookie(req).token);
    if (me.error) return Response.json({ error: me.error }, { status: me.status });
    if (this.ctx.getWebSockets().length >= LIMITS.sockets) return Response.json({ error: 'Too many open devices.' }, { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [me.h]);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage() {}
  webSocketClose() {}
  webSocketError() {}

  // Used only on the object named 'gate': caps new accounts a day, in all and per address, so a script
  // can't fill the storage. Addresses are kept as keyed hashes and dropped the next day.
  async admit(who) {
    const day = new Date().toISOString().slice(0, 10);
    this.sql.exec('CREATE TABLE IF NOT EXISTS made (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, who))');
    this.sql.exec('DELETE FROM made WHERE day <> ?', day);
    const count = (w) => this.all('SELECT n FROM made WHERE who = ?', w)[0]?.n || 0;
    if (count(who) >= LIMITS.newPerIp || count('all') >= LIMITS.newPerDay) return false;
    for (const w of [who, 'all']) this.sql.exec('INSERT INTO made (day, who, n) VALUES (?, ?, 1) ON CONFLICT (day, who) DO UPDATE SET n = n + 1', day, w);
    return true;
  }
}

/* ---------- API ---------- */

const reader = (env, uid) => env.READERS.getByName(uid);
function readCookie(req) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]{22})\\.([\\w-]{43})(?:;|$)`).exec(req.headers.get('Cookie') || '');
  return m ? { uid: m[1], token: m[2] } : null;
}
const setCookie = (value, age) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
const json = (body, status = 200, cookie) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(cookie ? { 'Set-Cookie': cookie } : {}) },
});
const signedIn = (uid, { token, ...state }) => json({ uid, ...state }, 200, setCookie(`${uid}.${token}`, SESSION_DAYS * 86400));
const cleanName = (s) => String(s || '').replace(/[\p{C}<>]/gu, '').trim().slice(0, 40) || 'My reading log';
const cleanDevice = (s) => String(s || '').replace(/[^\w ]/g, '').slice(0, 20);

async function api(req, env, cfg, path) {
  if (path === 'health') return json({ ok: true });
  // Only the guide's own pages can use the API; a browser sets Origin and other sites can't fake it.
  if (req.headers.get('Origin') !== cfg.origin) throw new Fail(403, 'Open the reading guide to use this.');
  const ip = req.headers.get('CF-Connecting-IP') || 'local', me = readCookie(req);
  const who = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;   // one home or phone gets a whole block of IPv6 addresses
  const limiter = path.startsWith('passkey/') ? env.PASSKEY_LIMIT : env.API_LIMIT;
  if (limiter && !(await limiter.limit({ key: who })).success) throw new Fail(429, 'Too many tries. Wait a minute, then try again.');
  if (path === 'live') {
    if (req.headers.get('Upgrade') !== 'websocket') throw new Fail(426, 'This address is for live updates.');
    if (!me) throw new Fail(401, 'Sign in first.');
    return reader(env, me.uid).fetch(req);
  }
  if (req.method !== 'POST') throw new Fail(405, 'Use POST.');
  const parts = [];
  let size = 0, body;
  for await (const chunk of req.body ?? []) { size += chunk.length; if (size > LIMITS.body) throw new Fail(413, 'That’s too much data.'); parts.push(chunk); }
  try { body = JSON.parse(dec.decode(concat(...parts)) || '{}'); } catch { throw new Fail(400, 'That request wasn’t readable.'); }
  if (!body || typeof body !== 'object') throw new Fail(400, 'That request wasn’t readable.');

  if (path === 'passkey/start') {
    const key = await signingKey(env), uid = crypto.getRandomValues(new Uint8Array(16));
    return json({
      rp: cfg.rp, create: { uid: b64.e(uid), challenge: await issue(key, 'create', uid) }, login: { challenge: await issue(key, 'login') },
      ...(me ? { add: { uid: me.uid, challenge: await issue(key, 'add', b64.d(me.uid)) } } : {}),
    });
  }
  if (path === 'passkey/create') {
    const key = await signingKey(env), { ticket } = await passkeyStep(() => readClientData(cfg, key, 'create', body.cred));
    const passkey = await passkeyStep(() => readNewPasskey(cfg, body.cred, cleanDevice(body.device)));
    const tag = hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(who)))).slice(0, 24);
    if (!(await reader(env, 'gate').admit(tag))) throw new Fail(429, 'Too many new logs today. Your ticks are safe on this device; try again tomorrow.');
    return signedIn(ticket.uid, ok(await reader(env, ticket.uid).create(cleanName(body.name), passkey)));
  }
  if (path === 'passkey/login') {
    const c = body.cred || {}, key = await signingKey(env);
    if (!/^[\w-]{22}$/.test(c.uid || '')) throw new Fail(400, BAD_KEY);
    const step = await passkeyStep(async () => {
      const { raw, ticket } = await readClientData(cfg, key, 'login', c), ad = b64.d(c.ad), a = await readAuthData(cfg, ad);
      return { id: String(c.id), signed: concat(ad, await sha256(raw)), sig: b64.d(c.sig), counter: a.counter, ticket };
    });
    return signedIn(c.uid, ok(await reader(env, c.uid).login(step)));
  }

  if (!me) throw new Fail(401, 'Sign in first.');
  const mine = reader(env, me.uid);
  switch (path) {
    case 'sync': {
      const { renew, ...state } = ok(await mine.sync(me.token, body.c && typeof body.c === 'object' ? body.c : {}));
      return json(state, 200, renew ? setCookie(`${me.uid}.${me.token}`, SESSION_DAYS * 86400) : undefined);
    }
    case 'account': return json(ok(await mine.account(me.token)));
    case 'passkey/add': {
      const { ticket } = await passkeyStep(async () => readClientData(cfg, await signingKey(env), 'add', body.cred));
      if (ticket.uid !== me.uid) throw new Fail(400, BAD_KEY);
      return json(ok(await mine.addPasskey(me.token, await passkeyStep(() => readNewPasskey(cfg, body.cred, cleanDevice(body.device))))));
    }
    case 'passkey/remove': return json(ok(await mine.removePasskey(me.token, String(body.id || ''))));
    case 'signout': {
      const r = ok(await mine.signOut(me.token, body.others === true));
      return json(r, 200, body.others === true ? undefined : setCookie('', 0));
    }
    case 'delete': ok(await mine.destroy(me.token)); return json({ ok: true }, 200, setCookie('', 0));
    default: throw new Fail(404, 'Not found.');
  }
}
// Anything malformed inside a passkey response is a refusal, not a server error.
async function passkeyStep(fn) { try { return await fn(); } catch (e) { throw e instanceof Fail ? e : new Fail(400, BAD_KEY); } }

/* ---------- The site ---------- */

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', xml: 'application/xml' };
const FILES = /^\/(?:(?:index\.html|boot\.js|app\.js|books\.js|sw\.js|app\.css|manifest\.webmanifest|robots\.txt|sitemap\.xml|og\.png)|icons\/[a-z0-9-]+\.(?:png|svg|webp)|fonts\/[a-z0-9-]+\.woff2)$/;
const security = (cfg) => ({
  'Content-Security-Policy': `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${cfg.origin.replace(/^http/, 'ws')}; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'publickey-credentials-create=(self), publickey-credentials-get=(self), camera=(), microphone=(), geolocation=(), payment=()',
});

async function site(req, url, cfg) {
  const headers = security(cfg);
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers });
  let path = url.pathname === '/' ? '/index.html' : url.pathname;
  if (path === '/favicon.ico') path = '/icons/favicon-32.png';
  if (/^\/apple-touch-icon[\w-]*\.png$/.test(path)) path = '/icons/icon-180.png';   // iPhones also look here
  if (!FILES.test(path)) {
    if ((req.headers.get('Accept') || '').includes('text/html')) return Response.redirect(cfg.origin + '/', 302);
    return new Response('Not found', { status: 404, headers });
  }
  const v = /^[\w.-]{1,20}$/.exec(url.searchParams.get('v') || '')?.[0], ext = path.split('.').pop();
  let up;
  for (const source of cfg.sources) {
    up = await fetch(source + path + (v ? `?v=${v}` : ''), { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 60, '300-599': 0 } } }).catch(() => null);
    if (up?.ok || up?.status === 404) break;
  }
  if (!up?.ok) return new Response(up?.status === 404 ? 'Not found' : 'The guide’s files can’t be reached right now. Try again in a minute.', { status: up?.status === 404 ? 404 : 502, headers: { ...headers, 'Content-Type': TYPES.txt } });
  // A versioned file may be kept for good, but only once GitHub is really serving that version.
  let body = up.body, cache = 'no-cache';
  if (v && (ext === 'js' || ext === 'css')) { body = await up.text(); if (body.slice(0, 200).includes(` ${v}`)) cache = 'public, max-age=31536000, immutable'; }
  else if (ext === 'woff2') cache = 'public, max-age=31536000, immutable';
  else if (TYPES[ext].startsWith('image/')) cache = 'public, max-age=604800';
  Object.assign(headers, { 'Content-Type': TYPES[ext], 'Cache-Control': cache });
  const etag = cache === 'no-cache' && up.headers.get('ETag'), bare = (s) => (s || '').replace(/^W\//, '');
  if (etag) headers.ETag = etag;
  if (etag && bare(req.headers.get('If-None-Match')) === bare(etag)) return new Response(null, { status: 304, headers });
  if (ext === 'html') {
    // no-transform stops Cloudflare adding its analytics script to the page. That also turns off compression, so it's done here.
    headers['Cache-Control'] = 'no-cache, no-transform';
    if (req.method === 'GET' && /\bgzip\b/.test(req.cf?.clientAcceptEncoding ?? req.headers.get('Accept-Encoding') ?? '')) {
      Object.assign(headers, { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
      return new Response(body.pipeThrough(new CompressionStream('gzip')), { headers, encodeBody: 'manual' });
    }
  }
  return new Response(req.method === 'HEAD' ? null : body, { headers });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cfg = { rp: env.RP_ID || SITE, origin: env.ORIGIN || `https://${SITE}`, sources: (env.FILES || SOURCES).split(' ') };
    if (url.origin !== cfg.origin) return Response.redirect(cfg.origin + url.pathname + url.search, 301);   // www, plain http
    try {
      return url.pathname.startsWith('/api/') ? await api(req, env, cfg, url.pathname.slice(5)) : await site(req, url, cfg);
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status);
      console.error(JSON.stringify({ path: url.pathname, error: String(e?.stack || e) }));
      return json({ error: 'Something went wrong on the server. Your ticks are safe on this device; try again shortly.' }, 500);
    }
  },
};
