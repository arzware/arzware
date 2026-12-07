# arzware.net: developer notes

The Arzware company website. Static, no dependencies, hosted on Cloudflare.

## Build and preview

```sh
npm run dev        # http://localhost:8080 — rebuilds on save and reloads the browser
npm run build      # writes dist/ once
```

`npm run dev` is `dev.mjs`: a dependency-free watcher + static server. It watches `src/`, `public/` and `build.mjs`,
reruns the build on every save and live-reloads open tabs. Use `node dev.mjs 3000` for another port.

## Publish (Cloudflare Pages, about 5 minutes)

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → pick `arzware/arzware`.
2. Production branch `main`. Framework preset **None**. Build command `node build.mjs`. Build output directory `dist`.
3. **Save and Deploy.** Then **Custom domains** → add `arzware.net` (and `www.arzware.net`, redirected to the apex).
4. In the domain's DNS, remove any old record that points arzware.net at the previous site so the Pages project takes over.
5. Google Search Console: add the `arzware.net` domain property, then submit `https://arzware.net/sitemap.xml`.

Every push to `main` redeploys automatically.

## Deploy options (Cloudflare)

- **Cloudflare Pages via Git (recommended):** connect this repo, build command `node build.mjs`, output directory `dist`. Every push to `main` deploys.
- **Or Workers:** `npx wrangler deploy` after building. `wrangler.jsonc` serves `./dist` with clean URLs and the custom 404 page.

Security headers and caching live in `public/_headers`. The build keeps the Content-Security-Policy hash for the one inline script (in `src/layout.html`) in sync automatically, and minifies `styles.css` in `dist`. If you add Cloudflare Web Analytics, add `https://static.cloudflareinsights.com` to `script-src` and `https://cloudflareinsights.com` to `connect-src` in the Content-Security-Policy there.

## Where things live

| What | Where |
|---|---|
| Page layout (head, header, footer slots) | `src/layout.html` |
| Header (with announcement bar), footer, closing CTA, logo | `src/partials/` |
| Pages | `src/pages/` (`about.html` becomes `/about/`; About also holds the approach: `#steps`, `#report`, `#ai`, `#build-or-connect`, `#principles`) |
| Products (Home and the Products and services page) | `src/data/products.mjs`, placed with `{{products:home}}` / `{{products:page}}` |
| The 9 service pages | `src/data/services.mjs` (copy) + `src/service-template.mjs` (layout); the list lives on `/services/` (Products and services) |
| Design system | `public/assets/styles.css` |
| Motion (WebGL ribbons and pillar art, rotating word), menu, tabs, contact form | `public/assets/site.js` |
| 3D map of the Arab world (Home, "Who you work with") | `public/assets/arab-map.js` (raw WebGL, no libraries); assets in `public/assets/map/`, rebuilt with `tools/map/build-map-assets.py` (see its header for the public-domain sources) |
| Redirects (`/approach/` now lives in `/about/`) | `public/_redirects` (Cloudflare), plus `public/approach/index.html` as a fallback for other hosts and `npm run dev` |
| Social share image and app icons | `public/og-image.png`, `public/icon-*.png`, `public/apple-touch-icon.png` |
| Logo (header and footer: mark + wordmark; intro loader: one transparent layer per colour) | `public/brand/arzware-mark.png`, `arzware-wordmark.png`, `loader-*.png`; markup in `src/partials/logo.html` and `loader.html` |

Placeholders available in any page or partial: `{{wa}}` (WhatsApp link with prefilled message), `{{waicon}}`, `{{logo}}`, `{{> partial-name}}`, `{{products:home}}`, `{{products:page}}`. The build fails if a placeholder is left unreplaced.

## Phones: keep pages short

Card grids stay two-up down to the smallest phones (How we work, products, services, steps, contact doors, footer links),
section padding shrinks with the screen (`--section` in `styles.css`), and decorative art gets smaller or is hidden.
When you add a section, check it at 390 px wide before shipping.

## SEO built in

- Unique title and meta description per page (`<!--meta {...} -->` at the top of each page; service pages from `src/data/services.mjs`).
- Canonical URLs, Open Graph and Twitter cards with `og-image.png` (1200 × 630).
- Structured data: `ProfessionalService` on every page, `WebSite` on Home, `Service` and `FAQPage` on service pages, `BreadcrumbList` on inner pages.
- `sitemap.xml` and `robots.txt` generated at build; the 404 page is `noindex`.

## Rules the copy follows

From `website-decisions.md` and `website-benchmark-and-blueprint.md` in the Arzware Drive:
introduce the company before asking for anything; plain, confident statements; no prices
("we quote after a short conversation"); no founder names, photos or team size; no invented
clients, numbers or testimonials; no compliance claims; Gulf first.

## Before launch

- Privacy and Terms need a lawyer's review (Lebanese Law 81/2018; UAE and Saudi PDPL exposure).
- Founder decisions still open: call length, response-time promise, whether the diagnosis is free or paid, POS position, referral commission disclosure, Digital First Aid scope.
