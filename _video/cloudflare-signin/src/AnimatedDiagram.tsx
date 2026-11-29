import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { THEME } from "./generated/diagrams";

const MAESTER = THEME === "maester";
export const FONT_CSS = `@font-face{font-family:"Inter Variable";font-weight:100 900;src:url(${staticFile("inter.woff2")}) format("woff2")}@font-face{font-family:"Geist Mono Variable";font-weight:100 900;src:url(${staticFile("geist-mono.woff2")}) format("woff2")}`;

// Animates a diagram SVG built by _video/diagrams/build.mjs.
// Each timeline entry fades a <g id="..."> in at `at` and, optionally, out at `out`.
// Groups without an entry are always visible.
export type Cue = { id: string; at: number; out?: number };
export type Caption = { at: number; text: string; tone?: "bad" | "good" };

export type DiagramProps = {
  svg: string;
  width: number;
  height: number;
  cues: Cue[];
  captions: Caption[];
};

export const CAPTION_H = 84;
const FADE = 10;
// Every GIF opens on the finished diagram, so the first frame (what link previews,
// feed readers and paused or not-yet-playing images show) is never blank.
export const POSTER = 45;
const RESET = 12;
export const LEAD = POSTER + RESET;

export const AnimatedDiagram: React.FC<DiagramProps> = ({ svg, width, height, cues, captions }) => {
  const raw = useCurrentFrame();
  const frame = raw - LEAD;
  const poster = raw < LEAD;
  // Fade the finished diagram out over RESET frames before the build-up starts.
  const posterOpacity = raw < POSTER ? 1 : interpolate(raw, [POSTER, LEAD], [1, 0], { extrapolateRight: "clamp" });

  const css = cues
    .map(({ id, at, out }) => {
      if (poster) return `#${id}{opacity:${out != null ? 0 : posterOpacity.toFixed(3)}}`;
      let o = interpolate(frame, [at, at + FADE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      if (out != null) o *= interpolate(frame, [out, out + FADE], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const dy = (1 - Math.min(1, Math.max(0, (frame - at) / FADE))) * 10;
      return `#${id}{opacity:${o.toFixed(3)};transform:translateY(${dy.toFixed(1)}px);transform-box:fill-box}`;
    })
    .join("");

  const current = poster ? captions[captions.length - 1] : [...captions].reverse().find((c) => frame >= c.at);
  const capOpacity = poster ? posterOpacity : current ? interpolate(frame - current.at, [0, 8], [0, 1], { extrapolateRight: "clamp" }) : 0;
  const color = current?.tone === "bad" ? (MAESTER ? "#b91c1c" : "#a40e26") : current?.tone === "good" ? (MAESTER ? "#15803d" : "#116329") : MAESTER ? "#18181b" : "#1f2328";

  return (
    <AbsoluteFill style={{ backgroundColor: MAESTER ? "#fafafa" : "#ffffff" }}>
      <style>{FONT_CSS + css}</style>
      <div style={{ width, height }} dangerouslySetInnerHTML={{ __html: svg }} />
      <div
        style={{
          position: "absolute",
          top: height,
          left: 0,
          width,
          height: CAPTION_H,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderTop: MAESTER ? "1px solid rgba(24,24,27,0.08)" : "1px solid #d0d7de",
          background: MAESTER ? "rgba(255,255,255,0.8)" : "#f6f8fa",
          fontFamily: MAESTER ? "'Inter Variable', Inter, -apple-system, sans-serif" : "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
          fontSize: 24,
          fontWeight: 600,
          color,
          opacity: capOpacity,
          padding: "0 40px",
          textAlign: "center",
          boxSizing: "border-box",
        }}
      >
        {current?.text}
      </div>
    </AbsoluteFill>
  );
};
