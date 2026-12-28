import type { BufferGeometry } from "three";
import { PT } from "@/lib/kinematics";
import {
  ball,
  block,
  box,
  circle,
  CoilGeometry,
  hexBolt,
  latheX,
  latheY,
  merge,
  type P2,
  type P3,
  pipe,
  plateXZ,
  plateYZ,
  ringX,
  ringY,
  ringZ,
  rod,
  sector,
  smoothLoop,
  TorsionGeometry,
} from "./builders";

/**
 * Géométries originales, dessinées pour l'enseignement.
 * Les proportions sont plausibles ; aucune n'est une cote constructeur.
 */

const ringOf = (n: number, r: number, make: (a: number, y: number, z: number) => BufferGeometry) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return make(a, r * Math.cos(a), r * Math.sin(a));
  });

/* ---------- Jambe de force : axe Y, origine à l'appui supérieur ---------- */

export const STRUT = {
  tubeTop: -2,
  springTop: -0.36,
  springRest: 1.91,
  bellowsTop: -0.36,
  bellowsRest: 1.7,
  bumpTop: -0.34,
  bumpRest: 0.9,
};

const bellowsProfile = () => {
  const folds = 11;
  const step = STRUT.bellowsRest / folds;
  const outer: P2[] = [];
  const inner: P2[] = [];
  for (let i = 0; i < folds; i++) {
    outer.push([0.3, -i * step], [0.4, -(i + 0.5) * step]);
    inner.unshift([0.27, -i * step], [0.37, -(i + 0.5) * step]);
  }
  // Les points intérieurs remontent du bas vers le haut.
  const up = inner.sort((a, b) => a[1] - b[1]);
  return [...outer, [0.3, -STRUT.bellowsRest] as P2, [0.27, -STRUT.bellowsRest] as P2, ...up];
};

export const strut = {
  tube: merge(
    latheY([[0, -5], [0.25, -5], [0.27, -4.97], [0.27, -2.02], [0.25, -2], [0.1, -2], [0.1, -2.1], [0.225, -2.1], [0.225, -4.88], [0, -4.88]]),
    latheY([[0.26, -2.5], [0.5, -2.43], [0.73, -2.4], [0.77, -2.36], [0.77, -2.24], [0.73, -2.24], [0.72, -2.33], [0.5, -2.36], [0.26, -2.42]]),
  ),
  oil: latheY([[0, -4.87], [0.224, -4.87], [0.224, -2.3], [0, -2.3]]),
  rod: merge(
    latheY([[0, -3.52], [0.085, -3.52], [0.085, -0.12], [0.06, -0.08], [0.06, 0.3], [0, 0.3]], 32),
  ),
  piston: merge(
    latheY([[0.09, -3.5], [0.2, -3.5], [0.215, -3.48], [0.215, -3.42], [0.2, -3.41], [0.2, -3.36], [0.215, -3.35], [0.215, -3.29], [0.2, -3.27], [0.09, -3.27]]),
    hexBolt([0, -3.6, 0], [0, -3.5, 0], 0.12),
  ),
  pistonPorts: merge(
    ...ringOf(8, 0.15, (_, x, z) => rod([x, -3.262, z], [x, -3.27, z], 0.025, 0.025, 10)),
    ...ringOf(8, 0.15, (_, x, z) => rod([x, -3.5, z], [x, -3.508, z], 0.025, 0.025, 10)),
  ),
  bump: latheY([[0.1, 0], [0.22, 0], [0.22, -0.22], [0.17, -0.28], [0.22, -0.34], [0.21, -0.52], [0.16, -0.58], [0.19, -0.64], [0.17, -0.8], [0.12, -0.9], [0.1, -0.9]]),
  bellows: latheY(bellowsProfile(), 40, 0.3),
  mountMetal: merge(
    latheY([[0.36, -0.12], [0.66, -0.12], [0.68, -0.1], [0.68, -0.05], [0.46, -0.03], [0.42, 0.06], [0.36, 0.06]]),
    // Appui supérieur du ressort.
    latheY([[0.32, -0.29], [0.7, -0.31], [0.76, -0.36], [0.79, -0.36], [0.79, -0.27], [0.72, -0.25], [0.32, -0.25]]),
  ),
  mountRubber: latheY([[0.1, -0.1], [0.36, -0.12], [0.36, 0.08], [0.28, 0.16], [0.1, 0.16]]),
  mountNut: merge(hexBolt([0, 0.16, 0], [0, 0.26, 0], 0.13), ringY(0.18, 0.05, 0.14, 0.17)),
  bearingRings: merge(
    latheY([[0.34, -0.245], [0.62, -0.245], [0.62, -0.215], [0.53, -0.205], [0.43, -0.205], [0.34, -0.215]]),
    latheY([[0.34, -0.155], [0.43, -0.165], [0.53, -0.165], [0.62, -0.155], [0.62, -0.125], [0.34, -0.125]]),
  ),
  bearingBalls: merge(...ringOf(22, 0.48, (_, x, z) => ball(0.032, [x, -0.185, z], 10))),
  tower: merge(
    latheY([[0.4, 0.06], [0.76, 0.04], [0.9, -0.12], [1.02, -0.95], [1.3, -1.02], [1.3, -1.08], [0.97, -1.02], [0.84, -0.14], [0.73, -0.03], [0.4, -0.01]], 56),
    ringY(0.45, 0.38, -0.01, 0.11),
  ),
  towerBolts: merge(...ringOf(3, 0.6, (_, x, z) => hexBolt([x, 0.04, z], [x, 0.16, z], 0.07))),
};

export const makeSpring = () => new CoilGeometry(0.62, 0.07, 5.2);

/* ---------- Porte-fusée, moyeu, frein, roue : coordonnées véhicule ---------- */

const W = PT.wheel;
const S = PT.steer;
const B = PT.ball;

const knuckleOutline = smoothLoop([
  [0, 0.98], [0.32, 0.86], [0.6, 0.5], [0.92, 0.42], [1.02, 0.1], [0.9, -0.2], [0.58, -0.4],
  [0.34, -0.74], [0.26, -1.02], [-0.16, -1.02], [-0.3, -0.74], [-0.6, -0.4], [-0.72, 0],
  [-0.62, 0.42], [-0.32, 0.86],
]);

/** Bras de direction, venu avec le porte-fusée : il porte son propre repère mais ne s'en sépare jamais. */
export const steeringArm = merge(
  box(0.24, 0.3, 0.5, [6.32, 0.22, -0.62], 0.08),
  rod([6.32, 0.24, -0.75], [S.x, S.y + 0.26, S.z], 0.14, 0.11),
  ringY(0.18, 0.06, 0.16, 0.36, 28).translate(S.x, S.y, S.z),
);
export const knuckle = merge(
  plateYZ(knuckleOutline, [circle(0, 0, 0.43)], 0.3, 0.05).translate(6.36, 0, 0),
  ringX(0.57, 0.43, W.x - 0.92, W.x - 0.42),
  // Liaison vers le collier d'amortisseur.
  box(0.5, 0.6, 0.42, [6.16, 0.98, -0.04], 0.08),
  // Logement de la queue de rotule.
  ringY(0.21, 0.07, 0.2, 0.46, 28).translate(B.x, B.y, B.z),
  box(0.3, 0.26, 0.34, [B.x + 0.12, B.y + 0.34, B.z], 0.06),
);

/** Collier, dessiné dans le repère de la jambe de force. */
export const knuckleCollar = merge(
  ringY(0.38, 0.272, -4.62, -3.84),
  box(0.16, 0.66, 0.2, [-0.38, -4.23, -0.1], 0.03),
  box(0.16, 0.66, 0.2, [-0.38, -4.23, 0.14], 0.03),
);
export const knuckleBolts = merge(
  hexBolt([-0.42, -4.03, -0.3], [-0.42, -4.03, 0.34], 0.055),
  hexBolt([-0.42, -4.43, -0.3], [-0.42, -4.43, 0.34], 0.055),
);

/** Éléments tournants et frein : X mesuré depuis le plan médian de la roue. */
export const hub = merge(
  // Alésage central : la fusée du joint de transmission le traverse.
  latheX([[-0.98, 0.112], [-0.98, 0.22], [0.14, 0.23], [0.16, 0.6], [0.18, 0.62], [0.26, 0.62], [0.28, 0.6], [0.28, 0.24], [0.44, 0.23], [0.44, 0.15], [0.3, 0.14], [0.3, 0.112]]),
);
export const hubHoles = merge(...ringOf(4, 0.5, (_, y, z) => rod([0.27, y, z], [0.286, y, z], 0.055, 0.055, 16)));

export const bearingOuter = ringX(0.428, 0.365, -0.9, -0.44);
export const bearingInner = ringX(0.295, 0.235, -0.9, -0.44);
export const bearingBalls = merge(
  ...ringOf(14, 0.33, (_, y, z) => ball(0.052, [-0.78, y, z], 12)),
  ...ringOf(14, 0.33, (_, y, z) => ball(0.052, [-0.56, y, z], 12)),
);

export const disc = latheX([
  [-0.25, 0.64], [-0.25, 1.24], [-0.24, 1.25], [-0.06, 1.25], [-0.05, 1.24], [-0.05, 0.74], [-0.02, 0.71],
  [0.33, 0.69], [0.35, 0.67], [0.35, 0.25], [0.28, 0.25], [0.28, 0.63],
], 72);
export const discHoles = merge(
  ...ringOf(4, 0.5, (_, y, z) => rod([0.345, y, z], [0.356, y, z], 0.06, 0.06, 16)),
);
export const discHeat = merge(ringX(1.23, 0.8, -0.256, -0.252, 72), ringX(1.23, 0.8, -0.048, -0.044, 72));

/** Étrier dans son repère local : Y radial, avant rotation autour de l'essieu. */
export const caliper = {
  body: merge(
    latheX([[-0.86, 0], [-0.86, 0.24], [-0.82, 0.29], [-0.46, 0.31], [-0.46, 0.235], [-0.74, 0.235], [-0.74, 0]]).translate(0, 1, 0),
    box(0.16, 0.34, 0.8, [-0.54, 1.24, 0], 0.05),
    box(0.8, 0.13, 0.76, [-0.14, 1.36, 0], 0.05),
    box(0.12, 0.48, 0.26, [0.19, 1.16, 0.22], 0.04),
    box(0.12, 0.48, 0.26, [0.19, 1.16, -0.22], 0.04),
  ),
  /** Godet fermé côté liquide. */
  piston: latheX([[-0.7, 0], [-0.7, 0.225], [-0.445, 0.225], [-0.445, 0.16], [-0.6, 0.16], [-0.62, 0.14], [-0.62, 0]]),
  carrier: merge(
    box(0.14, 0.24, 1.24, [-0.56, 0.74, 0], 0.04),
    box(0.62, 0.3, 0.14, [-0.24, 1.08, 0.58], 0.04),
    box(0.62, 0.3, 0.14, [-0.24, 1.08, -0.58], 0.04),
    box(0.14, 0.44, 0.14, [-0.56, 0.9, 0.58], 0.03),
    box(0.14, 0.44, 0.14, [-0.56, 0.9, -0.58], 0.03),
  ),
};

const pad = (x0: number, x1: number) =>
  plateYZ(sector(0.8, 1.22, 0.4), [], x1 - x0, 0.01).translate((x0 + x1) / 2, 0, 0);
export const pads = {
  innerLining: pad(-0.39, -0.3),
  innerPlate: pad(-0.44, -0.39),
  outerLining: pad(0, 0.08),
  outerPlate: pad(0.08, 0.125),
};

export const abs = {
  body: merge(
    rod([6.3, 0.36, -0.42], [6.2, 0.62, -0.72], 0.085),
    box(0.2, 0.12, 0.26, [6.2, 0.64, -0.7], 0.03),
    rod([6.2, 0.62, -0.72], [6.12, 0.8, -0.86], 0.06),
    // Tête de lecture, face à la couronne qui tourne avec le moyeu.
    rod([6.18, 0.6, -0.7], [5.99, 0.3, -0.27], 0.05),
  ),
  cable: pipe([[6.12, 0.8, -0.86], [6.02, 1.1, -0.92], [5.86, 1.7, -0.66], [5.72, 2.2, -0.5], [5.5, 2.5, -0.7]], 0.035, 60, 10),
};

const spoke = (a: number) =>
  merge(
    box(0.13, 1.12, 0.17, [0.52, 1.12, 0.14], 0.04).rotateX(0.05),
    box(0.13, 1.12, 0.17, [0.52, 1.12, -0.14], 0.04).rotateX(-0.05),
  ).rotateX(a);

export const rim = merge(
  latheX([
    [-0.8, 1.88], [-0.74, 1.88], [-0.66, 1.75], [-0.42, 1.73], [-0.27, 1.63], [0.3, 1.61], [0.5, 1.72], [0.72, 1.75],
    [0.8, 1.88], [0.86, 1.88], [0.86, 1.8], [0.76, 1.69], [0.52, 1.66], [0.32, 1.55], [-0.28, 1.56], [-0.43, 1.66],
    [-0.68, 1.69], [-0.8, 1.8],
  ], 72),
  latheX([[0.36, 0.2], [0.36, 0.7], [0.46, 0.72], [0.6, 0.64], [0.58, 0.3], [0.54, 0.2]]),
  ...ringOf(6, 1, (a) => spoke(a)),
);
export const rimCap = latheX([[0.5, 0], [0.5, 0.24], [0.6, 0.23], [0.63, 0.16], [0.63, 0]]);
export const rimBolts = merge(...ringOf(4, 0.46, (_, y, z) => hexBolt([0.55, y, z], [0.68, y, z], 0.075)));

const groove = (x: number): P2[] => [[x - 0.045, 2.9], [x - 0.035, 2.82], [x + 0.035, 2.82], [x + 0.045, 2.9]];
export const tyre = merge(
  latheX([
    [-0.7, 1.8], [-0.8, 1.9], [-0.89, 2.12], [-0.91, 2.4], [-0.85, 2.66], [-0.76, 2.81], [-0.62, 2.88],
    ...groove(-0.42), ...groove(-0.14), ...groove(0.14), ...groove(0.42),
    [0.62, 2.88], [0.76, 2.81], [0.85, 2.66], [0.91, 2.4], [0.89, 2.12], [0.8, 1.9], [0.7, 1.8],
    [0.76, 2.1], [0.78, 2.4], [0.68, 2.68], [-0.68, 2.68], [-0.78, 2.4], [-0.76, 2.1],
  ], 96, 0.5),
  ...ringOf(64, 1, (a) => block(0.2, 0.05, 0.17, [0.6, 2.885, 0]).rotateX(a)),
  ...ringOf(64, 1, (a) => block(0.2, 0.05, 0.17, [-0.6, 2.885, 0]).rotateX(a + 0.05)),
);

/* ---------- Triangle : coordonnées véhicule ---------- */

const FRONT: P3 = [3.3, -0.95, 0.5];
const REAR: P3 = [3.3, -0.95, -1.7];
const TILT = Math.atan2(-0.3, 2.95);

const armOutline = smoothLoop([
  [3.45, 0.68], [4.1, 0.5], [5.2, 0.34], [6.05, 0.33], [6.42, 0.05], [6.1, -0.24], [5.4, -0.5], [4.7, -0.98],
  [4.1, -1.55], [3.55, -1.92], [3.4, -1.5], [3.78, -1.0], [3.86, -0.4], [3.72, 0.1], [3.45, 0.34],
], 120, 0.4);

export const arm = merge(
  plateXZ(armOutline, [circle(5.35, -0.05, 0.13), circle(4.3, 0.06, 0.15), circle(4.25, -0.95, 0.12)], 0.17, 0.05)
    .translate(-3.3, 0, 0)
    .rotateZ(TILT)
    .translate(3.3, -0.95, 0),
  ringZ(0.31, 0.235, 0.46, FRONT),
  ringZ(0.31, 0.235, 0.46, REAR),
);

const bush = (at: P3) => ({
  rubber: ringZ(0.232, 0.11, 0.5, at),
  sleeve: ringZ(0.11, 0.055, 0.6, at),
});
export const bushes = { front: bush(FRONT), rear: bush(REAR) };

export const lowerBall = {
  housing: merge(
    latheY([[0, -0.24], [0.2, -0.24], [0.25, -0.2], [0.25, 0.04], [0.2, 0.08], [0, 0.08]]).translate(B.x, B.y, B.z),
    box(0.72, 0.07, 0.42, [B.x - 0.28, B.y + 0.035, B.z], 0.03).rotateZ(0),
    hexBolt([5.76, -1.12, 0.17], [5.76, -1.03, 0.17], 0.065),
    hexBolt([5.76, -1.12, -0.07], [5.76, -1.03, -0.07], 0.065),
  ),
  boot: latheY([[0, 0.06], [0.2, 0.06], [0.22, 0.11], [0.14, 0.19], [0, 0.19]]).translate(B.x, B.y, B.z),
  stud: rod([B.x, B.y, B.z], [B.x, B.y + 0.56, B.z], 0.068, 0.06),
};

/* ---------- Direction : coordonnées véhicule ---------- */

const R = PT.rackEnd;
const lerp3 = (t: number): P3 => [R.x + (S.x - R.x) * t, R.y + (S.y - R.y) * t, R.z + (S.z - R.z) * t];

export const tieRod = merge(
  ball(0.15, [R.x, R.y, R.z]),
  rod(lerp3(0.03), lerp3(0.8), 0.075),
  hexBolt(lerp3(0.77), lerp3(0.81), 0.12),
);
export const tieEnd = {
  body: merge(
    rod(lerp3(0.815), lerp3(0.96), 0.105, 0.12),
    latheY([[0, -0.2], [0.15, -0.2], [0.19, -0.15], [0.19, 0.06], [0.15, 0.09], [0, 0.09]]).translate(S.x, S.y, S.z),
  ),
  boot: latheY([[0, 0.08], [0.15, 0.08], [0.16, 0.11], [0.1, 0.16], [0, 0.16]]).translate(S.x, S.y, S.z),
  stud: merge(
    rod([S.x, S.y, S.z], [S.x, S.y + 0.48, S.z], 0.052),
    hexBolt([S.x, S.y + 0.37, S.z], [S.x, S.y + 0.46, S.z], 0.11),
  ),
};

/* ---------- Berceau et barre stabilisatrice ---------- */

const mirror = (half: P2[]): P2[] => [...half, ...[...half].reverse().map(([x, z]): P2 => [-x, z])];

const cradleOutline = mirror([
  [1.6, 1.02], [2.6, 1.0], [2.98, 0.86], [3.0, 0.2], [2.6, -0.1], [2.55, -1.1], [2.98, -1.4], [3.0, -1.98],
  [2.6, -2.2], [2.3, -2.55], [1.7, -2.55], [1.4, -2.0],
]);
const cradleHole = mirror([[1.5, 0.5], [2.0, 0.4], [2.05, -0.5], [1.5, -0.7]]).reverse();

const clevis = ([x, y, z]: P3) =>
  merge(
    box(0.62, 0.52, 0.06, [x - 0.12, y + 0.05, z + 0.34], 0.02),
    box(0.62, 0.52, 0.06, [x - 0.12, y + 0.05, z - 0.34], 0.02),
  );
const both = (make: (s: 1 | -1) => BufferGeometry) => merge(make(1), make(-1));

export const cradle = merge(
  plateXZ(cradleOutline, [cradleHole, circle(1.75, -1.35, 0.2), circle(-1.75, -1.35, 0.2), circle(0, -1.35, 0.3)], 0.3, 0.06).translate(0, -0.78, 0),
  box(5.0, 0.16, 0.24, [0, -0.6, 0.76], 0.05),
  box(4.4, 0.14, 0.22, [0, -0.6, -0.98], 0.05),
  both((s) =>
    merge(
      rod([s * 2.75, -0.75, 0.72], [s * 3.95, 1.15, 0.95], 0.2, 0.15),
      ringY(0.26, 0.08, 1.1, 1.22).translate(s * 3.95, 0, 0.95),
      rod([s * 2.75, -0.75, -1.72], [s * 3.9, 1.05, -1.95], 0.2, 0.15),
      ringY(0.26, 0.08, 1.0, 1.12).translate(s * 3.9, 0, -1.95),
    ),
  ),
  // Supports de crémaillère.
  box(0.3, 0.6, 0.3, [-1.2, -0.38, R.z], 0.04),
  box(0.3, 0.6, 0.3, [0.3, -0.38, R.z], 0.04),
  ...[1, -1].flatMap((s) => [clevis(FRONT), clevis(REAR)].map((g) => (s === 1 ? g : g.scale(-1, 1, 1)))).map(fixWinding),
);
export const cradleBolts = both((s) =>
  merge(
    hexBolt([s * 3.3, FRONT[1], 0.02], [s * 3.3, FRONT[1], 0.98], 0.05),
    hexBolt([s * 3.3, REAR[1], -2.16], [s * 3.3, REAR[1], -1.24], 0.05),
    hexBolt([s * 3.95, 1.22, 0.95], [s * 3.95, 1.32, 0.95], 0.13),
    hexBolt([s * 3.9, 1.12, -1.95], [s * 3.9, 1.22, -1.95], 0.13),
  ),
);

/** Une mise à l'échelle négative inverse le sens des triangles : on le rétablit. */
function fixWinding(g: BufferGeometry) {
  const n = g.index ? g.toNonIndexed() : g;
  const p = n.attributes.position;
  let volume = 0;
  for (let i = 0; i < p.count; i += 3) {
    const [ax, ay, az] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [bx, by, bz] = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
    const [cx, cy, cz] = [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)];
    volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  if (volume >= 0) return n;
  for (const name of ["position", "normal"]) {
    const a = n.attributes[name];
    for (let i = 0; i < a.count; i += 3) {
      const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)] as const;
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, ...t);
    }
  }
  return n;
}

const C = PT.barAxis;
const E = PT.barEnd;
const barPath: P3[] = [
  [-E.x, E.y, E.z], [-4.62, C.y, -0.9], [-4.35, C.y, -1.55], [-3.7, C.y, -2.05], [-2.9, C.y, C.z], [-1.5, C.y, C.z],
  [0, C.y, C.z],
  [1.5, C.y, C.z], [2.9, C.y, C.z], [3.7, C.y, -2.05], [4.35, C.y, -1.55], [4.62, C.y, -0.9], [E.x, E.y, E.z],
];
const barEye = (s: 1 | -1) => ringY(0.2, 0.06, -0.05, 0.05, 28).translate(s * E.x, E.y, E.z);
export const makeBar = () =>
  new TorsionGeometry(merge(pipe(barPath, 0.105, 220, 16), barEye(1), barEye(-1)), 2.8, C.y, C.z);

export const BUSH_X = 2;
export const barBush = merge(
  ringX(0.21, 0.106, -0.22, 0.22, 32),
  box(0.44, 0.12, 0.42, [0, -0.15, 0], 0.03),
).translate(0, C.y, C.z);

const strap: P2[] = (() => {
  const arc = (r: number, dir: 1 | -1) =>
    Array.from({ length: 17 }, (_, i): P2 => {
      const t = dir === 1 ? (i / 16) * Math.PI : Math.PI - (i / 16) * Math.PI;
      return [r * Math.cos(t), r * Math.sin(t)];
    });
  return [
    [0.52, -0.2], [0.52, -0.15], [0.27, -0.15], ...arc(0.27, 1), [-0.27, -0.15], [-0.52, -0.15], [-0.52, -0.2],
    [-0.215, -0.2], ...arc(0.215, -1), [0.215, -0.2],
  ];
})();
export const barClamp = plateYZ(strap, [], 0.34, 0.008).translate(0, C.y, C.z);
export const barClampBolts = merge(
  hexBolt([0, -0.16, 0.4], [0, -0.06, 0.4], 0.075),
  hexBolt([0, -0.16, -0.4], [0, -0.06, -0.4], 0.075),
).translate(0, C.y, C.z);

const F = PT.linkFoot;
const washer = (y: number) =>
  latheY([[0.05, y - 0.055], [0.15, y - 0.055], [0.18, y], [0.15, y + 0.055], [0.05, y + 0.055]], 28).translate(F.x, 0, F.z);
export const barLink = {
  rod: merge(
    rod([F.x, F.y - 0.24, F.z], [E.x, E.y + 0.2, E.z], 0.05),
    hexBolt([F.x, F.y - 0.3, F.z], [F.x, F.y - 0.21, F.z], 0.11),
    hexBolt([F.x, E.y + 0.12, F.z], [F.x, E.y + 0.2, F.z], 0.11),
    rod([F.x, F.y + 0.2, F.z], [F.x, E.y - 0.17, F.z], 0.085),
  ),
  rubber: merge(washer(F.y - 0.15), washer(F.y + 0.14), washer(E.y - 0.11), washer(E.y + 0.1)),
};
