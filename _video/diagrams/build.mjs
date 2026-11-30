// Builds the post's diagrams from one source.
//   node _video/diagrams/build.mjs
// Writes:
//   images/uploads/2026/<name>.svg                 static diagrams used in the post
//   _video/cloudflare-signin/src/generated/*.ts    animation variants for Remotion (gitignored)
// Every element that animates is wrapped in <g id="...">. Elements marked
// animOnly appear only in the animation variant.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { icon as rawIcon } from "./icons.mjs";
const icon = (n, x, y, sz, o = {}) => rawIcon(n, x, y, sz, { ...o, accent: o.accent && ICON_ACCENT(o.accent), color: o.color ?? (GLASS && !["cloudflare", "workers", "github"].includes(n) ? "#18181b" : undefined) });

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, "../..");
const THEME = process.env.THEME ?? "github";
const GLASS = THEME === "maester";
const OUT_STATIC = process.env.OUT_STATIC ?? join(ROOT, "images/uploads/2026");
const OUT_ANIM = join(here, "../cloudflare-signin/src/generated");

const FONT = GLASS
  ? `'Inter Variable', Inter, -apple-system, 'Segoe UI', system-ui, sans-serif`
  : `-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif`;
const MONO = GLASS ? `'Geist Mono Variable', ui-monospace, Menlo, monospace` : `ui-monospace, Menlo, monospace`;
const GH = {
  ink: "#1f2328",
  muted: "#57606a",
  line: "#d0d7de",
  soft: "#f6f8fa",
  red: "#cf222e",
  redText: "#a40e26",
  redBg: "#fff8f7",
  redChip: "#ffebe9",
  redLine: "#ffcecb",
  green: "#1a7f37",
  greenText: "#116329",
  greenBg: "#f6fff8",
  greenLine: "#aceebb",
  blue: "#0969da",
  blueBg: "#ddf4ff",
  blueLine: "#54aeff",
  blueText: "#0a3069",
  orange: "#f38020",
  orangeBg: "#fff1e5",
  orangeSoft: "#fffaf5",
  orangeLine: "#ffc680",
  orangeText: "#953800",
  yellowBg: "#fffbdd",
  yellowLine: "#e7d186",
  card: "#ffffff",
  cardLine: "#d0d7de",
  onDark: "#ffffff",
  onDarkAccent: "#4ac26b",
  dark: "#1f2328",
  p1Fill: "#f6fff8", p1Line: "#aceebb", p1Pill: "#dafbe1", p1Text: "#116329",
  p2Fill: "#f5faff", p2Line: "#54aeff", p2Pill: "#ddf4ff", p2Text: "#0a3069",
  p3Fill: "#fbf7ff", p3Line: "#d8b9ff", p3Pill: "#fbefff", p3Text: "#6639ba",
  blockedBg: "#ffebe9",
};
// Maester Cloud design system (design.md / src/ui tokens): zinc monochrome,
// near-black brand, green/red/amber only for state. Surfaces are translucent.
const MAESTER = {
  ink: "#18181b", muted: "#71717a", line: "#e4e4e7", soft: "rgba(244,244,245,0.72)",
  red: "#dc2626", redText: "#b91c1c", redBg: "rgba(255,255,255,0.62)", redChip: "rgba(220,38,38,0.08)", redLine: "rgba(220,38,38,0.22)",
  green: "#16a34a", greenText: "#15803d", greenBg: "rgba(255,255,255,0.62)", greenLine: "rgba(22,163,74,0.24)",
  blue: "#18181b", blueBg: "rgba(24,24,27,0.05)", blueLine: "rgba(24,24,27,0.14)", blueText: "#18181b",
  orange: "#3f3f46", orangeBg: "rgba(24,24,27,0.05)", orangeSoft: "rgba(255,255,255,0.7)", orangeLine: "rgba(24,24,27,0.14)", orangeText: "#18181b",
  yellowBg: "rgba(255,255,255,0.55)", yellowLine: "rgba(24,24,27,0.12)",
  card: "rgba(255,255,255,0.74)",
  cardLine: "rgba(24,24,27,0.09)",
  onDark: "#ffffff",
  onDarkAccent: "#4ade80",
  dark: "rgba(17,17,19,0.9)",
  p1Fill: "rgba(255,255,255,0.7)", p1Line: "rgba(24,24,27,0.1)", p1Pill: "#111113", p1Text: "#ffffff",
  p2Fill: "rgba(255,255,255,0.7)", p2Line: "rgba(24,24,27,0.1)", p2Pill: "#111113", p2Text: "#ffffff",
  p3Fill: "rgba(255,255,255,0.45)", p3Line: "rgba(24,24,27,0.18)", p3Pill: "rgba(24,24,27,0.08)", p3Text: "#3f3f46",
  blockedBg: "rgba(254,226,226,0.85)",
};
const C = GLASS ? MAESTER : GH;
const FONT_DIR = process.env.FONT_DIR ?? join(here, "../cloudflare-signin/public");
const b64 = (f) => readFileSync(join(FONT_DIR, f)).toString("base64");
const FONT_FACE = GLASS
  ? `<style>@font-face{font-family:'Inter Variable';font-weight:100 900;src:url(data:font/woff2;base64,${b64("inter.woff2")}) format('woff2')}@font-face{font-family:'Geist Mono Variable';font-weight:100 900;src:url(data:font/woff2;base64,${b64("geist-mono.woff2")}) format('woff2')}</style>`
  : "";
const ICON_ACCENT = (c) => (GLASS && [GH.blue, GH.orange].includes(c) ? "#71717a" : c);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}"${o.anchor ? ` text-anchor="${o.anchor}"` : ""} font-size="${o.size ?? 13}"${
    o.weight ? ` font-weight="${o.weight}"` : ""
  } fill="${o.fill ?? C.ink}"${o.mono ? ` font-family="${MONO}"` : ""}>${esc(s)}</text>`;
const r = (x, y, w, h, o = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? (GLASS ? 12 : 10)}" fill="${o.fill ?? C.card}"${
    GLASS && o.fill !== "none" && !o.flat && o.opacity == null ? ` filter="url(#sh)"` : ""
  }${
    o.stroke ? ` stroke="${GLASS && o.stroke === C.line ? C.cardLine : o.stroke}" stroke-width="${o.sw ?? (GLASS ? 1 : 1.5)}"` : ""
  }${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.opacity != null ? ` opacity="${o.opacity}"` : ""}/>`;
const arrow = (x1, y1, x2, y2, color = C.muted) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="2.5" marker-end="url(#ar)"/>`;

class Doc {
  constructor(w, h, title, desc, blobs = []) {
    Object.assign(this, { w, h, title, desc, parts: [], blobs });
  }
  add(id, body, o = {}) {
    this.parts.push({ id, body, animOnly: !!o.animOnly });
    return this;
  }
  render(anim) {
    const body = this.parts
      .filter((p) => anim || !p.animOnly)
      .map((p) => (p.id ? `<g id="${p.id}">${p.body}</g>` : p.body))
      .join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img" aria-labelledby="t d" font-family="${FONT}">
<title id="t">${esc(this.title)}</title>
<desc id="d">${esc(this.desc)}</desc>
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${C.muted}"/></marker>${
      GLASS
        ? `<filter id="sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="9" flood-color="#18181b" flood-opacity="0.07"/><feDropShadow dx="0" dy="1" stdDeviation="0.6" flood-color="#18181b" flood-opacity="0.06"/></filter><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>`
        : ""
    }</defs>${anim || !GLASS ? "" : FONT_FACE}
<rect width="${this.w}" height="${this.h}" fill="${GLASS ? "#fafafa" : "#ffffff"}"/>${
      GLASS
        ? `<g filter="url(#blur)">${this.blobs
            .map((b) => `<ellipse cx="${b[0]}" cy="${b[1]}" rx="${b[2]}" ry="${b[3]}" fill="${b[4]}" opacity="${b[5] ?? 1}"/>`)
            .join("")}</g>`
        : ""
    }
${body}
</svg>
`;
  }
}

/* ---------------- Diagram A: before / after ---------------- */
function beforeAfter() {
  const d = new Doc(
    1200,
    680,
    "Cloudflare account attack surface, before and after",
    "Before: the daily laptop holds the password and TOTP seed, OAuth grants, API tokens and a signed-in session, and an AI agent with a shell can read them; any of them reaches the Cloudflare account and its DNS, mail and certificates. After: the daily laptop holds nothing; admin access needs a privileged workstation and a time-limited PIM activation through Entra ID; automation uses narrow tokens and the break-glass login stays offline."
  );
  d.blobs = [[300, 400, 270, 230, "#fca5a5", 0.32], [900, 400, 270, 230, "#86efac", 0.32], [600, 40, 420, 80, "#d4d4d8", 0.6]];
  d.add("title", t(600, 42, "Who can reach your Cloudflare account?", { anchor: "middle", size: 26, weight: 700 }));

  // BEFORE
  d.add(
    "b-panel",
    r(20, 68, 570, 592, { rx: 14, fill: C.redBg, stroke: C.redLine, sw: 2 }) +
      icon("xmark", 42, 84, 26, { color: C.red, accent: C.red }) +
      t(78, 104, "Before: one laptop holds every key", { size: 20, weight: 700, fill: C.redText })
  );
  d.add(
    "b-laptop",
    r(44, 124, 522, 296, { stroke: C.line }) +
      icon("laptop", 62, 136, 28) +
      t(102, 156, "Daily laptop: email, browsing, coding agents", { size: 15, weight: 600 })
  );
  const rows = [
    ["password", "Password manager: password and TOTP seed together"],
    ["console", "Wrangler / cf CLI OAuth grants, broad scopes"],
    ["fileCode", "Long-lived API tokens in .env and config files"],
    ["globe", "Signed-in dashboard session in the daily browser"],
    ["robot", "An AI agent with a shell can read all of the above"],
  ];
  rows.forEach(([ic, label], i) => {
    const y = 176 + i * 48;
    d.add(
      `b-row${i + 1}`,
      r(64, y, 482, 40, { rx: 8, fill: C.redChip, flat: true }) + icon(ic, 76, y + 8, 24, { accent: C.red }) + t(112, y + 25, label, { size: 14 })
    );
  });
  d.add("b-arrow", arrow(305, 424, 305, 452));
  d.add(
    "b-cf",
    r(44, 456, 522, 58, { fill: C.dark }) +
      icon("cloudflare", 156, 466, 38) +
      t(206, 492, "Cloudflare account · Super Administrator", { size: 16, weight: 600, fill: C.onDark })
  );
  const impacts = [
    ["globe", "DNS", "Redirect the site", "or its sign-in pages"],
    ["envelope", "MX", "Receive or redirect", "the domain's mail"],
    ["certificate", "Certificates", "Pass DNS validation,", "get a real TLS cert"],
  ];
  impacts.forEach(([ic, h, l1, l2], i) => {
    const x = 44 + i * 179;
    d.add(
      `b-impact${i + 1}`,
      r(x, 532, 164, 110, { stroke: C.line }) +
        icon(ic, x + 68, 542, 28, { accent: C.red }) +
        t(x + 82, 590, h, { anchor: "middle", weight: 700 }) +
        t(x + 82, 610, l1, { anchor: "middle", fill: C.muted }) +
        t(x + 82, 628, l2, { anchor: "middle", fill: C.muted })
    );
  });

  // AFTER
  d.add(
    "a-panel",
    r(610, 68, 570, 592, { rx: 14, fill: C.greenBg, stroke: C.greenLine, sw: 2 }) +
      icon("check", 632, 84, 26, { color: C.green, accent: C.green }) +
      t(668, 104, "After: admin access needs several things at once", { size: 20, weight: 700, fill: C.greenText })
  );
  d.add(
    "a-laptop",
    r(634, 124, 522, 62, { stroke: C.line, dash: "6 5" }) +
      icon("laptop", 652, 141, 28, { color: C.muted }) +
      t(692, 150, "Daily laptop", { size: 15, weight: 600 }) +
      t(692, 170, "No tokens, no OAuth grants, no sessions, no saved password", { fill: C.muted })
  );
  d.add(
    "a-paw",
    r(634, 204, 250, 110, { stroke: C.line }) +
      icon("devices", 652, 222, 40) +
      icon("usb", 698, 230, 26, { accent: C.blue }) +
      t(736, 238, "Privileged", { size: 15, weight: 600 }) +
      t(736, 257, "workstation", { size: 15, weight: 600 }) +
      t(652, 292, "Tagged device · security key", { fill: C.muted })
  );
  d.add(
    "a-pim",
    r(906, 204, 250, 110, { stroke: C.line }) +
      icon("pim", 924, 222, 40) +
      icon("hourglass", 970, 230, 26, { accent: C.blue }) +
      t(1008, 238, "PIM for", { size: 15, weight: 600 }) +
      t(1008, 257, "Groups", { size: 15, weight: 600 }) +
      t(924, 292, "Eligible only · ≤ 2 h · reason", { fill: C.muted })
  );
  d.add("a-arrows", arrow(759, 316, 830, 350) + arrow(1031, 316, 960, 350));
  d.add(
    "a-entra",
    r(634, 354, 522, 64, { fill: C.blueBg, stroke: C.blueLine }) +
      icon("entra", 652, 366, 40) +
      icon("ca", 698, 366, 40) +
      icon("entApp", 744, 366, 40) +
      t(796, 384, "Entra ID: app assignment +", { size: 15, weight: 600, fill: C.blueText }) +
      t(796, 404, "Conditional Access → SAML", { size: 15, weight: 600, fill: C.blueText })
  );
  d.add("a-arrow2", arrow(895, 420, 895, 452));
  d.add(
    "a-cf",
    r(634, 456, 522, 58, { fill: C.dark }) +
      icon("cloudflare", 720, 466, 38) +
      t(770, 492, "Cloudflare · role from a member group", { size: 16, weight: 600, fill: C.onDark })
  );
  d.add(
    "a-auto",
    r(634, 532, 250, 110, { stroke: C.line }) +
      icon("key", 745, 542, 28, { accent: C.green }) +
      t(759, 590, "Automation", { anchor: "middle", weight: 700 }) +
      t(759, 610, "One token per job, one", { anchor: "middle", fill: C.muted }) +
      t(759, 628, "permission, an expiry", { anchor: "middle", fill: C.muted })
  );
  d.add(
    "a-bg",
    r(906, 532, 250, 110, { stroke: C.line }) +
      icon("vault", 1017, 542, 28, { accent: C.green }) +
      t(1031, 590, "Break-glass login", { anchor: "middle", weight: 700 }) +
      t(1031, 610, "Outside the SSO domain,", { anchor: "middle", fill: C.muted }) +
      t(1031, 628, "password + 2 keys offline", { anchor: "middle", fill: C.muted })
  );
  return d;
}

/* ---------------- Diagram B: sign-in flow ---------------- */
function signInFlow() {
  const d = new Doc(
    1200,
    600,
    "Cloudflare dashboard sign-in through Entra ID, PIM and a privileged workstation",
    "Six steps: sign in on the privileged workstation, activate the eligible PIM group membership, Entra checks app assignment and Conditional Access, Entra sends a signed SAML assertion with the email, Cloudflare Access validates it, and Cloudflare matches the member by email and applies the role from a Cloudflare member group. Entra decides whether you can sign in; Cloudflare decides what you can do."
  );
  d.blobs = [[310, 270, 330, 170, "#d4d4d8", 0.75], [990, 270, 230, 170, "#e4e4e7", 1], [400, 530, 330, 80, "#fca5a5", 0.28]];
  d.add("title", t(600, 42, "One admin sign-in, end to end", { anchor: "middle", size: 26, weight: 700 }));
  d.add(
    "band-entra",
    r(20, 66, 770, 38, { rx: 8, fill: C.blueBg }) +
      icon("entra", 214, 71, 28) +
      t(250, 91, "Microsoft Entra ID decides whether you can sign in", { size: 15, weight: 600, fill: C.blueText })
  );
  d.add(
    "band-cf",
    r(804, 66, 376, 38, { rx: 8, fill: C.orangeBg }) +
      icon("cloudflare", 846, 69, 32) +
      t(886, 91, "Cloudflare decides what you can do", { size: 15, weight: 600, fill: C.orangeText })
  );

  const cards = [
    { phase: "Phase 3 · advanced", ic: ["devices", "usb"], title: ["Privileged", "workstation"], lines: ["Dedicated device,", "tagged in Entra", "", "Security key or", "passkey sign-in"] },
    { phase: "Phase 2", ic: ["pim", "hourglass"], title: ["PIM for Groups", "activation"], lines: ["Eligible member of", "@sg-cloudflare-admins", "", "Max ~2 h, reason,", "auth context → PAW"] },
    { ic: ["entApp", "ca"], title: ["Entra sign-in to", "Cloudflare app"], lines: ["Assignment required:", "group is assigned ✓", "", "Conditional Access:", "MFA (later: PAW) ✓"] },
    { ic: ["entra", "badgeCheck"], title: ["SAML", "assertion"], lines: ["NameID = UPN", "(email format)", "", "+ email claim,", "signed by Entra"] },
    { ic: ["cloudflare", "shieldCheck"], title: ["Cloudflare", "Access (SSO)"], lines: ["@<team>.cloudflare", "@access.com", "", "Checks signature,", "reads the email"], cf: true },
    { ic: ["users", "userCheck"], title: ["Member", "and role"], lines: ["Member matched", "by that email", "", "Group \"Prod admins\"", "→ Super Administrator"], cf: true },
  ];
  cards.forEach((c, i) => {
    const x = 20 + i * 196;
    const cx = x + 90;
    let body =
      r(x, 120, 180, 290, { rx: 12, fill: c.cf ? C.orangeSoft : C.soft, stroke: c.cf ? C.orangeLine : C.line }) +
      `<circle cx="${x + 22}" cy="${142}" r="13" fill="${C.ink}"/>` +
      t(x + 22, 147, String(i + 1), { anchor: "middle", fill: C.onDark, weight: 700, size: 13 }) +
      (() => { const ph = c.phase ?? "Phase 1"; const k = ph.startsWith("Phase 3") ? 3 : ph.startsWith("Phase 2") ? 2 : 1; return r(x + 42, 131, 130, 22, { rx: 11, fill: C[`p${k}Pill`], flat: true }) + t(x + 107, 146, ph, { anchor: "middle", size: 11, weight: 600, fill: C[`p${k}Text`] }); })() +
      icon(c.ic[0], cx - 44, 160, 44, { accent: C.blue }) +
      icon(c.ic[1], cx + 6, 166, 32, { accent: c.cf ? C.orange : C.blue }) +
      t(cx, 228, c.title[0], { anchor: "middle", size: 15, weight: 700 }) +
      t(cx, 247, c.title[1], { anchor: "middle", size: 15, weight: 700 });
    c.lines.forEach((l, j) => {
      if (!l) return;
      const mono = l.startsWith("@");
      body += t(cx, 278 + j * 19, mono ? l.slice(1) : l, { anchor: "middle", fill: mono ? C.ink : C.muted, mono, size: mono ? 12 : 13 });
    });
    d.add(`card${i + 1}`, body);
    // animation-only highlight ring
    d.add(`hl${i + 1}`, r(x - 3, 117, 186, 296, { rx: 14, fill: "none", stroke: c.cf ? C.orange : C.blue, sw: 4 }), { animOnly: true });
    if (i < 5) d.add(`arr${i + 1}`, arrow(x + 181, 265, x + 194, 265));
  });
  // animation-only blocked state on card 3, dimming 4-6
  d.add(
    "blocked",
    r(409, 117, 186, 296, { rx: 14, fill: C.blockedBg, stroke: C.red, sw: GLASS ? 2.5 : 4 }) +
      icon("xmark", 474, 150, 56, { color: C.red, accent: C.red }) +
      t(502, 238, "Not assigned", { anchor: "middle", size: 16, weight: 700, fill: C.redText }) +
      t(502, 258, "to the app", { anchor: "middle", size: 16, weight: 700, fill: C.redText }) +
      t(502, 294, "No active PIM", { anchor: "middle", fill: C.redText }) +
      t(502, 313, "membership, so", { anchor: "middle", fill: C.redText }) +
      t(502, 332, "Entra refuses", { anchor: "middle", fill: C.redText }) +
      t(502, 361, "AADSTS50105", { anchor: "middle", fill: C.redText, mono: true, size: 12 }) +
      r(600, 112, 590, 306, { rx: 0, fill: GLASS ? "#fafafa" : "#ffffff", opacity: 0.75 }),
    { animOnly: true }
  );

  d.add("stops-title", t(20, 452, "Where it stops", { size: 17, weight: 700 }));
  const stops = [
    { x: 20, w: 372, ic: "xmark", h: "No active PIM membership (phase 2)", l: ["Not assigned to the app, so Entra refuses", "the sign-in (AADSTS50105) before any", "SAML assertion is issued."], red: true },
    { x: 412, w: 376, ic: "xmark", h: "Not on the PAW (phase 3)", l: ["Conditional Access blocks the sign-in, and", "the authentication context stops PIM", "activation from anywhere else."], red: true },
    { x: 804, w: 376, ic: "link", h: "Nothing syncs the two sides", l: ["The Entra group gates sign-in. The Cloudflare", "member group grants the role. The email in", "the assertion is the only link between them."] },
  ];
  stops.forEach((s, i) => {
    d.add(
      `stop${i + 1}`,
      r(s.x, 466, s.w, 118, { fill: s.red ? C.redBg : C.soft, stroke: s.red ? C.redLine : C.line }) +
        icon(s.ic, s.x + 16, 478, 22, { color: s.red ? C.red : C.ink, accent: s.red ? C.red : C.blue }) +
        t(s.x + 46, 495, s.h, { weight: 700, fill: s.red ? C.redText : C.ink }) +
        s.l.map((l, j) => t(s.x + 18, 522 + j * 20, l)).join("")
    );
  });
  return d;
}

/* ---------------- Diagram C: break-glass ---------------- */
function breakGlass() {
  const d = new Doc(
    1200,
    560,
    "Cloudflare break-glass sign-in path",
    "If Entra ID, PIM or the privileged workstation is unavailable, an emergency Super Administrator whose email is outside the SSO domain signs in directly with an offline password and one of two security keys. Backup codes are stored offline. Drill it quarterly and check the login events."
  );
  d.blobs = [[170, 330, 190, 200, "#d4d4d8", 0.75], [700, 330, 300, 150, "#e4e4e7", 1], [1095, 330, 120, 210, "#86efac", 0.25]];
  d.add("title", t(600, 42, "The break-glass path", { anchor: "middle", size: 26, weight: 700 }));
  d.add(
    "normal",
    r(20, 66, 1160, 74, { fill: C.soft, stroke: C.line, dash: "6 5" }) +
      t(40, 94, "Normal path", { size: 14, weight: 700, fill: C.muted }) +
      icon("users", 40, 104, 24, { color: C.muted, accent: C.muted }) +
      t(70, 122, "@admins.contoso.com", { fill: C.muted }) +
      t(224, 122, "→", { fill: C.muted }) +
      icon("entra", 246, 104, 24) +
      t(276, 122, "Entra ID (PIM + CA) → SAML →", { fill: C.muted }) +
      icon("cloudflare", 484, 102, 28)
  );
  d.add(
    "normal-broken",
    icon("xmark", 700, 86, 34, { color: C.red, accent: C.red }) +
      t(746, 100, "Entra outage, broken CA policy,", { size: 14, weight: 600, fill: C.redText }) +
      t(746, 120, "lost PAW, SAML certificate expired?", { size: 14, weight: 600, fill: C.redText })
  );
  d.add(
    "vault",
    r(20, 164, 300, 324, { rx: 12, fill: C.yellowBg, stroke: C.yellowLine }) +
      icon("vault", 38, 176, 30, { accent: C.orangeText }) +
      t(78, 198, "Kept offline", { size: 17, weight: 700 })
  );
  const items = [
    ["password", "Password", "Sealed, not in the daily vault"],
    ["usb", "Security key A", "At home, in the safe"],
    ["usb", "Security key B", "Off-site, separate location"],
    ["fileLock", "Backup codes", "Regenerated, printed, sealed"],
  ];
  items.forEach(([ic, h, s], i) => {
    const y = 214 + i * 66;
    d.add(
      `item${i + 1}`,
      r(40, y, 260, 56, { rx: 8, stroke: C.yellowLine }) +
        icon(ic, 54, y + 14, 28, { accent: C.orange }) +
        t(94, y + 24, h, { weight: 600 }) +
        t(94, y + 43, s, { fill: C.muted })
    );
  });
  d.add("arr1", arrow(322, 326, 358, 326));
  const steps = [
    { x: 362, ic: "userKey", h: ["Emergency", "member"], l: ["Email outside the", "SSO domain, so", "SSO doesn't apply"] },
    { x: 582, ic: "fingerprint", h: ["Cloudflare", "login page"], l: ["Email + offline", "password, then", "security key (2FA)"] },
  ];
  steps.forEach((s, i) => {
    const cx = s.x + 95;
    d.add(
      `step${i + 1}`,
      r(s.x, 232, 190, 190, { rx: 12, fill: C.soft, stroke: C.line }) +
        icon(s.ic, cx - 20, 246, 40, { accent: C.orange }) +
        t(cx, 310, s.h[0], { anchor: "middle", size: 15, weight: 700 }) +
        t(cx, 329, s.h[1], { anchor: "middle", size: 15, weight: 700 }) +
        s.l.map((l, j) => t(cx, 358 + j * 19, l, { anchor: "middle", fill: C.muted })).join("")
    );
  });
  d.add("arr2", arrow(552, 326, 580, 326));
  d.add("arr3", arrow(772, 326, 800, 326));
  d.add(
    "admin",
    r(802, 232, 190, 190, { rx: 12, fill: C.dark }) +
      icon("shieldCheck", 877, 248, 40, { color: C.onDark, accent: C.onDarkAccent }) +
      icon("cloudflare", 931, 238, 30) +
      t(897, 316, "Super", { anchor: "middle", size: 15, weight: 700, fill: C.onDark }) +
      t(897, 335, "Administrator", { anchor: "middle", size: 15, weight: 700, fill: C.onDark }) +
      t(897, 368, "Fix SSO, then", { anchor: "middle", fill: C.line }) +
      t(897, 387, "sign out", { anchor: "middle", fill: C.line })
  );
  d.add(
    "drill",
    r(1012, 164, 168, 156, { fill: C.greenBg, stroke: C.greenLine }) +
      icon("calendarClock", 1028, 176, 26, { accent: C.green }) +
      t(1062, 195, "Drill quarterly", { weight: 700, fill: C.greenText }) +
      ["Sign in once,", "check login events,", "confirm only you", "used it, sign out."].map((l, j) => t(1028, 230 + j * 19, l)).join("")
  );
  d.add(
    "google",
    r(1012, 332, 168, 156, { fill: C.redBg, stroke: C.redLine }) +
      icon("alert", 1024, 342, 26, { color: C.red, accent: C.red }) +
      t(1052, 361, "Google sign-in?", { weight: 700, fill: C.redText }) +
      ["Cloudflare still asks", "for its own 2FA. Put", "that Google account in", "Advanced Protection;", "it gets recovery mail."]
        .map((l, j) => t(1028, 388 + j * 19, l))
        .join("")
  );
  d.add(
    "footer",
    t(600, 530, "Keep all of this off the daily laptop and out of the daily password manager.", {
      anchor: "middle",
      fill: C.muted,
    })
  );
  return d;
}

/* ---------------- Diagram D: phases ---------------- */
function phases() {
  const d = new Doc(
    1200,
    540,
    "Three phases to lock down a Cloudflare account with Entra ID",
    "Phase 1: clean up tokens, OAuth grants and sessions, sign in to the Cloudflare dashboard through an Entra SAML app with phishing-resistant MFA, and turn the old login into break-glass. Phase 2: gate the app with a PIM for Groups eligible membership. Phase 3, advanced: require authentication context on activation, a compliant device that is a privileged access workstation (PAW), and a Global Secure Access (GSA) compliant network. Later: move API access to GitHub Actions with approvals."
  );
  d.blobs = [[210, 330, 230, 160, "#d4d4d8", 0.7], [600, 300, 230, 190, "#e4e4e7", 1], [990, 270, 230, 210, "#d4d4d8", 0.55]];
  d.add("title", t(600, 42, "Do it in phases", { anchor: "middle", size: 26, weight: 700 }));
  const cols = [
    { x: 20, top: 170, fill: C.p1Fill, line: C.p1Line, pill: C.p1Pill, pillText: C.p1Text, n: "Phase 1", h: "SSO and clean-up", ics: ["cloudflare", "entra", "entApp"],
      b: ["Revoke old tokens, OAuth grants,", "and daily-laptop sessions", "Entra SAML app, assignment required", "Cloudflare dashboard SSO (free)", "Phishing-resistant MFA", "Old login becomes break-glass"], need: "Any Entra ID tenant" },
    { x: 410, top: 130, fill: C.p2Fill, line: C.p2Line, pill: C.p2Pill, pillText: C.p2Text, n: "Phase 2", h: "Just-in-time with PIM", ics: ["pim", "msGroups", "hourglass"],
      b: ["Assign one group to the app", "Admins are eligible, never standing", "Activation ≤ 2 h with a reason", "Outside an activation, Entra", "refuses the sign-in"], need: "Entra ID P2" },
    { x: 800, top: 90, fill: C.p3Fill, line: C.p3Line, pill: C.p3Pill, pillText: C.p3Text, dash: GLASS ? "6 5" : undefined, n: "Phase 3 · advanced", h: "Compliant device + PAW + GSA", ics: ["ca", "devices", "gsa"],
      b: ["Require a compliant device", "Device filter: tagged PAW only", "Compliant network condition", "Auth context on PIM activation"],
      note: ["PAW = privileged access workstation", "GSA = Global Secure Access network"], need: "Intune and Global Secure Access" },
  ];
  cols.forEach((c, i) => {
    const h = 456 - c.top;
    let body = r(c.x, c.top, 380, h, { rx: 14, fill: c.fill, stroke: c.line, sw: GLASS ? 1 : 2, dash: c.dash }) +
      r(c.x + 20, c.top + 18, c.n.length * 8 + 24, 26, { rx: 13, fill: c.pill, flat: true }) +
      t(c.x + 32, c.top + 36, c.n, { size: 13, weight: 700, fill: c.pillText }) +
      t(c.x + 20, c.top + 74, c.h, { size: 19, weight: 700 });
    c.ics.forEach((ic, j) => { body += icon(ic, c.x + 236 + j * 46, c.top + 14, 36, { accent: GLASS ? "#71717a" : c.pillText }); });
    let y = c.top + 104;
    c.b.forEach((l) => {
      const cont = /^[a-z(]/.test(l);
      if (!cont) body += `<circle cx="${c.x + 26}" cy="${y - 5}" r="3" fill="${GLASS ? C.ink : c.pillText}"/>`;
      body += t(c.x + 38, y, l, { size: 14 });
      y += cont ? 20 : 24;
    });
    if (c.note) {
      y += 8;
      body += r(c.x + 20, y - 18, 340, c.note.length * 22 + 14, { rx: 10, fill: GLASS ? "rgba(24,24,27,0.05)" : C.soft, flat: true });
      c.note.forEach((l) => {
        const [abbr, rest] = l.split(" = ");
        body += t(c.x + 34, y + 2, abbr, { size: 14, weight: 700 }) + t(c.x + 78, y + 2, rest, { size: 14, fill: C.muted });
        y += 22;
      });
    }
    body += t(c.x + 20, 438, "Needs: " + c.need, { size: 13, fill: C.muted, weight: 600 });
    d.add(`phase${i + 1}`, body);
  });
  d.add(
    "later",
    r(20, 476, 1160, 44, { fill: C.soft, stroke: C.line, dash: "6 5" }) +
      icon("github", 38, 485, 26) +
      t(76, 504, "Another day: run all Cloudflare API changes through GitHub Actions with environment approvals, so no person holds a long-lived token.", { size: 14, fill: C.muted })
  );
  return d;
}

const diagrams = {
  "cloudflare-lockdown-phases": phases(),
  "cloudflare-lockdown-before-after": beforeAfter(),
  "cloudflare-entra-pim-signin-flow": signInFlow(),
  "cloudflare-break-glass-path": breakGlass(),
};

mkdirSync(OUT_ANIM, { recursive: true });
let ts = "// Generated by _video/diagrams/build.mjs. Do not edit; gitignored.\n";
ts += `export const THEME: string = ${JSON.stringify(THEME)};\n`;
for (const [name, doc] of Object.entries(diagrams)) {
  writeFileSync(join(OUT_STATIC, `${name}.svg`), doc.render(false));
  const key = name.replace(/^cloudflare-/, "").replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  ts += `export const ${key} = { width: ${doc.w}, height: ${doc.h}, svg: ${JSON.stringify(doc.render(true))} };\n`;
  console.log(`wrote ${name}.svg`);
}
writeFileSync(join(OUT_ANIM, "diagrams.ts"), ts);

// Icons for the social cards, as standalone SVG strings.
const cardIcons = {
  globe: ["globe", { accent: C.red }], envelope: ["envelope", { accent: C.red }], certificate: ["certificate", { accent: C.red }],
  workers: ["workers", {}], database: ["database", { accent: C.red }], route: ["route", { accent: C.red }],
  shieldLock: ["shieldLock", { accent: C.red }], tag: ["tag", { accent: C.red }], sparkle: ["sparkle", { accent: C.red }],
  entra: ["entra", {}], cloudflare: ["cloudflare", {}], cloudflareWhite: ["cloudflare", { color: "#ffffff" }], pim: ["pim", {}], ca: ["ca", {}],
  devices: ["devices", {}], vault: ["vault", { accent: C.orange }], usb: ["usb", { accent: C.blue }],
};
let it = "// Generated by _video/diagrams/build.mjs. Do not edit; gitignored.\nexport const icons: Record<string, string> = {\n";
for (const [k, [n, o]] of Object.entries(cardIcons)) {
  it += `  ${k}: ${JSON.stringify(icon(n, 0, 0, 100, o).replace('<svg x="0" y="0" width="100" height="100"', '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"'))},\n`;
}
writeFileSync(join(OUT_ANIM, "icons.ts"), it + "};\n");
console.log("wrote src/generated/diagrams.ts");
