import type { ReactNode } from "react";

import { useTheme } from "../../theme/ThemeProvider";
import { mascot } from "../../theme/tokens";
import { Arm, BeetBody, HerbBody, RaisedArm } from "./characters";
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

const beetDeep = mascot.beet.deep;
const herbDeep = mascot.herb.deep;

type Pose = {
  viewBox: readonly [number, number, number, number];
  Drawing: () => ReactNode;
};

/** Leaning on each other under a heart. Works on the ground and the herb band. */
function CheekToCheek() {
  return (
    <>
      <Star x={48} y={132} scale={0.7} fill={mascot.herb.body} />
      <Star x={138} y={128} scale={0.55} fill={mascot.herb.body} />
      <Sticker outline={3}>
        <Heart x={90} y={118} scale={1.6} fill={mascot.beet.body} />
        <At x={64} y={186} scale={1.25} rotate={-8}>
          <HerbBody face="happy" />
        </At>
      </Sticker>
      <Sticker outline={3}>
        <At x={117} y={190} scale={1.2} rotate={8}>
          <BeetBody face="happy" />
        </At>
      </Sticker>
    </>
  );
}

/** Herb pushing the shopping cart, Beet riding in it. */
function Cart() {
  const { color } = useTheme();
  return (
    <>
      <Ellipse
        cx={104}
        cy={161}
        rx={80}
        ry={6}
        fill={color.ink}
        opacity={0.08}
      />
      <Path
        d="M2 112 H12 M-2 124 H10 M4 136 H12"
        fill="none"
        stroke={color.ink}
        strokeWidth={2.4}
        strokeLinecap="round"
        opacity={0.25}
      />
      <Sticker outline={3.4}>
        <At x={126} y={82} scale={1.05}>
          <BeetBody
            face="happy"
            feet={false}
            arms={
              <>
                <RaisedArm
                  from={[-24, -14]}
                  to={[-30, -24]}
                  rotate={-35}
                  fill={beetDeep}
                />
                <RaisedArm
                  from={[24, -14]}
                  to={[30, -24]}
                  rotate={35}
                  fill={beetDeep}
                />
              </>
            }
          />
        </At>
      </Sticker>
      <Sticker>
        <Path
          d="M80 100 H172 L162 140 H90 Z"
          fill={mascot.white}
          stroke={mascot.ink}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <Path
          d="M90 140 L86 148 H166 M80 102 L64 112"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx={96} cy={154} r={6} fill={mascot.ink} />
        <Circle cx={156} cy={154} r={6} fill={mascot.ink} />
        <Path
          d="M65 111.5 L57 116.5"
          fill="none"
          stroke={mascot.beet.body}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
      </Sticker>
      <Path
        d="M103 100 L106 140 M126 100 V140 M149 100 L146 140 M84 120 H168"
        fill="none"
        stroke={mascot.ink}
        strokeWidth={2}
        opacity={0.45}
      />
      <Circle cx={96} cy={154} r={2} fill={mascot.white} />
      <Circle cx={156} cy={154} r={2} fill={mascot.white} />
      <Sticker outline={3.4}>
        <At x={38} y={124} scale={1.05}>
          <HerbBody
            face="hello"
            arms={<Arm x={-25} y={13} rotate={30} fill={herbDeep} />}
            front={<Arm x={21} y={-9} rotate={-20} fill={herbDeep} front />}
          />
        </At>
      </Sticker>
    </>
  );
}

function HighFive() {
  const { color } = useTheme();
  return (
    <>
      <Ellipse
        cx={102}
        cy={156}
        rx={76}
        ry={6}
        fill={color.ink}
        opacity={0.08}
      />
      <Sticker outline={3.4}>
        <At x={62} y={102} scale={1.2}>
          <BeetBody
            face="happy"
            arms={
              <>
                <Arm x={-28} y={10} rotate={30} fill={beetDeep} />
                <RaisedArm
                  from={[22, -10]}
                  to={[33, -25]}
                  rotate={35}
                  fill={beetDeep}
                />
              </>
            }
          />
        </At>
      </Sticker>
      <Sticker outline={3.4}>
        <At x={142} y={106} scale={1.2}>
          <HerbBody
            face="happy"
            arms={
              <>
                <Arm x={25} y={13} rotate={-30} fill={herbDeep} />
                <RaisedArm
                  from={[-20, -4]}
                  to={[-31, -20]}
                  rotate={-35}
                  fill={herbDeep}
                />
              </>
            }
          />
        </At>
      </Sticker>
      <Star x={102} y={57} fill={color.accentText} />
      <Path
        d="M95 47 l-3 -6 M102 45 v-7 M109 47 l3 -6"
        fill="none"
        stroke={color.accentText}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </>
  );
}

/** Hand in hand inside their house: the household. */
function Home() {
  return (
    <>
      <Sticker>
        <Rect
          x={114}
          y={112}
          width={12}
          height={22}
          fill={mascot.wall}
          stroke={mascot.ink}
          strokeWidth={3}
        />
        <Path
          d="M30 156 L90 104 L150 156 V252 H30 Z"
          fill={mascot.wall}
          stroke={mascot.ink}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <Path
          d="M28 156 L90 102 L152 156"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Sticker>
      <Heart x={90} y={148} scale={2.2} fill={mascot.beet.body} />
      <Ellipse
        cx={90}
        cy={246}
        rx={52}
        ry={5}
        fill={mascot.ink}
        opacity={0.1}
      />
      <Sticker outline={2.6}>
        <At x={64} y={212}>
          <BeetBody
            face="love"
            arms={<Arm x={-28} y={10} rotate={30} fill={beetDeep} />}
            front={<Arm x={25} y={8} fill={beetDeep} />}
          />
        </At>
      </Sticker>
      <Sticker outline={2.6}>
        <At x={114} y={211}>
          <HerbBody
            face="happy"
            arms={<Arm x={25} y={13} rotate={-30} fill={herbDeep} />}
            front={<Arm x={-22} y={10} fill={herbDeep} />}
          />
        </At>
      </Sticker>
    </>
  );
}

const POSES = {
  cheekToCheek: { viewBox: [20, 104, 142, 136], Drawing: CheekToCheek },
  cart: { viewBox: [-4, 20, 186, 150], Drawing: Cart },
  highFive: { viewBox: [18, 34, 166, 130], Drawing: HighFive },
  home: { viewBox: [20, 94, 140, 164], Drawing: Home },
} as const satisfies Record<string, Pose>;

export type BestBudsPose = keyof typeof POSES;

type BestBudsProps = {
  pose: BestBudsPose;
  /** Height in px. */
  size?: number;
};

/** Beet and Herb together. */
export default function BestBuds({ pose, size = 180 }: BestBudsProps) {
  const { viewBox, Drawing } = POSES[pose];
  return (
    <Scene viewBox={viewBox} size={size}>
      <Drawing />
    </Scene>
  );
}
