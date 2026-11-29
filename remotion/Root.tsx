import { Composition } from "remotion";
import {
  LAND_LAUNCH_DEFAULT_PROPS,
  LAND_LAUNCH_FPS,
  LAND_LAUNCH_FRAMES,
  LAND_VIDEO_FORMATS,
  LandLaunchVideo,
} from "../components/remocn/land-launch-video";
import {
  LAND_SHOWCASE_DEFAULT_PROPS,
  LAND_SHOWCASE_FPS,
  LAND_SHOWCASE_FRAMES,
  LAND_SHOWCASE_HEIGHT,
  LAND_SHOWCASE_WIDTH,
  LandProductShowcase,
} from "../components/remocn/land-product-showcase";

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="LandLaunchLandscape"
        component={LandLaunchVideo}
        durationInFrames={LAND_LAUNCH_FRAMES}
        fps={LAND_LAUNCH_FPS}
        width={LAND_VIDEO_FORMATS["16:9"].width}
        height={LAND_VIDEO_FORMATS["16:9"].height}
        defaultProps={{
          ...LAND_LAUNCH_DEFAULT_PROPS,
          aspectRatio: "16:9" as const,
        }}
      />
      <Composition
        id="LandLaunchSquare"
        component={LandLaunchVideo}
        durationInFrames={LAND_LAUNCH_FRAMES}
        fps={LAND_LAUNCH_FPS}
        width={LAND_VIDEO_FORMATS["1:1"].width}
        height={LAND_VIDEO_FORMATS["1:1"].height}
        defaultProps={{
          ...LAND_LAUNCH_DEFAULT_PROPS,
          aspectRatio: "1:1" as const,
        }}
      />
      <Composition
        id="LandLaunchVertical"
        component={LandLaunchVideo}
        durationInFrames={LAND_LAUNCH_FRAMES}
        fps={LAND_LAUNCH_FPS}
        width={LAND_VIDEO_FORMATS["9:16"].width}
        height={LAND_VIDEO_FORMATS["9:16"].height}
        defaultProps={{
          ...LAND_LAUNCH_DEFAULT_PROPS,
          aspectRatio: "9:16" as const,
        }}
      />
      <Composition
        id="LandProductShowcase"
        component={LandProductShowcase}
        durationInFrames={LAND_SHOWCASE_FRAMES}
        fps={LAND_SHOWCASE_FPS}
        width={LAND_SHOWCASE_WIDTH}
        height={LAND_SHOWCASE_HEIGHT}
        defaultProps={LAND_SHOWCASE_DEFAULT_PROPS}
      />
    </>
  );
};
