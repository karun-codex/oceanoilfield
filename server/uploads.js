import multer from 'multer';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { CV_DIR, MEDIA_DIR } from './db.js';

const mem = mb => multer({ storage: multer.memoryStorage(), limits: { fileSize: mb * 1024 * 1024, files: 1, fields: 40, fieldSize: 400 * 1024 } });
export const cvUpload = mem(6).single('cv');
export const imageUpload = mem(8).single('image');

// Trust the bytes, not the file name.
const starts = (b, ...sig) => sig.every((x, i) => b[i] === x);
function cvKind(b) {
  if (b.subarray(0, 5).toString() === '%PDF-') return 'pdf';
  if (starts(b, 0x50, 0x4b, 3, 4) && b.includes('word/')) return 'docx';
  if (starts(b, 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return 'doc';
}
function imageKind(b) {
  if (starts(b, 0xff, 0xd8, 0xff)) return 'jpg';
  if (starts(b, 0x89, 0x50, 0x4e, 0x47)) return 'png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (b.subarray(4, 12).toString() === 'ftypavif') return 'avif';
}
const save = (dir, b, ext) => { const n = randomBytes(16).toString('hex') + '.' + ext; writeFileSync(path.join(dir, n), b, { mode: 0o600 }); return n; };
export const saveCv = f => { const k = cvKind(f.buffer); return k ? save(CV_DIR, f.buffer, k) : null; };
export const saveImage = f => { const k = imageKind(f.buffer); return k ? '/media/' + save(MEDIA_DIR, f.buffer, k) : null; };
/** Run multer and hand errors back as a message instead of a stack trace. */
export const accept = up => (req, res, next) => up(req, res, e => { if (e) req.uploadError = e.code === 'LIMIT_FILE_SIZE' ? 'That file is too large.' : 'That file could not be read.'; next(); });
