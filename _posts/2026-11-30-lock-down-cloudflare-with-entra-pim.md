---
title: "Your Cloudflare account is a crown jewel. Here's how I locked mine down with Entra ID, PIM and a PAW"
description: "Whoever controls your Cloudflare account controls your DNS, your mail and your certificates. A step-by-step guide to moving a personal or small-business Cloudflare account to Entra ID sign-in, gated by PIM for Groups and a privileged access workstation, with a break-glass login and a token clean-up."
date: 2026-11-30T06:00:00.000Z
preview: ""
tags:
- entraid
- cloudflare
- pim
- conditionalaccess
- breakglass
categories: []
---

I recently moved my Cloudflare account off a password and an authenticator app and onto Microsoft Entra ID. Admin sign-in now only works from a privileged access workstation (PAW), only while I hold a time-limited PIM activation, and there is a separate, offline break-glass login for the day that chain breaks.

This post is the why and the step-by-step, including the parts that aren't in any guide I could find.

> **Who this is for.** This guide is for a personal or small-business Cloudflare account, the kind with one or two humans in it, often on the free plan. If you are a Cloudflare Enterprise customer, do this *and* look at [dashboard SCIM provisioning](#if-youre-on-cloudflare-enterprise-scim), and fold it into your own governance. I explain below why SCIM doesn't fit the PIM-gated setup here.

![Before and after: the daily laptop holds every key; afterwards admin access needs a privileged workstation, a PIM activation and Entra ID](/images/uploads/2026/cloudflare-lockdown-before-after.svg)

## Why your Cloudflare account is a high-value target

It's easy to think of a personal Cloudflare account as low stakes. It's free, it hosts a blog and a few side projects, what's the worst that could happen?

Whoever controls your Cloudflare account controls your DNS. That means they can:

- **Redirect your site, or just its sign-in pages.** Change one record and `login.contoso.com` points somewhere else. Nobody notices a proxied origin swap.
- **Receive or redirect your mail.** Change the MX records and every password reset, invoice and "your account was accessed" alert for that domain goes to them.
- **Get a real TLS certificate for your domain.** Certificate authorities accept DNS-based validation. Whoever can add a TXT record can prove "ownership" and get a valid certificate, so the padlock on a phishing page is genuine.

If your domain is also the email domain for your Microsoft 365, GitHub, or registrar accounts, your Cloudflare account is effectively the recovery path for all of them.

Now look at how a typical personal account is protected:

- A password and a TOTP code, both stored in the **same password manager**. That's one secret, not two factors.
- **OAuth grants** from `wrangler login` (and the newer `cf` CLI) sitting on the daily laptop, usually with broad scopes.
- **Long-lived API tokens** in `.env` files, shell history and CI secrets, often with "Edit zone DNS" on all zones.
- A **signed-in dashboard session** in the same browser you use for everything else.

That last point matters more than it used to. If you run AI coding agents on your daily machine with a shell, they can read every one of those files. Prompt injection doesn't need to steal your password if a Cloudflare token is sitting in `~/.wrangler`.

The goal of this post is to get to a place where **the daily laptop holds nothing** that can change Cloudflare, and where admin access needs several independent things at once.

## What we're building

![Sign-in flow: privileged workstation, PIM activation, Entra sign-in with assignment and Conditional Access, SAML assertion, Cloudflare Access, member group and role](/images/uploads/2026/cloudflare-entra-pim-signin-flow.svg)

Here's the same flow as a 20-second animation, including what happens when there's no active PIM activation:

<video src="/images/uploads/2026/cloudflare-signin-flow.mp4" poster="/images/uploads/2026/cloudflare-signin-flow-poster.png" controls muted playsinline preload="metadata" style="width:100%;max-width:960px;border:1px solid #d0d7de;border-radius:8px"></video>

There are two layers, and it's worth being precise about them because nothing connects them except an email address:

| Layer | Lives in | Decides | Example |
| --- | --- | --- | --- |
| Sign-in gate | Microsoft Entra ID | **Whether** you can sign in at all | `sg-cloudflare-admins`, assigned to the Cloudflare app, with no standing members, only PIM-eligible ones |
| Authorization | Cloudflare | **What** you can do once you're in | A Cloudflare member group "Prod admins" that holds Super Administrator |

Entra doesn't send groups or roles to Cloudflare, and Cloudflare doesn't ask. Cloudflare reads the email in the SAML assertion and looks up the member with that email. If the email matches a member, that member's roles apply. If Entra refuses the sign-in, Cloudflare never hears about it.

So the order of work is:

1. Inventory and clean up what already has access (works on any plan, do it today).
2. Set up the Entra enterprise app.
3. Gate it with PIM for Groups.
4. Require the PAW with Conditional Access.
5. Turn on dashboard SSO in Cloudflare.
6. Deal with the admin-identity-without-a-mailbox problem.
7. Turn the old login into the break-glass account.
8. Monitor.

## Step 1: Inventory and clean up first

Do this before anything else. It's free, it works on every plan, and it removes most of the risk on its own.

### API tokens

Cloudflare has two kinds of API token, and it's worth knowing which you have:

- **User API tokens** (My Profile → API Tokens) act as you. They stop working if your user is removed from the account.
- **Account API tokens** (Manage Account → Account API Tokens) are owned by the account, not a person. They [keep working long after the user who created them has left](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/), which is what you want for automation, and what you need to remember when you audit. A few products don't support them yet, so you may still need a user token here and there.

For each token, write down what uses it: a GitHub Actions secret, a Terraform workspace, a Worker, a home lab script. If you can't find a consumer, it's a candidate for removal.

Watch for **Workers Builds tokens**. When you connect a Worker to a Git repository, Cloudflare [automatically generates an API token](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) for the build. In my account they showed up as user tokens named `<project> build token`, with fairly broad permissions. They look like something you'd want to clean up, but a build [fails if its token has been deleted or rolled](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/). Leave those in place, or change them through the Workers Builds settings.

Don't delete a token you're not sure about. **Disable it for a week first.** The [token update API](https://developers.cloudflare.com/api/resources/user/subresources/tokens/methods/update/) takes a `status` of `active` or `disabled`:

```bash
# Disable a user API token (use "active" to turn it back on)
curl -X PUT "https://api.cloudflare.com/client/v4/user/tokens/<token-id>" \
  -H "Authorization: Bearer <a token with User API Tokens Edit>" \
  -H "Content-Type: application/json" \
  --data '{"name":"<existing name>","policies":<existing policies>,"status":"disabled"}'
```

The `PUT` replaces the token's definition, so send back its current `name` and `policies` (read them with a `GET` on the same URL first) and only change `status`. If nothing breaks in a week, delete it.

For the tokens you keep:

- **One job, one token.** A token that deploys one Worker doesn't need DNS edit on every zone.
- **Narrowest permission and resources.** Scope it to one account and one zone where you can.
- **An expiry.** Even a long one beats none, and it forces a review.
- **Be careful with IP filtering.** It's a good control for a token used from a fixed address, but GitHub-hosted runners and serverless callers don't have stable IPs. Add a filter there and you'll get intermittent failures, not a clean break.

### Connected applications (OAuth grants)

Go to **Profile → Access Management → Connected Applications** ([added in April 2026](https://developers.cloudflare.com/changelog/post/2026-04-14-oauth-consent-and-revoke/)). This is the list of tools you've authorised with OAuth: `wrangler login`, the new [`cf` CLI](https://developers.cloudflare.com/changelog/post/2026-09-28-cloudflare-cli-beta/) and anything else.

Revoke them. Running Workers keep running, and CI that uses API tokens is unaffected: an OAuth grant is only how a CLI on a laptop talks to your account.

### The daily laptop

On the machine you use every day:

```bash
wrangler logout
```

That [invalidates the OAuth token and deletes the stored credentials](https://developers.cloudflare.com/workers/wrangler/commands/general/). The `cf` CLI is still in beta and I couldn't find a documented logout, so revoke it from Connected Applications. Note that `cf auth login` prints a link and a one-time code, the same shape as a device-code sign-in. That's convenient, and it's also exactly the flow attackers like to phish, which is one more reason to only ever run it on the PAW.

Then look for plaintext tokens: `.env` files, `~/.wrangler`, shell history, old Terraform state, and notes. Delete what you find (and rotate anything that was ever committed to a repository).

Sign the daily browser out of the Cloudflare dashboard, and from now on **don't run `wrangler login` on the daily machine**. If you need to deploy by hand, do it from the PAW, or with a narrow, short-lived token in CI.

### Sessions

**My Profile → Sessions** [lists your active dashboard sessions](https://developers.cloudflare.com/fundamentals/account/account-security/manage-active-sessions/). Revoke the ones you don't recognise, and the ones on machines you no longer want signed in. You can revoke any session except the current one, and Cloudflare asks for your password first. There's no documented one-click "sign out everywhere", so revoke them one at a time, and do it now, while you still have a password login. Changing your password is a separate step; do that in [step 7](#step-7-turn-the-old-login-into-break-glass).

## Step 2: The Entra enterprise app

In the Entra admin center, go to **Enterprise applications → New application** and add the gallery app **Cloudflare Dashboard**, or create your own non-gallery SAML app. Both work the same way; the gallery app just saves some typing.

Under **Single sign-on → SAML**:

| Setting | Value |
| --- | --- |
| Identifier (Entity ID) | `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback` |
| Reply URL (ACS) | `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback` |
| Name ID | `user.userprincipalname`, format Email address (`emailAddress`) |
| Additional claim | `email` → `user.userprincipalname` (or `user.mail` if your admins have one) |

`<team>` is your Cloudflare Zero Trust team name, which you'll create in [step 5](#step-5-turn-on-dashboard-sso-in-cloudflare). Pick it now so you can fill these in.

Two things to watch:

- **The Identifier must match exactly.** If Cloudflare sends a different entity ID than the one in the app, Entra answers with **AADSTS700016** (application not found in the directory). Copy the value, don't retype it.
- **Use SAML, not the "Azure AD" option in Cloudflare.** Cloudflare's [Entra ID identity provider](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/entra-id/) is OIDC and needs an app registration with a client secret. That's one more secret that expires and has to live somewhere. SAML only needs Entra's signing certificate, which is public.

Then under **Properties**, set **Assignment required** to **Yes**. Without this, any user in your tenant can get a SAML assertion for the app, and the PIM gate in the next step means nothing. Assigning a group (rather than individual users) to an app needs Entra ID P1.

Don't assign anyone yet. Copy the **App Federation Metadata URL** from the SAML page; you'll need it in step 5.

## Step 3: Gate it with PIM for Groups

Create a security group, for example `sg-cloudflare-admins`, and assign **it** (not users) to the Cloudflare Dashboard app.

Then manage that group with [PIM for Groups](https://learn.microsoft.com/entra/id-governance/privileged-identity-management/concept-pim-for-groups):

- **No active (standing) members.** The group is empty most of the time.
- Add your admin accounts as **eligible** members.
- In the role settings for the group's **Member** role:
  - **Activation maximum duration** (1 to 24 hours): about 2 hours. Long enough to do the work, short enough that a forgotten activation doesn't sit there all day.
  - **Require justification** on activation.
  - **On activation, require Microsoft Entra Conditional Access authentication context**, and pick the context you'll tie to the PAW in the next step.
  - Turn on notifications for activations, so you hear about one you didn't do.

Microsoft's [settings guidance](https://learn.microsoft.com/entra/id-governance/privileged-identity-management/groups-role-settings) has one trap worth repeating: don't scope the Conditional Access policy for that authentication context to the PIM group itself. At activation time the user isn't a member yet, so the policy wouldn't apply. Scope it to the admin accounts.

Outside an activation, the admin account isn't a member of the group, so it isn't assigned to the app, and Entra refuses the sign-in with **AADSTS50105** (the signed-in user isn't assigned to a role for the application). Cloudflare never sees a request.

This is the key point of the design: **the PIM group decides whether you can sign in. It does not decide what you can do in Cloudflare.** That's the member group on the Cloudflare side.

You need Entra ID P2 or Entra ID Governance for PIM. If you have Microsoft 365 Business Premium, that's P1 only; you'll need to add P2 for the admin accounts.

## Step 4: Require the privileged workstation

The PIM gate decides *who* and *when*. Conditional Access decides *from where* and *how*.

A PAW is a device you only use for admin work: no email, no general browsing, no coding agents, no personal accounts. For a personal or small-business setup that can be a dedicated laptop or a locked-down VM on separate hardware. Microsoft's [privileged access devices](https://learn.microsoft.com/security/privileged-access-workstations/privileged-access-devices) guidance is the long version.

Create two Conditional Access policies:

1. **The app policy.** Target the Cloudflare Dashboard app and the admin accounts. Grant access only when:
   - the device is the PAW, and
   - the sign-in uses the built-in **Phishing-resistant MFA** [authentication strength](https://learn.microsoft.com/entra/identity/authentication/concept-authentication-strengths) (FIDO2 security key or passkey, Windows Hello for Business or platform credential, or multifactor certificate-based auth).

   For the device part, follow the pattern in Microsoft's [filter for devices](https://learn.microsoft.com/entra/identity/conditional-access/concept-condition-filters-for-devices) docs: a policy that **blocks** the app for these users and **excludes** devices matching a rule such as `device.extensionAttribute1 -eq "PAW"`. Two details matter. Extension attributes are only honoured for Intune-managed, compliant or hybrid-joined devices, and an unregistered device has null values, so a positive "include only PAW" rule doesn't do what you'd expect. Block-with-exclusion does.
2. **The authentication context policy.** Target the authentication context you chose for PIM activation, with the same device exclusion and authentication strength, and set sign-in frequency to **Every time** so each activation asks for a fresh sign-in. Now an admin can't activate PIM from the daily laptop either, so a stolen session on that laptop can't even start the process.

If you use a compliant network (Global Secure Access) rather than a device tag, the same pattern applies with a network condition instead.

Use report-only mode first and check the sign-in logs before you enforce.

## Step 5: Turn on dashboard SSO in Cloudflare

Cloudflare [made dashboard SSO free for all users](https://developers.cloudflare.com/changelog/2025-09-25-sso-for-all/) on 25 September 2025, on every plan. It runs on a Cloudflare Zero Trust organisation, which can be on any tier, including Free. You need a custom email domain for your admins, because SSO is enforced per email domain.

### Create the Zero Trust organisation

Open **Zero Trust** from the account home and create your organisation. The team name you choose becomes `<team>.cloudflareaccess.com`. That's the value you used in step 2.

### Add Entra as a SAML identity provider

In Zero Trust, go to **Integrations → Identity providers → Add new identity provider → SAML**. (Older guides, including Microsoft's, call this *Settings → Authentication → Login methods*.) Cloudflare's [generic SAML guide](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/generic-saml/) has the field reference.

- **Name**: anything, e.g. "Entra ID".
- **IdP metadata**: give Cloudflare the App Federation Metadata URL you copied in step 2. It fills in the sign-on URL, the IdP entity ID and the signing certificates, and picks up new certificates when Entra rolls them.
- **Email attribute**: `email`, matching the claim you added. The name has to match what Entra sends exactly.

Save it, then click **Test**. You can't enable dashboard SSO with an identity provider that hasn't passed a test. Do the test from the PAW, with a PIM activation in place, so you're testing the real path.

### Turn on SSO for the dashboard

In the Cloudflare dashboard (not Zero Trust), go to **Manage Account → Members → Settings**. Since a [self-service change on 14 October 2025](https://developers.cloudflare.com/changelog/2025-10-14-sso-self-service-ux/), this is where [dashboard SSO](https://developers.cloudflare.com/fundamentals/manage-members/dashboard-sso/) lives. Older posts describe asking Cloudflare to enable it for you.

1. **Add the SSO domain**, e.g. `admins.contoso.com`. Every member whose email is in that domain will have to sign in through the identity provider.
2. Cloudflare gives you a TXT record, `cloudflare_dashboard_sso=<number>`. Add it to the domain's DNS to prove you own it. Cloudflare polls for it for up to two days; `dig admins.contoso.com TXT +short` tells you whether it's visible.
3. Pick the identity provider you just tested, and under **Actions → Enable**, turn it on.

As part of setup, Cloudflare asks you to create a backup Account API token with the **SSO Connector Edit** role, so you can turn SSO off through the API if the identity provider breaks. I declined it. A long-lived token that can disable SSO is exactly the kind of thing this whole exercise is getting rid of, and the [break-glass login](#step-7-turn-the-old-login-into-break-glass) covers the same failure. If you don't set up break-glass, create the token and store it offline.

Also turn on [2FA Enforcement](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/) for the account (only a Super Administrator can). Note that [SSO users can't configure Cloudflare 2FA at all](https://developers.cloudflare.com/learning-paths/application-security/account-security/set-up-2fa/); their MFA is whatever Entra enforces, which is why step 4 matters. Enforcement is for everyone outside the SSO domain, such as your break-glass account.

**Don't delete the Access policy Cloudflare created.** Enabling dashboard SSO creates an Access application called "SSO App" (Zero Trust → Access controls → Applications) with an "allow" policy for your email domain. It looks like leftover clutter. It isn't: Cloudflare warns that deleting it cuts your admins off from the dashboard.

### Set up the Cloudflare side of authorization

In **Members**, create a member group, e.g. "Prod admins", and give it the role you want (Super Administrator, or something narrower if you can). Invite your admin's email (the UPN in `admins.contoso.com`) and add it to the group.

That invite is where things got interesting for me.

## Step 6: When the admin identity has no mailbox

My admin accounts deliberately have no mailbox. If an admin identity can receive mail, then anything that can recover that identity by email can take it over. Cloudflare's account recovery is one of those things.

That collides with how Cloudflare works:

- **Invites are email-only.** Cloudflare sends an invitation link to the member's address. There's no "accept on behalf of" in the dashboard.
- **An SSO-only user couldn't create API tokens until its email was verified.** That's what I hit; Cloudflare's [email verification page](https://developers.cloudflare.com/fundamentals/user-profiles/verify-email-address/) doesn't list token creation among the blocked actions, so your experience may differ. Signing in through SSO didn't count as verification.

Here's the pattern I used:

1. **Keep an MX on the admin domain, with no recipients.** `admins.contoso.com` has an MX record pointing at Exchange Online, but no mailbox, mail user or alias uses that domain. Mail to it bounces. Nothing can recover an admin identity by email, and nobody can register the domain's mail elsewhere.
2. **Open a short mail window when you need one.** Temporarily make the one admin a *mail user* (or add a forwarding alias) that forwards to an address you control, receive the verification or invite mail, then remove it. Minutes, not days. Check afterwards that the domain has no recipients again.
3. **Accept the invite through the API instead of the email link**, if you'd rather not open a mail window at all for the invite. Sign in through SSO, create a short-lived user token with **User → Memberships → Edit** (the API reference calls it *Memberships Write*), then use the [memberships API](https://developers.cloudflare.com/api/resources/memberships/methods/update/):

   ```bash
   # Find the pending membership
   curl -s "https://api.cloudflare.com/client/v4/memberships?status=pending" \
     -H "Authorization: Bearer <short-lived token>"

   # Accept it
   curl -X PUT "https://api.cloudflare.com/client/v4/memberships/<membership-id>" \
     -H "Authorization: Bearer <short-lived token>" \
     -H "Content-Type: application/json" \
     --data '{"status":"accepted"}'
   ```

   Then delete the token.

Two traps I hit along the way:

- **Business Premium includes Exchange Online (Plan 1).** Assign it to an admin account and it silently gets a mailbox, which is the very thing you were avoiding. When you [assign the licence](https://learn.microsoft.com/microsoft-365/admin/manage/assign-licenses-to-users), switch off the **Exchange Online** app under *Licenses and apps* (or use a group-based licence with it turned off), and check that no mailbox was created.
- **Don't onboard the parent domain to Cloudflare Email Routing** if its mail is on Microsoft 365. Email Routing [needs Cloudflare's MX records](https://developers.cloudflare.com/email-routing/setup/email-routing-dns-records/) and refuses to onboard while other MX records exist. It's tempting as a quick way to "forward one address", but it would replace your Microsoft 365 MX for everyone.

## Step 7: Turn the old login into break-glass

Your original Cloudflare login, the one with a password, is now your emergency access. Keep it, but treat it like a break-glass account.

![Break-glass path: offline password, two security keys and backup codes, an emergency member outside the SSO domain, Cloudflare login, Super Administrator](/images/uploads/2026/cloudflare-break-glass-path.svg)

- **Its email must be outside the SSO domain.** Otherwise SSO applies to it and it's no longer an emergency path. A personal address you've protected well is fine.
- **It stays a Super Administrator.** It's there to fix SSO when SSO is the thing that's broken.
- **Register only two security keys**, stored in different places (a home safe, and off-site). Delete the daily-use keys and the **authenticator app** from this login.
- **Regenerate the backup codes.** The old ones are probably in your password manager.
- **Change the password**, and store it and the backup codes **offline**: sealed paper or an offline vault, **not** in the daily password manager.
- **Remove saved Cloudflare passwords from every browser.**

If this login uses **Sign in with Google**, you [can't unlink it yet](https://developers.cloudflare.com/fundamentals/user-profiles/login/), but that's less bad than it sounds: Cloudflare's own 2FA is still asked for, in addition to Google's. (Social login only works outside the SSO domain, which is where this account lives anyway.) Put that Google account in [Advanced Protection](https://landing.google.com/advancedprotection/), because it's the mailbox that receives Cloudflare's account-recovery codes.

**Drill it every quarter.** Sign in with the break-glass login, confirm it works, check the login events in the audit log, and sign out. A break-glass account you've never tested is a hope, not a plan.

## Step 8: What to watch afterwards

You've made the normal path harder, so watch the paths that remain:

- **Cloudflare [audit logs](https://developers.cloudflare.com/fundamentals/account/account-security/audit-logs/)** (Manage Account → Audit Logs): look for logins by the break-glass account outside your drills, new API tokens, member or role changes, and changes to SSO or the identity provider. SSO sign-ins also show up in Zero Trust → Insights → Logs as Access authentication logs.
- **Entra sign-in logs** for the Cloudflare Dashboard app: failures with AADSTS50105 (someone tried without PIM) and Conditional Access failures (someone tried off the PAW).
- **PIM activation alerts** for `sg-cloudflare-admins`. Every activation should be one you remember doing.
- **The SAML signing certificate expiry** in Entra. With the metadata URL configured, Cloudflare should pick up the new certificate, but put a reminder in for a month before expiry and test a sign-in after the roll.
- **API tokens and Connected Applications**, quarterly, alongside the break-glass drill.
- **The admin domain stays mail-less.** After any mail window, check that no recipient uses the domain.

## If you're on Cloudflare Enterprise: SCIM

Enterprise customers can use [dashboard SCIM provisioning](https://developers.cloudflare.com/fundamentals/account/account-security/scim-setup/) (Enterprise only, with Entra, Okta or Authentik), which syncs users and groups into Cloudflare members and member groups. That removes the manual invite step, and removing someone in Entra removes them from Cloudflare.

Two things to know:

- **Account membership follows app assignment.** Users assigned to the Entra app become Cloudflare members; unassign them and they're removed.
- **Cloudflare warns that misconfigured SCIM groups can remove all of the account's Super Administrators.** Read their guidance before turning it on, keep the SCIM account token they describe for recovery, and make sure your break-glass account is outside SCIM's reach.
- Only account-scoped roles are provisioned, and group names can't start with `CF`.

That first point is why SCIM doesn't fit the PIM-gated design here. With PIM, the group assigned to the app is empty most of the time. SCIM would deprovision your admins when the activation ends and re-provision them on the next one, a few minutes late, every time. Microsoft's [PIM for Groups](https://learn.microsoft.com/entra/id-governance/privileged-identity-management/concept-pim-for-groups) guidance handles this with two groups: an always-active group that keeps the user provisioned, and an eligible group for the privilege. That works well at scale, but it moves the just-in-time control from *can you sign in* to *which role you have*, and that's more machinery than a one- or two-person account needs. Here, the Cloudflare membership is deliberately static and the Entra side only gates sign-in.

At enterprise scale, use SCIM, and put the just-in-time control into your own governance (access reviews, entitlement management, approval workflows) rather than relying on the per-sign-in gate this post uses.

## Other guides worth reading

I couldn't find a walkthrough of Cloudflare *dashboard* SSO with Entra ID, let alone with PIM, which is part of why I wrote this up. These are the closest:

- [Dashboard SSO](https://developers.cloudflare.com/fundamentals/manage-members/dashboard-sso/) (Cloudflare docs): the current Cloudflare-side flow, including the IdP-initiated set-up for Entra. Start here.
- [Configure Cloudflare with Microsoft Entra ID for secure hybrid access](https://learn.microsoft.com/entra/identity/enterprise-apps/cloudflare-integration) (Microsoft Learn): covers Entra as an identity provider for Cloudflare Access apps, not the dashboard. It uses an OIDC app registration with a client secret and the older *Settings → Authentication → Login methods* path.
- [Cloudflare Access IdP with Entra ID](https://thedxt.ca/2024/04/cloudflare-access-idp-with-entra-id/) (theDXT, 2024): a clear OIDC walkthrough for Access apps. The Zero Trust menu names have since changed.
- [Cloudflare integration guide](https://integrations.goauthentik.io/platforms/cloudflare/) (authentik): a third-party dashboard SSO walkthrough that matches the current TXT record and SSO Connector Edit flow, with authentik instead of Entra.
- [Implementing just-in-time privileged access to AWS with Microsoft Entra and AWS IAM Identity Center](https://aws.amazon.com/blogs/security/implementing-just-in-time-privileged-access-to-aws-with-microsoft-entra-and-aws-iam-identity-center) (AWS Security Blog): the same PIM for Groups plus enterprise app pattern applied to AWS, with SCIM.

## Wrapping up

None of this is exotic. It's the same pattern most of us already use for Entra and Azure admin roles: just-in-time, from a privileged device, with phishing-resistant auth and a tested break-glass. We just don't usually think of a free Cloudflare account as deserving it.

If your domain's DNS is the root of trust for your mail and your other accounts, it does.

## References

- [Cloudflare changelog: SSO for all (25 September 2025)](https://developers.cloudflare.com/changelog/2025-09-25-sso-for-all/)
- [Cloudflare changelog: SSO manageable in the dashboard (14 October 2025)](https://developers.cloudflare.com/changelog/2025-10-14-sso-self-service-ux/)
- [Cloudflare: Dashboard SSO](https://developers.cloudflare.com/fundamentals/manage-members/dashboard-sso/)
- [Cloudflare: Generic SAML identity provider](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/generic-saml/)
- [Cloudflare: Microsoft Entra ID identity provider (OIDC)](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/entra-id/)
- [Cloudflare: SCIM provisioning for the dashboard](https://developers.cloudflare.com/fundamentals/account/account-security/scim-setup/)
- [Cloudflare: Account-owned API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/)
- [Cloudflare API: Update a user token](https://developers.cloudflare.com/api/resources/user/subresources/tokens/methods/update/)
- [Cloudflare API: Update a membership](https://developers.cloudflare.com/api/resources/memberships/methods/update/)
- [Cloudflare: Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Cloudflare changelog: OAuth consent and revocation](https://developers.cloudflare.com/changelog/post/2026-04-14-oauth-consent-and-revoke/)
- [Cloudflare changelog: Cloudflare CLI beta](https://developers.cloudflare.com/changelog/post/2026-09-28-cloudflare-cli-beta/)
- [Cloudflare: Manage active sessions](https://developers.cloudflare.com/fundamentals/account/account-security/manage-active-sessions/)
- [Cloudflare: Two-factor authentication](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/)
- [Cloudflare: Login methods and social login](https://developers.cloudflare.com/fundamentals/user-profiles/login/)
- [Cloudflare: Audit logs](https://developers.cloudflare.com/fundamentals/account/account-security/audit-logs/)
- [Cloudflare: Email Routing DNS records](https://developers.cloudflare.com/email-routing/setup/email-routing-dns-records/)
- [Microsoft Learn: PIM for Groups](https://learn.microsoft.com/entra/id-governance/privileged-identity-management/concept-pim-for-groups)
- [Microsoft Learn: Configure PIM for Groups settings](https://learn.microsoft.com/entra/id-governance/privileged-identity-management/groups-role-settings)
- [Microsoft Learn: Assign users and groups to an enterprise application](https://learn.microsoft.com/entra/identity/enterprise-apps/assign-user-or-group-access-portal)
- [Microsoft Learn: Filter for devices](https://learn.microsoft.com/entra/identity/conditional-access/concept-condition-filters-for-devices)
- [Microsoft Learn: Authentication strengths](https://learn.microsoft.com/entra/identity/authentication/concept-authentication-strengths)
- [Microsoft Learn: Privileged access devices](https://learn.microsoft.com/security/privileged-access-workstations/privileged-access-devices)
- [Microsoft Learn: Entra authentication and authorization error codes](https://learn.microsoft.com/entra/identity-platform/reference-error-codes)
- [Microsoft Learn: Assign licences to users](https://learn.microsoft.com/microsoft-365/admin/manage/assign-licenses-to-users)
