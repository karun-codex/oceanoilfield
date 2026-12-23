# Ocean Oilfield website

A server-rendered website with its own admin panel. Node 22.13 or newer, SQLite, no external services needed.

## Run it

```
npm install
npm run admin:create     # makes the first administrator
npm start                # http://localhost:3000, admin at /admin
```

`npm run build` rebuilds the browser code after you change anything in `src/`. A built copy is included.
`npm test` runs the backend tests against a temporary database.

## Put it online

1. Copy `.env.example` to `.env` and fill it in. Start with `node --env-file=.env server/index.js`, or use the Dockerfile.
2. Put it behind HTTPS (nginx, Caddy, a load balancer). Set `TRUST_PROXY=1` so rate limits see real visitor addresses.
3. Keep `DATA_DIR` on a disk that survives deploys, and back it up. It holds the database, CVs and uploaded images.
4. Set the SMTP values so enquiries and applications are emailed. Without them everything is still saved in the admin.

It needs a host that runs Node (a VPS, Docker, Render, Railway, Fly). PHP-only shared hosting will not run it. Run one process: SQLite and the rate limiter live inside it.

All existing page addresses are unchanged. `/drilling` is new.

## What the admin does

| Section | What you can do | Who |
|---|---|---|
| News and blog | Write, preview, schedule, cover image | Editor, admin |
| Jobs | Draft, open, close, automatic closing date | HR, admin |
| Applications | Stages, private notes, CV download, search, CSV | HR, admin |
| Enquiries | Status and notes | Admin |
| Legal pages | Edit privacy policy and terms | Editor, admin |
| Users, settings | Accounts, notification addresses, social links | Admin |

`APPLICATION_RETENTION_DAYS` deletes applications and their CVs after that many days. It is off until you set it.

## Where things are

- `server/content.js`: divisions, yards, certificates, clients, values
- `server/views/`: page templates
- `src/voyage.js`: the home page scene (three.js)
- `public/css/site.css`: design tokens at the top

## Design rules

- Each division owns one container colour from the logo. Use a colour only for its division.
- Round shoulders, square feet: buttons, photos and fields take the shape of the logo's containers.
- One typeface, Archivo. Width does the work: wide for headings, normal for reading.
- The home scene falls back to a complete still page for reduced motion, data saver, weak graphics or no JavaScript.
