# Social posts: Cloudflare lockdown (maester.cloud)

Post URL: https://maester.cloud/blog/lock-down-cloudflare-with-entra-id

Cards (Maester Cloud style, Bitmoji):

- `cloudflare-signin/out/maester/social-wide.gif`: 1200×627, for X and LinkedIn link posts (the still is the post's og:image)
- `cloudflare-signin/out/maester/social-square.gif` and `.png`: 1080×1080, for a LinkedIn image post

## LinkedIn

I asked Claude Mythos to review my security posture.

It came back with a list. One of the weak links was my Cloudflare account.

When I set that account up, it held a couple of domains for side projects. A password and an authenticator code were fine for that.

Over the years those domains took on a lot more:

→ my personal email
→ my company's email and website
→ domains our customers depend on
→ a growing list of Cloudflare services: Workers, Pages, R2, Tunnels, Zero Trust Access

Whoever controls that login controls the DNS. They can redirect a site, read its mail, and get a valid TLS certificate for the domain. The account had grown in importance. Its protection hadn't.

My admin work already runs on a physical PAW, with separate admin accounts and PIM. Cloudflare sat outside all of it.

So I moved it to Entra ID, in three phases:

1️⃣ SSO: Cloudflare dashboard sign-in through Entra ID (free on every Cloudflare plan since September 2025), plus a clean-up of old API tokens, OAuth grants and sessions
2️⃣ PIM for Groups: no standing access, activate for two hours when you need it
3️⃣ Optional: phishing-resistant sign-in, only from a PAW or a Global Secure Access compliant network

The old password login is now an offline break-glass account with two security keys.

I wrote up every step, including the gotchas, like what to do when your admin accounts deliberately have no mailbox:

https://maester.cloud/blog/lock-down-cloudflare-with-entra-id

If you have a Cloudflare account that quietly became important, set aside an hour for it this week.

#MicrosoftEntra #Cloudflare #PIM #ZeroTrust

## X (single post)

I asked Claude Mythos to review my security posture. One weak link: Cloudflare.

A few side-project domains had become my email, my company's domains and domains customers depend on.

Here's how I moved it to Entra ID sign-in, then PIM:
https://maester.cloud/blog/lock-down-cloudflare-with-entra-id

## X (thread)

1/ I asked Claude Mythos to review my security posture. One of the weak links was my Cloudflare account.

2/ It started as a couple of side-project domains. Now it carries my personal email, my company's domains, domains customers depend on, plus Workers, R2 and Tunnels. Still behind a password and a TOTP code.

3/ Whoever owns that login owns the DNS: redirect the site, read the mail, get a real TLS cert. My admin work already runs on a physical PAW with PIM. Cloudflare sat outside it.

4/ The fix, in three phases:
• SSO through Entra ID (free on every Cloudflare plan)
• PIM for Groups, no standing access
• Optional: PAW or compliant network only
Plus an offline break-glass login.

5/ Every step and gotcha: https://maester.cloud/blog/lock-down-cloudflare-with-entra-id
