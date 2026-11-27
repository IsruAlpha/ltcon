import { AbsoluteFill } from "remotion";
import type { SceneProps } from "../content";
import { slide } from "../motion";
import { Label } from "../ui";

export function Palette({ scene, frame }: SceneProps) {
  const { theme, reducedMotion, paletteLabels } = scene;
  const x = (start: number, end: number, to: number) =>
    reducedMotion ? to : 960 + (to - 960) * slide(frame, start, end);
  const accentX = x(166, 201, 422);
  const panels = [
    {
      color: theme.accent,
      left: accentX,
      rest: 422,
      text: theme.paper,
      label: paletteLabels?.[1] ?? theme.accent.toUpperCase(),
      step: "02",
    },
    {
      color: theme.stone,
      left: x(211, 241, 566),
      rest: 566,
      text: theme.ink,
      label: paletteLabels?.[2] ?? theme.stone.toUpperCase(),
      step: "03",
    },
    {
      color: theme.paper,
      left: x(249, 279, 744),
      rest: 744,
      text: theme.ink,
      label: paletteLabels?.[3] ?? theme.paper.toUpperCase(),
      step: "04",
    },
  ];
  return (
    <AbsoluteFill
      style={{
        background: theme.ink,
        translate: reducedMotion
          ? undefined
          : `${-960 * slide(frame, 294, 326)}px 0`,
      }}
    >
      <Label
        style={{
          position: "absolute",
          left: accentX / 2,
          top: 250,
          translate: "-50% 0",
          color: theme.paper,
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textAlign: "center",
        }}
      >
        {paletteLabels ? (
          <>
            <span style={{ display: "block", fontSize: 11, opacity: 0.55, marginBottom: 4 }}>
              01
            </span>
            {paletteLabels[0]}
          </>
        ) : (
          theme.ink.toUpperCase()
        )}
      </Label>
      {panels.map((panel, i) => (
        <div
          key={i === 0 ? "accent" : i === 1 ? "stone" : "paper"}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            // Laid out where the panel settles; the slide in is a translate,
            // because layout rounds a box edge to whole pixels and a panel
            // eased by `left` lands with a click.
            left: panel.rest,
            translate:
              panel.left === panel.rest
                ? undefined
                : `${panel.left - panel.rest}px 0`,
            width: 960,
            background: panel.color,
            color: panel.text,
          }}
        >
          <Label
            style={{
              position: "absolute",
              left: 16,
              top: 250,
              fontSize: 14,
              fontWeight: paletteLabels ? 600 : 400,
              letterSpacing: paletteLabels ? "0.03em" : undefined,
              maxWidth: i === 2 ? 190 : 120,
            }}
          >
            {paletteLabels ? (
              <>
                <span style={{ display: "block", fontSize: 10, opacity: 0.55, marginBottom: 4 }}>
                  {panel.step}
                </span>
                {panel.label}
              </>
            ) : (
              panel.label
            )}
          </Label>
        </div>
      ))}
    </AbsoluteFill>
  );
}
