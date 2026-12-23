// Static copy of the public site for a shareable preview link (GitHub Pages).
// Usage: start the site, then
//   node scripts/export-static.mjs <running site url> <output folder> <base path>
//   e.g. node scripts/export-static.mjs http://localhost:3000 docs /oceanoilfield
// Forms do not send in the static copy: they show a short "preview" message instead.
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [, , site = 'http://localhost:3000', out = 'docs', baseArg = ''] = process.argv;
const base = baseArg.replace(/\/$/, '');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const note = 'This is a preview of the website, so nothing was sent. The form works on the installed site.';
const head = `<meta name="robots" content="noindex"><script>{const f=window.fetch.bind(window);window.fetch=(u,o)=>o&&o.method==='POST'?Promise.resolve({json:async()=>({ok:false,message:${JSON.stringify(note)}})}):f(u,o)}</script>`;
const fix = h => h
  .replace(/((?:href|src|action|srcset|data-[a-z-]+)=")\/(?!\/)/g, `$1${base}/`)
  .replace(/url\(\/(?!\/)/g, `url(${base}/`)
  .replace(/<link rel="alternate" type="application\/rss\+xml"[^>]*>/, "")
  .replace('<head>', '<head>' + head);

const seen = new Set(), queue = ['/'];
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue; seen.add(p);
  const r = await fetch(site + p);
  if (!r.ok || !(r.headers.get('content-type') || '').includes('text/html')) continue;
  const h = await r.text();
  for (const [, u] of h.matchAll(/<a[^>]*href="(\/(?!\/)[^"#?]*)/g)) if (!u.startsWith('/admin')) queue.push(u.replace(/&amp;/g, '&'));
  const file = join(out, p === '/' ? 'index.html' : p.replace(/^\//, '') + '/index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, fix(h));
}
const nf = await fetch(site + '/this-page-does-not-exist');
writeFileSync(join(out, '404.html'), fix(await nf.text()));

for (const d of ['img', 'fonts', 'js', 'css']) cpSync(join('public', d), join(out, d), { recursive: true });
rmSync(join(out, 'js/admin.js'), { force: true }); rmSync(join(out, 'css/admin.css'), { force: true });
const css = join(out, 'css/site.css');
writeFileSync(css, readFileSync(css, 'utf8').replace(/url\(\/(?!\/)/g, `url(${base}/`));
writeFileSync(join(out, '.nojekyll'), '');
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
console.log(seen.size, 'addresses checked, static copy in', out);
