import { createInterface } from 'node:readline/promises';
import { run } from '../server/db.js';
import { hashPass } from '../server/auth.js';
const rl = createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question('Email: ')).trim(), name = (await rl.question('Name: ')).trim(), pass = await rl.question('Password (12+ characters, shown as you type): '); rl.close();
if (!/^\S+@\S+\.\S+$/.test(email) || pass.length < 12) { console.error('Enter a valid email and a password of at least 12 characters.'); process.exit(1); }
run(`INSERT INTO users(email,name,role,pass,created_at) VALUES(?,?,'admin',?,?) ON CONFLICT(email) DO UPDATE SET pass=excluded.pass, role='admin'`, email, name || 'Administrator', hashPass(pass), new Date().toISOString());
console.log('Administrator saved.');
