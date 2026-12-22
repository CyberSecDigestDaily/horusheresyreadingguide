/* Horus Heresy Reading Guide 4.0.1: the page. The books themselves are in books.js. */
import { PHASES, BOOKS, RG_ACTS, CORE_RG, ORDER } from './books.js?v=4.0.1';

/* =====================================================================
   HELPERS
   ===================================================================== */
const $ = (id) => document.getElementById(id), root = document.documentElement;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const b64 = {
  e(buf) { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  d(s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)); },
};
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
};

const byId = new Map(BOOKS.map((b) => [b.id, b]));
const titleOf = new Map([...BOOKS, ...RG_ACTS.flatMap((a) => a.items).filter((i) => i.id)].map((x) => [x.id, x.t]));
const VERDICT = { essential: 'Essential', recommended: 'Recommended', optional: 'Optional', skip: 'Skip' };
const PATHS = { essential: 'Essentials', recommended: 'Recommended', all: 'Everything' };
const ROLE = { lead: 'Lead', major: 'Major role', minor: 'Cameo' };
const TABS = ['guide', 'raven', 'sync'];
const icon = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${d}</svg>`;
const ICONS = {
  sun: icon('<circle cx="8" cy="8" r="3"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.4 1.4M11.55 11.55l1.4 1.4M3.05 12.95l1.4-1.4M11.55 4.45l1.4-1.4"/>'),
  moon: icon('<path d="M13.6 10.1A5.9 5.9 0 0 1 5.9 2.4a5.9 5.9 0 1 0 7.7 7.7z"/>'),
  key: icon('<circle cx="5" cy="8" r="3.2"/><path d="M8.2 8H15M12.2 8v3M14.6 8v2.2"/>'),
};

/* =====================================================================
   THE LOG
   m    book id -> [status, stamp]. Status: 'd' finished, 'l' in progress, '' cleared. The newest stamp wins.
   out  changes the account hasn't confirmed yet
   owner  the account these ticks belong to; null while they live on this device only
   ===================================================================== */
const LOG_KEY = 'hhrg-log', UI_KEY = 'hhrg-ui';
const RANK = { '': 0, l: 1, d: 2 };
const okEntry = (v) => Array.isArray(v) && Object.hasOwn(RANK, v[0]) && Number.isFinite(v[1]) && v[1] > 0;
const newer = (a, b) => !b || a[1] > b[1] || (a[1] === b[1] && RANK[a[0]] > RANK[b[0]]);
const clean = (m) => Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).filter(([id, v]) => /^[a-z0-9-]{1,40}$/.test(id) && okEntry(v)));

const log = { owner: null, name: '', m: {}, out: {}, skew: 0 };
function loadLog() {
  const s = store.get(LOG_KEY) || {};
  Object.assign(log, { owner: typeof s.owner === 'string' ? s.owner : null, name: String(s.name || ''), m: clean(s.m), out: clean(s.out), skew: +s.skew || 0 });
}
let warned = false;
function saveLog() {
  if (store.set(LOG_KEY, { v: 4, ...log }) || warned) return;
  warned = true;
  notice('error', 'This browser won’t let the guide save anything, so ticks will be lost when you close the page. Private browsing usually does this.', [['dismiss', 'OK']]);
}
const ui = { path: 'recommended', hideDone: false, open: {}, nudged: false };
{
  const s = store.get(UI_KEY) || {};
  if (PATHS[s.path]) ui.path = s.path;
  ui.hideDone = !!s.hideDone; ui.nudged = !!s.nudged;
  if (s.open && typeof s.open === 'object') ui.open = s.open;
}
const saveUI = () => store.set(UI_KEY, ui);

const st = (id) => log.m[id]?.[0] || '';
const isDone = (id) => st(id) === 'd';
const rgDone = (it) => (it.ref ? isDone(it.ref) : isDone(it.id) || (it.in ? isDone(it.in) : false));
const waiting = () => Object.keys(log.out).length;
const tally = (statuses) => ({ d: statuses.filter((s) => s === 'd').length, l: statuses.filter((s) => s === 'l').length });
// Phones with a wrong clock would win or lose every argument, so stamps follow the server's clock.
const now = () => Date.now() + (Math.abs(log.skew) > 2000 ? log.skew : 0);

function put(id, status) {
  const cur = log.m[id], v = [status, Math.max(now(), cur ? cur[1] + 1 : 0)];
  log.m[id] = v;
  if (log.owner) log.out[id] = v;
}
function setStatus(id, status, undoing) {
  const before = st(id);
  if (before === status) return;
  put(id, status);
  saveLog(); renderAll(); queueSync();
  if (undoing) { hideToast(); return; }
  const verb = status === 'd' ? 'Finished' : status === 'l' ? 'Started' : before === 'd' ? 'Unticked' : 'Stopped';
  toast(`${verb} ${titleOf.get(id) || 'that book'}`, 'Undo', () => setStatus(id, before, true));
  nudge();
}
// Restamps every book, so the replacement also wins on devices that haven't synced yet.
function replaceAll(map) {
  for (const id of new Set([...ORDER, ...Object.keys(log.m)])) if (map[id] || log.m[id]) put(id, map[id] || '');
  saveLog(); renderAll(); queueSync();
}

/* ---- Backup links: three statuses per character, base 27 ---- */
const ALPHABET = '0123456789abcdefghijklmnopq';
function encode() {
  const digits = ORDER.map((id) => RANK[st(id)]);
  while (digits.length % 3) digits.push(0);
  let out = 'hh2-';
  for (let i = 0; i < digits.length; i += 3) out += ALPHABET[digits[i] * 9 + digits[i + 1] * 3 + digits[i + 2]];
  return out;
}
function decode(text) {
  const m = /hh2-([0-9a-q]+)/i.exec(String(text || ''));
  if (!m) return null;
  const map = {};
  [...m[1].toLowerCase()].forEach((c, i) => {
    const n = ALPHABET.indexOf(c);
    [Math.floor(n / 9), Math.floor(n / 3) % 3, n % 3].forEach((d, j) => { const id = ORDER[i * 3 + j]; if (id && d) map[id] = d === 2 ? 'd' : 'l'; });
  });
  return map;
}

/* =====================================================================
   SYNC
   Signed out, ticks stay in this browser. Signed in, every change is sent straight away and pushed to the
   account's other open devices. Offline changes wait in log.out and go when there's a connection.
   ===================================================================== */
let on = false;            // signed in on this device, as far as we know
let net = 'idle';          // idle | ok | down
let busy = false, again = false, retry = 0, syncTimer = 0;
let live = null, liveTry = 0, liveTimer = 0, pingTimer = 0;
let era = 0;               // goes up whenever this device signs in or out, so late answers are ignored
let account = null;        // passkeys and devices, loaded when the sync tab opens

async function api(path, body, init) {
  let r;
  try {
    r = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store', ...init });
  } catch { throw Object.assign(new Error('Can’t reach the server. Check your connection and try again.'), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The server didn’t answer properly. Try again shortly.'), { status: r.status });
  if (j.now) log.skew = j.now - Date.now();
  return j;
}

// Takes entries from the account. Returns how many books changed on screen.
function adopt(items) {
  let changed = 0;
  for (const [id, v] of Object.entries(clean(items))) {
    if (log.out[id] && newer(log.out[id], v)) continue;
    delete log.out[id];
    if (st(id) !== v[0]) changed++;
    log.m[id] = v;
  }
  return changed;
}

function queueSync(ms = 250) {
  if (!on) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, ms);
  paintSync();
}
async function sync() {
  clearTimeout(syncTimer);
  if (!on) return;
  if (busy) { again = true; return; }
  busy = true; paintSync();
  const sent = { ...log.out }, then = era;
  let changed = 0;
  try {
    const r = await api('sync', { c: sent });
    if (then !== era) { busy = false; if (on) queueSync(0); return; }
    for (const id in sent) if (log.out[id] === sent[id]) delete log.out[id];
    log.name = r.name;
    changed = adopt(r.items);
    // Anything this device has that the account doesn't goes up on the next round.
    for (const [id, v] of Object.entries(log.m)) if (!r.items[id] && !log.out[id]) { log.out[id] = v; again = true; }
    net = 'ok'; retry = 0;
  } catch (e) { if (then === era) lostTouch(e); }
  busy = false; saveLog();
  if (changed) renderAll(); else paintSync();
  if (!on) return;
  if (net === 'down') queueSync([2e3, 5e3, 15e3, 30e3, 6e4, 12e4][Math.min(retry++, 5)]);
  else if (again) { again = false; queueSync(50); }
}
function lostTouch(e) {
  if (e.status === 401) { on = false; hangUp(); renderSync(); }
  else if (e.status === 410) {
    Object.assign(log, { owner: null, name: '', out: {} }); on = false; account = null; hangUp(); renderSync();
    toast('That log was deleted. The ticks on this device are still here.');
  } else net = 'down';
}

/* The live connection only listens: it says when another device changed something. */
function connect() {
  if (!on || live || document.hidden || !navigator.onLine) return;
  const ws = live = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/live`);
  let opened = false;
  ws.onopen = () => { opened = true; liveTry = 0; sync(); clearInterval(pingTimer); pingTimer = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); }, 45e3); };
  ws.onmessage = (e) => {
    if (e.data === 'pong') return;
    let j; try { j = JSON.parse(e.data); } catch { return; }
    if (j.c && adopt(j.c)) { saveLog(); renderAll(); }
  };
  ws.onclose = (e) => {
    if (live !== ws) return;
    live = null; clearInterval(pingTimer);
    if (e.code === 4401 || e.code === 4410) { sync(); return; }      // the server's answer says which it was
    if (!opened && !liveTry) sync();                                 // turned away at the door: find out why
    clearTimeout(liveTimer);
    liveTimer = setTimeout(connect, Math.min(1e3 * 2 ** liveTry++, 6e4));
  };
}
function hangUp() { const ws = live; live = null; clearInterval(pingTimer); clearTimeout(liveTimer); if (ws) ws.close(1000); }

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (on) { connect(); sync(); } return; }
  if (on && waiting()) api('sync', { c: log.out }, { keepalive: true }).catch(() => {});
  hangUp();
});
window.addEventListener('online', () => { liveTry = 0; retry = 0; connect(); queueSync(0); });
window.addEventListener('offline', () => { if (on) { net = 'down'; hangUp(); paintSync(); } });
// Without a live connection (some networks block them), check in once a minute instead.
setInterval(() => { if (on && !document.hidden && live?.readyState !== 1) sync(); }, 6e4);
// Another tab in this browser changed the log.
window.addEventListener('storage', (e) => {
  if (e.key !== LOG_KEY) return;
  const was = log.owner;
  loadLog();
  if (log.owner !== was) { era++; on = !!log.owner; account = null; hangUp(); connect(); }
  renderAll();
});

/* =====================================================================
   PASSKEYS
   ===================================================================== */
const canPasskey = !!(window.PublicKeyCredential && navigator.credentials?.create);
let ready = null, working = false;
// Challenges are fetched ahead of the tap, because iPhones only allow the passkey sheet straight after one.
async function warmUp() {
  if (ready && Date.now() - ready.at < 8 * 6e4) return ready;
  ready = null;
  const r = await api('passkey/start');
  return (ready = { at: Date.now(), ...r });
}
function deviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  return /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'this device';
}
async function makePasskey(ticket, name, exclude = []) {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: b64.d(ticket.challenge), rp: { id: ready.rp, name: 'Horus Heresy Reading Guide' },
    user: { id: b64.d(ticket.uid), name, displayName: name },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' },
    excludeCredentials: exclude.map((id) => ({ type: 'public-key', id: b64.d(id) })), attestation: 'none', timeout: 3e5,
  } });
  return { id: cred.id, cdj: b64.e(cred.response.clientDataJSON), att: b64.e(cred.response.attestationObject) };
}
async function createLog() {
  const name = ($('log-name')?.value || '').trim() || 'My reading log';
  const cred = await makePasskey((await warmUp()).create, name);
  const r = await api('passkey/create', { name, device: deviceName(), cred });
  settle(r, true);
  toast('Passkey made. Your ticks now sync.');
}
async function signIn() {
  const t = await warmUp();
  const cred = await navigator.credentials.get({ publicKey: { challenge: b64.d(t.login.challenge), rpId: t.rp, userVerification: 'preferred', timeout: 3e5 } });
  const a = cred.response;
  let r;
  try {
    r = await api('passkey/login', { cred: { id: cred.id, uid: a.userHandle ? b64.e(a.userHandle) : '', cdj: b64.e(a.clientDataJSON), ad: b64.e(a.authenticatorData), sig: b64.e(a.signature) } });
  } catch (e) {
    if (e.status === 410) forgetPasskey(cred.id, t.rp);
    throw e;
  }
  const added = settle(r, false);
  if (cred.authenticatorAttachment === 'cross-platform') toast('Signed in. Save a passkey here to skip the phone next time?', 'Save one', () => run(addPasskey));
  else toast(added ? `Signed in. Added ${plural(added, 'tick')} from this device.` : 'Signed in');
}
// Tells the password manager a passkey is no longer any use, where the browser can.
function forgetPasskey(credentialId, rpId = location.hostname) { try { PublicKeyCredential.signalUnknownCredential?.({ rpId, credentialId })?.catch?.(() => {}); } catch {} }

// Joins this device's ticks to the account. Ticks that belong to a different account stay out of it.
function settle(r, created) {
  const mine = created || !log.owner || log.owner === r.uid ? log.m : {};
  Object.assign(log, { owner: r.uid, name: r.name, m: clean(r.items), out: {} });
  let added = 0;
  for (const [id, v] of Object.entries(mine)) {
    if (!newer(v, log.m[id])) continue;
    if (v[0] !== st(id)) added++;
    log.m[id] = log.out[id] = v;
  }
  era++; on = true; net = 'ok'; account = null; ui.nudged = true;
  saveUI(); saveLog(); dismiss(); renderAll(); connect(); queueSync(0); loadAccount();
  return added;
}
async function addPasskey() {
  if (!account) await loadAccount();
  const t = await warmUp();
  if (!t.add) throw Object.assign(new Error('Sign in first.'), { status: 401 });
  const cred = await makePasskey(t.add, log.name, (account?.passkeys || []).map((k) => k.id));
  account = await api('passkey/add', { device: deviceName(), cred });
  renderSync(); toast('Passkey added');
}
async function loadAccount() {
  if (!on) return;
  try { account = await api('account'); } catch (e) { lostTouch(e); saveLog(); }
  renderSync();
}
async function signOut() {
  if (waiting()) await sync();
  if (waiting() && ask !== 'signout-anyway') { ask = 'signout-anyway'; renderSync(); return; }
  try { await api('signout'); } catch (e) { if (!e.status) throw e; }
  era++; hangUp(); on = false; account = null; ask = null;
  Object.assign(log, { owner: null, name: '', m: {}, out: {} });
  saveLog(); renderAll(); toast('Signed out. Your log is safe in your account.');
}
async function deleteLog() {
  const keys = account?.passkeys || [];
  await api('delete');
  for (const k of keys) forgetPasskey(k.id);
  era++; hangUp(); on = false; account = null; ask = null;
  Object.assign(log, { owner: null, name: '', out: {} });
  saveLog(); renderAll(); toast('Deleted from the server. The ticks on this device are still here.');
}

// Runs one account action at a time and puts any problem into words.
async function run(fn) {
  if (working) return;
  working = true; say(''); paintBusy();
  try { await fn(); } catch (e) {
    console.info(e);
    if (e.status === 401 || e.status === 410) lostTouch(e);
    const words = {
      NotAllowedError: fn === signIn ? 'No passkey was used. If you haven’t made one yet, choose Create a passkey.' : 'That was cancelled, so nothing changed.',
      InvalidStateError: 'This device already has a passkey for your log.',
      SecurityError: 'Passkeys only work on horusheresyreadingguide.co.uk.',
      NotSupportedError: 'This device can’t make a passkey the guide can use.',
    };
    say(words[e.name] || (e.status === undefined ? 'That didn’t work. Try again.' : e.message), true);
  }
  ready = null; working = false; paintBusy();
  if (currentTab === 'sync') warmUp().catch(() => {});
}
function say(text, bad) {
  const el = $('auth-msg');
  if (!el) { if (text) toast(text); return; }
  el.className = bad ? 'msg err' : 'msg'; el.textContent = text;
}
function paintBusy() { for (const b of document.querySelectorAll('[data-auth]')) b.disabled = working; }

/* =====================================================================
   RENDER
   ===================================================================== */
const onPath = (b) => ui.path === 'all' || b.v === 'essential' || (ui.path === 'recommended' && b.v === 'recommended');
const label = (b) => (b.no === '+' ? b.k : b.sot ? `Siege ${b.no.replace('.', ', part ')}` : b.sc ? `Scouring ${b.no}` : `No. ${b.no}`);
const shopLink = (name, url, b) => `<a href="${url}${encodeURIComponent(`${b.t} Horus Heresy`)}" target="_blank" rel="noopener">${name}</a>`;
const shops = (b) => `${shopLink('Audible', 'https://www.audible.co.uk/search?keywords=', b)}, ${shopLink('Amazon', 'https://www.amazon.co.uk/s?k=', b)}`;

function renderSummary() {
  const path = BOOKS.filter(onPath), done = path.filter((b) => isDone(b.id)).length, pct = Math.round(done / path.length * 100);
  const ess = BOOKS.filter((b) => b.v === 'essential');
  root.classList.toggle('has-ticks', Object.values(log.m).some((v) => v[0]));
  $('sum-big').innerHTML = `${done}<span class="of">/ ${path.length}</span>`;
  $('sum-label').innerHTML = `Finished on the <strong>${PATHS[ui.path]}</strong> path: ${pct}%`;
  $('sum-bar').style.width = `${pct}%`;
  $('sum-mini').innerHTML = `<span><b>${BOOKS.filter((b) => isDone(b.id)).length}</b> of ${BOOKS.length} overall</span>` +
    `<span><b>${ess.filter((b) => isDone(b.id)).length}</b> of ${ess.length} essentials</span><span><b>${rgCoreDone()}</b> of ${CORE_RG.length} Raven Guard core</span>`;

  const going = BOOKS.filter((b) => st(b.id) === 'l');
  $('listen-count').textContent = going.length || '';
  $('now-list').innerHTML = going.map((b) => `<li class="qitem"><div class="qt"><div class="qtitle">${esc(b.t)}</div><div class="qmeta">${esc(label(b))} &middot; ${VERDICT[b.v]}</div></div>` +
    `<button class="btn small primary" type="button" data-action="done" data-id="${b.id}" aria-label="Finished ${esc(b.t)}">Finished</button></li>`).join('') ||
    '<li><p class="qempty">Nothing on the go. Tap <b>Start</b> on a book and it’s pinned here.</p></li>';

  $('path-name').textContent = PATHS[ui.path];
  const next = path.filter((b) => !st(b.id)).slice(0, 3), nextEss = BOOKS.find((b) => b.v === 'essential' && !st(b.id));
  $('next-list').innerHTML = next.map((b) => `<li class="qitem"><div class="qt"><div class="qtitle">${esc(b.t)}</div><div class="qmeta">${esc(label(b))} &middot; ${VERDICT[b.v]}${b.r == null ? '' : ` &middot; ${b.r}/10`}<br>Find it: ${shops(b)}</div></div>` +
    `<button class="btn small" type="button" data-action="listen" data-id="${b.id}" aria-label="Start ${esc(b.t)}">Start</button></li>`).join('') ||
    '<li><p class="qempty">Path complete. The Emperor protects.</p></li>';
  $('next-ess').innerHTML = nextEss && !next.includes(nextEss) ? `<div class="next-ess">Next essential: <b>${esc(nextEss.t)}</b>, ${esc(label(nextEss))}</div>` : '';
  $('rg-tab-count').textContent = `${rgCoreDone()}/${CORE_RG.length}`;
}

let search = '';
function matches(b) {
  if (!search) return true;
  const hay = `${b.t} ${b.a} ${b.b} ${b.k} ${b.rg ? `raven guard corax ${b.rg.n}` : ''}`.toLowerCase();
  return search.split(/\s+/).every((w) => hay.includes(w));
}
function tile(b) {
  if (b.no === '+') return '<div class="tile extra" title="Not part of the numbered series"><small>Extra</small><span>+</span></div>';
  return `<div class="tile n${Math.min(b.no.length, 7)}"><small>${b.sot ? 'Siege' : b.sc ? 'Scour' : 'No.'}</small><span>${esc(b.no)}</span></div>`;
}
const tick = (id, title, done, attr = '') => `<button type="button" class="check" role="checkbox" aria-checked="${done}" aria-label="Finished: ${esc(title)}" data-action="done" data-id="${id}"${attr}></button>`;
function row(b) {
  const s = st(b.id);
  return `<li class="row${s === 'd' ? ' is-done' : s === 'l' ? ' is-listening' : ''}" id="row-${b.id}">${tile(b)}` +
    `<div class="body"><div class="tline"><span class="title">${esc(b.t).replace('Volume ', 'Volume&nbsp;')}</span><span class="author">${esc(b.a)}</span></div><p class="blurb">${esc(b.b)}</p>` +
    `<div class="meta"><span class="v ${b.v}">${VERDICT[b.v]}</span>${b.r == null ? '<span class="score">New, not scored yet</span>' : `<span class="score"><b>${b.r}</b>/10</span>`}<span class="kind">${esc(b.k)}</span>` +
    (b.rg ? `<button type="button" class="rgtag" data-action="goto-raven" title="Open the Raven Guard path">Raven Guard: ${esc(b.rg.n)}</button>` : '') +
    `<button type="button" class="listen-btn" data-action="listen" data-id="${b.id}" aria-pressed="${s === 'l'}">${s === 'l' ? 'In progress' : 'Start'}</button></div></div>${tick(b.id, b.t, s === 'd')}</li>`;
}
function renderGuide() {
  let html = '';
  for (const ph of PHASES) {
    const all = BOOKS.filter((b) => b.p === ph.id), here = search ? all : all.filter(onPath);
    const seen = here.filter(matches).filter((b) => !(ui.hideDone && isDone(b.id)));
    if (search && !seen.length) continue;
    const done = here.filter((b) => isDone(b.id)).length, complete = here.length > 0 && done === here.length, off = all.length - here.length;
    const open = search ? true : ui.open[ph.id] ?? (!complete && here.length > 0);
    const notes = open && !search ? [off ? `<button type="button" class="linkish" data-action="path" data-path="all">${off} more on the Everything path</button>` : '', ui.hideDone && done ? `${done} finished hidden` : ''].filter(Boolean).join(', ') : '';
    html += `<section class="phase${open ? '' : ' collapsed'}" id="${ph.id}" data-pct="${here.length ? Math.round(done / here.length * 100) : 0}">` +
      `<h2 class="phase-h"><button type="button" class="phase-head" data-action="phase" data-id="${ph.id}" aria-expanded="${open}"><span class="phase-text"><span class="phase-num">${ph.num}</span><span class="ph-title">${esc(ph.title)}</span><span class="ph-sub">${esc(ph.sub)}</span></span>` +
      `<span class="phase-count${complete ? ' done' : ''}">${here.length ? `${done} / ${here.length}${complete ? ' &#10003;' : ''}` : 'Optional'}</span><span class="chev" aria-hidden="true"></span></button></h2>` +
      `<ol class="rows">${seen.map(row).join('')}</ol>${notes ? `<p class="phase-note">${notes}</p>` : ''}</section>`;
  }
  $('guide').innerHTML = html || `<p class="qempty">No books match “${esc(search)}”.</p>`;
  for (const el of $('guide').querySelectorAll('.phase')) el.style.setProperty('--pct', `${el.dataset.pct}%`);
  for (const b of document.querySelectorAll('.seg [data-path]')) b.setAttribute('aria-pressed', b.dataset.path === ui.path);
  $('hide-done').checked = ui.hideDone;
}

const coreItems = RG_ACTS.flatMap((a) => a.items).filter((it) => CORE_RG.includes(it.ref || it.id));
const rgCoreDone = () => coreItems.filter(rgDone).length;
function node(it) {
  const b = it.ref ? byId.get(it.ref) : null, x = b || it, parent = it.in ? byId.get(it.in) : null;
  const via = !b && parent && isDone(it.in) && !isDone(it.id), id = b ? b.id : it.id, s = st(id);
  const where = b ? `In the guide: ${esc(label(b))} <button type="button" class="linkish" data-action="goto-book" data-id="${b.id}">Show</button>` : esc(it.where);
  const status = s === 'd' ? 'Finished' : s === 'l' ? 'In progress' : via ? `Finished with ${esc(parent.t)}` : parent && st(it.in) === 'l' ? `In progress, inside ${esc(parent.t)}` : 'Not yet';
  return `<li class="node${rgDone(it) ? ' done' : ''}"><span class="dot" aria-hidden="true"></span><div class="body"><div class="tline"><span class="ntitle">${esc(x.t)}</span><span class="role ${it.role}">${ROLE[it.role]}</span></div>` +
    `<div class="nby">${esc(x.a)}, ${esc(x.k)}</div><p class="ntext">${esc(it.x)}</p><dl><dt>Where</dt><dd>${where}</dd>${it.when ? `<dt>When</dt><dd>${esc(it.when)}</dd>` : ''}<dt>Status</dt><dd><span class="st">${status}</span></dd></dl></div>` +
    `${via ? tick(id, x.t, true, ` disabled title="Counted as finished with ${esc(parent.t)}"`) : tick(id, x.t, s === 'd')}</li>`;
}
function renderRaven() {
  const done = rgCoreDone(), next = coreItems.find((it) => !rgDone(it)), nb = next && (next.ref ? byId.get(next.ref) : next);
  $('raven').innerHTML = '<p class="lede">Corax’s war runs alongside the main saga, almost entirely in <strong>Gav Thorpe’s</strong> books. Here is every piece with real Raven Guard content, in story order, with where to find it and when it fits.</p>' +
    '<div class="facts"><div class="fact"><h3>Start</h3><p><b>Raven’s Flight</b>: Corax’s escape from Isstvaan V. It’s inside Shadows of Treachery.</p></div>' +
    '<div class="fact"><h3>Core</h3><p><b>Deliverance Lost</b>, then the <b>Corax</b> collection from Soulforge to Weregeld.</p></div>' +
    '<div class="fact"><h3>The Siege</h3><p><b>Corax is not at the Siege of Terra.</b> His Heresy story ends in Weregeld; the Raven Guard barely feature on Terra.</p></div></div>' +
    `<div class="rg-progress"><span><b>${done}</b> of ${CORE_RG.length} core pieces finished</span><div class="bar" aria-hidden="true"><span id="rg-bar"></span></div></div>` +
    `<div class="callout">${next ? `Next for the Raven Guard: <b>${esc(nb.t)}</b>. ${esc(next.where || `Guide ${label(nb)}`)}.` : 'You’ve finished the whole Raven Guard core. Nevermore.'}</div>` +
    RG_ACTS.map((act) => `<section class="act"><div class="act-head"><span class="act-num">${esc(act.num)}</span><h2>${esc(act.title)}</h2><p>${esc(act.sub)}</p></div><ol class="tl">${act.items.map(node).join('')}</ol></section>`).join('');
  $('rg-bar').style.width = `${Math.round(done / CORE_RG.length * 100)}%`;
}

/* ---- Save & sync tab ---- */
const SAY = {
  local: ['Sign in to sync', 'Saved on this device only.'],
  expired: ['Sign in again', 'Signed out on this device. New ticks are kept here until you sign in.'],
  loading: ['Syncing', 'Syncing…'],
  saving: ['Saving', 'Saving your latest ticks…'],
  synced: ['Synced', 'Synced. Every device you’re signed in on shows these ticks.'],
  pending: ['Offline, saved here', 'Offline. Your latest ticks are kept here and sync when you’re back online.'],
  offline: ['Offline', 'Offline. Showing the last progress this device saw.'],
};
function phase() {
  if (!log.owner) return 'local';
  if (!on) return 'expired';
  if (net === 'down') return waiting() ? 'pending' : 'offline';
  return net === 'idle' ? 'loading' : waiting() || busy ? 'saving' : 'synced';
}
let chipTimer = 0;
function paintSync() {
  // "Saving" only shows if it takes a moment, so the chip doesn't flicker on every tick.
  clearTimeout(chipTimer);
  const p = phase(), paint = () => {
    const cls = p === 'synced' ? 'on' : p === 'pending' || p === 'offline' ? 'off' : p === 'local' || p === 'expired' ? 'cta' : '';
    $('strip-sync').className = `sync-chip ${cls}`;
    $('strip-sync').innerHTML = `${cls === 'cta' ? ICONS.key : '<span class="dot"></span>'}<span class="sync-text">${SAY[p][0]}</span>`;
    const el = $('save-state');
    if (el) { el.className = `save-state ${p === 'synced' ? 'synced' : cls === 'off' ? 'off' : ''}`; el.textContent = SAY[p][1]; }
  };
  if (p === 'saving') chipTimer = setTimeout(paint, 700); else paint();
}

let ask = null, pending = null, installPrompt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad/.test(deviceName());
const btn = (action, text, cls = '', attrs = '') => `<button class="btn ${cls}" type="button" data-action="${action}" ${attrs}>${text}</button>`;
const confirmBox = (text, action, yes, attrs = 'data-auth') => `<div class="confirm"><p>${text}</p><div class="btns">${btn(action, yes, 'primary', attrs)}${btn('cancel', 'Cancel')}</div></div>`;
const day = (t) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

function signedOutPanel() {
  const back = phase() === 'expired';
  if (!canPasskey) return '<div class="panel"><h2>Sync your devices</h2><p><span class="save-state" id="save-state"></span></p><p>This browser can’t use passkeys, so your ticks stay on this device. Use the backup link below to move them, or open the guide in an up-to-date browser.</p></div>';
  const make = btn('create', 'Create a passkey', `big-btn${back ? '' : ' primary'}`, 'data-auth'), sign = btn('login', 'Sign in', `big-btn${back ? ' primary' : ''}`, 'data-auth');
  return `<div class="panel"><h2>${back ? 'Sign back in' : 'Sync your devices'}</h2><p><span class="save-state" id="save-state"></span></p>` +
    (back ? '<p>Use the passkey for your log. Anything you’ve ticked here gets added to it.</p>'
      : '<p>Create a passkey and your ticks follow you to every phone and computer you sign in on. There’s no email or password: you unlock it with your face, fingerprint or screen lock.</p>' +
        '<label class="field"><span>Name your log (optional)</span><input id="log-name" maxlength="40" autocomplete="off" placeholder="e.g. Garviel"></label>') +
    `<div class="btns">${back ? sign : make + sign}</div><div class="msg" id="auth-msg" role="status"></div>${back ? '' : '<p class="note">Already made one on another device? Choose Sign in.</p>'}${storedNote()}</div>`;
}
const storedNote = () => '<details class="stored"><summary>What gets stored</summary><p>Your ticks, the name you typed, the public half of each passkey, and when each one was added and last used. No email and no tracking. One cookie keeps you signed in. It’s all held on Cloudflare, and Delete my log wipes it.</p></details>';
function signedInPanel() {
  const keys = account?.passkeys || [], others = (account?.devices || 1) - 1;
  const key = (k) => `<li class="key"><div><div class="key-name">${esc(k.maker || (k.synced ? 'Synced passkey' : 'Passkey'))}</div><div class="key-meta">Added on ${esc(k.device || 'another device')} ${day(k.created)}. Last used ${day(k.used)}.${k.id === account.current ? ' You signed in here with it.' : ''}</div></div>` +
    `${keys.length > 1 ? btn('ask', 'Remove', 'small', `data-ask="remove" data-id="${esc(k.id)}" aria-label="Remove ${esc(k.maker || 'passkey')}"`) : ''}` +
    `${ask === 'remove' && askId === k.id ? confirmBox('Remove this passkey? Other devices that signed in with it are signed out.', 'remove-passkey', 'Remove') : ''}</li>`;
  return `<div class="panel"><h2>${esc(log.name || 'Your log')}</h2><p><span class="save-state" id="save-state"></span></p>` +
    '<p>On another device, open horusheresyreadingguide.co.uk and choose Sign in. If your passkey isn’t on it, pick the option to use a phone and scan the code.</p>' +
    (keys.length ? `<ul class="keys" aria-label="Your passkeys">${keys.map(key).join('')}</ul>` : '') +
    `<div class="btns">${btn('add-passkey', 'Add a passkey here', '', 'data-auth')}${btn('signout', 'Sign out', '', 'data-auth')}${others > 0 ? btn('ask', `Sign out ${plural(others, 'other device')}`, '', 'data-ask="others"') : ''}</div>` +
    (ask === 'others' ? confirmBox(`Sign out ${plural(others, 'other device')}? They’ll need a passkey to get back in.`, 'signout-others', 'Sign them out') : '') +
    (ask === 'signout-anyway' ? confirmBox(`${plural(waiting(), 'tick')} on this device ${waiting() === 1 ? 'hasn’t' : 'haven’t'} synced yet and will be lost. Sign out anyway?`, 'signout', 'Sign out anyway') : '') +
    `<div class="msg" id="auth-msg" role="status"></div>${storedNote()}</div>`;
}
function installPanel() {
  if (standalone || !(iOS || installPrompt)) return '';
  return `<div class="panel install"><img src="icons/icon-192.png?v=4.0.1" width="92" height="92" alt=""><h2>Put it on your home screen</h2><div>` +
    (installPrompt ? `<p>It opens like an app and works offline.</p><div class="btns">${btn('install', 'Install', 'primary')}</div>`
      : '<p>In Safari, tap <b>Share</b> (it can be behind the ••• button), then <b>Add to Home Screen</b>. It opens like an app and works offline. Sign in once inside it.</p>') + '</div></div>';
}
function renderSync() {
  const typed = { name: $('log-name')?.value, code: $('code-in')?.value, msg: $('auth-msg')?.textContent, bad: $('auth-msg')?.classList.contains('err') };
  const c = tally(Object.values(log.m).map((v) => v[0])), everywhere = log.owner ? ' on every device' : '';
  const focus = $('sync').contains(document.activeElement) ? document.activeElement.id : '', reading = $('sync').querySelector('.stored')?.open;
  $('sync').innerHTML = (on ? signedInPanel() : signedOutPanel()) + installPanel() +
    `<div class="panel"><h2>Backup link</h2><p>${c.d} finished and ${c.l} in progress. Opening this link anywhere offers to restore exactly that.</p>` +
    `<div class="codebox"><input id="code-out" readonly value="${esc(`${location.origin}${location.pathname}#p=${encode()}`)}" aria-label="Backup link">${btn('copy', 'Copy')}</div><div class="msg" id="copy-msg" role="status"></div>` +
    `<div class="codebox"><input id="code-in" placeholder="Paste a backup link" aria-label="Paste a backup link" autocomplete="off">${btn('import', 'Load')}</div>` +
    `${ask === 'import' && pending ? confirmBox(`That link has <b>${tally(Object.values(pending)).d}</b> finished and <b>${tally(Object.values(pending)).l}</b> in progress. Replace your progress${everywhere}?`, 'load', 'Replace it', '') : ''}<div class="msg" id="import-msg" role="status"></div></div>` +
    `<div class="panel"><h2>Start over</h2><p>Clear every tick${everywhere}${on ? ', or delete your log and passkeys from the server for good' : ''}. Copy the backup link first if you might want them back.</p>` +
    `<div class="btns">${btn('ask', 'Clear every tick', 'danger', 'data-ask="clear"')}${on ? btn('ask', 'Delete my log', 'danger', 'data-ask="delete"') : ''}</div>` +
    (ask === 'clear' ? confirmBox(`Clear every tick${everywhere}?`, 'clear', 'Yes, clear', '') : ask === 'delete' ? confirmBox('Delete your log, your passkeys and every signed-in device from the server? This can’t be undone. The ticks on this device stay.', 'delete', 'Delete for good') : '') + '</div>';
  if (typed.name && $('log-name')) $('log-name').value = typed.name;
  if (typed.code) $('code-in').value = typed.code;
  if (typed.msg && $('auth-msg')) { $('auth-msg').textContent = typed.msg; $('auth-msg').classList.toggle('err', !!typed.bad); }
  if (reading) $('sync').querySelector('.stored')?.setAttribute('open', '');
  if (focus) $(focus)?.focus();
  paintSync(); paintBusy();
}

// Redrawing replaces the button that was pressed, so put keyboard and screen reader focus back on its twin.
function renderAll() {
  const a = document.activeElement, zone = a?.closest?.('[data-zone]'), key = a?.dataset?.action;
  renderSummary(); renderGuide(); renderRaven(); renderSync();
  if (!zone || !key || a.isConnected) return;
  const twin = zone.querySelector(`[data-action="${key}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}`);
  (twin || zone).focus({ preventScroll: true });
}

/* ---- Messages ---- */
let toastTimer = 0, toastFn = null;
function toast(text, action, fn) {
  clearTimeout(toastTimer); toastFn = fn || null;
  $('toast').innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button" data-action="toast">${esc(action)}</button>` : ''}`;
  $('toast').hidden = false;
  toastTimer = setTimeout(hideToast, action ? 7000 : 4000);
}
function hideToast() { clearTimeout(toastTimer); $('toast').hidden = true; toastFn = null; }
function notice(kind, html, buttons) {
  const el = $('notice');
  el.dataset.kind = kind; el.hidden = false;
  el.innerHTML = `<p>${html}</p>${buttons.map(([action, text], i) => btn(action, text, i ? '' : 'primary')).join('')}`;
}
function dismiss() { $('notice').hidden = true; $('notice').innerHTML = ''; }
// One gentle reminder, once there's something worth keeping.
function nudge() {
  if (log.owner || ui.nudged || !canPasskey || !$('notice').hidden || Object.values(log.m).filter((v) => v[0]).length < 3) return;
  notice('nudge', 'Your ticks are only on this device. Create a passkey to keep them safe and see them on your others.', [['open-sync', 'Set up sync'], ['not-now', 'Not now']]);
}

/* ---- Links that carry progress ---- */
function readHash() {
  const h = location.hash;
  if (/^#p=/.test(h)) {
    pending = decode(h);
    if (!pending) return;
    const c = tally(Object.values(pending));
    notice('load', `This link carries saved progress: <b>${c.d}</b> finished, <b>${c.l}</b> in progress. Load it? It replaces what’s here${log.owner ? ' on every device' : ''}.`, [['load', 'Load it'], ['cancel', 'Ignore']]);
  } else if (/^#move=/.test(h)) {
    // Ticks this browser had at the old address, as id.status.stamp joined with underscores.
    const all = clean(Object.fromEntries(h.slice(6).split('_').map((x) => { const [id, s, t] = x.split('.'); return [id, [s, parseInt(t, 36)]]; })));
    pending = Object.fromEntries(Object.entries(all).filter(([id, v]) => v[0] !== st(id) && newer(v, log.m[id])));
    const c = tally(Object.values(pending).map((v) => v[0]));
    if (c.d + c.l) notice('move', `The guide has moved to its own address. This browser had <b>${c.d}</b> finished and <b>${c.l}</b> in progress at the old one. Bring them over?`, [['bring', 'Bring them over'], ['cancel', 'Ignore']]);
    else { pending = null; clearHash(); }
  }
}
function clearHash() { try { history.replaceState(null, '', `${location.pathname}#${currentTab}`); } catch {} }

/* =====================================================================
   TABS, THEME AND EVENTS
   ===================================================================== */
let currentTab = 'guide', askId = null;
function showTab(name, { focus, jump } = {}) {
  if (!TABS.includes(name)) name = 'guide';
  currentTab = name;
  for (const t of TABS) {
    $(`view-${t}`).hidden = t !== name;
    $(`tab-${t}`).setAttribute('aria-selected', t === name);
    $(`tab-${t}`).tabIndex = t === name ? 0 : -1;
  }
  if (focus) $(`tab-${name}`).focus();
  const top = document.querySelector('.tabs').getBoundingClientRect().top + scrollY;
  if (jump || scrollY > top) scrollTo(0, top);
  if (name === 'sync') { if (canPasskey && !working) warmUp().catch(() => {}); if (on && !account) loadAccount(); }
}
const themeNow = () => root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
function paintTheme() {
  const dark = themeNow() === 'dark';
  $('theme-btn').innerHTML = dark ? ICONS.sun : ICONS.moon;
  $('theme-btn').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
}

const ACTIONS = {
  done: (id) => setStatus(id, isDone(id) ? '' : 'd'),
  listen: (id) => setStatus(id, st(id) === 'l' ? '' : 'l'),
  path: (_, el) => { ui.path = el.dataset.path; saveUI(); renderSummary(); renderGuide(); },
  phase: (id) => { ui.open[id] = $(id).classList.contains('collapsed'); saveUI(); renderGuide(); $(id).querySelector('.phase-head').focus({ preventScroll: true }); },
  'goto-raven': () => { showTab('raven', { jump: true }); clearHash(); },
  'goto-book': (id) => {
    const b = byId.get(id);
    showTab('guide'); clearHash();
    search = $('search').value = '';
    if (!onPath(b)) ui.path = 'all';
    ui.open[b.p] = true; saveUI(); renderSummary(); renderGuide();
    const el = $(`row-${id}`);
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); }
  },
  theme: () => { const t = themeNow() === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', t); try { localStorage.setItem('hh-theme', t); } catch {} paintTheme(); },
  'open-sync': () => { ui.nudged = true; saveUI(); if ($('notice').dataset.kind === 'nudge') dismiss(); showTab('sync', { jump: true }); clearHash(); },
  'not-now': () => { ui.nudged = true; saveUI(); dismiss(); },
  dismiss,
  toast: () => { const fn = toastFn; hideToast(); fn?.(); },
  create: () => run(createLog), login: () => run(signIn), 'add-passkey': () => run(addPasskey), signout: () => run(signOut), delete: () => run(deleteLog),
  'signout-others': () => run(async () => { account = await api('signout', { others: true }); ask = null; renderSync(); }),
  'remove-passkey': () => run(async () => { const id = askId; account = await api('passkey/remove', { id }); forgetPasskey(id); ask = askId = null; renderSync(); }),
  ask: (id, el) => { ask = el.dataset.ask; askId = id || null; renderSync(); $('sync').querySelector('.confirm .btn')?.focus(); },
  cancel: () => { ask = pending = askId = null; dismiss(); if (/^#(p|move)=/.test(location.hash)) clearHash(); renderSync(); },
  clear: () => { ask = null; replaceAll({}); toast('Every tick cleared'); },
  load: () => { const map = pending; ask = pending = null; dismiss(); clearHash(); if (map) { replaceAll(map); toast('Progress loaded'); nudge(); } },
  bring: () => {
    const map = pending || {}; pending = null; dismiss(); clearHash();
    for (const [id, v] of Object.entries(map)) { log.m[id] = v; if (log.owner) log.out[id] = v; }
    saveLog(); renderAll(); queueSync();
    if (log.owner) toast('Brought over'); else notice('nudge', 'They’re here. Create a passkey so they sync to your other devices too.', [['open-sync', 'Set up sync'], ['not-now', 'Not now']]);
  },
  import: () => {
    const map = decode($('code-in').value);
    if (map) { pending = map; ask = 'import'; renderSync(); return; }
    $('import-msg').className = 'msg err'; $('import-msg').textContent = 'That isn’t a backup link. They end in a code that starts hh2-.';
  },
  copy: async () => {
    const box = $('code-out');
    try { await navigator.clipboard.writeText(box.value); $('copy-msg').textContent = 'Copied.'; } catch { box.focus(); box.select(); $('copy-msg').textContent = 'Selected. Copy it from here.'; }
  },
  install: async () => { const p = installPrompt; installPrompt = null; await p?.prompt(); renderSync(); },
};
document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { showTab(tab.dataset.tab); clearHash(); return; }
  const el = e.target.closest('[data-action]');
  if (el && !el.disabled) ACTIONS[el.dataset.action]?.(el.dataset.id, el);
});
document.addEventListener('keydown', (e) => {
  if (e.target.id === 'log-name' && e.key === 'Enter') { run(createLog); return; }
  if (!e.target.closest?.('[role="tab"]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  showTab(TABS[(TABS.indexOf(currentTab) + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length], { focus: true }); clearHash(); e.preventDefault();
});
$('hide-done').addEventListener('change', (e) => { ui.hideDone = e.target.checked; saveUI(); renderGuide(); });
let searchTimer = 0;
$('search').addEventListener('input', (e) => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { search = e.target.value.trim().toLowerCase(); renderGuide(); }, 120); });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (/^(p|move)=/.test(h)) readHash(); else if (h) showTab(h); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; renderSync(); });

/* =====================================================================
   START
   ===================================================================== */
if (!/\.github\.io$/.test(location.hostname)) {     // boot.js is already sending old-address visitors on
  loadLog();
  on = !!log.owner;
  const h = location.hash.slice(1);
  showTab(TABS.includes(h) ? h : 'guide');
  paintTheme(); renderAll(); readHash();
  if (on) { sync(); connect(); }
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) {
    const updating = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (updating) toast('The guide has been updated', 'Reload', () => location.reload()); });
  }
}
