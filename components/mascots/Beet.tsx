import type { ReactNode } from "react";
import { Text as SvgText } from "react-native-svg";

import { useTheme } from "../../theme/ThemeProvider";
import { fontFamily, mascot } from "../../theme/tokens";
import { Arm, BeetBody, Hand } from "./characters";
import type { MascotFace } from "./faces";
import { At, Circle, Path, Rect, Scene, Sticker } from "./shapes";

const { deep } = mascot.beet;

type PoseProps = { face: MascotFace };

type Pose = {
  viewBox: readonly [number, number, number, number];
  /** Used when no `face` is passed. */
  face: MascotFace;
  Drawing: (props: PoseProps) => ReactNode;
};

function Standing({ face }: PoseProps) {
  return (
    <Sticker>
      <At x={50} y={62}>
        <BeetBody face={face} />
      </At>
    </Sticker>
  );
}

/** Peeking over the bottom edge, both hands on it, as in the app icon. */
function Peeking({ face }: PoseProps) {
  return (
    <Sticker>
      <At x={50} y={85} scale={1.45}>
        <BeetBody
          face={face}
          faceY={-14}
          feet={false}
          arms={null}
          front={
            <>
              <Path
                d="M-26 12 Q-26 1.5 -18.5 1.5 Q-11 1.5 -11 12 Z M11 12 Q11 1.5 18.5 1.5 Q26 1.5 26 12 Z"
                fill={deep}
                stroke={mascot.white}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
              <Path
                d="M-21 6.5 V11 M-16 6.5 V11 M16 6.5 V11 M21 6.5 V11"
                fill="none"
                stroke={mascot.white}
                strokeWidth={1}
                strokeLinecap="round"
                opacity={0.75}
              />
            </>
          }
        />
      </At>
    </Sticker>
  );
}

/** Asleep in an empty cardboard box: the beetbox. */
function Box({ face }: PoseProps) {
  return (
    <>
      <Path
        d="M52 142 L36 128 L66 126 L76 142 Z M128 142 L144 128 L114 126 L104 142 Z"
        fill={mascot.kraft}
        stroke={mascot.ink}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <Sticker>
        <At x={90} y={130} scale={0.95}>
          <BeetBody face={face} arms={null} feet={false} />
        </At>
      </Sticker>
      <Rect
        x={52}
        y={142}
        width={76}
        height={50}
        rx={4}
        fill={mascot.kraft}
        stroke={mascot.ink}
        strokeWidth={3}
      />
      <SvgText
        x={90}
        y={172}
        textAnchor="middle"
        fontFamily={fontFamily.extrabold}
        fontSize={13}
        fill={mascot.beet.body}
      >
        beetbox
      </SvgText>
    </>
  );
}

/** Searching with a magnifier. */
function Magnifier({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Sticker>
        <At x={78} y={154}>
          <BeetBody
            face={face}
            arms={<Arm x={-28} y={10} rotate={30} fill={deep} />}
          />
        </At>
      </Sticker>
      <Circle
        cx={132}
        cy={126}
        r={14}
        fill={mascot.white}
        fillOpacity={0.6}
        stroke={color.ink}
        strokeWidth={4}
      />
      <Path
        d="M122 137 L105 153"
        fill="none"
        stroke={color.ink}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Hand x={103} y={154} fill={deep} />
    </>
  );
}

/** Holding up a price tag with no price on it. */
function BlankTag({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Path
        d="M106 130 Q109 121 112 115"
        fill="none"
        stroke={color.ink}
        strokeWidth={1.6}
      />
      <At x={128} y={118} rotate={12}>
        <Path
          d="M-26 0 L-16 -14 H22 Q26 -14 26 -10 V10 Q26 14 22 14 H-16 Z"
          fill={mascot.white}
          stroke={mascot.ink}
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
        <Circle
          cx={-16}
          cy={0}
          r={2.6}
          fill={mascot.white}
          stroke={mascot.ink}
          strokeWidth={1.4}
        />
        <SvgText
          x={6}
          y={5.5}
          textAnchor="middle"
          fontFamily={fontFamily.extrabold}
          fontSize={16}
          fill={mascot.beet.body}
        >
          ?
        </SvgText>
      </At>
      <Sticker>
        <At x={76} y={146}>
          <BeetBody
            face={face}
            arms={
              <>
                <Arm x={-28} y={10} rotate={30} fill={deep} />
                <Arm x={30} y={-14} rotate={-55} fill={deep} />
              </>
            }
          />
        </At>
      </Sticker>
    </>
  );
}

/** Holding an unplugged cable: something didn't load. */
function Unplugged({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Path
        d="M72 146 Q82 184 110 186 T164 178"
        fill="none"
        stroke={color.ink}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <Sticker>
        <At x={108} y={146}>
          <BeetBody
            face={face}
            arms={<Arm x={28} y={10} rotate={-30} fill={deep} />}
          />
        </At>
      </Sticker>
      <At x={64} y={140} rotate={-15}>
        <Rect x={-8} y={-6} width={16} height={12} rx={3} fill={color.ink} />
        <Path
          d="M-8 -3 H-14 M-8 3 H-14"
          fill="none"
          stroke={color.ink}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      </At>
      <Path
        d="M44 126 l4 5 l-4 2 l5 6"
        fill="none"
        stroke={color.accentText}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Hand x={76} y={146} fill={deep} />
    </>
  );
}

const POSES = {
  standing: { viewBox: [12, 4, 76, 96], face: "default", Drawing: Standing },
  peeking: { viewBox: [4, 4, 92, 96], face: "hello", Drawing: Peeking },
  box: { viewBox: [30, 74, 120, 122], face: "sleepy", Drawing: Box },
  magnifier: {
    viewBox: [40, 96, 112, 96],
    face: "thinking",
    Drawing: Magnifier,
  },
  blankTag: { viewBox: [38, 88, 124, 96], face: "default", Drawing: BlankTag },
  unplugged: { viewBox: [40, 88, 128, 102], face: "oops", Drawing: Unplugged },
} as const satisfies Record<string, Pose>;

export type BeetPose = keyof typeof POSES;

type BeetProps = {
  pose?: BeetPose;
  /** Overrides the face that comes with the pose. */
  face?: MascotFace;
  /** Height in px. */
  size?: number;
};

/** Beet, the eater. See docs/DECISIONS.md (Design system) for where it goes. */
export default function Beet({
  pose = "standing",
  face,
  size = 140,
}: BeetProps) {
  const { viewBox, face: poseFace, Drawing } = POSES[pose];
  return (
    <Scene viewBox={viewBox} size={size}>
      <Drawing face={face ?? poseFace} />
    </Scene>
  );
}
