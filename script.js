// All text and projects come from data/site.json and data/projects.json.
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const safeUrl = (v) => (/^\s*javascript:/i.test(v || '') ? '' : esc(v));
const slug = (p) => (p.id || p.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tags = (t) => '<ul class="tags">' + list(t).map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>';
const ext = 'target="_blank" rel="noopener noreferrer"';
const NO_IMAGE = 'assets/uploads/stocks.svg';

// Mobile menu
const menu = $('#menu');
const burger = $('.burger');
function setMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

function showCommon(site) {
  document.querySelectorAll('[data-cv]').forEach((a) => { a.hidden = !site.cv; if (site.cv) a.href = site.cv; });
  if (!list(site.experience).length) document.querySelectorAll('a[href$="#experience"]').forEach((a) => { a.parentElement.hidden = true; });
}

function showHome(site, projects) {
  document.querySelectorAll('[data-text]').forEach((el) => { el.textContent = site[el.dataset.text] || ''; el.hidden = !site[el.dataset.text]; });
  $('#headline').innerHTML = esc(site.headline || site.name).replace(/·/g, '<em>&middot;</em>');
  if (site.photo) $('#photo').src = site.photo;

  $('.cards').innerHTML = projects.map((p, i) => {
    const link = 'project.html?p=' + encodeURIComponent(slug(p));
    return `<article class="card" data-domain="${esc(p.domain)}" data-cap="${esc(list(p.capabilities).join('|'))}">
      <a class="cover" href="${link}" tabindex="-1" aria-hidden="true"><span class="no">${String(i + 1).padStart(2, '0')}</span>
        ${list(p.capabilities).length ? `<span class="badge">${esc(p.capabilities[0])}</span>` : ''}<img src="${safeUrl(p.cover) || NO_IMAGE}" alt="" loading="lazy"></a>
      <div class="card-body"><p class="eyebrow">${[p.domain, p.label].filter(Boolean).map(esc).join(' &middot; ')}</p>
        <h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>${p.finding ? `<p class="key">${esc(p.finding)}</p>` : ''}${tags(p.tools)}
        <div class="card-links"><a href="${link}" aria-label="Read case study: ${esc(p.title)}">Read case study &rarr;</a>
        ${p.github ? `<a href="${safeUrl(p.github)}" ${ext}>GitHub &#8599;</a>` : ''}</div></div></article>`;
  }).join('');
  setUpFilters(projects);

  $('#skills').innerHTML = list(site.skills).map((s, i) => `<article class="cap"><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(s.title)}</h3><p>${esc(s.description)}</p>${tags(s.tools)}</article>`).join('');
  $('#about-text').innerHTML = list(site.about).map((t) => `<p>${esc(t)}</p>`).join('');
  $('#stats').innerHTML = list(site.stats).map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('');
  $('#experience').hidden = !list(site.experience).length;
  $('#timeline').innerHTML = list(site.experience).map((j) => `<li><span class="when">${esc(j.dates)}</span><div><h3>${[j.title, j.organization].filter(Boolean).map(esc).join(' &middot; ')}</h3><p>${esc(j.description)}</p></div></li>`).join('');

  const row = (label, value, href, extra = '') => `<a class="row" href="${safeUrl(href)}" ${extra}><span>${label}</span><b>${value}</b></a>`;
  $('#contact-rows').innerHTML =
    (site.email ? row('Email', esc(site.email), 'mailto:' + site.email) : '') +
    (site.phone ? row('Phone', esc(site.phone), 'tel:' + site.phone.replace(/[^+\d]/g, '')) : '') +
    (site.linkedin ? row('LinkedIn', 'Connect &#8599;', site.linkedin, ext) : '') +
    (site.github ? row('GitHub', 'Explore repositories &#8599;', site.github, ext) : '') +
    (site.cv ? row('Curriculum vitae', 'Download CV &darr;', site.cv, 'download') : '') +
    (site.location ? `<p class="place">${esc(site.location)}</p>` : '');
}

// Filters are built from the categories your projects actually use
function setUpFilters(projects) {
  const chosen = { cap: 'All', domain: 'All' };
  const values = {
    cap: [...new Set(projects.flatMap((p) => list(p.capabilities)))],
    domain: [...new Set(projects.map((p) => p.domain).filter(Boolean))],
  };
  for (const group in values) {
    $('#f-' + group).insertAdjacentHTML('beforeend', ['All', ...values[group]].map((v) => `<button type="button" data-group="${group}" data-value="${esc(v)}">${esc(v)}</button>`).join(''));
  }
  const cards = document.querySelectorAll('.card');
  const buttons = document.querySelectorAll('[data-group]');
  function apply() {
    let shown = 0;
    cards.forEach((card) => {
      const fitsCap = chosen.cap === 'All' || card.dataset.cap.split('|').includes(chosen.cap);
      const fitsDomain = chosen.domain === 'All' || card.dataset.domain === chosen.domain;
      card.hidden = !(fitsCap && fitsDomain);
      if (!card.hidden) shown++;
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', chosen[b.dataset.group] === b.dataset.value));
    $('.cards').classList.toggle('filtered', shown < cards.length);
    $('#empty').hidden = shown > 0;
    $('#count').innerHTML = '<b>' + shown + '</b>' + (shown === 1 ? 'case study' : 'case studies');
  }
  buttons.forEach((b) => b.addEventListener('click', () => { chosen[b.dataset.group] = b.dataset.value; apply(); }));
  apply();
}

function showProject(site, projects) {
  const wanted = new URLSearchParams(location.search).get('p');
  const i = projects.findIndex((p) => slug(p) === wanted);
  if (i < 0) {
    $('#case').innerHTML = '<section class="hero case-hero"><div class="wrap"><h1>Project not found</h1><a class="btn" href="index.html#projects">See all projects</a></div></section>';
    return;
  }
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  document.title = p.title + ' | ' + site.name;
  const block = (cls, eyebrow, title, content) => `<section class="section ${cls}"><div class="wrap split"><div><p class="eyebrow">${eyebrow}</p><h2>${title}</h2></div><div>${content}</div></div></section>`;
  const facts = list(p.facts);
  const charts = list(p.charts).filter((c) => c.image);
  let out = `<section class="hero case-hero"><div class="wrap"><a class="back" href="index.html#projects">&larr; Back to selected work</a>
    <p class="kicker">${[p.domain, p.label].filter(Boolean).map(esc).join(' &middot; ')}</p><h1>${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p>${tags(p.tools)}
    ${p.github ? `<div class="actions"><a class="btn btn-ghost" href="${safeUrl(p.github)}" ${ext}>View on GitHub &#8599;</a></div>` : ''}</div></section>`;
  if (p.question || p.data || p.method) {
    out += block('paper', 'The question', esc(p.question), (p.data ? `<h3>Data</h3><p>${esc(p.data)}</p>` : '') + (p.method ? `<h3>Method</h3><p>${esc(p.method)}</p>` : ''));
  }
  if (facts.length || charts.length) {
    out += `<section class="section cream"><div class="wrap"><p class="eyebrow">Findings</p><h2>What the data showed</h2>
      <div class="facts">${facts.map((f) => `<div><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`).join('')}</div>
      <div class="figs">${charts.map((c) => `<figure><a href="${safeUrl(c.image)}"><img src="${safeUrl(c.image)}" alt="${esc(c.title)}"></a><figcaption>${esc(c.caption)}</figcaption></figure>`).join('')}</div></div></section>`;
  }
  if (list(p.recommendations).length) {
    out += block('navy', 'Recommendations', 'From findings to action.', '<ul class="recs">' + list(p.recommendations).map((x) => `<li>${esc(x)}</li>`).join('') + '</ul>');
  }
  const nextLink = next !== p ? `<p class="next"><a href="project.html?p=${encodeURIComponent(slug(next))}">Next case study: ${esc(next.title)} &rarr;</a></p>` : '';
  out += p.limits ? block('paper', 'Limits', 'What this does not show.', `<p>${esc(p.limits)}</p>${nextLink}`) : `<section class="section paper"><div class="wrap">${nextLink}</div></section>`;
  $('#case').innerHTML = out;
}

const load = (file) => fetch(file, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(file); return r.json(); });

Promise.all([load('data/site.json'), load('data/projects.json')]).then(([site, data]) => {
  const projects = list(data.projects).filter((p) => p.published !== false);
  showCommon(site);
  if ($('#case')) showProject(site, projects);
  else showHome(site, projects);

  // Content arrives after the page opens, so jump to the requested section again
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });

  const links = menu.querySelectorAll('a');
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.hash === '#' + entry.target.id));
  }), { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('main > section').forEach((s) => observer.observe(s));
}).catch(() => {
  $('#main').insertAdjacentHTML('afterbegin', '<p class="notice">The content could not be loaded. Check the files in the data folder, and view the site online rather than opening the file directly.</p>');
});
