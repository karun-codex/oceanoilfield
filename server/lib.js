import { marked } from 'marked';
import sanitize from 'sanitize-html';

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(String(s ?? ''));
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const out = v => v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join('') : esc(v);
/** Tagged template that escapes every interpolation unless it is already html`` or raw(). */
export const html = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? out(v[i]) : ''), ''));

export const md = src => raw(sanitize(marked.parse(String(src || '')), {
  allowedTags: ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img', 'hr', 'br', 'code'],
  allowedAttributes: { a: ['href', 'rel', 'target'], img: ['src', 'alt', 'loading'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  transformTags: {
    h1: 'h2',
    a: (t, a) => ({ tagName: 'a', attribs: /^https?:/.test(a.href || '') ? { ...a, rel: 'noopener', target: '_blank' } : a }),
    img: (t, a) => ({ tagName: 'img', attribs: { ...a, loading: 'lazy' } })
  }
}));

export const slugify = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) || 'untitled';
export const fmt = d => d ? new Date(d.length === 10 ? d + 'T00:00:00Z' : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Dubai' }) : '';
export const now = () => new Date().toISOString();
export const jsonld = o => raw(`<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`);
export const plain = s => sanitize(marked.parse(String(s || '')), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, ' ').trim();

/** Sliding-window limiter, in memory. One process is assumed; put a shared store here if you scale out. */
export function limiter(max, ms, message = 'Too many attempts. Please wait a few minutes and try again.') {
  const hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.at(-1) < t - ms) hits.delete(k); }, ms).unref();
  return (req, res, next) => {
    const t = Date.now(), list = (hits.get(req.ip) || []).filter(x => x > t - ms);
    if (list.length >= max) return res.status(429).format({ json: () => res.json({ ok: false, message }), default: () => res.type('text').send(message) });
    list.push(t); hits.set(req.ip, list); next();
  };
}
