import nodemailer from 'nodemailer';
import { setting } from './db.js';
const { SMTP_HOST, SMTP_PORT = 587, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
const tx = SMTP_HOST ? nodemailer.createTransport({ host: SMTP_HOST, port: +SMTP_PORT, secure: +SMTP_PORT === 465, auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined }) : null;
/** Fire and forget: the record is already in the database, so a mail failure never loses a submission. */
export function notify(toKey, subject, text, replyTo) {
  const to = setting(toKey);
  if (!tx || !to) return;
  tx.sendMail({ from: MAIL_FROM || SMTP_USER, to, replyTo, subject: subject.replace(/[\r\n]+/g, ' '), text }).catch(e => console.error('mail:', e.message));
}
