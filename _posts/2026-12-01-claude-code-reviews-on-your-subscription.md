---
title: "Stop paying twice for AI code review: run Claude's reviews on your subscription"
description: "The Claude Security GitHub Action wants a paid API key. Here's how I get the same code and security reviews on every pull request using the Claude Pro/Max subscription I already pay for: one CLAUDE.md section and one GitHub workflow."
date: 2026-12-01T00:00:00.000Z
preview: ""
header:
  og_image: /images/uploads/2026/claude-subscription-review-social-wide.png
tags:
- claudecode
- ai
- github
- codereview
- security
categories: []
---

I wanted every pull request in my Maester Cloud repo to get a code review and a security review from Claude. The obvious route was the Claude Security plugin's GitHub Action. I set it up, then found out it only takes an API key.

I already pay for a Claude subscription. I didn't want a second, per-token bill for the same model. So I moved the reviews to places that run on the subscription, and the result is a better set-up than the one I started with.

> **Who this is for.** You use Claude Code on a Pro or Max plan and want automatic code and security reviews on your own repos, without setting up API billing.
>
> **What you need:** a Claude subscription, a GitHub repo, and a few minutes.

## The problem: the review action wants an API key

The [Claude Security plugin](https://code.claude.com/docs/en/claude-security) is great inside Claude Code: `/claude-security` scans a branch, builds a threat model and suggests patches, all on your signed-in account.

Its GitHub Action is different. It accepts an Anthropic API key, workload identity federation, Bedrock, Vertex, Foundry or a model gateway. Its CI guide says it plainly: "The action takes no Claude subscription token." The unattended review skill also refuses to run unless the action's own set-up has run, so you can't drive it from another action with your subscription token either.

An API key isn't wrong. It's just a separate bill, charged per token, on top of the plan I already pay for.

## The fix: review in two places, both on the subscription

![The API key way is crossed out. Instead: before the PR, the Claude Code session runs the built-in /code-review and /security-review, fixes findings and opens the PR. After the PR opens, claude-code-action runs with CLAUDE_CODE_OAUTH_TOKEN and posts inline comments. Both run on the Claude subscription.](/images/uploads/2026/claude-subscription-review-flow.gif)

*[Static version of this diagram](/images/uploads/2026/claude-subscription-review-flow.png)*

1. **Before the PR, in the Claude Code session.** The session that wrote the change reviews it, fixes what it finds, and only then opens the PR. This runs on whatever account Claude Code is signed in with: your subscription.
2. **After the PR opens, in GitHub Actions.** `claude-code-action` reviews the PR and posts inline comments. It authenticates with `CLAUDE_CODE_OAUTH_TOKEN`, a token tied to your subscription, not an API key.

The first step is the one that matters most. Findings get fixed before anyone sees the PR, by the same agent that has all the context. The CI review becomes a second opinion with less left to find.

## Step 1: Tell Claude Code to review before it opens a PR

Claude Code reads `CLAUDE.md` at the root of your repo in every session, locally, on the web, or in the cloud. Add a section like this:

```markdown
## Before opening a pull request

Run two reviews on the branch's changes against `main` and deal with what they
find before you open the PR (or push to a PR for review). They run in the
session, on the signed-in Claude account; no API key is involved.

1. **Code review:** the built-in `/code-review` command, against `main`'s
   merge-base (`/code-review main...HEAD`).
2. **Security review:** the built-in `/security-review` command.

Fix real findings in the branch. List the findings you did not fix in the PR
description under a **Review notes** heading, each with one line on why. Skip
both reviews only for a change to docs alone. The CI review still runs after the
PR opens; these reviews come first so it has less to find.
```

A few things I learned writing it:

- **Both reviews are built into Claude Code.** [`/code-review`](https://code.claude.com/docs/en/code-review-local) (alias `/review`) checks the diff for correctness bugs and follows your `CLAUDE.md`. [`/security-review`](https://code.claude.com/docs/en/commands) checks it for vulnerabilities. Nothing to install, and both work on any plan.
- **You need both.** `/security-review` only looks for vulnerabilities, and `/code-review` doesn't list security among its checks.
- **Don't name a custom skill `code-review`.** I had one, and a project skill with that name takes over the `/code-review` command, so sessions never reached the built-in one. If you want extra checks, such as "does this match the issue?", give the skill its own name and list it as a third step.
- **Pin the fixed point.** "Against `main`'s merge-base" stops the review from wandering into code the branch didn't touch.
- **Make unfixed findings visible.** The **Review notes** heading means a finding the agent decided not to fix still reaches the reviewer, with a reason. Nothing gets quietly dropped.
- **Skip docs-only changes.** Running two reviews on a typo fix wastes your usage limits.

## Step 2: Review every PR in GitHub Actions with your subscription token

### Create the token

On your machine, run:

```bash
claude setup-token
```

It signs you in through the browser and prints a long-lived OAuth token for your subscription. Add it to the repo as an Actions secret named `CLAUDE_CODE_OAUTH_TOKEN` (**Settings → Secrets and variables → Actions → New repository secret**).

Install the [Claude GitHub App](https://github.com/apps/claude) on the repo too. The action uses it to post comments, so the workflow doesn't need a `GITHUB_TOKEN` with write access.

### Add the workflow

Create `.github/workflows/claude-code-review.yml`:

```yaml
name: claude code review

on:
  pull_request:
    types: [opened, ready_for_review, reopened]

concurrency:
  group: claude-code-review-${{ github.event.pull_request.number }}
  cancel-in-progress: true

jobs:
  claude-review:
    if: ${{ !github.event.pull_request.draft }}
    runs-on: ubuntu-latest
    timeout-minutes: 30
    permissions:
      contents: read
      pull-requests: read
      issues: read
      id-token: write # exchanged for a Claude GitHub App token, which posts the comments
    steps:
      - uses: actions/checkout@v6
        with:
          fetch-depth: 1

      - uses: anthropics/claude-code-action@v1
        with:
          claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          plugin_marketplaces: "https://github.com/anthropics/claude-code.git"
          plugins: "code-review@claude-code-plugins"
          prompt: "/code-review:code-review --comment ${{ github.repository }}/pull/${{ github.event.pull_request.number }}"
          claude_args: |
            --allowedTools "mcp__github_inline_comment__create_inline_comment"
            --append-system-prompt "Every pull request in this repository needs a code review, however small. In step 1 of the code-review command, stop only when the pull request is closed, is a draft, or already has a review comment from Claude. Never skip a pull request for being small, trivial, obviously correct or automated."
```

Pin both actions to a commit SHA once it works. I've used tags here so it's easier to read.

Why each part is there:

| Setting | Why |
| --- | --- |
| `claude_code_oauth_token` | Runs on your subscription. This is the whole point. |
| No `synchronize` trigger | The review plugin skips any PR that already has a Claude comment, so a run on every push only burns runner minutes. Each PR gets one review when it's ready. |
| `if: !draft` | Draft PRs are skipped anyway. This avoids starting a runner for nothing. |
| `--allowedTools ...inline_comment...` | The action only starts the inline-comment tool when you name it, even though the plugin asks for it. Without it you get one summary comment instead of comments on the lines. |
| `--append-system-prompt` | Out of the box, the plugin silently skips PRs it judges "trivial, obviously correct". One of mine was a one-line Dockerfile `COPY` that fixed a failed release. It got no review and no comment, and the check still went green. In my repo a one-line Dockerfile or workflow change can break a release, so I narrowed the skip. A clean PR still gets a "No issues found" note. |

Don't make this a required check. It comments; it never approves or blocks.

## Things to know before you copy this

- **It uses your plan's limits.** Every review counts against your subscription's usage, the same as using Claude Code yourself. On a busy repo, watch for rate limits.
- **The token is yours.** `CLAUDE_CODE_OAUTH_TOKEN` is tied to one person's account. Keep it as a **repository** secret on your own repos, not an organisation secret shared across a team's repos. If a team shares the reviews, use an API key.
- **Treat the token like a password.** Anyone who can read the secret can use your subscription. Rotate it with `claude setup-token` if you think it has leaked.
- **Team or Enterprise plan?** Anthropic also runs a managed [Code Review](https://code.claude.com/docs/en/code-review) service that an organisation Owner turns on for GitHub repos. This post is for everyone else.
- **The Claude Security plugin is still worth having locally.** Run `/claude-security` in a session when you want a deeper scan or a threat model. It runs on your subscription there too. It's only the GitHub Action that needs the key.

## Summary

| | API key way | Subscription way |
| --- | --- | --- |
| Before the PR | Nothing | `/code-review` + `/security-review` in the session, findings fixed |
| After the PR | Review action with `ANTHROPIC_API_KEY` | `claude-code-action` with `CLAUDE_CODE_OAUTH_TOKEN` |
| Billing | Per token, on top of your plan | Included in your Claude subscription |
| Set-up | Console account, billing, key | One `CLAUDE.md` section, one workflow, one token |

If you already pay for Claude, you already pay for code review. Point it at your PRs.

## References

- [Claude Code: Review locally with /code-review](https://code.claude.com/docs/en/code-review-local)
- [Claude Code: Commands](https://code.claude.com/docs/en/commands)
- [Claude Code: Claude Security plugin](https://code.claude.com/docs/en/claude-security)
- [anthropics/claude-code-action](https://github.com/anthropics/claude-code-action)
- [anthropics/claude-code (code-review plugin)](https://github.com/anthropics/claude-code)
- [Claude GitHub App](https://github.com/apps/claude)
