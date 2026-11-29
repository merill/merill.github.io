// Icon loader for the post diagrams.
// Icons are read from local libraries at build time and inlined into the
// generated SVGs. The raw icon files are never copied into this repo.
//   - Nucleo: the Nucleo app's local library (licensed, not redistributed)
//   - msicons: a local checkout of Microsoft product/service icons
//   - simple-icons: npm package (CC0) for the Cloudflare logo
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const NUCLEO = process.env.NUCLEO_SETS ?? join(homedir(), "Library/Application Support/Nucleo/icons/sets");
const MSICONS = process.env.MSICONS ?? join(homedir(), "github/msicons/msicons/public/icons");
const SIMPLE = join(here, "../cloudflare-signin/node_modules/simple-icons/icons");

// name -> source
export const ICONS = {
  laptop: { nucleo: [56, 29439] },
  robot: { nucleo: [157, 64518] },
  password: { nucleo: [9, 1414] },
  console: { nucleo: [56, 45441] },
  fileCode: { nucleo: [56, 28918] },
  globe: { nucleo: [53, 29254] },
  key: { nucleo: [11, 3090] },
  usb: { nucleo: [56, 30524] },
  hourglass: { nucleo: [11, 3088] },
  envelope: { nucleo: [11, 3070] },
  certificate: { nucleo: [151, 57198] },
  server: { nucleo: [84, 44522] },
  shieldCheck: { nucleo: [9, 1415] },
  shieldLock: { nucleo: [79, 44779] },
  lock: { nucleo: [9, 1413] },
  userLock: { nucleo: [90, 28148] },
  userKey: { nucleo: [90, 50339] },
  userCheck: { nucleo: [90, 28140] },
  users: { nucleo: [90, 29773] },
  badgeCheck: { nucleo: [89, 49422] },
  alert: { nucleo: [11, 3018] },
  check: { nucleo: [11, 3049] },
  xmark: { nucleo: [11, 3054] },
  vault: { nucleo: [53, 30099] },
  fileLock: { nucleo: [64, 29547] },
  fingerprint: { nucleo: [86, 52317] },
  calendarClock: { nucleo: [85, 42398] },
  bell: { nucleo: [9, 1435] },
  link: { nucleo: [57, 29499] },
  entra: { ms: "entra/Microsoft Entra ID color icon.svg" },
  pim: { ms: "identity/02251-icon-service-Entra-Privileged-Identity-Management.svg" },
  ca: { ms: "security/10233-icon-service-Conditional-Access.svg" },
  entApp: { ms: "identity/10225-icon-service-Enterprise-Applications.svg" },
  msGroups: { ms: "identity/10223-icon-service-Groups.svg" },
  devices: { ms: "intune/10333-icon-service-Device-Compliance.svg" },
  mfa: { ms: "identity/03256-icon-service-Multi-Factor-Authentication.svg" },
  gsa: { ms: "identity/03309-icon-service-Entra-Global-Secure-Access.svg" },
  github: { simple: "github.svg", color: "#1f2328" },
  database: { nucleo: [11, 3061] },
  route: { nucleo: [74, 30011] },
  sparkle: { nucleo: [56, 45022] },
  tag: { nucleo: [9, 1341] },
  workers: { simple: "cloudflareworkers.svg", color: "#F38020" },
  cloudflare: { simple: "cloudflare.svg", color: "#F38020" },
};

let uid = 0;

function parse(svg) {
  const vb = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 24 24";
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return { vb, inner };
}

function load(name) {
  const src = ICONS[name];
  if (!src) throw new Error(`unknown icon ${name}`);
  if (src.nucleo) {
    const [set, id] = src.nucleo;
    return { kind: "nucleo", ...parse(readFileSync(join(NUCLEO, String(set), `${id}.svg`), "utf8")) };
  }
  if (src.ms) return { kind: "ms", ...parse(readFileSync(join(MSICONS, src.ms), "utf8")) };
  return { kind: "simple", color: src.color, ...parse(readFileSync(join(SIMPLE, src.simple), "utf8")) };
}

const cache = new Map();

/**
 * Returns an inline <svg> element for the icon.
 * opts.color: stroke colour for Nucleo icons; opts.accent: colour for Nucleo "color-2" paths.
 */
export function icon(name, x, y, size, opts = {}) {
  if (!cache.has(name)) cache.set(name, load(name));
  const { kind, vb, color: brand } = cache.get(name);
  let { inner } = cache.get(name);
  const color = opts.color ?? "#1f2328";
  const accent = opts.accent ?? color;
  if (kind === "nucleo") {
    inner = inner
      .replace(/<path[^>]*stroke-opacity="0\.2"[^>]*><\/path>/g, "")
      .replace(/<(path|circle|rect|line|polyline|polygon|ellipse)([^>]*?)data-color="color-2"([^>]*)>/g, (m, t, a, b) =>
        `<${t}${a}${b}>`.replace(/(stroke|fill)="(#000|black)"/g, `$1="${accent}"`)
      )
      .replace(/(stroke|fill)="(#000|black)"/g, `$1="${color}"`);
  } else if (kind === "ms") {
    const p = `i${++uid}-`;
    inner = inner
      .replace(/id="([^"]+)"/g, (_, id) => `id="${p}${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${p}${id})`)
      .replace(/href="#([^"]+)"/g, (_, id) => `href="#${p}${id}"`);
  } else {
    inner = inner.replace(/<title>[\s\S]*?<\/title>/, "").replace("<path ", `<path fill="${opts.color ?? brand}" `);
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
}
