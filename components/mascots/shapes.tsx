import { createContext, type ReactNode, useContext } from "react";
import { View } from "react-native";
import Svg, {
  type CircleProps,
  type EllipseProps,
  G,
  type PathProps,
  type RectProps,
  Circle as SvgCircle,
  Ellipse as SvgEllipse,
  Path as SvgPath,
  Rect as SvgRect,
} from "react-native-svg";

import { mascot } from "../../theme/tokens";

/**
 * Building blocks for the mascots.
 *
 * The white sticker outline would be one SVG filter on the web, but
 * react-native-svg doesn't implement it (feMorphology). So `Sticker` draws its
 * children twice: a white silhouette with a thick stroke, then the real thing
 * on top. The shapes below ask this context which of the two they are in.
 */
type PaintPass = {
  silhouette: boolean;
  /** Outline width in viewBox units. */
  outline: number;
  /** Combined scale of the `At` groups above, so the outline keeps its width. */
  scale: number;
};

const PaintContext = createContext<PaintPass>({
  silhouette: false,
  outline: 0,
  scale: 1,
});

type Paint = {
  fill?: PathProps["fill"];
  stroke?: PathProps["stroke"];
  strokeWidth?: PathProps["strokeWidth"];
};

/** The props that turn a shape into its part of the silhouette, or none. */
function useSilhouette({ fill, stroke, strokeWidth }: Paint) {
  const { silhouette, outline, scale } = useContext(PaintContext);
  if (!silhouette) {
    return null;
  }
  const ownWidth = stroke ? Number(strokeWidth ?? 1) : 0;
  return {
    fill: fill === "none" ? "none" : mascot.white,
    stroke: mascot.white,
    strokeWidth: ownWidth + (outline * 2) / scale,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    opacity: 1,
  } as const;
}

export function Path(props: PathProps) {
  return <SvgPath {...props} {...useSilhouette(props)} />;
}

export function Ellipse(props: EllipseProps) {
  return <SvgEllipse {...props} {...useSilhouette(props)} />;
}

export function Circle(props: CircleProps) {
  return <SvgCircle {...props} {...useSilhouette(props)} />;
}

export function Rect(props: RectProps) {
  return <SvgRect {...props} {...useSilhouette(props)} />;
}

type AtProps = {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  children: ReactNode;
};

/** Moves, turns and scales what's inside. */
export function At({ x, y, scale = 1, rotate = 0, children }: AtProps) {
  const pass = useContext(PaintContext);
  return (
    <G transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <PaintContext.Provider value={{ ...pass, scale: pass.scale * scale }}>
        {children}
      </PaintContext.Provider>
    </G>
  );
}

type StickerProps = {
  outline?: number;
  children: ReactNode;
};

/** Draws its children with the white sticker outline around them. */
export function Sticker({ outline = 2.8, children }: StickerProps) {
  const { scale } = useContext(PaintContext);
  return (
    <>
      <PaintContext.Provider value={{ silhouette: true, outline, scale }}>
        {children}
      </PaintContext.Provider>
      {children}
    </>
  );
}

/** Parts inside the body (face, shine, veins), left out of the silhouette. */
export function Details({ children }: { children: ReactNode }) {
  return useContext(PaintContext).silhouette ? null : children;
}

const HEART =
  "M0 3.2 C-6 -0.8 -4.6 -5.6 -1.6 -5 C-.6 -4.8 0 -4 0 -3.4 C0 -4 .6 -4.8 1.6 -5 C4.6 -5.6 6 -0.8 0 3.2Z";
const STAR = "M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6Z";

type MarkProps = Paint & { x: number; y: number; scale?: number };

export function Heart({ x, y, scale, ...paint }: MarkProps) {
  return (
    <At x={x} y={y} scale={scale}>
      <Path d={HEART} {...paint} />
    </At>
  );
}

/** Four-pointed sparkle. */
export function Star({ x, y, scale, ...paint }: MarkProps) {
  return (
    <At x={x} y={y} scale={scale}>
      <Path d={STAR} {...paint} />
    </At>
  );
}

type SceneProps = {
  /** x, y, width and height of the drawing. */
  viewBox: readonly [number, number, number, number];
  /** Height in px; the width follows from the drawing. */
  size: number;
  children: ReactNode;
};

/**
 * The canvas of one mascot drawing. Mascots are decoration: the message next
 * to them carries the meaning, so screen readers skip them.
 */
export function Scene({ viewBox, size, children }: SceneProps) {
  const [, , width, height] = viewBox;
  return (
    <View aria-hidden>
      <Svg
        width={(size * width) / height}
        height={size}
        viewBox={viewBox.join(" ")}
      >
        {children}
      </Svg>
    </View>
  );
}
