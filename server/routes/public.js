import { Router, urlencoded } from 'express';
import * as V from '../views/pages.js';
import { abs } from '../views/layout.js';
import { DIVISIONS, division } from '../content.js';
import { get, run, livePosts, livePost, openJobs, openJob } from '../db.js';
import { esc, now, limiter } from '../lib.js';
import { accept, cvUpload, saveCv } from '../uploads.js';
import { notify } from '../mail.js';

const r = Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const t = (b, k, n = 160) => String(b?.[k] ?? '').trim().slice(0, n);
const isJson = req => req.get('accept')?.includes('application/json');

// Public forms carry no session, so an origin check plus honeypot and rate limit is the right-sized guard.
const sameOrigin = (req, res, next) => {
  const s = req.get('sec-fetch-site'), o = req.get('origin');
  if ((s && s !== 'same-origin') || (o && o !== 'null' && new URL(o).host !== req.get('host'))) return res.status(403).send('Cross-site form post refused.');
  next();
};
const formLimit = limiter(+process.env.FORM_LIMIT || 8, 15 * 60e3);
const reply = (req, res, { errors, view, ok }) => {
  if (errors) return isJson(req) ? res.status(422).json({ ok: false, errors }) : res.status(422).send(view(errors));
  if (isJson(req)) return res.json({ ok: true, title: ok.title, text: ok.text });
  res.redirect(303, ok.to);
};

r.get('/', (q, s) => s.send(V.home({ posts: livePosts(), jobs: openJobs() })));
DIVISIONS.forEach(d => r.get('/' + d.key, (q, s) => s.send(V.divisionPage(d))));
for (const k of ['about', 'qhse', 'sustainability', 'clients']) r.get('/' + k, (q, s) => s.send(V[k]()));
for (const k of ['privacy-policy', 'terms-and-conditions']) r.get('/' + k, (q, s) => s.send(V.legal(get('SELECT * FROM pages WHERE slug=?', k))));

r.get('/news-and-events', (q, s) => {
  const every = livePosts(), kinds = [...new Set(every.map(p => p.kind))], kind = kinds.includes(q.query.type) ? q.query.type : '';
  s.send(V.news({ posts: kind ? every.filter(p => p.kind === kind) : every, kind, kinds }));
});
r.get('/news-and-events/:slug', (q, s, next) => { const p = livePost(q.params.slug); if (!p) return next(); s.send(V.article({ p, more: livePosts().filter(x => x.id !== p.id).slice(0, 3) })); });

r.get('/careers', (q, s) => s.send(V.careers({ jobs: openJobs() })));
r.get('/careers/received', (q, s) => s.send(V.thanks({ title: 'Application received', text: 'Thank you. If your experience fits, the recruitment team will contact you by email or phone.', path: '/careers' })));
r.get('/careers/:slug', (q, s, next) => { const job = openJob(q.params.slug); job ? s.send(V.jobPage({ job })) : next(); });

function apply(req, res, next) {
  const job = req.params.slug ? openJob(req.params.slug) : null;
  if (req.params.slug && !job) return next();
  const b = req.body || {}, v = { name: t(b, 'name'), email: t(b, 'email'), phone: t(b, 'phone', 40), location: t(b, 'location'), experience: t(b, 'experience', 120), message: t(b, 'message', 4000), division: job?.division || (division(b.division)?.key ?? '') }, e = {};
  const ok = { title: 'Application received', text: 'Thank you. If your experience fits, the recruitment team will contact you.', to: '/careers/received' };
  if (b.website) return reply(req, res, { ok }); // honeypot
  if (!v.name) e.name = 'Enter your full name.';
  if (!EMAIL.test(v.email)) e.email = 'Enter an email address like name@example.com.';
  if (!/\d{6,}/.test(v.phone.replace(/\D/g, ''))) e.phone = 'Enter a phone number we can reach you on.';
  if (!b.consent) e.consent = 'We need your permission to store your details.';
  if (req.uploadError) e.cv = req.uploadError + ' Use a PDF or Word file under 6 MB.'; else if (!req.file) e.cv = 'Attach your CV.';
  let cv = null;
  if (!Object.keys(e).length && !(cv = saveCv(req.file))) e.cv = 'That is not a PDF or Word file. Save your CV as a PDF and try again.';
  if (Object.keys(e).length) return reply(req, res, { errors: e, view: er => job ? V.jobPage({ job, v, e: er }) : V.careers({ jobs: openJobs(), v, e: er }) });
  run('INSERT INTO applications(job_id,job_title,division,name,email,phone,location,experience,message,cv_file,cv_name,consent_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', job?.id ?? null, job?.title ?? 'Open application', v.division, v.name, v.email, v.phone, v.location, v.experience, v.message, cv, req.file.originalname.slice(0, 160), now(), now());
  notify('jobs_email', `Application: ${job?.title ?? 'Open application'}, ${v.name}`, `${v.name}\n${v.email}\n${v.phone}\n\n${v.message}\n\nOpen the CV: ${abs('/admin/applications')}`, v.email);
  reply(req, res, { ok });
}
r.post(['/careers/apply', '/careers/:slug/apply'], sameOrigin, formLimit, accept(cvUpload), (q, s, n) => { if (q.path === '/careers/apply') q.params = {}; apply(q, s, n); });

r.get('/contact', (q, s) => s.send(V.contact({ v: { division: division(q.query.division)?.key || '' } })));
r.get('/contact/received', (q, s) => s.send(V.thanks({ title: 'Enquiry received', text: 'Thank you. The right division will reply to you by email.', path: '/contact' })));
r.post('/contact', sameOrigin, formLimit, urlencoded({ extended: false, limit: '50kb' }), (req, res) => {
  const b = req.body || {}, v = { name: t(b, 'name'), company: t(b, 'company'), email: t(b, 'email'), phone: t(b, 'phone', 40), division: division(b.division)?.key || '', message: t(b, 'message', 4000) }, e = {};
  const ok = { title: 'Enquiry received', text: 'Thank you. The right division will reply to you by email.', to: '/contact/received' };
  if (b.website) return reply(req, res, { ok });
  if (!v.name) e.name = 'Enter your name.';
  if (!EMAIL.test(v.email)) e.email = 'Enter an email address like name@example.com.';
  if (v.message.length < 10) e.message = 'Tell us a little about the work, so we can route it.';
  if (Object.keys(e).length) return reply(req, res, { errors: e, view: er => V.contact({ v, e: er }) });
  run('INSERT INTO enquiries(name,company,email,phone,division,message,created_at) VALUES(?,?,?,?,?,?,?)', v.name, v.company, v.email, v.phone, v.division, v.message, now());
  notify('enquiry_email', `Enquiry: ${division(v.division)?.name ?? 'General'}, ${v.name}`, `${v.name}, ${v.company}\n${v.email} ${v.phone}\n\n${v.message}`, v.email);
  reply(req, res, { ok });
});

r.get('/sitemap.xml', (q, s) => {
  const u = ['/', ...DIVISIONS.map(d => '/' + d.key), '/about', '/qhse', '/sustainability', '/clients', '/careers', '/news-and-events', '/contact', '/privacy-policy', '/terms-and-conditions'].map(p => [p]);
  livePosts().forEach(p => u.push(['/news-and-events/' + p.slug, p.updated_at])); openJobs().forEach(j => u.push(['/careers/' + j.slug, j.updated_at]));
  s.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u.map(([p, m]) => `<url><loc>${esc(abs(p))}</loc>${m ? `<lastmod>${m.slice(0, 10)}</lastmod>` : ''}</url>`).join('')}</urlset>`);
});
r.get('/robots.txt', (q, s) => s.type('text').send(`User-agent: *\nDisallow: /admin\nSitemap: ${abs('/sitemap.xml')}\n`));
r.get('/feed.xml', (q, s) => s.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Ocean Oilfield news</title><link>${abs('/news-and-events')}</link><description>News and projects</description>${livePosts().slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${esc(abs('/news-and-events/' + p.slug))}</link><guid>${esc(abs('/news-and-events/' + p.slug))}</guid><pubDate>${new Date(p.published_at).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join('')}</channel></rss>`));
r.get('/news', (q, s) => s.redirect(301, '/news-and-events'));
export default r;
