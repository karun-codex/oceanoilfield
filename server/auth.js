import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { get, run } from './db.js';

const COOKIE = 'ooo_admin', DAY = 864e5;
const hash = t => createHash('sha256').update(t).digest('hex');
export const hashPass = p => { const s = randomBytes(16); return s.toString('hex') + ':' + scryptSync(p, s, 64, { N: 32768, maxmem: 128 * 1024 * 1024 }).toString('hex'); };
export const checkPass = (p, stored) => { const [s, h] = stored.split(':'); return timingSafeEqual(scryptSync(p, Buffer.from(s, 'hex'), 64, { N: 32768, maxmem: 128 * 1024 * 1024 }), Buffer.from(h, 'hex')); };
const DUMMY = hashPass('not-a-real-password');
const cookieOf = req => (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
const opts = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/admin' };

export function login(res, email, password) {
  const u = get('SELECT * FROM users WHERE email=?', String(email || '').trim());
  const ok = checkPass(String(password || ''), u?.pass || DUMMY); // same work whether or not the account exists
  if (!u || !ok) return null;
  const token = randomBytes(32).toString('hex');
  run('DELETE FROM sessions WHERE expires_at<?', Date.now());
  run('INSERT INTO sessions(token,user_id,csrf,expires_at) VALUES(?,?,?,?)', hash(token), u.id, randomBytes(24).toString('hex'), Date.now() + DAY);
  res.cookie(COOKIE, token, { ...opts, maxAge: DAY });
  return u;
}
export function logout(req, res) { const t = cookieOf(req); if (t) run('DELETE FROM sessions WHERE token=?', hash(t)); res.clearCookie(COOKIE, opts); }
export function session(req) {
  const t = cookieOf(req); if (!t) return null;
  return get('SELECT u.id,u.email,u.name,u.role,s.csrf FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at>?', hash(t), Date.now()) || null;
}
export const can = (role, area) => role === 'admin' || ({ editor: ['posts', 'pages', 'media'], hr: ['jobs', 'applications'] }[role] || []).includes(area);
