import { html, raw, jsonld } from '../lib.js';
import { DIVISIONS } from '../content.js';
import { setting } from '../db.js';

const SITE = () => (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const abs = p => SITE() + p;
const V = process.env.ASSET_VERSION || Date.now().toString(36);
const NAV = [['/about', 'Company'], ['/qhse', 'QHSE'], ['/sustainability', 'Sustainability'], ['/news-and-events', 'News'], ['/careers', 'Careers']];

/** The five containers as a page-to-page switcher. The current one is lifted off the deck. */
export const hullNav = (cur) => html`<nav class="hullnav" aria-label="Divisions"><div class="wrap"><div class="hullnav-deck">
${DIVISIONS.map(d => html`<a href="/${d.key}" class="hn ${cur === d.key ? 'up' : ''}" style="--c:${d.color};--k:${d.ink};${cur === d.key ? '' : `view-transition-name:box-${d.key}`}" ${cur === d.key ? raw('aria-current="page"') : ''}><span>${d.name}</span></a>`)}
</div><svg class="hullnav-hull" viewBox="0 0 1200 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 26H960L1040 0H1200L1172 62L1090 110H22Q4 72 0 26Z" fill="#fff"/></svg></div></nav>`;

export function layout({ title, desc, path, body, cls = '', image = '/img/og.jpg', ld, head = '', noindex }) {
  const full = title ? `${title} | Ocean Oilfield` : 'Ocean Oilfield | Offshore drilling, shipyards, engineering, supplies and marine';
  const here = h => path === h || path.startsWith(h + '/');
  return '<!doctype html>\n' + html`<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${full}</title><meta name="description" content="${desc}">${noindex ? raw('<meta name="robots" content="noindex">') : html`<link rel="canonical" href="${abs(path)}">`}
<meta property="og:title" content="${full}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${abs(path)}"><meta property="og:image" content="${abs(image)}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff"><link rel="icon" href="/img/favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="Ocean Oilfield news" href="/feed.xml">
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/css/site.css?v=${V}">${raw(head)}
<script>document.documentElement.classList.add('js')</script><script type="module" src="/js/site.js?v=${V}"></script>${ld ? jsonld(ld) : ''}</head>
<body class="${cls}"><a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap top-in"><a href="/" class="brand" aria-label="Ocean Oilfield, home"><img src="/img/lockup.svg" alt="Ocean Oilfield" width="226" height="43"></a>
<button class="burger" aria-expanded="false" aria-controls="menu"><span class="burger-t">Menu</span><i></i></button>
<nav id="menu" class="menu" aria-label="Main"><div class="menu-div"><button class="dd" aria-expanded="false" aria-controls="dd">Divisions</button><ul id="dd" class="dd-list">${DIVISIONS.map(d => html`<li><a href="/${d.key}" style="--c:${d.color}" ${here('/' + d.key) ? raw('aria-current="page"') : ''}><i></i><b>${d.name}</b><span>${d.line}</span></a></li>`)}</ul></div>
${NAV.map(([h, t]) => html`<a href="${h}" ${here(h) ? raw('aria-current="page"') : ''}>${t}</a>`)}<a class="btn small" href="/contact">Contact us</a></nav></div></header>
<main id="main" tabindex="-1">${body}</main>
<footer class="foot"><div class="wrap foot-grid">
<div><h2>Hamriyah, Sharjah</h2><p>Ocean Oilfield Drilling Rigs &amp; Marine Engg. Services FZE<br>HD33 &amp; 34, Hamriyah Free Zone Phase 1<br>PO Box 50034, Sharjah, UAE</p><p><a href="tel:+97165269292">+971 6 526 9292</a></p></div>
<div><h2>Mussafah, Abu Dhabi</h2><p>Ocean Oilfield Drilling<br>Mussafah MN1<br>PO Box 132612, Abu Dhabi, UAE</p><p><a href="tel:+97124445852">+971 2 444 5852</a></p></div>
<div><h2>Divisions</h2><ul>${DIVISIONS.map(d => html`<li><a href="/${d.key}">${d.name}</a></li>`)}</ul></div>
<div><h2>Company</h2><ul>${[...NAV.slice(0, 1).map(() => ['/about', 'About us']), ...NAV.slice(1), ['/clients', 'Clients'], ['/contact', 'Contact']].map(([h, t]) => html`<li><a href="${h}">${t}</a></li>`)}</ul></div>
</div><div class="afloat" aria-hidden="true"><b>Since 1985</b><svg viewBox="0 0 2880 200" preserveAspectRatio="none"><path d="M0 60C120 20 240 20 360 60S600 100 720 60 960 20 1080 60 1320 100 1440 60 1680 20 1800 60 2040 100 2160 60 2400 20 2520 60 2760 100 2880 60V200H0Z"/></svg></div>
<div class="foot-end"><div class="wrap"><p>© ${new Date().getFullYear()} Ocean Oilfield. All rights reserved.</p><p><a href="/privacy-policy">Privacy policy</a><a href="/terms-and-conditions">Terms and conditions</a><a href="${setting('linkedin')}" rel="noopener">LinkedIn</a><a href="${setting('youtube')}" rel="noopener">YouTube</a></p></div></div></footer></body></html>`;
}
