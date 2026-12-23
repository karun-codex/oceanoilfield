import { get, run, setting } from './db.js';
import { hashPass } from './auth.js';
import { now } from './lib.js';

const set = (k, v) => { if (!get('SELECT 1 FROM settings WHERE key=?', k)) run('INSERT INTO settings VALUES(?,?)', k, v); };

export function seed() {
  if (!setting('seeded')) {
    set('enquiry_email', 'marketing@oceanoilfield.com'); set('jobs_email', 'jobs@oceanoilfield.com');
    set('linkedin', 'https://www.linkedin.com/company/ocean-oilfield/'); set('youtube', 'https://www.youtube.com/@oceanoilfield4429');
    const post = (slug, title, kind, excerpt, body, cover, alt, src, url, at, featured = 0) => run(`INSERT OR IGNORE INTO posts(slug,title,kind,excerpt,body,cover,cover_alt,source_name,source_url,status,published_at,featured,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'published',?,?,?,?)`, slug, title, kind, excerpt, body, cover, alt, src, url, at, featured, now(), now());

    post('ocean-mvm-joins-the-fleet', 'Ocean MVM joins the fleet', 'News',
      'We have taken ownership of the former Noble Resolve, a GustoMSC CJ50 jack-up. She reached Malta on 13 October and is available for work.',
      `Ocean Oilfield has completed its purchase of the jack-up drilling rig Noble Resolve from Noble Corporation. The rig now sails as **Ocean MVM**.

She is a GustoMSC CJ50-X100 MC design. After her previous contract ended she arrived in Malta on 13 October 2026, and she is being marketed for immediate deployment on offshore campaigns worldwide, subject to contract and operational requirements.

## What this adds

Our shipyards have repaired, reactivated and upgraded jack-ups for other owners for decades. Ocean MVM puts another unit under our own flag, with the drilling, engineering, supply and marine divisions behind her.

To discuss availability, [contact the drilling team](/contact?division=drilling).`,
      '/img/rig.webp', 'Illustrative photo: a jack-up rig standing in calm water', 'Drilling Contractor', 'https://drillingcontractor.org/ocean-oilfield-completes-purchase-of-former-noble-resolve-jackup-80406', '2026-10-15T06:00:00.000Z', 1);

    post('arabian-drilling-ad50-arrives-at-hamriyah', 'Arabian Drilling’s AD50 arrives at Hamriyah', 'Project',
      'The jack-up AD50 is alongside for a major maintenance programme, close behind AD70.',
      `Arabian Drilling’s jack-up **AD50** has arrived at our Hamriyah shipyard in Sharjah to begin a major maintenance programme.

She follows **AD70**, another Arabian Drilling unit, which came into the same yard shortly before.

## Why Hamriyah

The yard has 341 metres of quay with 9 to 10 metres of water, and 36,500 square metres of open fabrication space behind it. That is room to keep more than one rig alongside while steel, blasting, electrical and equipment work run in parallel.

[See the yards](/services#yards)`,
      '/img/hamriyah.webp', 'Jack-up rigs along the quay at Hamriyah', 'Offshore Energy', 'https://www.offshore-energy.biz/jack-up-rig-comes-to-ocean-oilfields-shipyard/', '2025-12-30T06:00:00.000Z');

    post('rawabi-vallianz-610-upgrade-complete', 'Rawabi Vallianz 610 sails after upgrade', 'Project',
      'The jack-up barge left Hamriyah on time after an upgrade and activation project.',
      `The Rawabi Vallianz jack-up barge **610** has left our Hamriyah shipyard after an upgrade and activation project. She sailed safely and on time.

The barge is 67.2 metres long with a 40 metre beam, and accommodates up to 150 people. Her four legs, each 107 metres long, let her work in water up to 65 metres deep.`,
      '/img/jackups.webp', 'Jack-up barges in refurbishment on the quay', 'Offshore Energy', 'https://www.offshore-energy.biz/uae-player-wraps-up-refurbishment-and-activation-job-for-jack-up-barge/', '2025-03-21T06:00:00.000Z');

    post('borr-drilling-arabia-iii-reactivated', 'Arabia III returns to drilling', 'Project',
      'Six months at Hamriyah readied Borr Drilling’s jack-up for a five-year contract.',
      `Borr Drilling’s jack-up **Arabia III**, formerly Frigg, left our Hamriyah shipyard on 13 August 2023 to start a five-year contract in the Middle East.

She arrived in February 2023. Over six months the yard reactivated the rig and completed a Schedule G upgrade.`,
      '/img/dock.webp', 'Illustrative photo: a jack-up alongside the quay seen from above', 'Offshore Energy', 'https://offshore-energy.biz/?p=674326', '2023-08-14T06:00:00.000Z');

    const job = (slug, title, division, location, summary, body) => run(`INSERT OR IGNORE INTO jobs(slug,title,division,location,type,summary,body,status,created_at,updated_at) VALUES(?,?,?,?,'Full-time',?,?,'draft',?,?)`, slug, title, division, location, summary, body, now(), now());
    job('example-welding-inspector', 'EXAMPLE: Welding Inspector', 'services', 'Hamriyah, Sharjah', 'A template to copy. This is a draft and is not visible on the website.', '## What you will do\n\n- Inspect structural and piping welds against the approved procedure\n- Sign off NDT requests and results\n\n## What you bring\n\n- A current welding inspection certificate\n- Shipyard or offshore fabrication experience\n\n## What we offer\n\nReplace this with salary, accommodation, leave and medical cover.');
    job('example-chief-officer', 'EXAMPLE: Chief Officer, AHTS', 'marine', 'Offshore, Arabian Gulf', 'A template to copy. This is a draft and is not visible on the website.', '## What you will do\n\n- Keep the navigational watch and lead the deck team\n\n## What you bring\n\n- A valid certificate of competency\n- Anchor handling experience');

    run('INSERT OR IGNORE INTO pages VALUES(?,?,?,?)', 'privacy-policy', 'Privacy policy', PRIVACY, now());
    run('INSERT OR IGNORE INTO pages VALUES(?,?,?,?)', 'terms-and-conditions', 'Terms and conditions', TERMS, now());
    set('seeded', now());
  }
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!get('SELECT 1 FROM users') && ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
    run('INSERT INTO users(email,name,role,pass,created_at) VALUES(?,?,?,?,?)', ADMIN_EMAIL, 'Administrator', 'admin', hashPass(ADMIN_PASSWORD), now());
    console.log('Created the first administrator:', ADMIN_EMAIL);
  }
}

const PRIVACY = `Ocean Oilfield respects your privacy. This policy explains what we collect through this website and our services, why, and what you can ask us to do with it.

## What we collect

- **Details you give us.** Your name, email address, phone number and anything else you choose to send, for example in an enquiry.
- **Job applications.** If you apply for a role we also hold your CV, location, experience and covering message.
- **Log data.** Your IP address, browser type, operating system and the pages you came from and left to, recorded automatically.
- **Cookies.** Small files that help the site work. You can turn them off in your browser, though some features may stop working.

## How we use it

- To provide our services and answer your enquiries
- To assess your application and contact you about roles
- To send marketing, only if you have opted in
- To improve the website and understand how visitors use it
- To keep the website and our systems secure
- To meet our legal obligations

## Who we share it with

We share personal information only in these cases:

- With service providers we trust, who must keep it confidential
- When the law or a government authority requires it
- If the business is sold, merged or acquired, with safeguards in place
- With your consent, where the law requires consent

## Security

We take reasonable measures to protect personal information from unauthorised access, disclosure, alteration and destruction. No system is completely secure, so we cannot guarantee absolute security.

## Your choices

You can ask to see, correct or delete the personal information we hold about you, including a job application. You can opt out of marketing at any time.

## Changes

We may revise this policy for operational, legal or regulatory reasons. Changes take effect on the day we publish them here.

## Contact

Write to [marketing@oceanoilfield.com](mailto:marketing@oceanoilfield.com). By using this website or our services you agree to the practices described here.`;

const TERMS = `These terms apply when you use this website and our services. If you do not agree with them, please do not use the website or the services.

## 1. Using our services

**1.1 Acceptable use.** Use the website and services lawfully and ethically, and follow all laws and regulations that apply to you.

**1.2 Accuracy.** You are responsible for the accuracy of the information you give us. We are not liable for inaccuracies in it.

## 2. Privacy

Your use of the website is also covered by our [privacy policy](/privacy-policy), which explains how we collect, use and protect personal information.

## 3. Intellectual property

**3.1 Ownership.** The content of this website, including text, images, graphics, logos and trademarks, belongs to Ocean Oilfield or its licensors and is protected by intellectual property law.

**3.2 Restrictions.** You may not reproduce, distribute, modify or create derivative works from the content without our explicit permission.

## 4. Disclaimers

**4.1 No warranty.** The website and services are provided “as is”, without express or implied warranties. We do not guarantee that they will be error-free or uninterrupted.

**4.2 Limitation of liability.** To the extent the law allows, we are not liable for direct, indirect, incidental, special, consequential or punitive damages connected with your use of the website or services.

## 5. Links to other websites

We may link to websites we do not control. We do not endorse them and are not responsible for their content or practices.

## 6. Changes

**6.1 To these terms.** We may update these terms at any time. The current version is always on this page, and continuing to use the website means you accept it.

**6.2 To the services.** We may change or discontinue any part of our services without notice, and are not liable for the consequences.

## 7. Governing law

These terms are governed by the laws of the United Arab Emirates. The courts of the UAE have exclusive jurisdiction over any dispute.

## Contact

Questions about these terms can be sent to [marketing@oceanoilfield.com](mailto:marketing@oceanoilfield.com).`;
