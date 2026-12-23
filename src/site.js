const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* menu */
const burger = $('.burger'), menu = $('#menu'), dd = $('.dd');
export const setMenu = o => { burger.setAttribute('aria-expanded', o); menu.classList.toggle('open', o); document.documentElement.style.overflow = o ? 'hidden' : ''; $('.burger-t').textContent = o ? 'Close' : 'Menu'; };
export const setDd = o => dd.setAttribute('aria-expanded', o);
burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
dd?.addEventListener('click', () => setDd(dd.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (dd?.getAttribute('aria-expanded') === 'true') { setDd(false); dd.focus(); } if (menu?.classList.contains('open')) { setMenu(false); burger.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.menu-div')) setDd(false); });
$('.menu-div')?.addEventListener('focusout', e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setDd(false); });
matchMedia('(min-width:1021px)').addEventListener('change', () => setMenu(false));

/** Everything that belongs to one page. Returns a clean-up function. */
export function initPage() {
let unmount, dead = false;
/* the voyage: only when the device can show it and the visitor wants motion */
const v = $('[data-voyage]');
if (v) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = () => { try { return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !/voyage=force/.test(location.search) }); } catch { return false; } };
  const saver = navigator.connection?.saveData;
  if (!calm.matches && !saver && gl()) {
    v.classList.add('live');
    const go = () => import('./voyage.js').then(m => m.mount(v)).then(u => { if (dead) return u(); unmount = u; v.dataset.ready = '1'; }).catch(e => { console.error(e); v.classList.remove('live'); });
    'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : setTimeout(go, 60);
    calm.addEventListener('change', () => { if (calm.matches) { unmount?.(); v.classList.remove('live'); } });
  }
}

/* job filter */
$$('[data-filter]').forEach(f => f.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('button', f).forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-division]').forEach(li => li.hidden = !!b.dataset.v && li.dataset.division !== b.dataset.v);
}));

/* forms: same endpoint, inline errors, works without this script too */
$$('form[data-ajax]').forEach(f => {
  const fail = errs => {
    $$('.f', f).forEach(x => x.classList.remove('bad')); $$('.err', f).forEach(x => { x.hidden = true; x.textContent = ''; });
    $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid'));
    let first;
    for (const [k, m] of Object.entries(errs)) { const s = $('#e-' + k, f), i = f.elements[k]; if (!s) continue; s.textContent = m; s.hidden = false; s.closest('.f')?.classList.add('bad'); i?.setAttribute?.('aria-invalid', 'true'); first ||= i; }
    first?.focus?.();
  };
  const say = (t) => { const m = $('.form-msg', f); m.textContent = t; m.hidden = !t; m.classList.toggle('bad', !!t); };
  f.addEventListener('submit', async e => {
    e.preventDefault(); say(''); const b = $('button:not([type=button])', f), label = b.textContent; b.disabled = true; b.textContent = 'Sending';
    try {
      const multi = f.enctype === 'multipart/form-data', data = new FormData(f);
      const r = await fetch(f.action, { method: 'POST', headers: { accept: 'application/json' }, body: multi ? data : new URLSearchParams(data) }), j = await r.json();
      if (j.ok) { const d = document.createElement('div'); d.className = 'done'; d.tabIndex = -1; const h = document.createElement('h2'), p = document.createElement('p'); h.className = 'h2'; h.textContent = j.title; p.textContent = j.text; d.append(h, p); f.replaceWith(d); d.focus(); return; }
      j.errors ? fail(j.errors) : say(j.message || 'That did not send. Please try again.');
    } catch { say('That did not send. Check your connection and try again. Nothing you typed is lost.'); }
    b.disabled = false; b.textContent = label;
  });
});
return () => { dead = true; unmount?.(); };
}
if (!window.__preview) initPage();
