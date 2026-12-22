// The services block on /services/: {{services}} in a page. One compact grid; order here is the order on the page.
// Names come from services.mjs / services-ar.mjs. Lines: one short, concrete promise each, no hype, no prices.
// Icons: 32 x 32 line drawings. class "a" = accent colour. "m1", "m2", "m3" = the parts that move (styles.css, .svx).
import { LIVE_PAGES, services } from './services.mjs';
import { servicesAr } from './services-ar.mjs';

const p = (d, cls = '') => `<path pathLength="1"${cls ? ` class="${cls}"` : ''} d="${d}"/>`;

const CARDS = [
  { slug: 'business-diagnosis', key: 'scan', first: true,
    en: "We find what's costing you customers.",
    ar: 'نكتشف ما الذي يجعلك تخسر العملاء.',
    art: `<g class="m1">${p('M22 14a8 8 0 1 1-16 0 8 8 0 0 1 16 0z')}${p('M20 20l6.5 6.5')}${p('M9.5 14h2l1.5-3 2 6 1.5-3h2', 'a m2')}</g>` },
  { slug: 'websites', key: 'web',
    en: 'Found on Google, booked from a phone.',
    ar: 'يجدك العميل على Google ويحجز من هاتفه.',
    art: `${p('M7 6h18a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z')}${p('M4 12h24')}${p('M8.5 17h8', 'm2')}${p('M8.5 21.5h5', 'm2')}${p('M19 16.5l6.2 2.4-2.7 1-1 2.7z', 'a m1')}` },
  { slug: 'whatsapp-assistants', key: 'chat',
    en: "Replies at 2 a.m., so you don't.",
    ar: 'يرد في الثانية ليلاً، بدلاً منك.',
    art: `${p('M16 5a11 11 0 1 1-5.5 20.5L5 27l1.6-5.3A11 11 0 0 1 16 5z')}<g class="a dots">${p('M11.4 16h.01', 'm1')}${p('M16 16h.01', 'm2')}${p('M20.6 16h.01', 'm3')}</g>` },
  { slug: 'pos-setup', key: 'pos',
    en: 'Know what sold today, without counting.',
    ar: 'اعرف ماذا بعت اليوم، دون عدّ.',
    art: `<g class="a m1">${p('M10 14V4.5l2 1.3 2-1.3 2 1.3 2-1.3 2 1.3 2-1.3V14')}${p('M13 9.5h6')}</g><path class="solid" pathLength="1" d="M9 13h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z"/><g class="dots">${p('M11.5 18h.01')}${p('M16 18h.01')}${p('M20.5 18h.01')}${p('M11.5 22.3h.01')}${p('M16 22.3h.01')}${p('M20.5 22.3h.01')}</g>` },
  { slug: 'cafe-restaurant-package', key: 'cafe',
    en: 'QR menu, orders and POS, connected.',
    ar: 'قائمة QR وطلبات واتساب ونقاط بيع، مترابطة.',
    art: `${p('M6 14h16v5.5a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z')}${p('M22 16h1.6a3.2 3.2 0 0 1 0 6.4h-2')}${p('M11 10.5c0-2.4 2-2.4 2-5', 'a m1')}${p('M16 10.5c0-2.4 2-2.4 2-5', 'a m2')}` },
  { slug: 'crm-setup', key: 'crm',
    en: 'No lead forgotten in a chat.',
    ar: 'لا عميل محتمل يضيع بين المحادثات.',
    art: `${p('M7 7h18a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z')}${p('M13.4 13.6a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0z')}${p('M7.2 21c.5-2.3 1.8-3.4 3.8-3.4s3.3 1.1 3.8 3.4')}${p('M19 13h5')}${p('M18.6 18.8l1.9 1.9 3.6-3.7', 'a m1')}` },
  { slug: 'workspace-ai-setup', key: 'desk',
    en: 'Work email, shared files, clear AI rules.',
    ar: 'بريد وملفات مشتركة وقواعد للذكاء الاصطناعي.',
    art: `${p('M7 5h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'm1')}${p('M20 5h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'm2')}${p('M7 18h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z', 'm2')}${p('M22.5 17c.6 3.5 2 4.9 5.5 5.5-3.5.6-4.9 2-5.5 5.5-.6-3.5-2-4.9-5.5-5.5 3.5-.6 4.9-2 5.5-5.5z', 'a m3')}` },
  { slug: 'care-plans', key: 'care',
    en: 'Updates, backups and fixes, monthly.',
    ar: 'تحديثات ونسخ احتياطي وإصلاحات، شهرياً.',
    art: `<g class="m1">${p('M26.5 16a10.5 10.5 0 0 1-18.7 6.6')}${p('M5.5 16a10.5 10.5 0 0 1 18.7-6.6')}${p('M24.6 4.8v4.8h-4.8')}${p('M7.4 27.2v-4.8h4.8')}</g>${p('M12.3 16.2l2.6 2.6 4.8-5', 'a m2')}` },
  { slug: 'apps-custom-software', key: 'code',
    en: 'Built only when nothing ready-made fits.',
    ar: 'نبنيها فقط حين لا تكفي الأدوات الجاهزة.',
    art: `${p('M10.5 9l-7 7 7 7', 'm1')}${p('M21.5 9l7 7-7 7', 'm2')}${p('M18.6 6.5l-5.2 19', 'a m3')}` },
];

for (const s of services) if (!CARDS.some((c) => c.slug === s.slug)) throw new Error(`src/data/service-cards.mjs: no card for ${s.slug}`);

export function serviceCards(lang = 'en') {
  const ar = lang === 'ar';
  const item = (c) => {
    const s = services.find((x) => x.slug === c.slug);
    const name = ar ? servicesAr[c.slug].name : s.name;
    const title = LIVE_PAGES.includes(c.slug) ? `<a href="/services/${c.slug}/">${name}</a>` : name;
    return `<li id="${c.slug}" class="k-${c.key}"><span class="svx-ic"><svg viewBox="0 0 32 32" aria-hidden="true">${c.art}</svg></span><div><h3>${title}${c.first ? ` <span class="svx-tag">${ar ? 'ابدأ من هنا' : 'Start here'}</span>` : ''}</h3><p>${c[lang]}</p></div></li>`;
  };
  return `<ul class="svx rv">\n      ${CARDS.map(item).join('\n      ')}\n    </ul>`;
}
