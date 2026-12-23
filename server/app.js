import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import { createHash } from 'node:crypto';
import { MEDIA_DIR, all } from './db.js';
import { seed } from './seed.js';
import pub from './routes/public.js';
import admin, { dropApplication } from './routes/admin.js';
import { notFound } from './views/pages.js';

seed();
const app = express(), prod = process.env.NODE_ENV === 'production';
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', +process.env.TRUST_PROXY || 1);
const boot = `'sha256-${createHash('sha256').update("document.documentElement.classList.add('js')").digest('base64')}'`;
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'", boot], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:', 'https:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"], upgradeInsecureRequests: prod && /^https/.test(process.env.SITE_URL || '') ? [] : null } }, crossOriginEmbedderPolicy: false }));
app.use(compression());
app.use('/media', express.static(MEDIA_DIR, { maxAge: '30d', immutable: true, index: false }));
app.use(express.static('public', { maxAge: prod ? '7d' : 0, index: false }));
app.use('/admin', admin);
app.use(pub);
app.use((q, s) => s.status(404).send(notFound()));
app.use((e, q, s, n) => { console.error(e); s.headersSent ? n(e) : s.status(e.status || 500).type('text').send(e.status === 413 ? 'That submission is too large.' : 'Something went wrong on our side. Please try again.'); });

// Optional retention: delete applications, CV included, after N days.
const days = +process.env.APPLICATION_RETENTION_DAYS || 0;
export function purge() { if (days) all('SELECT id FROM applications WHERE created_at<?', new Date(Date.now() - days * 864e5).toISOString()).forEach(a => dropApplication(a.id)); }
purge(); setInterval(purge, 12 * 3600e3).unref();
export default app;
