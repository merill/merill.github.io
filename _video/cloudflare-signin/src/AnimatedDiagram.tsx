import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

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

export const AnimatedDiagram: React.FC<DiagramProps> = ({ svg, width, height, cues, captions }) => {
  const frame = useCurrentFrame();

  const css = cues
    .map(({ id, at, out }) => {
      let o = interpolate(frame, [at, at + FADE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      if (out != null) o *= interpolate(frame, [out, out + FADE], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      const dy = (1 - Math.min(1, Math.max(0, (frame - at) / FADE))) * 10;
      return `#${id}{opacity:${o.toFixed(3)};transform:translateY(${dy.toFixed(1)}px);transform-box:fill-box}`;
    })
    .join("");

  const current = [...captions].reverse().find((c) => frame >= c.at);
  const capOpacity = current ? interpolate(frame - current.at, [0, 8], [0, 1], { extrapolateRight: "clamp" }) : 0;
  const color = current?.tone === "bad" ? "#a40e26" : current?.tone === "good" ? "#116329" : "#1f2328";

  return (
    <AbsoluteFill style={{ backgroundColor: "#ffffff" }}>
      <style>{css}</style>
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
          borderTop: "1px solid #d0d7de",
          background: "#f6f8fa",
          fontFamily: "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif",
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
