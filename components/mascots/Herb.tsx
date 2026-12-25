import type { ReactNode } from "react";

import { useTheme } from "../../theme/ThemeProvider";
import { mascot } from "../../theme/tokens";
import { Arm, ChefHat, Hand, HerbBody } from "./characters";
import type { MascotFace } from "./faces";
import {
  At,
  Circle,
  Ellipse,
  Heart,
  Path,
  Rect,
  Scene,
  Star,
  Sticker,
} from "./shapes";

const { deep } = mascot.herb;

type PoseProps = { face: MascotFace };

type Pose = {
  viewBox: readonly [number, number, number, number];
  /** Used when no `face` is passed. */
  face: MascotFace;
  Drawing: (props: PoseProps) => ReactNode;
};

const leftArm = <Arm x={-25} y={13} rotate={30} fill={deep} />;

function Standing({ face }: PoseProps) {
  return (
    <Sticker>
      <At x={50} y={57}>
        <HerbBody face={face} />
      </At>
    </Sticker>
  );
}

/** Wondering what you need, with a blank clipboard. */
function Clipboard({ face }: PoseProps) {
  return (
    <>
      <Sticker>
        <At x={78} y={142} scale={1.05}>
          <HerbBody face={face} arms={leftArm} />
        </At>
      </Sticker>
      <Rect
        x={98}
        y={124}
        width={34}
        height={44}
        rx={4}
        fill={mascot.white}
        stroke={mascot.ink}
        strokeWidth={2.4}
      />
      <Rect x={107} y={119} width={16} height={7} rx={2} fill={mascot.ink} />
      {[136, 147, 158].map((y) => (
        <At key={y} x={0} y={y}>
          <Rect
            x={103}
            y={-3}
            width={6}
            height={6}
            rx={1.2}
            fill="none"
            stroke={mascot.ink}
            strokeWidth={1.4}
            opacity={0.5}
          />
          <Path
            d="M113 0 H127"
            fill="none"
            stroke={mascot.ink}
            strokeWidth={2}
            strokeDasharray="2 3"
            opacity={0.3}
          />
        </At>
      ))}
      <Hand x={98} y={148} fill={deep} />
    </>
  );
}

/** The chef with nothing on the plate. */
function EmptyPlate({ face }: PoseProps) {
  return (
    <>
      <Sticker>
        <At x={90} y={138} scale={1.05}>
          <HerbBody face={face} arms={null} front={<ChefHat />} />
        </At>
      </Sticker>
      <Ellipse
        cx={90}
        cy={166}
        rx={28}
        ry={6.5}
        fill={mascot.white}
        stroke={mascot.ink}
        strokeWidth={2.4}
      />
      <Ellipse
        cx={90}
        cy={165}
        rx={18}
        ry={3.6}
        fill="none"
        stroke={mascot.ink}
        strokeWidth={1.4}
        opacity={0.3}
      />
      <Hand x={64} y={165} fill={deep} />
      <Hand x={116} y={165} fill={deep} />
    </>
  );
}

/** Proud of the coin it didn't spend. No currency sign: it may be EUR or USD. */
function Coin({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Sticker>
        <At x={84} y={146}>
          <HerbBody face={face} arms={leftArm} />
        </At>
      </Sticker>
      <Circle
        cx={122}
        cy={126}
        r={12}
        fill={mascot.gold}
        stroke={mascot.ink}
        strokeWidth={2.4}
      />
      <Circle
        cx={122}
        cy={126}
        r={8.5}
        fill="none"
        stroke={mascot.ink}
        strokeWidth={1.2}
        opacity={0.35}
      />
      <Heart x={122} y={127} scale={1.1} fill={mascot.ink} />
      <Hand x={110} y={137} fill={deep} />
      <Star x={142} y={108} scale={0.6} fill={color.accentText} />
    </>
  );
}

/** Every row ticked: the list is done. */
function ListDone({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Ellipse
        cx={80}
        cy={166}
        rx={38}
        ry={6}
        fill={color.ink}
        opacity={0.08}
      />
      <Sticker outline={3.4}>
        <At x={76} y={98} scale={1.5}>
          <HerbBody face={face} />
        </At>
      </Sticker>
      <At x={9} y={3}>
        <Rect
          x={96}
          y={112}
          width={46}
          height={50}
          rx={5}
          fill={mascot.white}
          stroke={mascot.ink}
          strokeWidth={3}
        />
        <Rect
          x={109}
          y={107}
          width={20}
          height={9}
          rx={2.5}
          fill={mascot.ink}
        />
        {[126, 138, 150].map((y) => (
          <At key={y} x={0} y={y}>
            <Rect
              x={102}
              y={-4}
              width={7}
              height={7}
              rx={1.5}
              fill="none"
              stroke={mascot.ink}
              strokeWidth={1.6}
            />
            <Path
              d="M103 0 l2.4 2.6 l4.8 -6"
              fill="none"
              stroke={mascot.beet.body}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M114 0 H134"
              fill="none"
              stroke={mascot.beet.leaf}
              strokeWidth={3}
              strokeLinecap="round"
              opacity={0.45}
            />
          </At>
        ))}
      </At>
      <Hand x={105} y={139} fill={deep} />
      <Star x={148} y={62} scale={0.8} fill={color.accentText} />
      <Star x={34} y={42} scale={0.6} fill={mascot.herb.body} />
    </>
  );
}

/** The chef stirring a pot of beet soup. */
function Cooking({ face }: PoseProps) {
  const { color } = useTheme();
  return (
    <>
      <Ellipse
        cx={104}
        cy={157}
        rx={74}
        ry={6}
        fill={color.ink}
        opacity={0.08}
      />
      <Path
        d="M134 96 q-5 -7 0 -14 q5 -7 0 -14 M148 92 q-5 -7 0 -14 q5 -7 0 -14 M162 96 q-5 -7 0 -14 q5 -7 0 -14"
        fill="none"
        stroke={color.ink}
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.25}
      />
      <Path
        d="M95 101 L143 110"
        fill="none"
        stroke={color.ink}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Sticker outline={3.4}>
        <At x={62} y={106} scale={1.3}>
          <HerbBody
            face={face}
            arms={leftArm}
            front={
              <>
                <Arm x={24} y={-4} rotate={-20} fill={deep} front />
                <ChefHat />
              </>
            }
          />
        </At>
      </Sticker>
      <Sticker>
        <Path
          d="M120 119 q-9 0 -9 6 q0 6 9 6 M172 119 q9 0 9 6 q0 6 -9 6"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={3}
        />
        <Rect
          x={116}
          y={107}
          width={60}
          height={7}
          rx={3.5}
          fill={mascot.ink}
        />
        <Path
          d="M120 114 H172 V134 Q172 148 158 148 H134 Q120 148 120 134 Z"
          fill={mascot.ink}
        />
      </Sticker>
      <Ellipse cx={146} cy={108.5} rx={25} ry={3} fill={mascot.beet.body} />
      <Heart x={182} y={66} scale={1.1} fill={color.accentText} />
      <Star x={24} y={50} scale={0.7} fill={mascot.herb.body} />
    </>
  );
}

const POSES = {
  standing: { viewBox: [14, 4, 72, 94], face: "default", Drawing: Standing },
  clipboard: {
    viewBox: [44, 88, 94, 94],
    face: "thinking",
    Drawing: Clipboard,
  },
  emptyPlate: {
    viewBox: [50, 70, 80, 108],
    face: "hungry",
    Drawing: EmptyPlate,
  },
  coin: { viewBox: [50, 94, 98, 92], face: "proud", Drawing: Coin },
  listDone: { viewBox: [24, 22, 136, 152], face: "done", Drawing: ListDone },
  cooking: { viewBox: [14, 18, 178, 148], face: "happy", Drawing: Cooking },
} as const satisfies Record<string, Pose>;

export type HerbPose = keyof typeof POSES;

type HerbProps = {
  pose?: HerbPose;
  /** Overrides the face that comes with the pose. */
  face?: MascotFace;
  /** Height in px. */
  size?: number;
};

/** Herb, the planner. See docs/DECISIONS.md (Design system) for where it goes. */
export default function Herb({
  pose = "standing",
  face,
  size = 140,
}: HerbProps) {
  const { viewBox, face: poseFace, Drawing } = POSES[pose];
  return (
    <Scene viewBox={viewBox} size={size}>
      <Drawing face={face ?? poseFace} />
    </Scene>
  );
}
