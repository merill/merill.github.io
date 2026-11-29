import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Placeholders only: no real tenant, domain, group or account names.
type Step = {
  title: string;
  side: "entra" | "cloudflare";
  lines: string[];
  caption: string;
};

const STEPS: Step[] = [
  {
    title: "Privileged workstation",
    side: "entra",
    lines: ["Tagged device", "Security key"],
    caption: "Start on the privileged workstation, never the daily laptop.",
  },
  {
    title: "PIM activation",
    side: "entra",
    lines: ["sg-cloudflare-admins", "≤ 2 h · justification"],
    caption: "Activate the eligible group membership. Nobody is a standing member.",
  },
  {
    title: "Entra sign-in",
    side: "entra",
    lines: ["Assignment required ✓", "Conditional Access ✓"],
    caption: "Entra checks the app assignment and the Conditional Access policy.",
  },
  {
    title: "SAML assertion",
    side: "entra",
    lines: ["NameID = UPN", "+ email claim"],
    caption: "Entra signs a SAML assertion carrying the admin's email.",
  },
  {
    title: "Cloudflare Access",
    side: "cloudflare",
    lines: ["<team>.cloudflare", "access.com", "Signature checked"],
    caption: "Cloudflare validates the assertion against the SAML identity provider.",
  },
  {
    title: "Member + role",
    side: "cloudflare",
    lines: ["Matched by email", "Prod admins group", "→ Super Administrator"],
    caption: "The Cloudflare member group, not Entra, decides what you can do.",
  },
];

const INTRO = 45;
const PER_STEP = 75;
const BLOCKED = 120;
const OUTRO = 75;
const BLOCKED_START = INTRO + STEPS.length * PER_STEP;
export const TOTAL_FRAMES = BLOCKED_START + BLOCKED + OUTRO;

const INK = "#1f2328";
const MUTED = "#57606a";
const ENTRA = { bg: "#ddf4ff", border: "#54aeff", text: "#0a3069" };
const CF = { bg: "#fff1e5", border: "#fb8f44", text: "#953800" };
const FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

const CARD_W = 180;
const GAP = 22;
const ROW_X = (1280 - (STEPS.length * CARD_W + (STEPS.length - 1) * GAP)) / 2;
const ROW_Y = 230;

export const SignInFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const stepFloat = (frame - INTRO) / PER_STEP;
  const active = Math.min(STEPS.length - 1, Math.floor(stepFloat));
  const inBlocked = frame >= BLOCKED_START && frame < BLOCKED_START + BLOCKED;
  const inOutro = frame >= BLOCKED_START + BLOCKED;

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });

  // Dot travelling along the row while steps are playing.
  const dotProgress = interpolate(
    frame,
    [INTRO, INTRO + (STEPS.length - 1) * PER_STEP + 30],
    [0, STEPS.length - 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const dotX = ROW_X + CARD_W / 2 + dotProgress * (CARD_W + GAP);

  let caption = "Signing in to the Cloudflare dashboard, gated by Entra ID";
  if (frame >= INTRO && !inBlocked && !inOutro) caption = STEPS[active].caption;
  if (inBlocked) caption = "No active PIM membership? Entra refuses at step 3: the user isn't assigned to the app.";
  if (inOutro) caption = "Entra decides whether you can sign in. Cloudflare decides what you can do.";

  const captionKey = inOutro ? "outro" : inBlocked ? "blocked" : String(active);
  const captionStart = inOutro
    ? BLOCKED_START + BLOCKED
    : inBlocked
      ? BLOCKED_START
      : frame < INTRO
        ? 0
        : INTRO + active * PER_STEP;
  const captionOpacity = interpolate(frame - captionStart, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#ffffff", fontFamily: FONT, color: INK }}>
      <div
        style={{
          position: "absolute",
          top: 56,
          width: "100%",
          textAlign: "center",
          fontSize: 40,
          fontWeight: 700,
          opacity: titleOpacity,
        }}
      >
        One admin sign-in to Cloudflare
      </div>

      {/* Layer bands */}
      <Band x={ROW_X} w={4 * CARD_W + 3 * GAP} colors={ENTRA} label="Entra ID: can you sign in?" opacity={titleOpacity} />
      <Band
        x={ROW_X + 4 * (CARD_W + GAP)}
        w={2 * CARD_W + GAP}
        colors={CF}
        label="Cloudflare: what can you do?"
        opacity={titleOpacity}
      />

      {STEPS.map((step, i) => {
        const appearAt = INTRO + i * PER_STEP;
        const s = spring({ frame: frame - appearAt, fps, config: { damping: 200 } });
        const isActive = !inBlocked && !inOutro && i === active && frame >= INTRO;
        const blockedHere = inBlocked && i === 2;
        const dimmed = inBlocked && i > 2;
        const colors = step.side === "entra" ? ENTRA : CF;
        return (
          <div
            key={step.title}
            style={{
              position: "absolute",
              left: ROW_X + i * (CARD_W + GAP),
              top: ROW_Y,
              width: CARD_W,
              height: 210,
              borderRadius: 16,
              background: blockedHere ? "#ffebe9" : isActive ? colors.bg : "#f6f8fa",
              border: `3px solid ${blockedHere ? "#cf222e" : isActive ? colors.border : "#d0d7de"}`,
              opacity: dimmed ? 0.25 : s,
              transform: `translateY(${(1 - s) * 24}px)`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingTop: 18,
              boxSizing: "border-box",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                background: blockedHere ? "#cf222e" : INK,
                color: "#fff",
                fontWeight: 700,
                fontSize: 20,
                lineHeight: "38px",
              }}
            >
              {blockedHere ? "✕" : i + 1}
            </div>
            <div style={{ fontSize: 21, fontWeight: 700, marginTop: 14, padding: "0 10px" }}>{step.title}</div>
            {(blockedHere ? ["Not assigned to app", "Sign-in refused"] : step.lines).map((l) => (
              <div key={l} style={{ fontSize: 15, color: blockedHere ? "#a40e26" : MUTED, marginTop: 6, padding: "0 8px" }}>
                {l}
              </div>
            ))}
          </div>
        );
      })}

      {frame >= INTRO && !inBlocked && !inOutro && (
        <div
          style={{
            position: "absolute",
            left: dotX - 9,
            top: ROW_Y + 226,
            width: 18,
            height: 18,
            borderRadius: 9,
            background: STEPS[active].side === "entra" ? ENTRA.border : CF.border,
          }}
        />
      )}

      <div
        key={captionKey}
        style={{
          position: "absolute",
          bottom: 90,
          left: 120,
          right: 120,
          textAlign: "center",
          fontSize: 28,
          fontWeight: inOutro ? 700 : 500,
          color: inBlocked ? "#a40e26" : INK,
          opacity: captionOpacity,
        }}
      >
        {caption}
      </div>
    </AbsoluteFill>
  );
};

const Band: React.FC<{
  x: number;
  w: number;
  colors: { bg: string; text: string };
  label: string;
  opacity: number;
}> = ({ x, w, colors, label, opacity }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: ROW_Y - 62,
      width: w,
      height: 42,
      borderRadius: 10,
      background: colors.bg,
      color: colors.text,
      fontSize: 18,
      fontWeight: 600,
      lineHeight: "42px",
      textAlign: "center",
      opacity,
    }}
  >
    {label}
  </div>
);
