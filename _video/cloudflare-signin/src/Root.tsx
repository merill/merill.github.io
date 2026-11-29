import { Composition } from "remotion";
import { SignInFlow, TOTAL_FRAMES } from "./SignInFlow";

export const Root: React.FC = () => (
  <Composition
    id="SignInFlow"
    component={SignInFlow}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1280}
    height={720}
  />
);
