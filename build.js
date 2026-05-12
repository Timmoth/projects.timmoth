#!/usr/bin/env node
// Regenerates index.html (plus og.svg, sitemap.xml, robots.txt) from
// projects.json. Pre-rendering the project list into the HTML makes the page
// crawler-friendly without JS; OG/Twitter/JSON-LD metadata makes it shareable
// and parseable by search engines.
//
//   node build.js

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const projects = JSON.parse(fs.readFileSync(path.join(ROOT, 'projects.json'), 'utf8'));

const SITE_URL    = 'https://projects.timmoth.com/';
const SITE_TITLE  = 'Weekend Projects — Tim Jones';
const SITE_TAG    = "A running list of things I've built in my spare time.";
const SITE_DESC   = 'Weekend coding projects by Tim Jones — chess engines, distributed compute, neural networks, libraries, developer tools, generative art and more. All open source.';
const AUTHOR_NAME = 'Tim Jones';
const AUTHOR_URL  = 'https://www.timmoth.com/';
const AUTHOR_GH   = 'https://github.com/Timmoth';

const ICON_GITHUB = '<svg class="source-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.27-1.69-1.27-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.76 2.69 1.25 3.34.96.1-.75.4-1.25.73-1.54-2.56-.29-5.24-1.28-5.24-5.71 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.47.11-3.07 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.6.23 2.78.11 3.07.74.81 1.18 1.84 1.18 3.1 0 4.44-2.69 5.41-5.25 5.7.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.56C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z"/></svg>';
const ICON_LINK   = '<svg class="source-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="m10 14 11-11"/></svg>';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatDate(unix) {
  return new Date(unix * 1000).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

function isoDay(unix) {
  return new Date(unix * 1000).toISOString().slice(0, 10);
}

// ---------- Cards / groups ----------
function renderCard(p) {
  const isGithub = (p.url || '').includes('github.com');
  const icon = isGithub ? ICON_GITHUB : ICON_LINK;
  const desc = p.description_short || p.description || '';
  const date = formatDate(p.created_at);
  const tags = (p.tags || []).map(t =>
    `<span class="tag" data-tag="${esc(t)}">${esc(t)}</span>`
  ).join('');

  return `        <a class="card" href="${esc(p.url)}" target="_blank" rel="noopener">
          <div class="card-top">
            <h2 class="name">${icon}<span>${esc(p.name)}</span></h2>
            <div class="date">${date}</div>
          </div>
          ${desc ? `<p class="desc">${esc(desc)}</p>` : ''}
          ${tags ? `<div class="tags">${tags}</div>` : ''}
        </a>`;
}

function renderGroups(list) {
  const groups = new Map();
  list.forEach(p => {
    const year = new Date(p.created_at * 1000).getFullYear();
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(p);
  });
  return [...groups.entries()].map(([year, items]) =>
    `      <section class="year-group">
        <div class="year-label">${year}</div>
        <div class="projects">
${items.map(renderCard).join('\n')}
        </div>
      </section>`
  ).join('\n');
}

// ---------- Derived metadata ----------
const sorted   = [...projects].sort((a, b) => b.created_at - a.created_at);
const newest   = sorted[0];
const oldest   = sorted[sorted.length - 1];
const lastMod  = Math.max(...sorted.map(p => p.modified_at || p.created_at));

// Top tags by frequency for the keywords meta and OG image
const tagCounts = new Map();
sorted.forEach(p => (p.tags || []).forEach(t => {
  const k = t.toLowerCase();
  tagCounts.set(k, (tagCounts.get(k) || 0) + 1);
}));
const topTags = [...tagCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .map(([t]) => t);

// ---------- OG image (1200x630 SVG) ----------
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${esc(SITE_TITLE)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d1210"/>
      <stop offset="1" stop-color="#11181a"/>
    </linearGradient>
    <pattern id="dots" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="#1f2a25"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#dots)" opacity="0.6"/>
  <rect x="0" y="0" width="6" height="630" fill="#34d399"/>
  <text x="80" y="220" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="84" font-weight="700" fill="#d6e0db">Weekend Projects</text>
  <text x="80" y="290" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="32" fill="#8a9690">${esc(SITE_TAG)}</text>
  <text x="80" y="540" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="28" fill="#34d399">${sorted.length} projects · ${new Date(oldest.created_at * 1000).getFullYear()}–${new Date(newest.created_at * 1000).getFullYear()}</text>
  <text x="80" y="580" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="24" fill="#5d6863">projects.timmoth.com  ·  ${esc(AUTHOR_NAME)}</text>
</svg>
`;

// ---------- JSON-LD ----------
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': SITE_URL,
  name: SITE_TITLE,
  headline: 'Weekend Projects',
  description: SITE_DESC,
  url: SITE_URL,
  inLanguage: 'en-GB',
  dateModified: isoDay(lastMod),
  keywords: topTags.join(', '),
  isPartOf: {
    '@type': 'WebSite',
    name: AUTHOR_NAME,
    url: AUTHOR_URL
  },
  author: {
    '@type': 'Person',
    name: AUTHOR_NAME,
    url: AUTHOR_URL,
    sameAs: [AUTHOR_GH]
  },
  primaryImageOfPage: {
    '@type': 'ImageObject',
    url: SITE_URL + 'og.svg',
    width: 1200,
    height: 630
  },
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: sorted.length,
    itemListOrder: 'https://schema.org/ItemListOrderDescending',
    itemListElement: sorted.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'SoftwareSourceCode',
        name: p.name,
        description: p.description_short || p.description || '',
        url: p.url,
        codeRepository: (p.url || '').includes('github.com') ? p.url : undefined,
        dateCreated: isoDay(p.created_at),
        dateModified: isoDay(p.modified_at || p.created_at),
        keywords: (p.tags || []).join(', '),
        author: { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_URL }
      }
    }))
  }
};

// ---------- HTML ----------
const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');

const html = `<!DOCTYPE html>
<html lang="en-GB">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(SITE_TITLE)}</title>
  <meta name="description" content="${esc(SITE_DESC)}">
  <meta name="author" content="${esc(AUTHOR_NAME)}">
  <meta name="keywords" content="${esc(topTags.join(', '))}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="theme-color" content="#0d1210">
  <link rel="canonical" href="${SITE_URL}">

  <!-- Open Graph -->
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(AUTHOR_NAME)}">
  <meta property="og:title" content="${esc(SITE_TITLE)}">
  <meta property="og:description" content="${esc(SITE_TAG)}">
  <meta property="og:url" content="${SITE_URL}">
  <meta property="og:locale" content="en_GB">
  <meta property="og:image" content="${SITE_URL}og.svg">
  <meta property="og:image:type" content="image/svg+xml">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(SITE_TITLE)}">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(SITE_TITLE)}">
  <meta name="twitter:description" content="${esc(SITE_TAG)}">
  <meta name="twitter:image" content="${SITE_URL}og.svg">
  <meta name="twitter:image:alt" content="${esc(SITE_TITLE)}">

  <!-- Discovery -->
  <link rel="sitemap" type="application/xml" href="${SITE_URL}sitemap.xml">
  <link rel="me" href="${AUTHOR_URL}">
  <link rel="me" href="${AUTHOR_GH}">
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='10' fill='%230d1210'/><text x='10' y='44' font-size='38' font-family='monospace' fill='%2334d399'>tj</text></svg>">

  <style>
${css}
  </style>

  <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
  </script>
</head>

<body>
  <div class="wrap">
    <header>
      <h1>Weekend Projects</h1>
      <p class="tagline">${esc(SITE_TAG)}</p>
    </header>

    <div class="controls">
      <div class="search">
        <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
        </svg>
        <input id="filter" type="search" placeholder="Filter…" autocomplete="off" spellcheck="false" aria-label="Filter projects">
      </div>
      <select id="sort" aria-label="Sort projects">
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
        <option value="name">A–Z</option>
      </select>
    </div>

    <div class="active-tags" id="activeTags"></div>

    <main id="projects">
${renderGroups(sorted)}
    </main>
  </div>

  <footer>
    Source on <a href="https://github.com/timmoth" target="_blank" rel="noopener">GitHub</a> ·
    <a href="${AUTHOR_URL}" target="_blank" rel="noopener">timmoth.com</a>
  </footer>

  <script type="application/json" id="projects-data">${JSON.stringify(sorted)}</script>
  <script src="app.js" defer></script>
</body>

</html>
`;

// ---------- sitemap.xml ----------
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${isoDay(lastMod)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

// ---------- robots.txt ----------
const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}sitemap.xml
`;

// ---------- write everything ----------
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
fs.writeFileSync(path.join(ROOT, 'og.svg'), ogSvg);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), robots);

console.log(`Generated index.html (${projects.length} projects), og.svg, sitemap.xml, robots.txt.`);
