import type { Caption, Cue } from "./AnimatedDiagram";

type Timeline = { frames: number; cues: Cue[]; captions: Caption[] };
const seq = (ids: string[], start: number, gap: number): Cue[] => ids.map((id, i) => ({ id, at: start + i * gap }));

export const beforeAfter: Timeline = {
  frames: 480,
  cues: [
    { id: "b-panel", at: 10 },
    { id: "b-laptop", at: 25 },
    ...seq(["b-row1", "b-row2", "b-row3", "b-row4", "b-row5"], 40, 14),
    { id: "b-arrow", at: 120 },
    { id: "b-cf", at: 130 },
    ...seq(["b-impact1", "b-impact2", "b-impact3"], 145, 14),
    { id: "a-panel", at: 230 },
    { id: "a-laptop", at: 245 },
    { id: "a-paw", at: 265 },
    { id: "a-pim", at: 280 },
    { id: "a-arrows", at: 298 },
    { id: "a-entra", at: 308 },
    { id: "a-arrow2", at: 326 },
    { id: "a-cf", at: 336 },
    { id: "a-auto", at: 356 },
    { id: "a-bg", at: 370 },
  ],
  captions: [
    { at: 0, text: "Before: everything that can change Cloudflare sits on the daily laptop", tone: "bad" },
    { at: 130, text: "Any one of them reaches DNS, mail and certificates", tone: "bad" },
    { at: 230, text: "After: the daily laptop holds nothing for Cloudflare", tone: "good" },
    { at: 300, text: "Admin access goes through Entra ID, PIM and Conditional Access", tone: "good" },
  ],
};

export const phases: Timeline = {
  frames: 330,
  cues: [
    { id: "phase1", at: 15 },
    { id: "phase2", at: 90 },
    { id: "phase3", at: 165 },
    { id: "later", at: 240 },
  ],
  captions: [
    { at: 15, text: "Phase 1: clean up, then sign in to Cloudflare through Entra ID" },
    { at: 90, text: "Phase 2: no standing access. Activate a PIM group to sign in" },
    { at: 165, text: "Phase 3 (optional): only from a PAW or a compliant network" },
    { at: 240, text: "Another day: Cloudflare API changes through GitHub Actions approvals" },
  ],
};

const card = (i: number) => 20 + i * 60;
export const signInFlow: Timeline = {
  frames: 700,
  cues: [
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => [
      { id: `card${i + 1}`, at: card(i) },
      { id: `hl${i + 1}`, at: card(i), out: card(i + 1) - 4 },
      ...(i < 5 ? [{ id: `arr${i + 1}`, at: card(i) + 30 }] : []),
    ]),
    { id: "blocked", at: 420, out: 540 },
    { id: "stops-title", at: 560 },
    ...seq(["stop1", "stop2", "stop3"], 570, 15),
  ],
  captions: [
    { at: 0, text: "One admin sign-in to the Cloudflare dashboard" },
    { at: card(0), text: "Phase 3: start on the privileged workstation with a security key" },
    { at: card(1), text: "Phase 2: activate the eligible PIM group membership for up to 2 hours" },
    { at: card(2), text: "Entra checks the app assignment and Conditional Access" },
    { at: card(3), text: "Entra signs a SAML assertion carrying the admin's email" },
    { at: card(4), text: "Cloudflare Access checks the signature and reads the email" },
    { at: card(5), text: "The Cloudflare member group, not Entra, decides the role" },
    { at: 400, text: "Now try it without a PIM activation…" },
    { at: 420, text: "Not assigned to the app: Entra refuses before Cloudflare sees anything", tone: "bad" },
    { at: 560, text: "Entra decides whether you can sign in. Cloudflare decides what you can do." },
  ],
};

export const breakGlass: Timeline = {
  frames: 430,
  cues: [
    { id: "normal", at: 10 },
    { id: "normal-broken", at: 50 },
    { id: "vault", at: 95 },
    ...seq(["item1", "item2", "item3", "item4"], 110, 14),
    { id: "arr1", at: 175 },
    { id: "step1", at: 185 },
    { id: "arr2", at: 210 },
    { id: "step2", at: 220 },
    { id: "arr3", at: 245 },
    { id: "admin", at: 255 },
    { id: "drill", at: 300 },
    { id: "google", at: 315 },
    { id: "footer", at: 330 },
  ],
  captions: [
    { at: 10, text: "Normally every admin signs in through Entra ID" },
    { at: 50, text: "If that chain breaks, the account still needs a way back in", tone: "bad" },
    { at: 95, text: "Password, two security keys and backup codes, all kept offline" },
    { at: 175, text: "An emergency member outside the SSO domain signs in directly" },
    { at: 255, text: "Super Administrator: fix SSO, then sign out", tone: "good" },
    { at: 300, text: "Test it every quarter and check the login events" },
  ],
};
