// The drawing under "We research first. Then we build." on the home page: {{thesis-scene}} in a page.
// Four clues about a business lie around in a mess. A magnifier goes over them and numbers what it finds, then the same
// four pieces fly into place as a working website. Drawn as its finished state; the motion is in styles.css (.scene-t)
// and starts when site.js adds .play to the section. An illustration only: no client, no real figures.

const star = (x, y, r, fill) => {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`; });
  return `<path d="M${pts.join('L')}Z" fill="${fill}"/>`;
};
const bar = (x, y, w, h = 9, fill = '#dde5e4') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>`;
const TEAL = '#12877a', MINT = '#d5f1ea', INK = '#0f2427', SAF = '#ffb23f', CORAL = '#ff6f5b';

export function thesisScene(lang = 'en') {
  const ar = lang === 'ar';
  const t = ar ? { open: 'هل أنتم مفتوحون؟', yes: 'نعم، حتى 11', closed: 'مغلق؟', now: 'مفتوح الآن', alt: 'رسم متحرك: نفحص تقييمات عمل ما ورسائله وصفحته على Google وطلباته، ثم تتحول القطع نفسها إلى موقع يعمل.' }
    : { open: 'Are you open?', yes: 'Yes, until 11', closed: 'Closed?', now: 'Open now', alt: "Animation: a business's reviews, messages, Google listing and orders are examined one by one, then the same pieces become a working website." };
  // In Arabic the line art of each card is mirrored; the words are not.
  const m = (s) => (ar ? `<g transform="translate(212 0) scale(-1 1)">${s}</g>` : s);
  const X = (x) => (ar ? 212 - x : x);
  const text = (x, y, s, fill, anchor = 'middle') => `<text x="${X(x)}" y="${y}" text-anchor="${anchor}" fill="${fill}">${s}</text>`;
  const tick = (x, y, c = '#fff', w = 2.6) => `<path d="M${x - 5} ${y}l3.6 3.7 6.6-7.200" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  const review = m(`${[0, 1, 2, 3, 4].map((i) => star(31 + i * 24, 32, 10, i < 2 ? SAF : '#dde5e4')).join('')}${bar(21, 53, 150)}`)
    + `<g class="bef">${m(bar(21, 71, 104))}</g>`
    + `<g class="aft">${m(`<path d="M26 66v11a6 6 0 0 0 6 6h7" fill="none" stroke="${TEAL}" stroke-width="2.4" stroke-linecap="round"/><rect x="45" y="71" width="132" height="24" rx="12" fill="${MINT}"/>${bar(57, 79, 84, 8, TEAL)}`)}</g>`;
  const chat = `${m(`<rect x="18" y="16" width="146" height="36" rx="13" fill="#e9efee"/>`)}${text(91, 40, t.open, INK)}`
    + `<g class="bef">${m(`<circle cx="180" cy="34" r="6" fill="${CORAL}"/>${bar(22, 70, 60, 7)}`)}</g>`
    + `<g class="aft">${m(`<rect x="62" y="60" width="132" height="36" rx="13" fill="${INK}"/>`)}${text(128, 84, t.yes, '#fff')}</g>`;
  const pin = `<rect x="18" y="20" width="50" height="50" rx="14" fill="#fff1d9"/><path d="M43 60c-8-8.500-12-13.500-12-19a12 12 0 0 1 24 0c0 5.500-4 10.500-12 19z" fill="${SAF}"/><circle cx="43" cy="41" r="4.600" fill="#fff"/>`;
  const place = `${m(`${pin}${bar(80, 26, 104, 10, '#c5d1cf')}`)}`
    + `<g class="bef">${m(`<rect x="80" y="48" width="92" height="32" rx="16" fill="#ffe3de"/>`)}${text(126, 70, t.closed, '#b9402f')}</g>`
    + `<g class="aft">${m(`<rect x="80" y="48" width="112" height="32" rx="16" fill="${MINT}"/>`)}${text(136, 70, t.now, '#0b5f56')}</g>`;
  const row = (y, w, r) => `<g class="bef">${m(`<g transform="rotate(${r} 100 ${y})"><rect x="22" y="${y - 8}" width="17" height="17" rx="5" fill="none" stroke="#b9c6c4" stroke-width="2"/>${bar(50, y - 4, w)}</g>`)}</g>`
    + `<g class="aft">${m(`<rect x="22" y="${y - 8}" width="17" height="17" rx="5" fill="${TEAL}"/>${bar(50, y - 4, w)}`)}${tick(X(30.500), y, '#fff', 2.200)}</g>`;
  const orders = row(28, 118, -3) + row(55, 86, 2) + row(82, 104, -2);

  // [docked place, content, number]. Where each one starts in the mess is in styles.css (.tc1 to .tc4).
  const cards = [
    [[286, 58], chat, 1],
    [[62, 180], place, 2],
    [[62, 58], review, 3],
    [[286, 180], orders, 4],
  ].map(([[dx, dy], inner, n]) => `<g transform="translate(${dx} ${dy})"><g class="tc tc${n}"><g class="tc-in"><rect x="0" y="4" width="212" height="110" rx="16" fill="#0f2427" opacity=".07"/><rect width="212" height="110" rx="16" fill="#fff" stroke="#dfe7e5" stroke-width="1.500"/>${inner}<g class="tb"><circle cx="${X(200)}" cy="6" r="14" fill="${SAF}"/><text class="num" x="${X(200)}" y="11.500" text-anchor="middle" fill="${INK}">${n}</text></g><g class="tk-done"><circle cx="${X(200)}" cy="6" r="14" fill="${TEAL}"/>${tick(X(200) + 0.500, 6)}</g></g></g></g>`).join('\n        ');

  return `<svg class="scene-t" viewBox="38 -8 484 334" role="img" aria-label="${t.alt}">
        <g class="tf"><rect class="tf-line" pathLength="1" x="40" y="4" width="480" height="312" rx="22"/><g class="tf-bar"><circle cx="62" cy="28" r="5" fill="${CORAL}"/><circle cx="79" cy="28" r="5" fill="${SAF}"/><circle cx="96" cy="28" r="5" fill="${TEAL}"/><rect x="180" y="16" width="200" height="25" rx="12.500" fill="#f1f5f4"/><text class="url" x="280" y="33.500" text-anchor="middle" fill="#5a6e70">yourbusiness.com</text></g></g>
        ${cards}
        <g class="lens"><circle r="46" fill="#fff" fill-opacity=".28"/><circle r="46" fill="none" stroke="${INK}" stroke-width="7"/><path d="M-28 -18a34 34 0 0 1 18-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M34 34l30 30" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M46 46l18 18" stroke="${SAF}" stroke-width="13" stroke-linecap="round"/></g>
      </svg>`.replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');
}
