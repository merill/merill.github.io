# Post diagrams and animations

Source for the diagrams in `_posts/2026-11-29-lock-down-cloudflare-with-entra-pim.md`.
Jekyll ignores this folder (it starts with `_`); only the generated SVG and GIF files in
`images/uploads/2026/` are published.

- `diagrams/build.mjs` builds the four static SVGs and the animation variants from one source.
- `diagrams/icons.mjs` inlines icons at build time from local libraries. The raw icon files are
  not committed:
  - Nucleo: the Nucleo app's library at `~/Library/Application Support/Nucleo/icons/sets`
    (override with `NUCLEO_SETS`)
  - Microsoft product icons: a checkout of msicons at `~/github/msicons/msicons/public/icons`
    (override with `MSICONS`)
  - Cloudflare and GitHub logos: the `simple-icons` npm package
- `cloudflare-signin/` is a Remotion project that animates each diagram into a GIF
- `cloudflare-signin/public/` holds the Bitmoji poses used on the social cards.
  (timings and captions are in `src/timelines.ts`).

Rebuild everything (Node 20+; Remotion downloads its own headless Chrome on first run):

```bash
cd _video/cloudflare-signin
npm install
npm run render
```

`npm run build:diagrams` regenerates only the SVGs. `npm run studio` previews the animations.

Use placeholders only (contoso.com, `<team>`, sg-cloudflare-admins); never real tenant,
domain, group or account names.
