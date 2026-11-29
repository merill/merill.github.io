# Social post copy

Card images (in `images/uploads/2026/`):

- `cloudflare-entra-social-wide.gif` / `.png`: 1200×627, LinkedIn link post, X, Bluesky
- `cloudflare-entra-social-square.gif` / `.png`: 1080×1080, LinkedIn image post, Instagram

Post URL: https://merill.net/2026/11/lock-down-cloudflare-with-entra-pim/

## LinkedIn

Whoever owns your Cloudflare login owns your domain.

DNS, MX, certificates, Workers, R2, Tunnels, Access, even the registrar. For a lot of us the free Cloudflare account now runs half the stack, and it's still protected by a password and a TOTP code in the same password manager.

I moved mine to Entra ID sign-in. Dashboard SSO has been free on every Cloudflare plan since September 2025, so this works on the free plan.

I wrote it up in three phases you can stop between:

1️⃣ SSO: Cloudflare dashboard sign-in through an Entra SAML app, plus a clean-up of old tokens, OAuth grants and sessions
2️⃣ PIM for Groups: no standing access, activate for two hours when you need it
3️⃣ Optional: phishing-resistant sign-in from a privileged workstation or a Global Secure Access compliant network

Plus a break-glass login that lives offline, and the gotchas I hit along the way (including what to do when your admin accounts have no mailbox).

https://merill.net/2026/11/lock-down-cloudflare-with-entra-pim/

#MicrosoftEntra #Cloudflare #PIM #ZeroTrust

## X / Bluesky

Whoever owns your Cloudflare login owns your domain: DNS, mail, certs, Workers, R2, Tunnels.

I moved mine to Entra ID sign-in (free on every Cloudflare plan), then PIM for just-in-time access. Step by step, with a break-glass login:

https://merill.net/2026/11/lock-down-cloudflare-with-entra-pim/
