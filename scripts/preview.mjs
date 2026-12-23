// Usage: node scripts/preview.mjs <running site url> <output.html>
import { build } from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [, , base = 'http://localhost:3000', out = 'preview.html'] = process.argv;
const pages = {}, q = ['/', '/404']; let shell;
while (q.length) {
  const p = q.shift(); if (pages[p]) continue;
  const h = await (await fetch(base + p)).text(); if (!h.startsWith('<!doctype')) continue;
  if (p === '/') shell = h;
  pages[p] = { title: h.match(/<title>(.*?)<\/title>/)[1].replace(/&amp;/g, '&'), main: h.match(/<main[^>]*>([\s\S]*)<\/main>/)[1] };
  for (const [, u] of h.matchAll(/<a[^>]*href="(\/[^"#]*)/g)) q.push(u.replace(/&amp;/g, '&'));
}
const mime = { webp: 'image/webp', svg: 'image/svg+xml' }, assets = {};
for (const f of readdirSync('public/img')) { const m = mime[f.split('.').pop()]; if (m && !/^logo/.test(f)) assets['/img/' + f] = `data:${m};base64,${readFileSync('public/img/' + f).toString('base64')}`; }
const js = (await build({ entryPoints: ['src/preview.js'], bundle: true, format: 'esm', minify: true, target: 'es2022', write: false })).outputFiles[0].text;
const css = readFileSync('public/css/site.css', 'utf8').replace('/fonts/archivo.woff2', 'data:font/woff2;base64,' + readFileSync('public/fonts/archivo.woff2').toString('base64'));
const j = o => JSON.stringify(o).replace(/</g, '\\u003c');
const body = shell.match(/<body[^>]*>([\s\S]*)<\/body>/)[1].replace(/(<main[^>]*>)[\s\S]*(<\/main>)/, '$1$2').replace(/src="(\/img\/lockup.svg)"/, 'data-src="$1"');
writeFileSync(out, `<!DOCTYPE html><html lang="en" class="js"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ocean Oilfield, design preview</title><style>${css}</style></head><body>${body}<script type="application/json" id="pages">${j(pages)}</script><script type="application/json" id="assets">${j(assets)}</script><script type="module">${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
console.log(Object.keys(pages).length, 'pages');
