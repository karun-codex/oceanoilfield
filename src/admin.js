document.querySelectorAll('form[data-confirm]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
// Small formatting bar for the story and job editors.
document.querySelectorAll('textarea[data-md]').forEach(t => {
  const bar = document.createElement('div'); bar.className = 'mdbar';
  const wrap = (a, b = a) => { const [s, e] = [t.selectionStart, t.selectionEnd]; t.setRangeText(a + (t.value.slice(s, e) || 'text') + b, s, e, 'select'); t.focus(); dirty = true; };
  const line = p => { const s = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1; t.setRangeText(p, s, s, 'end'); t.focus(); dirty = true; };
  [['Heading', () => line('## ')], ['Bold', () => wrap('**')], ['List', () => line('- ')], ['Link', () => wrap('[', '](https://)')]].forEach(([l, fn]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.className = 'ghost'; b.onclick = fn; bar.append(b); });
  t.before(bar);
});
let dirty = false;
document.querySelectorAll('form.card').forEach(f => { f.addEventListener('input', () => dirty = true); f.addEventListener('submit', () => dirty = false); });
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
