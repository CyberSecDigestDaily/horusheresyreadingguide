// Stamps a new version on every file and rewrites the plain reading order inside index.html, which search
// engines and browsers without JavaScript see. Run it after any change, then commit and push to main:
//   node tools/release.mjs 4.0.1
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8'), write = (f, s) => writeFileSync(new URL(f, root), s);
const old = /const VERSION = '([\d.]+)'/.exec(read('sw.js'))[1], version = process.argv[2] || old;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Give a version like 4.0.1');
for (const f of ['index.html', 'boot.js', 'app.css', 'app.js', 'books.js', 'sw.js', 'manifest.webmanifest']) write(f, read(f).replaceAll(old, version));

const { PHASES, BOOKS } = await import(new URL('books.js', root));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const list = PHASES.map((p) => `<h2 class="plain-h">${esc(p.title)}</h2>\n<ol class="plain">\n${BOOKS.filter((b) => b.p === p.id)
  .map((b) => `<li><b>${esc(b.t)}</b>, ${esc(b.a)}. ${b.v[0].toUpperCase()}${b.v.slice(1)}. ${esc(b.b)}</li>`).join('\n')}\n</ol>`).join('\n');
write('index.html', read('index.html').replace(/(<!-- books:start[^>]*-->\n)[\s\S]*?(<!-- books:end -->)/, (_, a, b) => `${a}${list}\n${b}`));
console.log(old === version ? `Refreshed ${version}` : `${old} -> ${version}`);
