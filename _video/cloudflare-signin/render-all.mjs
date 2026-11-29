// Renders every animated diagram and social card.
//   npm run render            merill.net theme  -> images/uploads/2026
//   npm run render:maester    Maester Cloud theme -> OUT_STATIC (the maester.cloud blog image folder)
import { execFileSync } from "node:child_process";

const MAESTER = process.env.THEME === "maester";
const OUT = process.env.OUT_STATIC ?? "../../images/uploads/2026";
const run = (args) => execFileSync("npx", ["remotion", ...args, "--log=error"], { stdio: "inherit" });

const diagrams = {
  BeforeAfter: "cloudflare-lockdown-before-after",
  Phases: "cloudflare-lockdown-phases",
  SignInFlow: "cloudflare-entra-pim-signin-flow",
  BreakGlass: "cloudflare-break-glass-path",
};
for (const [id, name] of Object.entries(diagrams)) {
  run(["render", "src/index.ts", id, `${OUT}/${name}.gif`, "--codec=gif", "--every-nth-frame=2", "--scale=0.8"]);
  console.log(`rendered ${name}.gif`);
}

// Social cards: animated GIF plus a still of the last frame (also the og:image).
const social = MAESTER
  ? { SocialWideMaester: "social-wide", SocialSquareMaester: "social-square" }
  : { SocialWide: "cloudflare-entra-social-wide", SocialSquare: "cloudflare-entra-social-square" };
for (const [id, name] of Object.entries(social)) {
  run(["render", "src/index.ts", id, `${OUT}/${name}.gif`, "--codec=gif", "--every-nth-frame=2"]);
  run(["still", "src/index.ts", id, `${OUT}/${name}.png`, "--frame=449"]);
  console.log(`rendered ${name}.gif/.png`);
}
