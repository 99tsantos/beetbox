import { Circle, Ellipse, G, Path, Text as SvgText } from "react-native-svg";

import { useTheme } from "../../theme/ThemeProvider";
import { fontFamily, mascot } from "../../theme/tokens";
import { Heart, Star } from "./shapes";

type Eyes =
  | "dot"
  | "big"
  | "happy"
  | "closed"
  | "shock"
  | "heart"
  | "star"
  | "up"
  | "wink";
type Mouth = "cat" | "open" | "o" | "smallO" | "wobble" | "drool";

/** Each face is a pair of eyes and a mouth; some add a mark (see `Extras`). */
const FACES = {
  default: ["dot", "cat"],
  hello: ["dot", "open"],
  happy: ["happy", "open"],
  love: ["heart", "open"],
  hungry: ["big", "drool"],
  shock: ["shock", "o"],
  sleepy: ["closed", "smallO"],
  done: ["wink", "open"],
  thinking: ["up", "smallO"],
  oops: ["dot", "wobble"],
  proud: ["happy", "cat"],
  starry: ["star", "open"],
} as const satisfies Record<string, readonly [Eyes, Mouth]>;

export type MascotFace = keyof typeof FACES;

/** Where the features sit on a body, measured from its centre. */
export type FaceLayout = {
  eyeX: number;
  eyeY: number;
  eyeScale: number;
  mouthY: number;
  mouthScale: number;
  blushX: number;
  blushY: number;
  /** Loose marks ("z", "?"), clear of the body so they stay readable. */
  markX: number;
  markY: number;
  /** Heart eyes and the proud sparkle: whatever stands out on this body. */
  heart: string;
};

function Eye({ kind, heart }: { kind: Eyes; heart: string }) {
  switch (kind) {
    case "dot":
    case "wink":
      return (
        <>
          <Ellipse rx={4} ry={5.3} fill={mascot.ink} />
          <Circle cx={-1.3} cy={-2.1} r={1.7} fill={mascot.white} />
          <Circle cx={1.4} cy={2} r={0.75} fill={mascot.white} />
        </>
      );
    case "big":
      return (
        <G transform="scale(1.12)">
          <Ellipse rx={4} ry={5.3} fill={mascot.ink} />
          <Circle cx={-1.2} cy={-2} r={2} fill={mascot.white} />
          <Circle cx={1.5} cy={2.1} r={1} fill={mascot.white} />
          <Circle cx={1.9} cy={-2.7} r={0.6} fill={mascot.white} />
        </G>
      );
    case "up":
      return (
        <>
          <Ellipse rx={4} ry={5.3} fill={mascot.ink} />
          <Circle cx={-1.1} cy={-3} r={1.7} fill={mascot.white} />
          <Circle cx={1.6} cy={-1.4} r={0.7} fill={mascot.white} />
        </>
      );
    case "happy":
      return (
        <Path
          d="M-4 1.5 Q0 -4 4 1.5"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      );
    case "closed":
      return (
        <Path
          d="M-4 -.5 Q0 3 4 -.5"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={2}
          strokeLinecap="round"
        />
      );
    case "shock":
      return (
        <>
          <Ellipse
            rx={4.3}
            ry={5}
            fill={mascot.white}
            stroke={mascot.ink}
            strokeWidth={1.4}
          />
          <Circle r={1.6} fill={mascot.ink} />
        </>
      );
    case "heart":
      return (
        <Heart
          x={0}
          y={0}
          scale={1.2}
          fill={heart}
          stroke={mascot.ink}
          strokeWidth={0.9}
        />
      );
    case "star":
      return (
        <>
          <Star x={0} y={0} scale={0.95} fill={mascot.ink} />
          <Circle cx={-1.2} cy={-1.3} r={0.9} fill={mascot.white} />
        </>
      );
  }
}

function MouthShape({ kind }: { kind: Mouth }) {
  switch (kind) {
    case "cat":
      return (
        <Path
          d="M-3.2 0 Q-1.6 2.4 0 0 Q1.6 2.4 3.2 0"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      );
    case "open":
    case "drool":
      return (
        <>
          <Path
            d="M-3.4 -.6 Q0 5 3.4 -.6 Z"
            fill={mascot.ink}
            stroke={mascot.ink}
            strokeWidth={1}
            strokeLinejoin="round"
          />
          <Path
            d="M-1.7 2.2 Q0 .9 1.7 2.2 Q0 3.6 -1.7 2.2Z"
            fill={mascot.blush}
          />
          {kind === "drool" ? (
            <Path
              transform="translate(3 2.4)"
              d="M0 0 Q1.7 3 0 4.4 Q-1.7 3 0 0Z"
              fill={mascot.drool}
              stroke={mascot.ink}
              strokeWidth={0.5}
            />
          ) : null}
        </>
      );
    case "o":
      return <Ellipse cy={1} rx={1.9} ry={2.3} fill={mascot.ink} />;
    case "smallO":
      return <Ellipse cy={1} rx={1.2} ry={1.4} fill={mascot.ink} />;
    case "wobble":
      return (
        <Path
          d="M-3.4 1.4 Q-1.7 -.8 0 1.2 Q1.7 3.2 3.4 1"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      );
  }
}

/** The marks around a face: z's, a question mark, tears, sweat, a sparkle. */
function Extras({ face, layout }: { face: MascotFace; layout: FaceLayout }) {
  const { color } = useTheme();
  const { eyeX, eyeY, markX, markY, heart } = layout;
  switch (face) {
    case "sleepy":
      return (
        <>
          <SvgText
            x={markX}
            y={markY}
            fontFamily={fontFamily.extrabold}
            fontSize={10}
            fill={color.ink}
          >
            z
          </SvgText>
          <SvgText
            x={markX + 7}
            y={markY - 7}
            fontFamily={fontFamily.extrabold}
            fontSize={7.5}
            fill={color.ink}
          >
            z
          </SvgText>
        </>
      );
    case "thinking":
      return (
        <SvgText
          x={markX}
          y={markY}
          fontFamily={fontFamily.extrabold}
          fontSize={13}
          fill={color.ink}
        >
          ?
        </SvgText>
      );
    case "oops":
      return (
        <>
          <Path
            transform={`translate(${-eyeX - 1.5} ${eyeY + 6})`}
            d="M0 0 Q2 3.4 0 5 Q-2 3.4 0 0Z"
            fill={mascot.tear}
          />
          <Path
            transform={`translate(${eyeX + 1.5} ${eyeY + 6})`}
            d="M0 0 Q2 3.4 0 5 Q-2 3.4 0 0Z"
            fill={mascot.tear}
          />
        </>
      );
    case "proud":
      return (
        <Star
          x={eyeX + 13}
          y={eyeY - 12}
          scale={0.55}
          fill={heart}
          stroke={mascot.ink}
          strokeWidth={1}
        />
      );
    case "shock":
      return (
        <Path
          d={`M${eyeX + 12} ${eyeY - 16} q2 4 0 7`}
          stroke={mascot.tear}
          strokeWidth={2.4}
          fill="none"
          strokeLinecap="round"
        />
      );
    default:
      return null;
  }
}

export function Face({
  face,
  layout,
}: {
  face: MascotFace;
  layout: FaceLayout;
}) {
  const [eyes, mouth] = FACES[face];
  const { eyeX, eyeY, eyeScale, blushX, blushY, heart } = layout;
  const rightEye: Eyes = eyes === "wink" ? "happy" : eyes;
  return (
    <>
      <Ellipse
        cx={-blushX}
        cy={blushY}
        rx={4.4}
        ry={2.4}
        fill={mascot.blush}
        opacity={0.9}
      />
      <Ellipse
        cx={blushX}
        cy={blushY}
        rx={4.4}
        ry={2.4}
        fill={mascot.blush}
        opacity={0.9}
      />
      <G transform={`translate(${-eyeX} ${eyeY}) scale(${eyeScale})`}>
        <Eye kind={eyes} heart={heart} />
      </G>
      <G transform={`translate(${eyeX} ${eyeY}) scale(${eyeScale})`}>
        <Eye kind={rightEye} heart={heart} />
      </G>
      <G
        transform={`translate(0 ${layout.mouthY}) scale(${layout.mouthScale})`}
      >
        <MouthShape kind={mouth} />
      </G>
      <Extras face={face} layout={layout} />
    </>
  );
}
