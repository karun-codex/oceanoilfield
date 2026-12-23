# Ocean Oilfield website · project guide

Website and content admin for **Ocean Oilfield Integrated Solutions** (UAE, since 1985), built by harahut creative space.
The real company site is www.oceanoilfield.com. This repository is **public** so the client can see a preview link.

> **Standing rule:** update this file after every change and commit it with that change.

## How the owner works
- No local setup and no manual coding steps for the owner. Make every change in this repo and push.
- The owner writes in Malayalam and English. Explain changes in plain language with a short checklist.
- Never put passwords, keys, tokens or client-private information in the repo (it is public). `.env` and `data/` are git-ignored.
- After every change, test in a real browser at 1440, 1309 and 390 wide: console errors, horizontal scroll, layout.

## Two forms of the site
1. **The full site** (Node 22.13+, Express, SQLite): `server/`, `src/`, `public/`. Admin at `/admin` (news, jobs, applications, enquiries, legal pages, users). Needs a Node host (VPS, Docker, Render, Railway, Fly). PHP shared hosting cannot run it. See README.md.
2. **The preview link** (GitHub Pages at https://karun-codex.github.io/oceanoilfield/): the owner's single-file HTML preview (`Ocean-Oilfield-preview.html`, made by `scripts/preview.mjs`: every public page in one file, switched in the browser, images and font inlined; forms say nothing was sent). The same file is at `index.html` (repo top) and `docs/index.html`, so the link works whether Pages serves `/ (root)` or `/docs`. A `noindex` meta tag is added so it never competes with oceanoilfield.com in Google.

## Rebuild the preview after a change
```
npm ci
npm run build                     # only if src/ changed
DATA_DIR=/tmp/oodata PORT=3100 npm start &
node scripts/preview.mjs http://localhost:3100 index.html
# add <meta name="robots" content="noindex"> after <meta charset="utf-8">, then copy to docs/index.html
```
`scripts/export-static.mjs` (multi-page static copy with a base path) is kept as an alternative but is not what the link shows.

## Where things are
- `server/content.js`: divisions, yards, certificates, clients, values
- `server/seed.js`: first news posts and legal pages (seeded into SQLite)
- `server/views/`: page templates
- `src/voyage.js`: the home page 3D scene (three.js); `src/site.js`: menu, job filter, forms
- `public/css/site.css`: design tokens at the top
- `test/site.test.js`: backend tests (`npm test`, 10 tests)

## Design rules
- Each division owns one container colour from the logo: Drilling #26bcec, Services #e31e24, Engineering #e6cd14, Supplies #f49911, Marine #882c84. Use a colour only for its division.
- Round shoulders, square feet: buttons, photos and fields take the shape of the logo's containers.
- One typeface, Archivo. Wide for headings, normal for reading.
- The home scene falls back to a complete still page for reduced motion, data saver, weak graphics or no JavaScript.

## Hosting
- GitHub: `karun-codex/oceanoilfield` (public). Work branch `claude/project-thread-46ryob`; GitHub Pages serves it (root or `/docs`).
- The full site (with admin and working forms) is not hosted yet. Where to host it is still to be decided.

## Change log (newest first)
- 2026-12-23: The client link now shows the owner's HTML preview (owner: the first link showed the README's design rules, not the site). The same file at `index.html` and `docs/index.html`, noindex added. Checked at 1440, 1309, 390: no console errors, no sideways scroll, in-page navigation works.
- 2026-12-23: First commit of the site from the owner's zip (code unchanged; tests 10/10 pass). Added the static preview in `docs/` for GitHub Pages, `scripts/export-static.mjs`, and this guide. Checked at 1440, 1309, 390: no console errors, no horizontal scroll, 3D home scene loads, form shows the preview message.
