import { Router, urlencoded } from 'express';
import path from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';
import { all, get, run, audit, setting, CV_DIR, DATA } from '../db.js';
import { login, logout, session, can, hashPass, checkPass } from '../auth.js';
import { DIVISIONS, division } from '../content.js';
import { html, raw, esc, now, slugify, fmt, limiter } from '../lib.js';
import { accept, imageUpload, saveImage } from '../uploads.js';
import { article, jobPage } from '../views/pages.js';

const r = Router();
const APP = ['new', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'], ENQ = ['new', 'replied', 'closed'], KINDS = ['News', 'Project', 'Insight', 'Event'], TYPES = ['Full-time', 'Contract', 'Rotational', 'Internship'];
const cap = s => s[0].toUpperCase() + s.slice(1);
const opt = (list, cur) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, cap(o)]; return html`<option value="${v}" ${raw(v === cur ? 'selected' : '')}>${l}</option>`; });
const t = (b, k, n = 200) => String(b?.[k] ?? '').trim().slice(0, n);
const dt = s => s ? new Date(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }) : '';
const badge = s => html`<span class="b b-${s}">${cap(s)}</span>`;

const shell = (req, title, body, action = '') => {
  const u = req.user, at = p => req.path.startsWith(p) ? 'aria-current="page"' : '';
  const c = u ? { a: get(`SELECT COUNT(*) n FROM applications WHERE status='new'`).n, e: get(`SELECT COUNT(*) n FROM enquiries WHERE status='new'`).n } : {};
  const nav = u ? [['/', 'Overview', null], ['/posts', 'News and blog', 'posts'], ['/jobs', 'Jobs', 'jobs'], ['/applications', 'Applications', 'applications', c.a], ['/enquiries', 'Enquiries', 'enquiries', c.e], ['/pages', 'Legal pages', 'pages'], ['/users', 'Users', 'users'], ['/settings', 'Settings', 'settings']].filter(x => !x[2] || can(u.role, x[2])) : [];
  return '<!doctype html>' + html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Ocean Oilfield admin</title><link rel="icon" href="/img/favicon.svg"><link rel="stylesheet" href="/css/admin.css"><script type="module" src="/js/admin.js"></script></head><body class="${u ? '' : 'out'}">
${u ? html`<aside><a href="/" class="logo"><img src="/img/lockup-light.svg" alt="Ocean Oilfield website" width="200"></a><nav aria-label="Admin">${nav.map(([p, l, , k]) => html`<a href="/admin${p === '/' ? '' : p}" ${raw(p === '/' ? (req.path === '/' ? 'aria-current="page"' : '') : at(p))}>${l}${k ? html`<b>${k}</b>` : ''}</a>`)}</nav><div class="me"><p>${u.name}<br><small>${u.email}</small></p><a href="/admin/password">Change password</a><form method="post" action="/admin/logout">${csrf(req)}<button>Sign out</button></form></div></aside>` : ''}
<main><header class="bar"><h1>${title}</h1>${action}</header>${req.query.saved ? raw('<p class="note" role="status">Saved.</p>') : ''}${body}</main></body></html>`;
};
const csrf = req => html`<input type="hidden" name="_csrf" value="${req.user.csrf}">`;
const errs = e => e?.length ? html`<div class="note bad" role="alert">${e.map(x => html`<p>${x}</p>`)}</div>` : '';
const inp = (l, n, v, o = {}) => html`<label class="${o.cls || ''}"><span>${l}</span><input name="${n}" value="${v}" type="${o.type || 'text'}" ${raw(o.attr || '')}>${o.help ? html`<small>${o.help}</small>` : ''}</label>`;
const area = (l, n, v, rows, help) => html`<label class="wide"><span>${l}</span><textarea name="${n}" rows="${rows}" ${raw(n === 'body' ? 'data-md' : '')}>${v}</textarea>${help ? html`<small>${help}</small>` : ''}</label>`;
const del = (req, url, what) => html`<form method="post" action="${url}" data-confirm="Delete ${what}? This cannot be undone.">${csrf(req)}<button class="ghost danger">Delete</button></form>`;
const MD = 'Formatting: ## Heading, **bold**, - list item, [link text](https://…)';

r.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

/* ---- sign in ---- */
const loginView = (req, msg) => shell(req, 'Sign in', html`${msg ? errs([msg]) : ''}<form method="post" class="card narrow">${inp('Email', 'email', '', { type: 'email', attr: 'required autocomplete="username" autofocus' })}${inp('Password', 'password', '', { type: 'password', attr: 'required autocomplete="current-password"' })}<button>Sign in</button></form>`);
r.get('/login', (req, res) => session(req) ? res.redirect('/admin') : res.send(loginView(req, get('SELECT 1 FROM users') ? '' : 'No administrator exists yet. Set ADMIN_EMAIL and ADMIN_PASSWORD and restart, or run: npm run admin:create')));
const site = (req, res, next) => { const s = req.get('sec-fetch-site'); s && s !== 'same-origin' ? res.status(403).send('Refused.') : next(); };
r.post('/login', site, limiter(8, 15 * 60e3), urlencoded({ extended: false }), (req, res) => {
  const u = login(res, req.body.email, req.body.password);
  if (!u) return res.status(401).send(loginView(req, 'That email and password do not match.'));
  audit(u.email, 'Signed in'); res.redirect(303, '/admin');
});

/* ---- everything below needs a session; every post needs its token ---- */
r.use((req, res, next) => { req.user = session(req); req.user ? next() : res.redirect(303, '/admin/login'); });
r.use((req, res, next) => /^multipart/.test(req.get('content-type') || '') ? accept(imageUpload)(req, res, next) : urlencoded({ extended: false, limit: '500kb' })(req, res, next));
r.use((req, res, next) => req.method === 'POST' && req.body?._csrf !== req.user.csrf ? res.status(403).send(shell(req, 'Session expired', html`<p>Go back, reload the page and try again.</p>`)) : next());
const need = area => (req, res, next) => can(req.user.role, area) ? next() : res.status(403).send(shell(req, 'No access', html`<p>Your account cannot open this section. Ask an administrator.</p>`));
for (const a of ['posts', 'jobs', 'applications', 'enquiries', 'pages', 'media', 'users', 'settings']) r.use('/' + a, need(a));

r.post('/logout', (req, res) => { logout(req, res); res.redirect(303, '/admin/login'); });

r.get('/', (req, res) => {
  const u = req.user, n = (s) => get(s).n;
  const tiles = [['applications', 'New applications', n(`SELECT COUNT(*) n FROM applications WHERE status='new'`)], ['enquiries', 'New enquiries', n(`SELECT COUNT(*) n FROM enquiries WHERE status='new'`)], ['jobs', 'Open jobs', n(`SELECT COUNT(*) n FROM jobs WHERE status='open'`)], ['posts', 'Published stories', n(`SELECT COUNT(*) n FROM posts WHERE status='published'`)]].filter(x => can(u.role, x[0]));
  res.send(shell(req, 'Overview', html`<div class="tiles">${tiles.map(([a, l, c]) => html`<a href="/admin/${a}"><b>${c}</b>${l}</a>`)}</div>
${can(u.role, 'applications') ? html`<h2>Latest applications</h2>${appTable(all('SELECT * FROM applications ORDER BY created_at DESC LIMIT 6'))}` : ''}
${u.role === 'admin' ? html`<h2>Recent activity</h2><ul class="audit">${all('SELECT * FROM audit ORDER BY id DESC LIMIT 12').map(a => html`<li><time>${dt(a.at)}</time> ${a.user} <span>${a.action}</span></li>`)}</ul>` : ''}`));
});

/* ---- posts ---- */
r.get('/posts', (req, res) => { const p = all('SELECT * FROM posts ORDER BY COALESCE(published_at,created_at) DESC'); res.send(shell(req, 'News and blog', p.length ? html`<table><thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Date</th></tr></thead><tbody>${p.map(x => html`<tr><td><a href="/admin/posts/${x.id}">${x.title}</a></td><td>${x.kind}</td><td>${x.status === 'published' && x.published_at > now() ? badge('scheduled') : badge(x.status)}</td><td>${fmt(x.published_at || x.created_at)}</td></tr>`)}</tbody></table>` : html`<p class="none">No stories yet.</p>`, html`<a class="button" href="/admin/posts/new">Write a story</a>`)); });
const local = s => s ? new Date(new Date(s).getTime() + 4 * 3600e3).toISOString().slice(0, 16) : '';
const postForm = (req, p, e) => shell(req, p.id ? 'Edit story' : 'New story', html`${errs(e)}<form method="post" enctype="multipart/form-data" class="card" action="/admin/posts/${p.id || 'new'}">${csrf(req)}
${inp('Title', 'title', p.title, { cls: 'wide', attr: 'required maxlength="160"' })}${area('Summary', 'excerpt', p.excerpt, 2, 'One or two sentences. Shown in lists, search results and link previews.')}${area('Story', 'body', p.body, 18, MD)}
<label><span>Type</span><select name="kind">${opt(KINDS, p.kind)}</select></label><label><span>Status</span><select name="status">${opt(['draft', 'published'], p.status)}</select></label>
${inp('Publish date and time (UAE)', 'published_at', local(p.published_at), { type: 'datetime-local', help: 'Leave empty to publish now. A future time schedules it.' })}${inp('Web address', 'slug', p.slug, { help: 'Leave empty to make one from the title.' })}
<label class="wide"><span>Cover image</span>${p.cover ? html`<img src="${p.cover}" alt="" width="240">` : ''}<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif"><small>JPG, PNG, WebP or AVIF, up to 8 MB. Landscape works best.</small></label>
${inp('Describe the image', 'cover_alt', p.cover_alt, { cls: 'wide', help: 'Read aloud to people who cannot see it.' })}${inp('Press source name', 'source_name', p.source_name)}${inp('Press source link', 'source_url', p.source_url, { type: 'url' })}
<div class="acts wide"><button>Save</button>${p.id ? html`<a class="ghost" href="/admin/posts/${p.id}/preview" target="_blank">Preview</a>` : ''}</div></form>${p.id ? del(req, `/admin/posts/${p.id}/delete`, 'this story') : ''}`);
r.get('/posts/new', (req, res) => res.send(postForm(req, { kind: 'News', status: 'draft' })));
r.get('/posts/:id', (req, res, next) => { const p = get('SELECT * FROM posts WHERE id=?', req.params.id); p ? res.send(postForm(req, p)) : next(); });
r.get('/posts/:id/preview', (req, res, next) => { const p = get('SELECT * FROM posts WHERE id=?', req.params.id); p ? res.send(article({ p, more: [], preview: true })) : next(); });
const unique = (table, slug, id) => { let s = slug, i = 2; while (get(`SELECT 1 FROM ${table} WHERE slug=? AND id<>?`, s, id || 0)) s = `${slug}-${i++}`; return s; };
r.post('/posts/:id', (req, res) => {
  const b = req.body, id = req.params.id === 'new' ? null : +req.params.id, old = id ? get('SELECT * FROM posts WHERE id=?', id) : null, e = [];
  if (id && !old) return res.status(404).send(shell(req, 'Not found', ''));
  const p = { ...old, title: t(b, 'title', 160), excerpt: t(b, 'excerpt', 400), body: t(b, 'body', 60000), kind: KINDS.includes(b.kind) ? b.kind : 'News', status: b.status === 'published' ? 'published' : 'draft', cover_alt: t(b, 'cover_alt', 240), source_name: t(b, 'source_name'), source_url: t(b, 'source_url', 400), slug: t(b, 'slug') };
  if (!p.title) e.push('Give the story a title.');
  if (p.source_url && !/^https?:\/\//.test(p.source_url)) e.push('The press source link must start with https://');
  if (p.status === 'published' && !p.body) e.push('Write the story before publishing it.');
  const when = t(b, 'published_at'); p.published_at = when ? new Date(when + ':00+04:00').toISOString() : p.status === 'published' ? old?.published_at || now() : null;
  if (req.uploadError) e.push(req.uploadError); else if (req.file) { const f = saveImage(req.file); f ? p.cover = f : e.push('That is not a JPG, PNG, WebP or AVIF image.'); }
  if (e.length) return res.status(422).send(postForm(req, p, e));
  p.slug = unique('posts', slugify(p.slug || p.title), id);
  const v = [p.slug, p.title, p.kind, p.excerpt, p.body, p.cover ?? null, p.cover_alt, p.source_name, p.source_url, p.status, p.published_at, now()];
  const nid = id ? (run('UPDATE posts SET slug=?,title=?,kind=?,excerpt=?,body=?,cover=?,cover_alt=?,source_name=?,source_url=?,status=?,published_at=?,updated_at=? WHERE id=?', ...v, id), id) : run('INSERT INTO posts(slug,title,kind,excerpt,body,cover,cover_alt,source_name,source_url,status,published_at,updated_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)', ...v, now()).lastInsertRowid;
  audit(req.user.email, `${id ? 'Edited' : 'Created'} story “${p.title}” (${p.status})`); res.redirect(303, `/admin/posts/${nid}?saved=1`);
});
r.post('/posts/:id/delete', (req, res) => { const p = get('SELECT title FROM posts WHERE id=?', req.params.id); run('DELETE FROM posts WHERE id=?', req.params.id); audit(req.user.email, `Deleted story “${p?.title}”`); res.redirect(303, '/admin/posts'); });

/* ---- jobs ---- */
const DIV = [...DIVISIONS.map(d => [d.key, d.name]), ['corporate', 'Corporate']];
r.get('/jobs', (req, res) => { const j = all('SELECT j.*,(SELECT COUNT(*) FROM applications a WHERE a.job_id=j.id) n FROM jobs j ORDER BY updated_at DESC'); res.send(shell(req, 'Jobs', html`<table><thead><tr><th>Role</th><th>Division</th><th>Status</th><th>Closes</th><th>Applications</th></tr></thead><tbody>${j.map(x => html`<tr><td><a href="/admin/jobs/${x.id}">${x.title}</a><br><small>${x.location}</small></td><td>${division(x.division)?.name || 'Corporate'}</td><td>${badge(x.status)}</td><td>${fmt(x.closes_at) || 'No date'}</td><td><a href="/admin/applications?job=${x.id}">${x.n}</a></td></tr>`)}</tbody></table>`, html`<a class="button" href="/admin/jobs/new">Add a job</a>`)); });
const jobForm = (req, j, e) => shell(req, j.id ? 'Edit job' : 'New job', html`${errs(e)}<form method="post" class="card" action="/admin/jobs/${j.id || 'new'}">${csrf(req)}
${inp('Job title', 'title', j.title, { cls: 'wide', attr: 'required maxlength="140"' })}<label><span>Division</span><select name="division">${opt(DIV, j.division)}</select></label>${inp('Location', 'location', j.location, { attr: 'required' })}<label><span>Contract</span><select name="type">${opt(TYPES, j.type)}</select></label><label><span>Status</span><select name="status">${opt(['draft', 'open', 'closed'], j.status)}</select></label>
${inp('Closing date', 'closes_at', j.closes_at, { type: 'date', help: 'The job leaves the website after this day. Optional.' })}${inp('Web address', 'slug', j.slug, { help: 'Leave empty to make one from the title.' })}${area('Summary', 'summary', j.summary, 2)}${area('Description', 'body', j.body, 16, MD)}
<div class="acts wide"><button>Save</button>${j.id ? html`<a class="ghost" href="/admin/jobs/${j.id}/preview" target="_blank">Preview</a>` : ''}</div></form>${j.id ? del(req, `/admin/jobs/${j.id}/delete`, 'this job. Its applications are kept') : ''}`);
r.get('/jobs/new', (req, res) => res.send(jobForm(req, { status: 'draft', type: 'Full-time', division: 'services', body: '## What you will do\n\n- \n\n## What you bring\n\n- \n\n## What we offer\n\n- ' })));
r.get('/jobs/:id', (req, res, next) => { const j = get('SELECT * FROM jobs WHERE id=?', req.params.id); j ? res.send(jobForm(req, j)) : next(); });
r.get('/jobs/:id/preview', (req, res, next) => { const job = get('SELECT * FROM jobs WHERE id=?', req.params.id); job ? res.send(jobPage({ job, preview: true })) : next(); });
r.post('/jobs/:id', (req, res) => {
  const b = req.body, id = req.params.id === 'new' ? null : +req.params.id, old = id ? get('SELECT * FROM jobs WHERE id=?', id) : null, e = [];
  if (id && !old) return res.status(404).send(shell(req, 'Not found', ''));
  const j = { ...old, title: t(b, 'title', 140), division: DIV.some(d => d[0] === b.division) ? b.division : 'corporate', location: t(b, 'location'), type: TYPES.includes(b.type) ? b.type : 'Full-time', status: ['open', 'closed'].includes(b.status) ? b.status : 'draft', closes_at: /^\d{4}-\d\d-\d\d$/.test(b.closes_at) ? b.closes_at : null, summary: t(b, 'summary', 400), body: t(b, 'body', 30000), slug: t(b, 'slug') };
  if (!j.title) e.push('Give the job a title.'); if (!j.location) e.push('Add a location.');
  if (e.length) return res.status(422).send(jobForm(req, j, e));
  j.slug = unique('jobs', slugify(j.slug || j.title), id); if (['apply', 'received'].includes(j.slug)) j.slug += '-role';
  j.opened_at = j.status === 'open' ? old?.status === 'open' && old.opened_at || now() : old?.opened_at ?? null;
  const v = [j.slug, j.title, j.division, j.location, j.type, j.summary, j.body, j.status, j.closes_at, j.opened_at, now()];
  const nid = id ? (run('UPDATE jobs SET slug=?,title=?,division=?,location=?,type=?,summary=?,body=?,status=?,closes_at=?,opened_at=?,updated_at=? WHERE id=?', ...v, id), id) : run('INSERT INTO jobs(slug,title,division,location,type,summary,body,status,closes_at,opened_at,updated_at,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)', ...v, now()).lastInsertRowid;
  audit(req.user.email, `${id ? 'Edited' : 'Created'} job “${j.title}” (${j.status})`); res.redirect(303, `/admin/jobs/${nid}?saved=1`);
});
r.post('/jobs/:id/delete', (req, res) => { const j = get('SELECT title FROM jobs WHERE id=?', req.params.id); run('DELETE FROM jobs WHERE id=?', req.params.id); audit(req.user.email, `Deleted job “${j?.title}”`); res.redirect(303, '/admin/jobs'); });

/* ---- applications ---- */
const appTable = a => a.length ? html`<table><thead><tr><th>Name</th><th>Role</th><th>Stage</th><th>Received</th></tr></thead><tbody>${a.map(x => html`<tr><td><a href="/admin/applications/${x.id}">${x.name}</a><br><small>${x.experience}</small></td><td>${x.job_title}</td><td>${badge(x.status)}</td><td>${dt(x.created_at)}</td></tr>`)}</tbody></table>` : html`<p class="none">No applications here yet.</p>`;
const appQuery = q => { const w = [], a = []; if (APP.includes(q.stage)) { w.push('status=?'); a.push(q.stage); } if (/^\d+$/.test(q.job || '')) { w.push('job_id=?'); a.push(+q.job); } if (q.q) { w.push('(name LIKE ? OR email LIKE ? OR experience LIKE ?)'); const l = `%${String(q.q).slice(0, 80)}%`; a.push(l, l, l); } return all(`SELECT * FROM applications ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 1000`, ...a); };
r.get('/applications', (req, res) => { const q = req.query; res.send(shell(req, 'Applications', html`<form class="find"><input name="q" value="${q.q}" placeholder="Name, email or trade" aria-label="Search"><select name="stage" aria-label="Stage"><option value="">Every stage</option>${opt(APP, q.stage)}</select><select name="job" aria-label="Job"><option value="">Every job</option>${opt(all('SELECT id,title FROM jobs ORDER BY title').map(j => [String(j.id), j.title]), q.job)}</select><button>Filter</button></form>${appTable(appQuery(q))}`, html`<a class="button ghost" href="/admin/applications.csv?${new URLSearchParams(Object.entries(q).filter(([, v]) => typeof v === 'string'))}">Download CSV</a>`)); });
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // stops spreadsheet formula injection
r.get('/applications.csv', need('applications'), (req, res) => { const c = ['created_at', 'job_title', 'division', 'name', 'email', 'phone', 'location', 'experience', 'status', 'message', 'notes']; audit(req.user.email, 'Downloaded applications CSV'); res.attachment(`applications-${now().slice(0, 10)}.csv`).type('text/csv').send('\ufeff' + [c.join(','), ...appQuery(req.query).map(a => c.map(k => cell(a[k])).join(','))].join('\r\n')); });
r.get('/applications/:id', (req, res, next) => { const a = get('SELECT * FROM applications WHERE id=?', req.params.id); if (!a) return next(); res.send(shell(req, a.name, html`<div class="split"><div class="card"><dl><dt>Role</dt><dd>${a.job_title}</dd><dt>Division</dt><dd>${division(a.division)?.name || 'Any'}</dd><dt>Email</dt><dd><a href="mailto:${a.email}">${a.email}</a></dd><dt>Phone</dt><dd><a href="tel:${a.phone.replace(/[^\d+]/g, '')}">${a.phone}</a></dd><dt>Location</dt><dd>${a.location || 'Not given'}</dd><dt>Experience</dt><dd>${a.experience || 'Not given'}</dd><dt>Received</dt><dd>${dt(a.created_at)}</dd></dl>${a.message ? html`<h2>Message</h2><p class="pre">${a.message}</p>` : ''}${a.cv_file ? html`<a class="button" href="/admin/applications/${a.id}/cv">Download CV</a><small>${a.cv_name}</small>` : ''}</div>
<form class="card" method="post" action="/admin/applications/${a.id}">${csrf(req)}<label class="wide"><span>Stage</span><select name="status">${opt(APP, a.status)}</select></label>${area('Private notes', 'notes', a.notes, 8)}<button>Save</button></form></div>${del(req, `/admin/applications/${a.id}/delete`, 'this application and its CV')}`)); });
r.get('/applications/:id/cv', (req, res, next) => { const a = get('SELECT * FROM applications WHERE id=?', req.params.id), f = a?.cv_file && path.join(CV_DIR, path.basename(a.cv_file)); if (!f || !existsSync(f)) return next(); audit(req.user.email, `Downloaded CV of ${a.name}`); res.set('X-Content-Type-Options', 'nosniff').download(f, `CV ${a.name.replace(/[^\p{L}\p{N} .-]/gu, '')}${path.extname(f)}`); });
r.post('/applications/:id', (req, res) => { run('UPDATE applications SET status=?,notes=? WHERE id=?', APP.includes(req.body.status) ? req.body.status : 'new', t(req.body, 'notes', 5000), req.params.id); audit(req.user.email, `Updated application ${req.params.id} (${req.body.status})`); res.redirect(303, `/admin/applications/${+req.params.id}?saved=1`); });
r.post('/applications/:id/delete', (req, res) => { dropApplication(+req.params.id); audit(req.user.email, `Deleted application ${req.params.id}`); res.redirect(303, '/admin/applications'); });
export function dropApplication(id) { const a = get('SELECT cv_file FROM applications WHERE id=?', id); if (a?.cv_file) { const f = path.join(CV_DIR, path.basename(a.cv_file)); if (existsSync(f)) unlinkSync(f); } run('DELETE FROM applications WHERE id=?', id); }

/* ---- enquiries ---- */
r.get('/enquiries', (req, res) => { const l = all('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 1000'); res.send(shell(req, 'Enquiries', l.length ? html`<table><thead><tr><th>From</th><th>Division</th><th>Status</th><th>Received</th></tr></thead><tbody>${l.map(x => html`<tr><td><a href="/admin/enquiries/${x.id}">${x.name}</a><br><small>${x.company}</small></td><td>${division(x.division)?.name || 'Not sure'}</td><td>${badge(x.status)}</td><td>${dt(x.created_at)}</td></tr>`)}</tbody></table>` : html`<p class="none">No enquiries yet.</p>`)); });
r.get('/enquiries/:id', (req, res, next) => { const x = get('SELECT * FROM enquiries WHERE id=?', req.params.id); if (!x) return next(); res.send(shell(req, x.name, html`<div class="split"><div class="card"><dl><dt>Company</dt><dd>${x.company || 'Not given'}</dd><dt>Email</dt><dd><a href="mailto:${x.email}">${x.email}</a></dd><dt>Phone</dt><dd>${x.phone || 'Not given'}</dd><dt>Division</dt><dd>${division(x.division)?.name || 'Not sure'}</dd><dt>Received</dt><dd>${dt(x.created_at)}</dd></dl><h2>Message</h2><p class="pre">${x.message}</p></div><form class="card" method="post" action="/admin/enquiries/${x.id}">${csrf(req)}<label class="wide"><span>Status</span><select name="status">${opt(ENQ, x.status)}</select></label>${area('Private notes', 'notes', x.notes, 6)}<button>Save</button></form></div>${del(req, `/admin/enquiries/${x.id}/delete`, 'this enquiry')}`)); });
r.post('/enquiries/:id', (req, res) => { run('UPDATE enquiries SET status=?,notes=? WHERE id=?', ENQ.includes(req.body.status) ? req.body.status : 'new', t(req.body, 'notes', 5000), req.params.id); res.redirect(303, `/admin/enquiries/${+req.params.id}?saved=1`); });
r.post('/enquiries/:id/delete', (req, res) => { run('DELETE FROM enquiries WHERE id=?', req.params.id); audit(req.user.email, `Deleted enquiry ${req.params.id}`); res.redirect(303, '/admin/enquiries'); });

/* ---- legal pages ---- */
r.get('/pages', (req, res) => res.send(shell(req, 'Legal pages', html`<table><tbody>${all('SELECT * FROM pages').map(p => html`<tr><td><a href="/admin/pages/${p.slug}">${p.title}</a></td><td>Updated ${dt(p.updated_at)}</td></tr>`)}</tbody></table>`)));
r.get('/pages/:slug', (req, res, next) => { const p = get('SELECT * FROM pages WHERE slug=?', req.params.slug); p ? res.send(shell(req, p.title, html`<form method="post" class="card">${csrf(req)}${inp('Title', 'title', p.title, { cls: 'wide' })}${area('Text', 'body', p.body, 28, MD + '. Saving changes the “last updated” date on the page.')}<button>Save and publish</button></form>`)) : next(); });
r.post('/pages/:slug', (req, res) => { run('UPDATE pages SET title=?,body=?,updated_at=? WHERE slug=?', t(req.body, 'title') || 'Untitled', t(req.body, 'body', 100000), now(), req.params.slug); audit(req.user.email, `Edited page ${req.params.slug}`); res.redirect(303, `/admin/pages/${encodeURIComponent(req.params.slug)}?saved=1`); });

/* ---- users and settings ---- */
const usersView = (req, e) => shell(req, 'Users', html`${errs(e)}<table><thead><tr><th>Name</th><th>Email</th><th>Can manage</th><th></th></tr></thead><tbody>${all('SELECT * FROM users ORDER BY name').map(u => html`<tr><td>${u.name}</td><td>${u.email}</td><td>${{ admin: 'Everything', editor: 'News and legal pages', hr: 'Jobs and applications' }[u.role]}</td><td>${u.id === req.user.id ? 'You' : del(req, `/admin/users/${u.id}/delete`, u.name + '’s account')}</td></tr>`)}</tbody></table><h2>Add a user</h2><form method="post" class="card">${csrf(req)}${inp('Name', 'name', '', { attr: 'required' })}${inp('Email', 'email', '', { type: 'email', attr: 'required' })}<label><span>Role</span><select name="role">${opt([['hr', 'HR: jobs and applications'], ['editor', 'Editor: news and legal pages'], ['admin', 'Administrator: everything']], 'hr')}</select></label>${inp('Temporary password', 'password', '', { type: 'password', attr: 'required minlength="12" autocomplete="new-password"', help: 'At least 12 characters.' })}<button>Add user</button></form>`);
r.get('/users', (req, res) => res.send(usersView(req)));
r.post('/users', (req, res) => { const b = req.body, e = []; if (!t(b, 'name')) e.push('Add a name.'); if (!/^\S+@\S+\.\S+$/.test(t(b, 'email'))) e.push('Enter a valid email address.'); if (String(b.password || '').length < 12) e.push('The password needs at least 12 characters.'); if (get('SELECT 1 FROM users WHERE email=?', t(b, 'email'))) e.push('That email already has an account.'); if (e.length) return res.status(422).send(usersView(req, e)); run('INSERT INTO users(email,name,role,pass,created_at) VALUES(?,?,?,?,?)', t(b, 'email'), t(b, 'name'), ['admin', 'editor', 'hr'].includes(b.role) ? b.role : 'hr', hashPass(b.password), now()); audit(req.user.email, `Added user ${t(b, 'email')} (${b.role})`); res.redirect(303, '/admin/users?saved=1'); });
r.post('/users/:id/delete', (req, res) => { if (+req.params.id !== req.user.id) { const u = get('SELECT email FROM users WHERE id=?', req.params.id); run('DELETE FROM users WHERE id=?', req.params.id); audit(req.user.email, `Removed user ${u?.email}`); } res.redirect(303, '/admin/users'); });
const SET = [['enquiry_email', 'Send enquiries to', 'email'], ['jobs_email', 'Send applications to', 'email'], ['linkedin', 'LinkedIn link', 'url'], ['youtube', 'YouTube link', 'url']];
r.get('/settings', (req, res) => res.send(shell(req, 'Settings', html`<form method="post" class="card">${csrf(req)}${SET.map(([k, l, y]) => inp(l, k, setting(k), { type: y, cls: 'wide' }))}<button>Save</button></form>${process.env.SMTP_HOST ? '' : raw('<p class="note">Email is not connected. Submissions are saved here, but nobody is emailed until SMTP_HOST is set on the server.</p>')}`)));
r.post('/settings', (req, res) => { for (const [k, , y] of SET) { const v = t(req.body, k, 300); if (y === 'url' && v && !/^https:\/\//.test(v)) continue; run('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', k, v); } audit(req.user.email, 'Changed settings'); res.redirect(303, '/admin/settings?saved=1'); });
const passView = (req, e) => shell(req, 'Change password', html`${errs(e)}<form method="post" class="card narrow">${csrf(req)}${inp('Current password', 'old', '', { type: 'password', attr: 'required autocomplete="current-password"' })}${inp('New password', 'password', '', { type: 'password', attr: 'required minlength="12" autocomplete="new-password"', help: 'At least 12 characters.' })}<button>Change password</button></form>`);
r.get('/password', (req, res) => res.send(passView(req)));
r.post('/password', (req, res) => { const u = get('SELECT * FROM users WHERE id=?', req.user.id), e = []; if (!checkPass(String(req.body.old || ''), u.pass)) e.push('The current password is not right.'); if (String(req.body.password || '').length < 12) e.push('The new password needs at least 12 characters.'); if (e.length) return res.status(422).send(passView(req, e)); run('UPDATE users SET pass=? WHERE id=?', hashPass(req.body.password), u.id); run('DELETE FROM sessions WHERE user_id=?', u.id); audit(u.email, 'Changed password'); res.redirect(303, '/admin/login'); });

r.use((req, res) => res.status(404).send(shell(req, 'Not found', html`<p>That item no longer exists.</p>`)));
export default r;
