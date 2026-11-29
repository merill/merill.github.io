import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { icons } from "./generated/icons";
import { FONT_CSS } from "./AnimatedDiagram";

// Social card for LinkedIn / X / Bluesky. Placeholders and public facts only.
export const SOCIAL_FRAMES = 450;

const INK = "#1f2328";
const MUTED = "#57606a";
const RED = "#a40e26";
const FONT = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

const SERVICES = [
  { ic: "globe", name: "DNS", what: "Redirect your site" },
  { ic: "envelope", name: "Mail (MX)", what: "Read your mail" },
  { ic: "certificate", name: "Certificates", what: "Issue real TLS certs" },
  { ic: "workers", name: "Workers & Pages", what: "Change your code" },
  { ic: "database", name: "R2, D1, KV", what: "Read your data" },
  { ic: "route", name: "Tunnels", what: "Open your network" },
  { ic: "shieldLock", name: "Zero Trust Access", what: "Unlock your apps" },
  { ic: "tag", name: "Registrar", what: "Transfer your domain" },
];

const STEPS = [
  { n: "1", ics: ["entra", "cloudflare"], title: "SSO", sub: "Sign in through Entra ID", color: "#1a7f37", bg: "#dafbe1" },
  { n: "2", ics: ["pim"], title: "PIM", sub: "No standing access", color: "#0969da", bg: "#ddf4ff" },
  { n: "3", ics: ["ca", "devices"], title: "PAW", sub: "Optional: trusted device only", color: "#6639ba", bg: "#fbefff" },
];

const Icon: React.FC<{ name: string; size: number }> = ({ name, size }) => (
  <div style={{ width: size, height: size, flexShrink: 0 }} dangerouslySetInnerHTML={{ __html: icons[name] }} />
);

const fadeIn = (frame: number, at: number, len = 12) =>
  interpolate(frame, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

export const SocialCard: React.FC<{ square: boolean; site?: string; cta?: string; theme?: "github" | "maester" }> = ({
  square,
  site = "merill.net",
  cta = "merill.net →",
  theme = "github",
}) => {
  const M = theme === "maester";
  const T = M
    ? { ink: "#18181b", muted: "#71717a", red: "#b91c1c", bg: "#fafafa", chipBg: "rgba(220,38,38,0.06)", chipLine: "rgba(220,38,38,0.18)", font: "'Inter Variable', Inter, -apple-system, sans-serif" }
    : { ink: INK, muted: MUTED, red: RED, bg: "#ffffff", chipBg: "#fff8f7", chipLine: "#ffcecb", font: FONT };
  const glass = M
    ? { background: "rgba(255,255,255,0.72)", border: "1px solid rgba(24,24,27,0.09)", boxShadow: "0 8px 24px rgba(24,24,27,0.07), 0 1px 1px rgba(24,24,27,0.05)", backdropFilter: "blur(20px)" }
    : {};
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const pad = square ? 64 : 56;

  const headline = fadeIn(frame, 0, 15);
  const gridOut = interpolate(frame, [215, 235], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lockIn = fadeIn(frame, 235, 15);
  const cols = square ? 2 : 4;

  return (
    <AbsoluteFill style={{ background: T.bg, fontFamily: T.font, color: T.ink, padding: pad, boxSizing: "border-box" }}>
      <style>{FONT_CSS}</style>
      {M && (
        <div style={{ position: "absolute", inset: 0, filter: "blur(70px)" }}>
          <div style={{ position: "absolute", left: "-8%", top: "45%", width: "50%", height: "45%", borderRadius: "50%", background: "#d4d4d8", opacity: 0.7 }} />
          <div style={{ position: "absolute", right: "-6%", top: "8%", width: "42%", height: "42%", borderRadius: "50%", background: "#fca5a5", opacity: 0.28 }} />
          <div style={{ position: "absolute", right: "10%", bottom: "-10%", width: "45%", height: "40%", borderRadius: "50%", background: "#86efac", opacity: 0.22 }} />
        </div>
      )}
      {/* top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: headline }}>
        <Icon name="cloudflare" size={square ? 64 : 52} />
        <div style={{ fontSize: square ? 26 : 22, fontWeight: 600, color: T.muted, flex: 1 }}>
          {square ? "Works on every Cloudflare plan" : "Works on every Cloudflare plan · Entra ID + PIM"}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ textAlign: "right", lineHeight: 1.2 }}>
            <div style={{ fontSize: square ? 26 : 21, fontWeight: 700 }}>Merill Fernando</div>
            <div style={{ fontSize: square ? 22 : 17, fontWeight: 600, color: T.muted }}>{site}</div>
          </div>
        </div>
      </div>

      {/* headline */}
      <div
        style={{
          marginTop: square ? 30 : 18,
          fontSize: square ? 62 : 48,
          width: square ? 640 : 820,
          lineHeight: 1.08,
          fontWeight: 800,
          letterSpacing: -1,
          opacity: headline,
          transform: `translateY(${(1 - headline) * 16}px)`,
        }}
      >
        Whoever owns your Cloudflare login <span style={{ color: T.red }}>owns your domain.</span>
      </div>

      {/* Bitmoji: surprised during the threat scene, thumbs-up once it's locked down */}
      {[
        { src: "bitmoji-surprised.png", o: headline * gridOut },
        { src: "bitmoji-check.png", o: lockIn },
      ].map((b) =>
        b.o > 0 ? (
          <Img
            key={b.src}
            src={staticFile(b.src)}
            style={{
              position: "absolute",
              right: square ? 40 : 44,
              top: square ? 120 : 92,
              width: square ? 330 : 250,
              height: square ? 330 : 250,
              opacity: b.o,
              transform: `scale(${0.9 + 0.1 * b.o})`,
            }}
          />
        ) : null
      )}

      {/* scene B: what they get */}
      {gridOut > 0 && (
        <div style={{ position: "absolute", left: pad, right: pad, bottom: pad, opacity: gridOut }}>
        <div style={{ fontSize: square ? 36 : 28, fontWeight: 800, marginBottom: square ? 22 : 16, opacity: fadeIn(frame, 25) }}>
          With that one login, someone else can:
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap: square ? 16 : 14,
          }}
        >
          {SERVICES.map((s, i) => {
            const p = spring({ frame: frame - (40 + i * 18), fps, config: { damping: 200 } });
            return (
              <div
                key={s.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  padding: square ? "18px 20px" : "14px 16px",
                  borderRadius: 14,
                  background: T.chipBg,
                  border: M ? `1px solid ${T.chipLine}` : `2px solid ${T.chipLine}`,
                  ...(M ? { backdropFilter: "blur(20px)" } : {}),
                  opacity: p,
                  transform: `translateY(${(1 - p) * 20}px)`,
                }}
              >
                <Icon name={s.ic} size={square ? 48 : 38} />
                <div>
                  <div style={{ fontSize: square ? 26 : 19, fontWeight: 700 }}>{s.name}</div>
                  <div style={{ fontSize: square ? 22 : 16, color: T.red, fontWeight: 600 }}>{s.what}</div>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      )}

      {/* scene C: lock it down */}
      {lockIn > 0 && (
        <div style={{ position: "absolute", left: pad, right: pad, bottom: pad, opacity: lockIn }}>
          <div style={{ display: "flex", gap: square ? 14 : 18, marginBottom: square ? 28 : 18, alignItems: "center", flexWrap: "wrap" }}>
            {SERVICES.map((s) => (
              <Icon key={s.name} name={s.ic} size={square ? 44 : 34} />
            ))}
            <div style={{ fontSize: square ? 24 : 19, color: T.muted, fontWeight: 600, marginLeft: 6 }}>DNS, mail, code, data, network</div>
          </div>
          <div style={{ fontSize: square ? 40 : 30, fontWeight: 800, marginBottom: square ? 20 : 14 }}>Lock it down with Entra ID, in three phases</div>
          <div style={{ display: "flex", flexDirection: square ? "column" : "row", gap: square ? 16 : 16 }}>
            {STEPS.map((s, i) => {
              const p = spring({ frame: frame - (255 + i * 22), fps, config: { damping: 200 } });
              return (
                <div
                  key={s.n}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    padding: square ? "18px 22px" : "16px 18px",
                    borderRadius: 16,
                    ...(M ? glass : { background: s.bg }),
                    opacity: p,
                    transform: `scale(${0.94 + p * 0.06})`,
                  }}
                >
                  <div
                    style={{
                      width: square ? 52 : 44,
                      height: square ? 52 : 44,
                      borderRadius: 999,
                      background: M ? "#111113" : s.color,
                      color: "#fff",
                      fontWeight: 800,
                      fontSize: square ? 28 : 24,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {s.n}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: square ? 32 : 26, fontWeight: 800, color: M ? T.ink : s.color }}>{s.title}</div>
                    <div style={{ fontSize: square ? 22 : 16, fontWeight: 600, color: M ? T.ink : INK }}>{s.sub}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {s.ics.map((ic) => (
                      <Icon key={ic} name={ic} size={square ? 50 : 38} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              marginTop: square ? 26 : 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: square ? 26 : 20,
              fontWeight: 700,
              opacity: fadeIn(frame, 330, 15),
            }}
          >
            <span style={{ color: T.muted }}>Step-by-step guide, plus a break-glass login</span>
            <span>{cta}</span>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", width, height, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
