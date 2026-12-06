# GitHub Pages deploy error (404) and fix

## What happened

After PR #1 (new logo) was merged into `main`, the GitHub Actions run **pages build and deployment** showed a red X:

```
Error: Creating Pages deployment failed
Error: HttpError: Not Found
Error: Failed to create deployment (status: 404) with build version 66586c1...
Ensure GitHub Pages has been enabled: https://github.com/arzware/arzware/settings/pages
```

The `build` and `report-build-status` jobs passed. Only the `deploy` job failed, at the "Deploy to GitHub Pages" step.

## Cause

GitHub's built-in Pages workflow runs on every push to `main` while Pages is switched on in the repository settings. The deploy step returned 404 because Pages was no longer enabled (or was being reconfigured) at the moment it ran.

It had nothing to do with the code change. It also does not affect arzware.net: the site is built with `node build.mjs` and served by **Cloudflare** (see `DEVELOPMENT.md`). GitHub Pages would only publish the raw repo files at `arzware.github.io/arzware`, not the built `dist/`.

## Fix applied

GitHub Pages was turned off, since Cloudflare hosts the site:

1. Open https://github.com/arzware/arzware/settings/pages
2. Under **Build and deployment → Source**, set it to **None** and save.

New pushes no longer start a Pages run. The old failed run stays in the history.

## If you want GitHub Pages to host the site instead

1. In the same settings page, set **Source** to **GitHub Actions**.
2. Add a workflow that runs `node build.mjs` and publishes `dist/` with `actions/upload-pages-artifact` and `actions/deploy-pages`.
3. The site would then be served from the `/arzware/` subpath, so absolute links such as `/assets/...` would need adjusting.

## How to check the real deployment

1. Cloudflare dashboard → **Workers & Pages → arzware → Deployments**: the latest commit should be green.
2. Open https://arzware.net and hard refresh (Ctrl+Shift+R) to bypass cached icons.
