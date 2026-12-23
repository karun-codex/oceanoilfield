import { html, raw, md, fmt, plain } from '../lib.js';
import { DIVISIONS, YARDS, CERTS, CLIENTS, VALUES, division } from '../content.js';
import { layout, hullNav, abs } from './layout.js';

const n = x => x.toLocaleString('en-GB');
const pic = (name, alt, cls = '', w = 796, h = 488, eager) => html`<img class="${cls}" src="${name.startsWith('/') ? name : `/img/${name}.webp`}" alt="${alt}" width="${w}" height="${h}" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async">`;
const sentence = l => l.map((x, i) => i && /^[A-Z][a-z]/.test(x) ? x[0].toLowerCase() + x.slice(1) : x).join(', ') + '.';
const BIG = { horizon: [1596, 966], dusk: [1596, 976], store: [1596, 976] };
const photo = (k, alt, cls, eager) => pic(k, alt, cls, ...(BIG[k] || [796, 488]), eager);

export const postRow = p => html`<li><a class="row" href="/news-and-events/${p.slug}"><time datetime="${p.published_at.slice(0, 10)}">${fmt(p.published_at)}</time><h3>${p.title}</h3><p>${p.excerpt}</p>${p.cover ? html`<img src="${p.cover}" alt="" loading="lazy" width="796" height="488">` : ''}</a></li>`;
const jobRow = j => html`<li data-division="${j.division}"><a class="row job" href="/careers/${j.slug}" style="--c:${division(j.division)?.color || '#2e3660'}"><span class="tag"><i></i>${division(j.division)?.name || 'Corporate'}</span><h3>${j.title}</h3><p>${j.location}, ${j.type.toLowerCase()}${j.closes_at ? html`. Closes ${fmt(j.closes_at)}` : ''}</p></a></li>`;

const yards = (hd = 'h2') => { const [a, b] = YARDS, k = a.quay; return html`<section class="yards" id="yards"><div class="wrap">
<${raw(hd)} class="h1">Two locations, drawn to scale</${raw(hd)}><p class="lede">Three facilities in the UAE: Hamriyah in Sharjah, and two sites at Mussafah in Abu Dhabi.</p>
<div class="quays">${YARDS.map(y => html`<article class="quay" style="--len:${(y.quay / k).toFixed(4)}"><div class="quay-pic">${photo(y.photo, y.alt)}</div>
<div class="quay-line"><span><b>${y.quay} m</b> of quay</span></div>
<div class="quay-body"><div><h3>${y.name}</h3><p>${y.place}</p></div><dl><div><dt>Water depth</dt><dd>${y.depth} m</dd></div><div><dt>Total area</dt><dd>${n(y.area)} m²</dd></div><div><dt>Open fabrication yard</dt><dd>${n(y.open)} m²</dd></div><div><dt>Workshops</dt><dd>${n(y.shops)} m²</dd></div></dl></div></article>`)}</div></div></section>`; };

export function home({ posts, jobs }) {
  const [lead, ...rest] = posts;
  return layout({
    path: '/', cls: 'home', desc: 'Drilling, shipyard services, engineering, supplies and marine support for onshore and offshore energy. Three shipyards in the UAE, working since 1985.',
    ld: { '@context': 'https://schema.org', '@type': 'Organization', name: 'Ocean Oilfield Integrated Solutions', url: abs('/'), logo: abs('/img/logo.svg'), foundingDate: '1985', email: 'marketing@oceanoilfield.com', telephone: '+971 6 526 9292', address: { '@type': 'PostalAddress', streetAddress: 'HD33 & 34, Hamriyah Free Zone Phase 1', postOfficeBoxNumber: '50034', addressLocality: 'Sharjah', addressCountry: 'AE' } },
    body: html`
<section class="voyage" data-voyage aria-label="Our five divisions"><div class="stage" data-stage>
<canvas aria-hidden="true"></canvas>
<div class="hero" data-hero><div class="wrap"><h1>Everything offshore, on one hull.</h1><p>Drilling, shipyards, engineering, supplies and marine support for the energy industry. From the UAE, since 1985.</p><div class="acts"><a class="btn" href="/contact">Start a project</a><a class="link" href="#after">Skip the loading</a></div></div></div>
<img class="still-art" src="/img/emblem.svg" alt="" width="819" height="430">
<div class="steps">${DIVISIONS.map((d, i) => html`<article class="step" id="d-${d.key}" data-step data-color="${d.color}" data-ink="${d.ink}" data-name="${d.name}" data-photo="/img/${d.photo}.webp" data-focus="${d.focus}" style="--c:${d.color};--k:${d.ink}"><div class="wrap"><div class="step-in"><div class="above"><h2>${d.name}</h2><p class="step-line">${d.line}</p></div><div class="below"><p class="step-list">${sentence(d.groups.flatMap(g => g[1]).slice(0, 3))}</p><a class="btn inv" href="/${d.key}">See ${d.name.toLowerCase()}</a></div></div>${photo(d.photo, d.alt, 'step-pic')}</div></article>`)}</div>
<div class="plan" role="group" aria-label="Loading plan"><div class="wrap">${DIVISIONS.map(d => html`<a href="#d-${d.key}" data-goto style="--c:${d.color}"><i></i><span>${d.name}</span></a>`)}</div></div>
</div></section>
<div id="after"></div>
${lead ? html`<section class="lead-news"><div class="wrap lead-grid"><div><p class="when"><time datetime="${lead.published_at.slice(0, 10)}">${fmt(lead.published_at)}</time></p><h2 class="h1">${lead.title}</h2><p class="lede">${lead.excerpt}</p><a class="btn inv" href="/news-and-events/${lead.slug}">Read the story</a></div>${lead.cover ? html`<figure class="boxed">${pic(lead.cover, lead.cover_alt || '')}</figure>` : ''}</div></section>` : ''}
${yards()}
${rest.length ? html`<section class="log"><div class="wrap"><div class="head"><h2 class="h1">From the yard</h2><a class="link" href="/news-and-events">All news</a></div><ul class="rows">${rest.slice(0, 4).map(postRow)}</ul></div></section>` : ''}
<section class="trust"><div class="wrap"><h2 class="sr">Clients</h2><p class="names">${CLIENTS.slice(0, 9).map((c, i, a) => html`<span>${c}</span>${i < a.length - 1 ? ', ' : ' '}`)}<a class="link" href="/clients">and others</a></p>
<ul class="certline">${CERTS.map(c => html`<li>${c[0]}</li>`)}</ul></div></section>
<section class="crew"><div class="wrap crew-grid"><figure class="boxed">${photo('jackups', 'Two jack-up vessels in refurbishment on the quay')}</figure><div><h2 class="h1">Join the crew</h2><p class="lede">${jobs.length ? `We have ${jobs.length} open ${jobs.length === 1 ? 'role' : 'roles'} right now.` : 'No roles are open today. Send your CV and we will keep it on file for the next one.'}</p><a class="btn" href="/careers">${jobs.length ? 'See open roles' : 'Send your CV'}</a></div></div></section>` });
}

export const divisionPage = d => layout({
  title: d.name, path: '/' + d.key, desc: `${d.line} ${d.lede}`.slice(0, 158), cls: 'div-page', image: `/img/${d.photo}.webp`,
  body: html`<section class="dhero" style="--c:${d.color};--k:${d.ink};view-transition-name:box-${d.key}"><div class="wrap dhero-in"><div><h1 class="stretch">${d.name}</h1><p>${d.lede}</p><a class="btn inv" href="/contact?division=${d.key}">Discuss a ${d.key === 'supplies' ? 'requirement' : 'project'}</a></div><figure class="boxed">${photo(d.photo, d.alt, '', true)}</figure></div></section>
<section class="scope"><div class="wrap"><h2 class="sr">What we do</h2>${d.groups.map(([t, l]) => html`<div class="scope-row"><h3>${t}</h3><ul>${l.map(x => html`<li>${x}</li>`)}</ul></div>`)}${d.external ? html`<p class="ext">Rig fleet details are on the <a class="link" href="${d.external[1]}" rel="noopener">${d.external[0]}</a>.</p>` : ''}</div></section>
${d.yards ? yards() : ''}
<section class="duo"><div class="wrap duo-grid">${d.photos.map(([k, a], i) => html`<figure class="boxed ${i ? 'low' : ''}">${photo(k, a)}<figcaption>${a}</figcaption></figure>`)}</div></section>
${hullNav(d.key)}` });

const head = (t, p, extra = '') => html`<section class="phead"><div class="wrap"><h1 class="stretch">${t}</h1>${p ? html`<p class="lede">${p}</p>` : ''}${extra}</div></section>`;

export const about = () => layout({ title: 'Company', path: '/about', desc: 'Ocean Oilfield was founded in 1985 by M. I. Mohamed. Five divisions and three UAE shipyards serve onshore and offshore energy.', body: html`
${head('One company, end to end', 'Ocean Oilfield was set up in 1985 to give onshore and offshore operators a complete, cost-effective service from one supplier.')}
<figure class="full">${photo('horizon', 'A jack-up rig and two support vessels at first light', '', true)}</figure>
<section class="facts"><div class="wrap"><dl><div><dt>Founded</dt><dd>1985</dd></div><div><dt>Shipyards in the UAE</dt><dd>3</dd></div><div><dt>Countries</dt><dd>10</dd></div><div><dt>Rigs or vessels at the quay at once</dt><dd>Up to 3</dd></div></dl></div></section>
<section class="story"><div class="wrap two"><h2 class="h1">Our mission is total quality service</h2><div class="prose"><p>We hold to our stakeholders’ values and to a strong commitment to the environment and to safety. Our ambition is to be one of the best offshore and onshore service companies in the oil and gas industry worldwide.</p><p>The company was founded by <strong>M. I. Mohamed</strong>. Its head office is in the Hamriyah Free Zone, Sharjah, beside the largest of its yards.</p><p>Each division has a goal of zero lost-time injuries.</p></div></div></section>
<section class="values"><div class="wrap"><h2 class="h1">What we hold to</h2><dl>${VALUES.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></div></section>${hullNav()}` });

export const qhse = () => layout({ title: 'Quality, health, safety and environment', path: '/qhse', desc: 'API Q1 and Q2, DNV-certified ISO 9001, 14001 and 45001, ASME, National Board, ABS and IADC. Our target is zero recordable incidents.', body: html`
${head('Everyone goes home', 'People are our greatest asset, and safety is the first priority in every division. The target is zero recordable incidents.')}
<section class="certs"><div class="wrap"><h2 class="h1">Certificates and memberships</h2><table><thead class="sr"><tr><th>Body</th><th>Certificate</th><th>Covers</th></tr></thead><tbody>${CERTS.map(c => html`<tr><th scope="row">${c[0]}</th><td>${c[1]}</td><td>${c[2]}</td></tr>`)}</tbody></table><p>Need a current certificate for a tender? <a class="link" href="/contact">Ask us for a copy</a>.</p></div></section>
<figure class="full">${photo('platform', 'Offshore production platform with bridge links')}</figure>${hullNav()}` });

export const sustainability = () => layout({ title: 'Sustainability', path: '/sustainability', desc: 'How Ocean Oilfield approaches the environment, people and governance across its yards, rigs and vessels.', body: html`
${head('Leave the water as we found it', 'We align our operations with the UN Sustainable Development Goals, and treat seven of the seventeen as especially relevant to our work.')}
<figure class="full">${photo('dusk', 'Jack-up rig with helideck at dusk', '', true)}</figure>
<section class="values esg"><div class="wrap"><dl><div><dt>Environment</dt><dd>No discharge that could harm the ecosystem. We cut waste, use biodegradable products where we can, and work to reduce energy use and emissions offshore and in the yards.</dd></div><div><dt>Social</dt><dd>Health, safety and well-being are a core value for employees, partners and everyone around our sites. We promote decent work and inclusive growth.</dd></div><div><dt>Governance</dt><dd>We follow local and national regulations, protect human rights and hold to high ethical standards, and we work with clients and partners to do the same.</dd></div></dl></div></section>${hullNav()}` });

export const clients = () => layout({ title: 'Clients', path: '/clients', desc: 'Operators, drilling contractors and vessel owners that have worked with Ocean Oilfield.', body: html`
${head('Clients who come back', 'Drilling contractors, operators and vessel owners bring us their rigs, barges and projects. Several have returned with repeat awards.')}
<section class="clientwall"><div class="wrap"><ul>${CLIENTS.map(c => html`<li>${c}</li>`)}</ul></div></section>
<section class="crew"><div class="wrap crew-grid"><figure class="boxed">${photo('hamriyah', 'Jack-up rigs along the quay at Hamriyah')}</figure><div><h2 class="h1">See the work</h2><p class="lede">Recent projects at the yards, with dates and scope.</p><a class="btn" href="/news-and-events">Read project news</a></div></div></section>${hullNav()}` });

export const news = ({ posts, kind, kinds }) => layout({ title: 'News and projects', path: '/news-and-events', desc: 'Project news from the Hamriyah and Mussafah shipyards, fleet updates and company announcements.', body: html`
${head('News and projects', '', kinds.length > 1 ? html`<nav class="filter" aria-label="Filter news"><a href="/news-and-events" ${raw(!kind ? 'aria-current="page"' : '')}>All</a>${kinds.map(k => html`<a href="/news-and-events?type=${k}" ${raw(kind === k ? 'aria-current="page"' : '')}>${k === 'News' ? 'Company' : k === 'Project' ? 'Projects' : k + 's'}</a>`)}</nav>` : '')}
<section class="log"><div class="wrap">${posts.length ? html`<ul class="rows">${posts.map(postRow)}</ul>` : html`<p class="empty">Nothing published here yet.</p>`}</div></section>${hullNav()}` });

export const article = ({ p, more, preview }) => layout({ title: p.title, path: '/news-and-events/' + p.slug, desc: p.excerpt, image: p.cover || undefined, noindex: preview,
  ld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: p.title, datePublished: p.published_at, dateModified: p.updated_at, image: p.cover ? [abs(p.cover)] : undefined, author: { '@type': 'Organization', name: 'Ocean Oilfield' }, publisher: { '@type': 'Organization', name: 'Ocean Oilfield', logo: { '@type': 'ImageObject', url: abs('/img/logo.svg') } } },
  body: html`${preview ? raw('<p class="preview-bar">Preview. This is not published.</p>') : ''}<article class="art"><header class="wrap"><p class="when"><a class="link" href="/news-and-events">News and projects</a> <time datetime="${(p.published_at || '').slice(0, 10)}">${fmt(p.published_at)}</time></p><h1>${p.title}</h1><p class="lede">${p.excerpt}</p></header>
${p.cover ? html`<figure class="wrap art-pic boxed">${pic(p.cover, p.cover_alt || '', '', 796, 488, true)}${/^Illustrative/.test(p.cover_alt || '') ? html`<figcaption>${p.cover_alt}</figcaption>` : ''}</figure>` : ''}
<div class="wrap"><div class="prose">${md(p.body)}${p.source_url ? html`<p class="src">Also reported by <a href="${p.source_url}" rel="noopener">${p.source_name || 'the press'}</a>.</p>` : ''}</div></div></article>
${more.length ? html`<section class="log"><div class="wrap"><h2 class="h2">More from the yard</h2><ul class="rows">${more.map(postRow)}</ul></div></section>` : ''}` });

const err = (e, k) => e?.[k] ? html`<span class="err" id="e-${k}">${e[k]}</span>` : html`<span class="err" id="e-${k}" hidden></span>`;
const F = (v, e) => (name, label, o = {}) => html`<div class="f ${o.wide ? 'wide' : ''} ${e?.[name] ? 'bad' : ''}"><label for="f-${name}">${label}${o.req ? '' : html` <small>optional</small>`}</label>${o.area ? html`<textarea id="f-${name}" name="${name}" rows="${o.rows || 5}" maxlength="${o.max || 4000}" aria-describedby="e-${name}" ${raw(o.req ? 'required' : '')}>${v?.[name]}</textarea>` : html`<input id="f-${name}" name="${name}" type="${o.type || 'text'}" value="${v?.[name]}" maxlength="${o.max || 160}" autocomplete="${o.ac || 'off'}" aria-describedby="e-${name}" ${raw(o.req ? 'required' : '')}>`}${err(e, name)}</div>`;
const pot = raw('<div class="pot" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>');

export const applyForm = ({ job, v, e }) => { const f = F(v, e); return html`<form class="form" id="apply" method="post" action="${job ? `/careers/${job.slug}/apply` : '/careers/apply'}" enctype="multipart/form-data" data-ajax novalidate>
<h2 class="h2">${job ? 'Apply for this role' : 'Send your CV'}</h2>${e?.form ? html`<p class="form-msg bad" role="alert">${e.form}</p>` : html`<p class="form-msg" role="status" hidden></p>`}
<div class="grid">${f('name', 'Full name', { req: 1, ac: 'name' })}${f('email', 'Email', { req: 1, type: 'email', ac: 'email' })}${f('phone', 'Phone, with country code', { req: 1, type: 'tel', ac: 'tel', max: 40 })}${f('location', 'Where you are now', { ac: 'country-name' })}
${job ? '' : html`<div class="f"><label for="f-division">Division</label><select id="f-division" name="division"><option value="">Any</option>${DIVISIONS.map(d => html`<option value="${d.key}" ${raw(v?.division === d.key ? 'selected' : '')}>${d.name}</option>`)}</select></div>`}${f('experience', job ? 'Years of relevant experience' : 'Trade and years of experience', { max: 120 })}
${f('message', 'Anything we should know', { area: 1, wide: 1, rows: 4 })}
<div class="f wide ${e?.cv ? 'bad' : ''}"><label for="f-cv">CV</label><div class="drop"><input id="f-cv" name="cv" type="file" accept=".pdf,.doc,.docx" required aria-describedby="e-cv h-cv"><span id="h-cv">PDF or Word, up to 6 MB</span></div>${err(e, 'cv')}</div>
<div class="f wide check ${e?.consent ? 'bad' : ''}"><input type="checkbox" id="f-consent" name="consent" value="1" required aria-describedby="e-consent"><label for="f-consent">Ocean Oilfield may store my details to consider me for work, as set out in the <a href="/privacy-policy">privacy policy</a>.</label>${err(e, 'consent')}</div></div>${pot}
<button class="btn">Send application</button></form>`; };

export const careers = ({ jobs, v, e }) => layout({ title: 'Careers', path: '/careers', desc: 'Jobs in drilling, shipyards, engineering, supplies and marine operations in the UAE and offshore.', body: html`
${head('Join the crew', 'Welders, engineers, riggers, crews and the people who plan and support them. Our yards are in Sharjah and Abu Dhabi. Our work goes further.')}
<section class="log"><div class="wrap"><h2 class="h1">Open roles</h2>${jobs.length ? html`${jobs.length > 3 ? html`<div class="filter" data-filter role="group" aria-label="Filter roles"><button aria-pressed="true" data-v="">All</button>${DIVISIONS.filter(d => jobs.some(j => j.division === d.key)).map(d => html`<button aria-pressed="false" data-v="${d.key}">${d.name}</button>`)}</div>` : ''}<ul class="rows">${jobs.map(jobRow)}</ul>` : html`<p class="empty">No roles are open today. New ones appear here first. You can still send your CV below, and we will look at it when something fits.</p>`}</div></section>
<section class="applywrap"><div class="wrap">${applyForm({ v, e })}</div></section>` });

const TYPES = { 'Full-time': 'FULL_TIME', Contract: 'CONTRACTOR', Rotational: 'FULL_TIME', Internship: 'INTERN' };
export const jobPage = ({ job: j, v, e, preview }) => { const d = division(j.division); return layout({ title: j.title, path: '/careers/' + j.slug, desc: j.summary || plain(j.body).slice(0, 155), noindex: preview,
  ld: preview ? null : { '@context': 'https://schema.org', '@type': 'JobPosting', title: j.title, description: String(md(j.body)), datePosted: (j.opened_at || j.created_at).slice(0, 10), validThrough: j.closes_at || undefined, employmentType: TYPES[j.type] || 'FULL_TIME', hiringOrganization: { '@type': 'Organization', name: 'Ocean Oilfield', sameAs: abs('/') }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: j.location, addressCountry: 'AE' } } },
  body: html`${preview ? raw('<p class="preview-bar">Preview. This is not published.</p>') : ''}<section class="dhero slim" style="--c:${d?.color || '#2e3660'};--k:${d?.ink || '#fff'}"><div class="wrap"><p><a href="/careers">Careers</a></p><h1>${j.title}</h1><p>${[d?.name, j.location, j.type, j.closes_at && `Closes ${fmt(j.closes_at)}`].filter(Boolean).join(', ')}</p></div></section>
<div class="wrap jobgrid"><div class="prose">${j.summary ? html`<p class="lede">${j.summary}</p>` : ''}${md(j.body)}</div><div>${applyForm({ job: j, v, e })}</div></div>` }); };

export const contact = ({ v, e }) => { const f = F(v, e); return layout({ title: 'Contact', path: '/contact', desc: 'Contact Ocean Oilfield in Hamriyah, Sharjah and Mussafah, Abu Dhabi.', body: html`
${head('Tell us what you need moved, mended or built')}
<div class="wrap contactgrid"><form class="form" method="post" action="/contact" data-ajax novalidate><h2 class="sr">Send an enquiry</h2>${e?.form ? html`<p class="form-msg bad" role="alert">${e.form}</p>` : html`<p class="form-msg" role="status" hidden></p>`}
<fieldset class="pick"><legend>Which division?</legend>${[...DIVISIONS, { key: '', name: 'Not sure', color: '#2e3660', ink: '#fff' }].map(d => html`<label style="--c:${d.color};--k:${d.ink}"><input type="radio" name="division" value="${d.key}" ${raw((v?.division || '') === d.key ? 'checked' : '')}><span>${d.name}</span></label>`)}</fieldset>
<div class="grid">${f('name', 'Name', { req: 1, ac: 'name' })}${f('company', 'Company', { ac: 'organization' })}${f('email', 'Email', { req: 1, type: 'email', ac: 'email' })}${f('phone', 'Phone', { type: 'tel', ac: 'tel', max: 40 })}${f('message', 'What do you need?', { req: 1, area: 1, wide: 1, rows: 6 })}</div>${pot}<button class="btn">Send enquiry</button></form>
<div class="offices"><section><h2>Hamriyah, Sharjah</h2><p>Head office<br>HD33 &amp; 34, Hamriyah Free Zone Phase 1<br>PO Box 50034, Sharjah, UAE</p><p><a href="tel:+97165269292">+971 6 526 9292</a><br><a href="tel:+97165264588">+971 6 526 4588</a><br>Fax +971 6 526 4589</p></section>
<section><h2>Mussafah, Abu Dhabi</h2><p>Mussafah MN1<br>PO Box 132612, Abu Dhabi, UAE</p><p><a href="tel:+97124445852">+971 2 444 5852</a><br>Fax +971 6 526 4587</p></section><section><h2>Email</h2><p><a href="mailto:marketing@oceanoilfield.com">marketing@oceanoilfield.com</a><br><a href="mailto:jobs@oceanoilfield.com">jobs@oceanoilfield.com</a> for careers</p><p><a class="link" href="https://www.google.com/maps/search/?api=1&query=Ocean+Oilfield+Hamriyah+Free+Zone+Sharjah" rel="noopener">Open in Google Maps</a></p></section></div></div>` }); };

export const thanks = ({ title, text, path }) => layout({ title, path, desc: text, noindex: true, body: html`${head(title, text, html`<a class="btn" href="/">Back to the home page</a>`)}${hullNav()}` });
export const legal = p => layout({ title: p.title, path: '/' + p.slug, desc: `${p.title} for the Ocean Oilfield website.`, body: html`<section class="phead legal"><div class="wrap"><h1>${p.title}</h1><p class="when">Last updated ${fmt(p.updated_at)}</p></div></section><div class="wrap"><div class="prose legalprose">${md(p.body)}</div></div>` });
export const notFound = () => layout({ title: 'Page not found', path: '/404', desc: 'That page is not here.', noindex: true, body: html`${head('This one went overboard', 'The page you asked for is not here. It may have moved, or the link may be wrong.', html`<a class="btn" href="/">Back to the home page</a>`)}${hullNav()}` });
