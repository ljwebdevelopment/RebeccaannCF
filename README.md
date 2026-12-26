# Rebecca Ann Coat Foundation

A one-page site built with [Astro](https://astro.build). Static output, plain CSS, no client-side JavaScript, no cookies or trackers.

## Run it

Needs Node 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run build` type-checks, then writes the site to `dist/`. `npm run preview` serves that build.

## Change things

| What | Where |
| --- | --- |
| Phone, address, GoFundMe link, page title and description | `src/config.ts` |
| Site address (domain) | `SITE_URL` environment variable |
| Colors, type and spacing | `src/styles/global.css` |
| The page's sections | `src/components/` |
| The coat drawings | `src/lib/coats.ts`, drawn with the brush in `src/lib/brush.ts` |

Emily's letter in `src/components/Letter.astro` is her own wording. Please don't edit it without asking her.

## Images

`brand/originals/` holds the logo and signature exactly as supplied. Never edit them. `scripts/prepare-brand.py` makes the transparent copies, the emblem and the favicons. `scripts/make-og.mjs` makes the link-preview image, `public/og.jpg`. Both outputs are committed, so neither script runs during a build.

## Deploy on Vercel

Import the repository. Vercel detects Astro, and `vercel.json` adds caching and security headers. Add `SITE_URL` once there is a domain. The content security policy in `vercel.json` blocks all scripts, so it needs loosening if you ever add analytics or an embed.

## Fonts

Newsreader and Hanken Grotesk, self-hosted and subset, under the SIL Open Font License. Licenses are beside the files in `src/assets/fonts/`.
