import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'ooo-'));
Object.assign(process.env, { DATA_DIR: dir, ADMIN_EMAIL: 'admin@test.local', ADMIN_PASSWORD: 'correct-horse-battery', FORM_LIMIT: '20', SITE_URL: 'http://localhost' });
const app = (await import('../server/app.js')).default;
let srv, base, cookie, csrf;
const H = (o = {}) => ({ 'sec-fetch-site': 'same-origin', ...o });
const go = (p, o = {}) => fetch(base + p, { redirect: 'manual', ...o, headers: H({ ...(cookie && o.auth !== false ? { cookie } : {}), ...o.headers }) });
const form = o => new URLSearchParams(o);
const signIn = async (email, password) => { const r = await go('/admin/login', { method: 'POST', body: form({ email, password }), auth: false }); const c = r.headers.get('set-cookie')?.split(';')[0]; return { r, c }; };
const token = async c => (await (await go('/admin/password', { auth: false, headers: { cookie: c } })).text()).match(/_csrf" value="(\w+)"/)[1];
const PDF = new Blob(['%PDF-1.4 test cv'], { type: 'application/pdf' });
const app_ = (over = {}, file = PDF, name = 'cv.pdf') => { const f = new FormData(); Object.entries({ name: 'A. Welder', email: 'a@example.com', phone: '+971501234567', experience: '=HYPERLINK("x")', consent: '1', ...over }).forEach(([k, v]) => v !== null && f.set(k, v)); if (file) f.set('cv', file, name); return f; };

before(async () => { srv = app.listen(0); await new Promise(r => srv.once('listening', r)); base = `http://localhost:${srv.address().port}`; });
after(() => { srv.close(); rmSync(dir, { recursive: true, force: true }); });

test('every old address still answers', async () => {
  for (const p of ['/', '/services', '/engineering', '/supplies', '/marine', '/about', '/sustainability', '/qhse', '/clients', '/careers', '/news-and-events', '/contact', '/privacy-policy', '/terms-and-conditions', '/drilling', '/sitemap.xml', '/feed.xml', '/robots.txt']) assert.equal((await go(p)).status, 200, p);
  assert.equal((await go('/nope')).status, 404);
});
test('no internal link is broken', async () => {
  const seen = new Set(['/']), q = ['/'];
  while (q.length) { const p = q.pop(), r = await go(p); assert.ok(r.status < 400, `${p} gave ${r.status}`); if (!(r.headers.get('content-type') || '').includes('html')) continue; for (const [, u] of (await r.text()).matchAll(/(?:href|src)="(\/[^"#?]*)/g)) if (!seen.has(u)) { seen.add(u); q.push(u); } }
  assert.ok(seen.size > 30);
});
test('admin is closed without a session, and a wrong password fails', async () => {
  for (const p of ['/admin', '/admin/applications', '/admin/applications.csv', '/admin/applications/1/cv', '/admin/users']) { const r = await go(p); assert.equal(r.status, 303, p); }
  assert.equal((await signIn('admin@test.local', 'wrong')).r.status, 401);
  const { r, c } = await signIn('admin@test.local', 'correct-horse-battery'); assert.equal(r.status, 303); assert.match(r.headers.get('set-cookie'), /HttpOnly/); cookie = c; csrf = await token(c);
});
test('admin posts need the token', async () => { assert.equal((await go('/admin/settings', { method: 'POST', body: form({ jobs_email: 'x@x.com' }) })).status, 403); });

test('job: draft is hidden, open is live, past closing date is hidden', async () => {
  const j = { _csrf: csrf, title: 'Rigger', division: 'marine', location: 'Hamriyah', type: 'Contract', body: '## Duties\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))' };
  let r = await go('/admin/jobs/new', { method: 'POST', body: form({ ...j, status: 'draft' }) }); const at = r.headers.get('location').split('?')[0];
  assert.equal((await go('/careers/rigger')).status, 404);
  await go(at, { method: 'POST', body: form({ ...j, status: 'open' }) });
  const html = await (await go('/careers/rigger')).text(); assert.match(html, /JobPosting/); assert.doesNotMatch(html.replace(/<script type="application[\s\S]*?<\/script>/g, ''), /alert\(1\)<\/script>|href="javascript/);
  await go(at, { method: 'POST', body: form({ ...j, status: 'open', closes_at: '2020-01-01' }) }); assert.equal((await go('/careers/rigger')).status, 404);
  await go(at, { method: 'POST', body: form({ ...j, status: 'open', closes_at: '' }) }); assert.equal((await go('/careers/rigger')).status, 200);
});
test('application: validates, checks file bytes, stores privately, exports safely, deletes the CV', async () => {
  const J = { accept: 'application/json' }, send = (b, h = J) => go('/careers/rigger/apply', { method: 'POST', body: b, headers: h, auth: false });
  let r = await send(app_({ email: 'bad', consent: null }, null)), j = await r.json(); assert.equal(r.status, 422); assert.deepEqual(Object.keys(j.errors).sort(), ['consent', 'cv', 'email']);
  j = await (await send(app_({}, new Blob(['<html>evil']), 'cv.pdf'))).json(); assert.ok(j.errors.cv);
  j = await (await send(app_({}, new Blob([new Uint8Array(7 * 1024 * 1024)]), 'cv.pdf'))).json(); assert.match(j.errors.cv, /too large/);
  assert.equal((await go('/careers/rigger/apply', { method: 'POST', body: app_(), headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  assert.equal((await (await send(app_({ website: 'bot' }))).json()).ok, true); assert.equal(readdirSync(path.join(dir, 'cv')).length, 0);
  assert.equal((await (await send(app_())).json()).ok, true);
  assert.equal((await send(app_({ name: 'No Script' }), {})).status, 303);
  const files = readdirSync(path.join(dir, 'cv')); assert.equal(files.length, 2);
  assert.equal((await go('/cv/' + files[0])).status, 404); assert.equal((await go('/media/../cv/' + files[0])).status, 404);
  assert.equal(await (await go('/admin/applications/1/cv')).text(), '%PDF-1.4 test cv');
  assert.match(await (await go('/admin/applications.csv')).text(), /'=HYPERLINK/);
  await go('/admin/applications/1/delete', { method: 'POST', body: form({ _csrf: csrf }) }); assert.equal(readdirSync(path.join(dir, 'cv')).length, 1);
});
test('stories: scheduling, cover upload, slug clash', async () => {
  const mk = (o, img) => { const f = new FormData(); Object.entries({ _csrf: csrf, title: 'Yard news', body: 'Text', kind: 'News', status: 'published', ...o }).forEach(([k, v]) => f.set(k, v)); if (img) f.set('image', img, 'a.png'); return go('/admin/posts/new', { method: 'POST', body: f }); };
  assert.equal((await mk({ slug: 'later', published_at: '2099-01-01T09:00' })).status, 303); assert.equal((await go('/news-and-events/later')).status, 404);
  assert.equal((await mk({}, new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1])]))).status, 303); assert.match(await (await go('/news-and-events/yard-news')).text(), /\/media\/\w+\.png/);
  assert.equal((await mk({})).status, 303); assert.equal((await go('/news-and-events/yard-news-2')).status, 200);
  assert.equal((await mk({}, new Blob(['<svg onload=1>']))).status, 422);
});
test('enquiry is stored', async () => {
  const p = (b) => go('/contact', { method: 'POST', body: form(b), headers: { accept: 'application/json' } });
  assert.equal((await p({ name: '' })).status, 422);
  assert.equal((await (await p({ name: '<b>Client</b>', email: 'c@example.com', division: 'services', message: 'Need a UWILD survey next month' })).json()).ok, true);
  const h = await (await go('/admin/enquiries')).text(); assert.match(h, /&lt;b&gt;Client/);
});
test('roles: HR cannot reach stories, users or settings; editors cannot reach CVs', async () => {
  for (const [role, yes, no] of [['hr', ['/admin/jobs', '/admin/applications'], ['/admin/posts', '/admin/users', '/admin/settings', '/admin/enquiries']], ['editor', ['/admin/posts', '/admin/pages'], ['/admin/applications', '/admin/applications.csv', '/admin/applications/2/cv', '/admin/users']]]) {
    await go('/admin/users', { method: 'POST', body: form({ _csrf: csrf, name: role, email: role + '@test.local', role, password: 'long-enough-pass' }) });
    const { c } = await signIn(role + '@test.local', 'long-enough-pass');
    for (const p of yes) assert.equal((await go(p, { auth: false, headers: { cookie: c } })).status, 200, role + p);
    for (const p of no) assert.equal((await go(p, { auth: false, headers: { cookie: c } })).status, 403, role + p);
  }
});
test('sign-in is rate limited', async () => { let s; for (let i = 0; i < 9; i++) s = (await signIn('admin@test.local', 'x')).r.status; assert.equal(s, 429); });
