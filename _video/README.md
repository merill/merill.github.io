# Post videos (Remotion)

Source for short animated diagrams used in blog posts. Jekyll ignores this folder
(it starts with `_`), and nothing here is part of the site build. Only the rendered
MP4 under `images/uploads/` is published.

## cloudflare-signin

Animated walkthrough of the Cloudflare dashboard sign-in through Entra ID + PIM, used in
`_posts/2026-11-30-lock-down-cloudflare-with-entra-pim.md`.

Re-render (Node 20+; Remotion downloads its own headless Chrome on first run):

```bash
cd _video/cloudflare-signin
npm install
npm run studio   # optional: preview and tweak in the browser
npm run render   # writes out/cloudflare-signin-flow.mp4
cp out/cloudflare-signin-flow.mp4 ../../images/uploads/2026/
```

`npm run gif` renders a GIF variant (larger, ~1.2 MB) if a platform needs one.

Text lives in `src/SignInFlow.tsx` (`STEPS`). Use placeholders only; never real tenant,
domain, group or account names. Remotion is free for individuals and small teams;
check the Remotion licence if that changes.
