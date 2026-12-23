// Single-file preview: every public page in one document, no server.
const P = JSON.parse(document.getElementById('pages').textContent), A = JSON.parse(document.getElementById('assets').textContent), U = {};
for (const [k, d] of Object.entries(A)) { const [h, b] = d.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); U[k] = URL.createObjectURL(new Blob([a], { type: h.slice(5).split(';')[0] })); }
const fix = h => h.replace(/\/img\/[\w.-]+/g, m => U[m] || m);
window.__preview = true;
window.fetch = async () => ({ json: async () => ({ ok: false, message: 'This is a design preview, so nothing was sent. The form works on the installed site.' }) });
document.querySelectorAll('header img').forEach(i => i.src = U[i.dataset.src]);
const { initPage, setMenu, setDd } = await import('./site.js');
let off; const main = document.getElementById('main'), stack = [];
function show(path, hash) {
  const p = P[path] || P['/404']; off?.(); main.innerHTML = fix(p.main); document.title = p.title;
  document.querySelectorAll('header a').forEach(a => { const h = a.getAttribute('href'); h !== '/' && (path === h || path.startsWith(h + '/')) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  setMenu(false); setDd(false); scrollTo(0, 0); off = initPage(); if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented) return; const h = a.getAttribute('href');
  if (h.startsWith('#')) { e.preventDefault(); document.getElementById(h.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (!h.startsWith('/')) return; e.preventDefault();
  const u = new URL(h, 'https://x.invalid'), key = P[u.pathname + u.search] ? u.pathname + u.search : u.pathname;
  const go = () => show(key, u.hash.slice(1)); document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? document.startViewTransition(go) : go();
});
show('/');
