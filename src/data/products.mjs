// Arzware's own products, shown on Home ({{products:home}}) and on the Products and services page
// ({{products:page}}). Same voice as services.mjs: plain, no prices, no compliance claims,
// nothing promised that a product page or a scope doesn't back up.

const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const products = [
  {
    slug: 'pos',
    name: 'POS',
    nameAr: 'نظام نقاط البيع',
    tint: '',
    icon: icon('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/>'),
    short: "Orders, payments and stock in one place, with the day's sales ready when you close.",
    shortAr: 'الطلبات والمدفوعات والمخزون في مكان واحد، ومبيعات اليوم جاهزة عند الإغلاق.',
  },
  {
    slug: 'accounting',
    name: 'Accounting system',
    nameAr: 'نظام المحاسبة',
    tint: 'tk-violet',
    icon: icon('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    short: 'Invoices, expenses and your books in one system, with reports you can read.',
    shortAr: 'الفواتير والمصاريف والدفاتر في نظام واحد، مع تقارير سهلة القراءة.',
  },
  {
    slug: 'school-management',
    name: 'School management system',
    nameAr: 'نظام إدارة المدارس',
    tint: 'tk-mint',
    icon: icon('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>'),
    short: 'Students, classes, attendance and fees, run from one system.',
    shortAr: 'الطلاب والصفوف والحضور والأقساط، تُدار من نظام واحد.',
  },
  {
    slug: 'cyber-security',
    name: 'Cyber security tools',
    nameAr: 'أدوات الأمن السيبراني',
    tint: 'tk-coral',
    icon: icon('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    short: 'Tools that check your systems for weak spots, before someone else finds them.',
    shortAr: 'أدوات تفحص أنظمتك بحثاً عن نقاط الضعف، قبل أن يجدها غيرك.',
  },
];

// mode "home": each card links to its place on the Products and services page.
// mode "page": each card is an anchor target there (#pos, #accounting, ...).
// mode "chips": a compact row of icon + name links (home page "Our products" band).
export function productCards(mode, lang = 'en') {
  if (mode === 'chips') {
    const chip = (p) => `<li><a class="pchip${p.tint ? ` ${p.tint}` : ''}" href="/services/#${p.slug}"><span class="tk-ic">${p.icon}</span>${lang === 'ar' && p.nameAr ? p.nameAr : p.name}</a></li>`;
    return `<ul class="pchips">\n          ${products.map(chip).join('\n          ')}\n        </ul>`;
  }
  const card = (p) => {
    const inner = `<span class="tk-ic">${p.icon}</span><b>${lang === 'ar' ? p.nameAr : p.name}</b><span class="tk-d">${lang === 'ar' ? p.shortAr : p.short}</span>`;
    const cls = `tk product${p.tint ? ` ${p.tint}` : ''}`;
    return mode === 'home'
      ? `<li><a class="${cls}" href="/services/#${p.slug}">${inner}<span class="link-arrow" aria-hidden="true">${lang === 'ar' ? 'المزيد' : 'More'}</span></a></li>`
      : `<li class="${cls}" id="${p.slug}">${inner}</li>`;
  };
  return `<ul class="toolkit products rv">\n      ${products.map(card).join('\n      ')}\n    </ul>`;
}
