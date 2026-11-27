import { AbsoluteFill, Interactive } from "remotion";
import type { SceneProps } from "../content";
import { fitSize, midway, progress, slide, useGlide } from "../motion";
import { FormStudyMark, Label } from "../ui";

export function ClosingIdentity({ scene, frame }: SceneProps) {
  const glide = useGlide();
  const { theme, reducedMotion, content } = scene;
  const wordsOut = reducedMotion
    ? Number(frame >= 942)
    : slide(frame, 930, 944);
  const markIn = reducedMotion ? Number(frame >= 944) : slide(frame, 944, 962);
  const wordmarkIn = reducedMotion
    ? Number(frame >= 960)
    : slide(frame, 956, 978);

  return (
    <AbsoluteFill style={{ background: theme.ink, color: theme.paper }}>
      {frame < 944
        ? scene.closingWords.map((word, index) => {
            const turn = slide(frame, 860 + index * 3, 883 + index * 3);
            const bounce = reducedMotion
              ? 0
              : Math.sin(
                  progress(frame, 806, 860) * Math.PI * 2 + index * 1.1,
                ) *
                (1 - turn) *
                17;
            const blockWidth = index === 0 ? 94 : 50;
            const isFinalWord = index === scene.closingWords.length - 1;
            return (
              <Interactive.Div
                key={
                  index === 0
                    ? "first-word"
                    : index === 1
                      ? "second-word"
                      : "third-word"
                }
                name="Closing word tile"
                style={{
                  position: "absolute",
                  top: 241,
                  left: 88 + index * 292,
                  width: 200,
                  height: 65,
                  textAlign: "center",
                  perspective: 600,
                  opacity: 1 - wordsOut,
                  translate: `0 ${bounce - 20 * wordsOut}px`,
                }}
              >
                {!reducedMotion && turn < 0.5 ? (
                  <div
                    style={{
                      margin: "9px auto",
                      width: blockWidth,
                      height: 39,
                      background: isFinalWord ? theme.accent : theme.paper,
                      transform: `rotateX(${180 * turn}deg)`,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      fontSize: fitSize(word, 42, 196),
                      fontWeight: 800,
                      letterSpacing: "-0.05em",
                      lineHeight: 1.2,
                      color: isFinalWord ? theme.accent : theme.paper,
                      transform: reducedMotion
                        ? undefined
                        : `rotateX(${-180 * (1 - turn)}deg)${glide(midway(turn) || midway(wordsOut))}`,
                    }}
                  >
                    {word}
                  </div>
                )}
              </Interactive.Div>
            );
          })
        : null}
      {frame >= 944 ? (
        <Interactive.Div
          name="Closing brand lockup"
          style={{
            position: "absolute",
            left: 100,
            width: 760,
            top: 158,
            height: 220,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: markIn,
            transform: `scale(${reducedMotion ? 1 : 0.9 + 0.1 * markIn})${glide(midway(markIn))}`,
          }}
        >
          <div
            style={{
              transform: reducedMotion
                ? undefined
                : `translateY(${10 * (1 - markIn)}px)`,
            }}
          >
            <FormStudyMark scene={scene} color={theme.paper} size={78} />
          </div>
          <div
            style={{
              marginTop: 14,
              textAlign: "center",
              fontSize: fitSize(content.brandName, 54, 660),
              fontWeight: 800,
              letterSpacing: "-0.055em",
              lineHeight: 1,
              opacity: wordmarkIn,
              transform: reducedMotion
                ? undefined
                : `translateY(${12 * (1 - wordmarkIn)}px)${glide(midway(wordmarkIn))}`,
            }}
          >
            {content.brandName}
          </div>
        </Interactive.Div>
      ) : null}
      <Label
        style={{
          position: "absolute",
          bottom: 34,
          left: 70,
          right: 70,
          textAlign: "center",
          fontSize: 13,
          letterSpacing: "0.02em",
          color: theme.stone,
          opacity: reducedMotion
            ? Number(frame >= 995)
            : slide(frame, 990, 1018),
        }}
      >
        {content.footer}
      </Label>
    </AbsoluteFill>
  );
}
