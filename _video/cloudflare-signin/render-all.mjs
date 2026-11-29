// Renders every composition to a GIF in images/uploads/2026.
import { execFileSync } from "node:child_process";

const OUT = "../../images/uploads/2026";
const jobs = {
  BeforeAfter: "cloudflare-lockdown-before-after",
  Phases: "cloudflare-lockdown-phases",
  SignInFlow: "cloudflare-entra-pim-signin-flow",
  BreakGlass: "cloudflare-break-glass-path",
};
for (const [id, name] of Object.entries(jobs)) {
  execFileSync(
    "npx",
    ["remotion", "render", "src/index.ts", id, `${OUT}/${name}.gif`, "--codec=gif", "--every-nth-frame=2", "--scale=0.8", "--log=error"],
    { stdio: "inherit" }
  );
  console.log(`rendered ${name}.gif`);
}
