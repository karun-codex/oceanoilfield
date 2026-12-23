import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export const DATA = path.resolve(process.env.DATA_DIR || 'data');
export const CV_DIR = path.join(DATA, 'cv');
export const MEDIA_DIR = path.join(DATA, 'media');
mkdirSync(CV_DIR, { recursive: true }); mkdirSync(MEDIA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA, 'site.db'));
db.exec(`
PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL COLLATE NOCASE, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN('admin','editor','hr')), pass TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'News', excerpt TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', cover TEXT, cover_alt TEXT, source_name TEXT, source_url TEXT, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN('draft','published')), published_at TEXT, featured INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, division TEXT NOT NULL, location TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'Full-time', summary TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN('draft','open','closed')), closes_at TEXT, opened_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS applications(id INTEGER PRIMARY KEY, job_id INTEGER REFERENCES jobs(id) ON DELETE SET NULL, job_title TEXT NOT NULL, division TEXT, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, location TEXT, experience TEXT, message TEXT, cv_file TEXT, cv_name TEXT, status TEXT NOT NULL DEFAULT 'new', notes TEXT NOT NULL DEFAULT '', consent_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS enquiries(id INTEGER PRIMARY KEY, name TEXT NOT NULL, company TEXT, email TEXT NOT NULL, phone TEXT, division TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pages(slug TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, at TEXT NOT NULL, user TEXT, action TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS i_posts ON posts(status,published_at); CREATE INDEX IF NOT EXISTS i_jobs ON jobs(status); CREATE INDEX IF NOT EXISTS i_apps ON applications(status,created_at);
`);

const cache = new Map();
const q = s => cache.get(s) || cache.set(s, db.prepare(s)).get(s);
export const all = (s, ...a) => q(s).all(...a);
export const get = (s, ...a) => q(s).get(...a);
export const run = (s, ...a) => q(s).run(...a);
export const setting = (k, d = '') => get('SELECT value FROM settings WHERE key=?', k)?.value ?? d;
export const audit = (user, action) => run('INSERT INTO audit(at,user,action) VALUES(?,?,?)', new Date().toISOString(), user || null, action);

const LIVE = `status='published' AND published_at<=?`;
export const livePosts = (kind) => kind ? all(`SELECT * FROM posts WHERE ${LIVE} AND kind=? ORDER BY published_at DESC`, new Date().toISOString(), kind) : all(`SELECT * FROM posts WHERE ${LIVE} ORDER BY published_at DESC`, new Date().toISOString());
export const livePost = slug => get(`SELECT * FROM posts WHERE ${LIVE} AND slug=?`, new Date().toISOString(), slug);
const today = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10); // Gulf Standard Time
export const openJobs = () => all(`SELECT * FROM jobs WHERE status='open' AND (closes_at IS NULL OR closes_at='' OR closes_at>=?) ORDER BY opened_at DESC, id DESC`, today());
export const openJob = slug => get(`SELECT * FROM jobs WHERE slug=? AND status='open' AND (closes_at IS NULL OR closes_at='' OR closes_at>=?)`, slug, today());
