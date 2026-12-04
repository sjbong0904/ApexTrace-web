# ApexTrace web

The website at https://apextrace.sinizlab.com: look up an Apex Legends player's matches recorded by the ApexTrace desktop app.

It runs as a Cloudflare Worker (`apextrace-web`) that serves the built React site. Requests to `/api/*` go to the separate `apextrace-api` Worker through a service binding, so this repository holds no server secrets.

The UI code started as a copy of the web view in the ApexTrace app (`src/web`) and now changes independently.

## Develop

```
npm install
npm run dev        # Vite dev server (API calls need `npm run preview` or a running API)
npm run preview    # build, then run the Worker locally with wrangler
npm run lint
npm run build
```

## Deploy

Pushing to `main` builds and deploys through GitHub Actions (`.github/workflows/deploy.yml`). Pull requests only build.

Repository secrets used by the workflow:

| Secret | What |
|---|---|
| `CLOUDFLARE_API_TOKEN` | API token with Workers Scripts edit permission for the account |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |

`src/lib/supabase.ts` contains the Supabase anon key. It is the public client key that ships in the browser bundle; row-level security decides what it can read.

## Planning and releases

Work is tracked in GitHub Issues, grouped into one Milestone per version. Versions, `CHANGELOG.md` and GitHub Releases come from release-please, so commit subjects start with `feat:`, `fix:`, `docs:` and so on. See [`docs/`](docs/README.md), in particular [`docs/releasing.md`](docs/releasing.md).

## Layout

| Path | Role |
|---|---|
| `index.html` | page shell, SEO tags |
| `src/web/main.web.tsx` | entry, renders `SimpleWebApp` |
| `src/` | components, theme and utils shared with the app at the time of the split |
| `public/` | robots.txt, sitemap.xml, favicon, brand mark |
| `worker/index.js` | Worker: assets plus `/api/*` forwarding |
| `design-system/` | design preview for the redesign |
