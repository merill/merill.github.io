import { Composition } from "remotion";
import { AnimatedDiagram, CAPTION_H, LEAD, type DiagramProps } from "./AnimatedDiagram";
import { breakGlassPath, entraPimSigninFlow, lockdownBeforeAfter, lockdownPhases } from "./generated/diagrams";
import { SocialCard, SOCIAL_FRAMES } from "./SocialCard";
import { beforeAfter, breakGlass, phases, signInFlow } from "./timelines";

type Spec = { id: string; d: { width: number; height: number; svg: string }; t: Omit<DiagramProps, "svg" | "width" | "height"> & { frames: number } };

const SPECS: Spec[] = [
  { id: "BeforeAfter", d: lockdownBeforeAfter, t: beforeAfter },
  { id: "Phases", d: lockdownPhases, t: phases },
  { id: "SignInFlow", d: entraPimSigninFlow, t: signInFlow },
  { id: "BreakGlass", d: breakGlassPath, t: breakGlass },
];

export const Root: React.FC = () => (
  <>
    {SPECS.map(({ id, d, t }) => (
      <Composition
        key={id}
        id={id}
        component={AnimatedDiagram}
        durationInFrames={t.frames + LEAD}
        fps={30}
        width={d.width}
        height={d.height + CAPTION_H}
        defaultProps={{ svg: d.svg, width: d.width, height: d.height, cues: t.cues, captions: t.captions }}
      />
    ))}
    <Composition id="SocialWide" component={SocialCard} durationInFrames={SOCIAL_FRAMES} fps={30} width={1200} height={627} defaultProps={{ square: false }} />
    <Composition id="SocialWideMaester" component={SocialCard} durationInFrames={SOCIAL_FRAMES} fps={30} width={1200} height={627} defaultProps={{ square: false, site: "maester.cloud", cta: "maester.cloud/blog →", theme: "maester" as const }} />
    <Composition id="SocialSquareMaester" component={SocialCard} durationInFrames={SOCIAL_FRAMES} fps={30} width={1080} height={1080} defaultProps={{ square: true, site: "maester.cloud", cta: "maester.cloud/blog →", theme: "maester" as const }} />
    <Composition id="SocialSquare" component={SocialCard} durationInFrames={SOCIAL_FRAMES} fps={30} width={1080} height={1080} defaultProps={{ square: true }} />
  </>
);
