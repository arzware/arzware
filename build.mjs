// Arzware site builder. No dependencies: run with `node build.mjs`.
// Pages live in src/pages/*.html. Each starts with a meta comment:
//   <!--meta {"title": "...", "description": "...", "nav": "services", "noindex": false} -->
// Partials in src/partials are included with {{> name}}.
// Output goes to dist/ with clean URLs (services.html -> /services/).
// Service pages (/services/<slug>/) are generated from src/data/services.mjs via src/service-template.mjs.
// Anywhere in a page or partial: {{wa}} = WhatsApp link with prefilled text, {{waicon}} = WhatsApp icon.
// {{services}} = the compact list of services from src/data/service-cards.mjs.
// {{products:home}} / {{products:page}} / {{products:chips}} = the products from src/data/products.mjs.
// Arabic pages live in src/pages/ar/ with "lang": "ar" and "dir": "rtl" in their meta. They use a partial's
// "-ar" version when there is one (header-ar, footer-ar, ...); pages in both languages get hreflang links.
// Write normal links there (/about/): the build points them to the Arabic page when it exists (/ar/about/). Add data-en to a
// link to keep it on the English page. Arabic service pages come from src/data/services-ar.mjs.
// "updated": "YYYY-MM-DD" in a page's meta = when its words last changed; it becomes <lastmod> in the sitemap.

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { services, renderService } from './src/service-template.mjs';
import { LIVE_PAGES } from './src/data/services.mjs';
import { heroCard } from './src/hero-art.mjs';
import { productCards } from './src/data/products.mjs';
import { serviceCards } from './src/data/service-cards.mjs';
import { thesisScene } from './src/data/thesis-scene.mjs';

const SITE = 'https://arzware.net';
const SRC = 'src';
const OUT = 'dist';
const VERSION = Date.now().toString(36);

const read = (p) => readFileSync(p, 'utf8');
const partial = (name) => read(join(SRC, 'partials', `${name}.html`)).trim();
const layout = read(join(SRC, 'layout.html'));
const logo = partial('logo');
const WA = 'https://wa.me/96181901378?text=' + encodeURIComponent("Hi Arzware, I'd like to talk about my business.");
const WA_DFA = 'https://wa.me/96181901378?text=' + encodeURIComponent("Hi Arzware, I'd like to ask about Digital First Aid.");
const WA_AR = 'https://wa.me/96181901378?text=' + encodeURIComponent('مرحباً، أودّ التحدث معكم عن عملي.');
// The note the language switch opens on a page that has no version in the other language yet.
const WA_DFA_AR = 'https://wa.me/96181901378?text=' + encodeURIComponent('مرحباً، أودّ الاستفسار عن برنامج الإسعافات الأولية الرقمية.');
const NOTE_AR = `<div class="lang-note" id="lang-note" tabindex="-1" lang="ar" dir="rtl"><p>هذه الصفحة غير متوفرة بالعربية بعد.</p><p class="lang-note-sub" lang="en" dir="ltr">This page isn't in Arabic yet.</p><a class="link-arrow" href="/ar/" hreflang="ar">الصفحة الرئيسية بالعربية</a></div>`;
const NOTE_EN = `<div class="lang-note" id="lang-note" tabindex="-1" lang="en" dir="ltr"><p>This page isn't in English yet.</p><p class="lang-note-sub" lang="ar" dir="rtl">هذه الصفحة غير متوفرة بالإنجليزية بعد.</p><a class="link-arrow" href="/" hreflang="en">English homepage</a></div>`;
const AR_PRELOAD = ['400', '700'].map((w) => `<link rel="preload" href="/assets/fonts/ibm-plex-sans-arabic-${w}.woff2" as="font" type="font/woff2" crossorigin>`).join('\n');
const WAICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.6c0 3 2.4 6.4 6.2 6.9l1.2-1.4-1.9-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-1.9z"/></svg>';
const SITE_DESCRIPTION = "Arzware researches how a business works, then sets up the websites, WhatsApp assistants, CRM and AI tools it needs. Based in Beirut, working with businesses in Lebanon, the UAE and Saudi Arabia.";

const org = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITE}/#organization`,
  name: 'Arzware',
  url: SITE,
  logo: `${SITE}/icon-512.png`,
  image: `${SITE}/og-image-v2.jpg`,
  email: 'support@arzware.net',
  telephone: '+96181901378',
  address: { '@type': 'PostalAddress', addressLocality: 'Beirut', addressCountry: 'LB' },
  areaServed: ['LB', 'AE', 'SA'],
  knowsLanguage: ['en', 'ar'],
  sameAs: ['https://www.linkedin.com/company/arzware', 'https://github.com/arzware'],
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: 'support@arzware.net', telephone: '+96181901378', availableLanguage: ['en', 'ar'] }],
  description: SITE_DESCRIPTION,
};

function pagesIn(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? pagesIn(p) : f.endsWith('.html') ? [p] : [];
  });
}

function urlFor(file) {
  const rel = relative(join(SRC, 'pages'), file).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (/(^|\/)404\.html$/.test(rel)) return `/${rel}`;   // each language has its own; Cloudflare serves the nearest one
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel.replace(/\.html$/, '')}/`;
}

function outFor(url) {
  if (url.endsWith('/404.html')) return join(OUT, url);
  return join(OUT, url, 'index.html');
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync('public', OUT, { recursive: true });


// Section rhythm: every light section gets white or cream, the opposite of the section above it.
// Dark (bg-ink, proof), saffron (cta-section) and hero sections keep their own colour.
const FIXED = ['hero', 'page-hero', 'bg-ink', 'proof', 'cta-section'];
const TONES = ['bg-white', 'bg-cream', 'bg-warm', 'bg-mist', 'bg-mist2', 'tight'];
function cards(html) {
  return html.replace(/<section class="page-hero"([^>]*)>\s*<div class="wrap">([\s\S]*?)<\/div>\s*<\/section>/g, (_, attrs, inner) => heroCard(attrs, inner.trim()));
}
function rhythm(html) {
  let prev = 'hero';
  return html.replace(/<section class="([^"]*)"/g, (m, cls) => {
    const list = cls.split(/\s+/).filter(Boolean);
    if (list.some((c) => FIXED.includes(c))) {
      prev = list.includes('cta-section') ? 'saffron' : list.some((c) => c === 'hero' || c === 'page-hero') ? 'hero' : 'ink';
      return m;
    }
    const tone = prev === 'white' ? 'cream' : 'white';
    prev = tone;
    return `<section class="${list.filter((c) => !TONES.includes(c)).concat(`bg-${tone}`).join(' ')}"`;
  });
}

// Services without a page of their own yet (see LIVE_PAGES in src/data/services.mjs)
const live = services.filter((s) => LIVE_PAGES.includes(s.slug));
const archived = services.filter((s) => !LIVE_PAGES.includes(s.slug)).map((s) => s.slug);
{
  const unknown = LIVE_PAGES.filter((slug) => !services.some((s) => s.slug === slug));
  if (unknown.length) throw new Error(`LIVE_PAGES in src/data/services.mjs has an unknown service: ${unknown.join(', ')}`);
}
// Links to them go to their place in the list on /services/ (src/data/service-cards.mjs) instead.
const toCards = (html) => archived.reduce((h, slug) => h.replaceAll(`href="/services/${slug}/"`, `href="/services/#${slug}"`), html);

const URLS = new Set([...pagesIn(join(SRC, 'pages')).map(urlFor), ...live.flatMap((s) => [`/services/${s.slug}/`, `/ar/services/${s.slug}/`])]);
// Internal links on an Arabic page go to the Arabic version of the target when there is one.
const toArabic = (html) => html.replace(/<a\b[^>]*>/g, (tag) => (/\sdata-en\b/.test(tag)
  ? tag.replace(/\sdata-en\b/, '')
  : tag.replace(/href="(\/[^"#]*)/, (m, path) => (!path.startsWith('/ar/') && URLS.has(`/ar${path}`) ? `href="/ar${path}` : m))));
const sitemap = [];

function emit(url, meta, body, pageJsonld = []) {
  const is404 = url.endsWith('/404.html');
  const canonical = `${SITE}${is404 ? '/' : url}`;
  const noindex = meta.noindex || is404;
  const L = meta.lang === 'ar' ? 'ar' : 'en';
  const P = (n) => (L === 'ar' && existsSync(join(SRC, 'partials', `${n}-ar.html`)) ? partial(`${n}-ar`) : partial(n));
  // The same page in the other language: /ar/x/ <-> /x/. Without one, the language switch stays on this page and opens a
  // short note ({{langnote}}) that links to the other language's home page. The 404 page links to that home page directly.
  const twin = L === 'ar' ? url.replace(/^\/ar\//, '/') : `/ar${url}`;
  const hasTwin = !is404 && URLS.has(twin);
  const noteHere = !hasTwin && !is404;
  const langHref = hasTwin ? twin : (noteHere ? '#lang-note' : (L === 'ar' ? '/' : '/ar/'));
  const alternates = hasTwin
    ? [['en', L === 'en' ? url : twin], ['ar', L === 'ar' ? url : twin], ['x-default', L === 'en' ? url : twin]]
        .map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${u}">`).join('\n')
        + `\n<meta property="og:locale:alternate" content="${L === 'ar' ? 'en_GB' : 'ar_AR'}">`
    : '';
  const expand = (t) => t.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => expand(P(n)))
    .replace(/\{\{products:(home|page|chips)\}\}/g, (_, mode) => productCards(mode, L))
    .replace('{{services}}', () => serviceCards(L))
    .replace('{{thesis-scene}}', () => thesisScene(L));
  const header = P('header').replace(/\{\{cur:(\w+)\}\}/g, (_, k) => (k === meta.nav ? ' aria-current="page"' : ''));
  const crumbs = [];
  if (url === '/' || url === '/ar/') {
    crumbs.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Arzware', url: `${SITE}${url}`, inLanguage: L, publisher: { '@id': `${SITE}/#organization` } });
  } else if (!is404) {
    const parts = url.split('/').filter((x) => x && x !== 'ar');
    const items = [{ name: L === 'ar' ? 'الرئيسية' : 'Home', item: `${SITE}${L === 'ar' ? '/ar/' : '/'}` }];
    if (parts[0] === 'services' && parts.length > 1) items.push({ name: L === 'ar' ? 'المنتجات والخدمات' : 'Products and services', item: `${SITE}${L === 'ar' ? '/ar' : ''}/services/` });
    items.push({ name: meta.crumb || meta.title.split(' · ')[0].split(':')[0], item: canonical });
    crumbs.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: x.item })) });
  }
  const extra = (meta.jsonld ? [].concat(meta.jsonld) : []).concat(pageJsonld, crumbs)
    .map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n');

  const local = (h) => (L === 'ar' ? toArabic(toCards(h)) : toCards(h));
  const html = layout
    .replace('{{header}}', () => local(header))
    .replace('{{footer}}', () => local(P('footer')))
    .replace('{{content}}', () => local(rhythm(cards(expand(body))).trim()))
    .replace('{{pagejsonld}}', () => extra)
    .replace('{{pagehead}}', () => (meta.loader ? `<script src="/assets/loader.js?v=${VERSION}" data-cfasync="false"></script>` : ''))
    .replace('{{loader}}', () => (meta.loader ? partial('loader') : ''))
    .replace('{{pagescripts}}', () => (meta.scripts || []).map((src) => `<script src="${src}?v=${VERSION}" defer></script>`).join('\n'))
    .replace('{{jsonld}}', () => JSON.stringify(org))
    .replaceAll('{{logo}}', logo)
    .replaceAll('{{wa-dfa}}', (L === 'ar' ? WA_DFA_AR : WA_DFA).replace(/'/g, '%27'))
    .replaceAll('{{wa}}', (L === 'ar' ? WA_AR : WA).replace(/'/g, '%27'))
    .replaceAll('{{waicon}}', WAICON)
    .replaceAll('{{title}}', meta.title)
    .replaceAll('{{description}}', meta.description.replace(/"/g, '&quot;'))
    .replaceAll('{{canonical}}', canonical)
    .replaceAll('{{robots}}', noindex ? 'noindex, follow' : 'index, follow')
    .replaceAll('{{lang}}', meta.lang || 'en')
    .replaceAll('{{dir}}', meta.dir || 'ltr')
    .replace('{{alternates}}', () => alternates)
    .replace('{{fontpreload}}', () => (L === 'ar' ? AR_PRELOAD : ''))
    .replaceAll('{{langlink}}', langHref)
    .replace('{{langnote}}', () => (noteHere ? (L === 'ar' ? NOTE_EN : NOTE_AR) : ''))
    .replaceAll('{{oglocale}}', L === 'ar' ? 'ar_AR' : 'en_GB')
    .replaceAll('{{ogimage}}', `${SITE}/${L === 'ar' ? 'og-image-ar.jpg' : 'og-image-v2.jpg'}`)
    .replaceAll('{{ogalt}}', L === 'ar' ? 'Arzware: استوديو أبحاث يبني.' : 'Arzware: a research studio that builds.')
    .replaceAll('{{skip}}', L === 'ar' ? 'انتقل إلى المحتوى' : 'Skip to content')
    .replaceAll('{{version}}', VERSION);

  // The 404 page is not a copy of Home: no canonical or og:url.
  const finalHtml = is404
    ? html.replace(/<link rel="canonical"[^>]*>\n/, '').replace(/<meta property="og:url"[^>]*>\n/, '')
    : html;
  const left = finalHtml.match(/\{\{[^}]+\}\}/);
  if (left) throw new Error(`Unreplaced placeholder ${left[0]} in ${url}`);
  const out = outFor(url);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, finalHtml);
  if (!noindex) sitemap.push({ loc: canonical, updated: meta.updated });
  console.log(`built ${url}`);
}

for (const file of pagesIn(join(SRC, 'pages'))) {
  const src = read(file);
  const m = src.match(/^<!--meta\s+([\s\S]*?)\s*-->/);
  if (!m) throw new Error(`Missing meta comment in ${file}`);
  emit(urlFor(file), JSON.parse(m[1]), src.slice(m[0].length));
}

for (const s of live) {
  for (const lang of ['en', 'ar']) {
    const { meta, content, jsonld } = renderService(s, lang);
    emit(`${lang === 'ar' ? '/ar' : ''}/services/${s.slug}/`, meta, content, jsonld);
  }
}

// <lastmod> comes from each page's "updated" date, never from the build date (that is not when the content changed).
writeFileSync(
  join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map(({ loc, updated }) => `  <url><loc>${loc}</loc>${updated ? `<lastmod>${updated}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`
);
if (!existsSync(join(OUT, 'robots.txt'))) {
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
}
// /about -> /about/ as a permanent redirect (301). Without these, Cloudflare answers with a temporary one (307).
{
  const rp = join(OUT, '_redirects');
  const rules = [...URLS].filter((u) => u !== '/' && u.endsWith('/')).map((u) => `${u.slice(0, -1)} ${u} 301`);
  // Archived service pages: a temporary redirect (302), because the pages are meant to come back.
  const away = archived.flatMap((slug) => ['', '/ar'].flatMap((l) => ['', '/'].map((end) => `${l}/services/${slug}${end} ${l}/services/#${slug} 302`)));
  writeFileSync(rp, `${existsSync(rp) ? read(rp).trimEnd() : ''}\n${rules.concat(away).join('\n')}\n`);
}
// Keep the CSP script hash in dist/_headers in sync with the inline script in the layout.
{
  const inline = (layout.match(/<script>([^<]*)<\/script>/) || [])[1];
  const hp = join(OUT, '_headers');
  if (inline && existsSync(hp)) {
    const hash = createHash('sha256').update(inline).digest('base64');
    writeFileSync(hp, read(hp).replace(/'sha256-[^']+'/, `'sha256-${hash}'`));
  }
}
// Minify the stylesheet in dist (comments and whitespace only; keeps descendant spaces before ':').
{
  const cssPath = join(OUT, 'assets', 'styles.css');
  const before = read(cssPath);
  const min = before
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    .trim();
  writeFileSync(cssPath, min);
  console.log(`css ${before.length} -> ${min.length} bytes`);
}
console.log(`done: ${sitemap.length} pages in sitemap`);
