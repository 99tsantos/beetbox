import type { ReactNode } from "react";

import { mascot } from "../../theme/tokens";
import { Face, type MascotFace } from "./faces";
import { At, Details, Ellipse, Path, Rect } from "./shapes";

const BEET_BODY =
  "M50 36 C70 36 80 50 79 62 C78 74 66 82 56 84 Q52 88 50 95 Q48 88 44 84 C34 82 22 74 21 62 C20 50 30 36 50 36 Z";
const HERB_BODY =
  "M0 -34 C14 -26 26 -10 25 6 C24 22 13 31 0 31 C-13 31 -24 22 -25 6 C-26 -10 -14 -26 0 -34 Z";
const LEAF = "M0 0 C-8 -6 -9 -18 0 -27 C9 -18 8 -6 0 0 Z";

type ArmProps = {
  x: number;
  y: number;
  rotate?: number;
  fill: string;
  /** In front of the body or a prop: gets a thin white edge to stand out. */
  front?: boolean;
};

export function Arm({ x, y, rotate = 0, fill, front }: ArmProps) {
  return (
    <Ellipse
      cx={x}
      cy={y}
      rx={5}
      ry={4}
      transform={`rotate(${rotate} ${x} ${y})`}
      fill={fill}
      stroke={front ? mascot.white : undefined}
      strokeWidth={front ? 1.2 : undefined}
    />
  );
}

/** An arm reaching up from the shoulder, for a wave or a high five. */
export function RaisedArm({
  from,
  to,
  rotate,
  fill,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  rotate: number;
  fill: string;
}) {
  return (
    <>
      <Path
        d={`M${from.join(" ")} L${to.join(" ")}`}
        fill="none"
        stroke={fill}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Ellipse
        cx={to[0]}
        cy={to[1]}
        rx={5}
        ry={6.5}
        transform={`rotate(${rotate} ${to[0]} ${to[1]})`}
        fill={fill}
      />
    </>
  );
}

/** A hand holding a prop, drawn over both. */
export function Hand({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <Ellipse
      cx={x}
      cy={y}
      rx={6}
      ry={5}
      fill={fill}
      stroke={mascot.white}
      strokeWidth={1.5}
    />
  );
}

export function ChefHat() {
  return (
    <At x={0} y={-37}>
      <Path
        d="M-11 -1 C-19 -3 -18 -16 -9 -14 C-8 -23 8 -23 9 -14 C18 -16 19 -3 11 -1 Z"
        fill={mascot.white}
        stroke={mascot.ink}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Rect
        x={-11}
        y={-2}
        width={22}
        height={8}
        rx={2}
        fill={mascot.white}
        stroke={mascot.ink}
        strokeWidth={1.6}
      />
    </At>
  );
}

function BeetLeaf(props: {
  x: number;
  y: number;
  rotate: number;
  scale: number;
}) {
  return (
    <At {...props}>
      <Path d={LEAF} fill={mascot.beet.leaf} />
      <Details>
        <Path
          d="M0 -2 L0 -21"
          fill="none"
          stroke={mascot.ink}
          strokeWidth={1.6}
          strokeLinecap="round"
          opacity={0.55}
        />
      </Details>
    </At>
  );
}

type BodyProps = {
  face: MascotFace;
  /** Drawn behind the body. Both arms at the sides when left out. */
  arms?: ReactNode;
  /** Drawn over the body: a hat, a hand on a prop. */
  front?: ReactNode;
};

/** Beet, centred on 0,0: about 66 wide, from -53 (leaves) to 33 (root). */
export function BeetBody({
  face,
  arms,
  front,
  feet = true,
  faceY = 2,
}: BodyProps & { feet?: boolean; faceY?: number }) {
  const { body, deep } = mascot.beet;
  return (
    <>
      <Path
        d="M0 -24 Q-3 -29 -7 -31 M0 -24 L0 -33 M0 -24 Q3 -29 7 -31"
        fill="none"
        stroke={body}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <BeetLeaf x={-7} y={-31} rotate={-32} scale={0.6} />
      <BeetLeaf x={7} y={-31} rotate={32} scale={0.6} />
      <BeetLeaf x={0} y={-33} rotate={0} scale={0.72} />
      {arms === undefined ? (
        <>
          <Arm x={-28} y={10} rotate={30} fill={deep} />
          <Arm x={28} y={10} rotate={-30} fill={deep} />
        </>
      ) : (
        arms
      )}
      {feet ? (
        <>
          <Ellipse cx={-10} cy={27} rx={6.5} ry={4} fill={deep} />
          <Ellipse cx={10} cy={27} rx={6.5} ry={4} fill={deep} />
        </>
      ) : null}
      <At x={-50} y={-62}>
        <Path d={BEET_BODY} fill={body} />
      </At>
      <Details>
        <Ellipse
          cx={-15}
          cy={-10}
          rx={5}
          ry={3}
          transform="rotate(-35 -15 -10)"
          fill={mascot.white}
          opacity={0.35}
        />
        <Face
          face={face}
          layout={{
            eyeX: 11,
            eyeY: faceY,
            eyeScale: 1.25,
            mouthY: faceY + 7,
            mouthScale: 1.1,
            blushX: 19,
            blushY: faceY + 8,
            markX: 25,
            markY: -20,
            heart: mascot.white,
          }}
        />
      </Details>
      {front}
    </>
  );
}

/** Herb, centred on 0,0: about 60 wide, from -47 (stem) to 35 (feet). */
export function HerbBody({ face, arms, front }: BodyProps) {
  const { body, deep } = mascot.herb;
  return (
    <>
      <Path
        d="M0 -33 Q7 -40 2 -46"
        fill="none"
        stroke={body}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      {arms === undefined ? (
        <>
          <Arm x={-25} y={13} rotate={30} fill={deep} />
          <Arm x={25} y={13} rotate={-30} fill={deep} />
        </>
      ) : (
        arms
      )}
      <Ellipse cx={-9} cy={31} rx={6.5} ry={4} fill={deep} />
      <Ellipse cx={9} cy={31} rx={6.5} ry={4} fill={deep} />
      <Path d={HERB_BODY} fill={body} />
      <Details>
        <Path
          d="M0 -30 V-12 M0 -24 L-6 -28 M0 -24 L6 -28 M0 -17 L-8 -21 M0 -17 L8 -21"
          fill="none"
          stroke={deep}
          strokeWidth={1.7}
          strokeLinecap="round"
          opacity={0.5}
        />
        <Ellipse
          cx={-14}
          cy={-6}
          rx={4.4}
          ry={2.6}
          transform="rotate(-50 -14 -6)"
          fill={mascot.white}
          opacity={0.35}
        />
        <Face
          face={face}
          layout={{
            eyeX: 10,
            eyeY: 6,
            eyeScale: 1.2,
            mouthY: 13,
            mouthScale: 1,
            blushX: 17,
            blushY: 14,
            markX: 20,
            markY: -20,
            heart: mascot.beet.body,
          }}
        />
      </Details>
      {front}
    </>
  );
}
