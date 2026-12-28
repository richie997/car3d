import type { BufferGeometry } from "three";
import { HUMP, humpProfile, RPT } from "@/lib/rear";
import {
  ball,
  block,
  box,
  circle,
  CoilGeometry,
  hexBolt,
  latheX,
  latheY,
  loft,
  merge,
  type P2,
  type P3,
  pipe,
  plateXZ,
  plateYZ,
  ringX,
  ringZ,
  rod,
  sector,
  TorsionGeometry,
} from "./builders";

/**
 * Géométries originales du train arrière, dessinées pour l'enseignement.
 * Origine au milieu de l'essieu arrière ; aucune valeur n'est une cote constructeur.
 */

const ringOf = (n: number, r: number, make: (y: number, z: number, a: number) => BufferGeometry) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return make(r * Math.cos(a), r * Math.sin(a), a);
  });

const P = RPT.pivot;
const W = RPT.wheel;
const D = RPT.damperLow;
const S = RPT.seatLow;

/* ---------- Ensemble soudé : traverse et bras ---------- */

/** Section de traverse en U renversé, ouverte vers le bas, en [z, y]. */
const BEAM_SECTION: P2[] = [
  [-0.44, -0.34], [-0.4, -0.05], [-0.3, 0.24], [-0.2, 0.32], [0.2, 0.32], [0.3, 0.24], [0.4, -0.05], [0.44, -0.34],
  [0.36, -0.34], [0.32, -0.05], [0.22, 0.19], [0.15, 0.24], [-0.15, 0.24], [-0.22, 0.19], [-0.32, -0.05], [-0.36, -0.34],
];
const BEAM_Y = 0.35;
const BEAM_Z = 2.7;
const BEAM_END = 4.72;
/** Au-delà de cette abscisse, la traverse est rigidifiée par les goussets. */
const BEAM_FREE = 3.3;

export const makeBeam = () => {
  const n = 72;
  const sections = Array.from({ length: n + 1 }, (_, i) => {
    const x = -BEAM_END + (2 * BEAM_END * i) / n;
    const k = 1 + 0.14 * (x / BEAM_END) ** 4;
    return BEAM_SECTION.map(([z, y]): P3 => [x, BEAM_Y + y * k, BEAM_Z + z * k]);
  });
  return new TorsionGeometry(loft(sections, false, 0.4), BEAM_FREE, P.y, P.z, 0.2, 3);
};

const oval = (x: number, y: number, z: number, rx: number, ry: number): P3[] =>
  Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const flat = (c: number) => Math.sign(c) * Math.abs(c) ** 0.75;
    return [x + rx * flat(Math.cos(a)), y + ry * flat(Math.sin(a)), z];
  });

export const ARM_PLATE = -0.74;

export const arm = merge(
  ringX(0.52, 0.415, -0.42, 0.42).translate(P.x, P.y, P.z),
  loft(
    [
      oval(4.75, 0.44, 3.72, 0.28, 0.26),
      oval(4.75, 0.41, 3.3, 0.29, 0.32),
      oval(4.76, 0.36, 2.7, 0.3, 0.37),
      oval(4.85, 0.2, 1.7, 0.3, 0.36),
      oval(5.06, 0.03, 0.85, 0.3, 0.35),
      oval(5.34, -0.05, 0.25, 0.3, 0.33),
      oval(5.42, -0.12, -0.25, 0.27, 0.28),
      oval(5.36, -0.2, -0.68, 0.24, 0.22),
    ],
    true,
  ),
  // Raccord vers la platine de fusée.
  rod([5.3, -0.05, 0.12], [W.x - 0.84, 0, 0], 0.32, 0.41, 32),
  ringX(0.44, 0.1, -0.86, ARM_PLATE).translate(W.x, 0, 0),
  // Goussets entre le bras et la traverse.
  plateXZ([[4.62, 2.36], [4.7, 1.35], [3.5, 2.3]], [], 0.1, 0.02).translate(0, 0.24, 0),
  plateXZ([[4.62, 3.02], [4.62, 3.55], [3.7, 3.08]], [], 0.1, 0.02).translate(0, 0.42, 0),
  // Chape basse d'amortisseur.
  box(0.07, 0.52, 0.86, [D.x - 0.25, D.y + 0.06, D.z + 0.16], 0.03),
  box(0.07, 0.52, 0.86, [D.x + 0.25, D.y + 0.06, D.z + 0.16], 0.03),
  // Console de l'assise de ressort.
  box(0.62, 0.12, 0.95, [4.84, S.y - 0.15, S.z], 0.04),
);

/* ---------- Liaison à la caisse : origine au centre du silentbloc ---------- */

export const bush = {
  rubber: ringX(0.41, 0.16, -0.45, 0.45),
  sleeve: ringX(0.16, 0.08, -0.5, 0.5),
};
const cheek = (x: number) =>
  plateYZ([[-0.3, -0.24], [-0.12, -0.36], [0.12, -0.36], [0.3, -0.24], [0.66, 1.16], [-0.66, 1.16]], [circle(0, 0, 0.09)], 0.07, 0.01)
    .translate(x, 0, 0);
export const bracket = merge(
  cheek(-0.55),
  cheek(0.55),
  box(1.55, 0.09, 1.6, [-0.12, 1.2, 0], 0.03),
  box(1.1, 0.5, 0.06, [0, 0.93, -0.58], 0.02),
);
export const pivotBolt = merge(
  rod([-0.74, 0, 0], [0.74, 0, 0], 0.075),
  hexBolt([0.59, 0, 0], [0.74, 0, 0], 0.16),
  hexBolt([-0.74, 0, 0], [-0.6, 0, 0], 0.16),
  ringX(0.2, 0.075, -0.6, -0.58),
);
export const bracketBolts = merge(
  ...([[-0.74, 0.6], [-0.74, -0.6], [0.5, 0.68]] as P2[]).flatMap(([x, z]) => [
    rod([x, 1.05, z], [x, 1.62, z], 0.07),
    hexBolt([x, 1.04, z], [x, 1.155, z], 0.13),
  ]),
);

/* ---------- Ressort, assises et butée ---------- */

export const SPRING_TOP = RPT.seatTop.y;
export const makeSpring = () => new CoilGeometry(0.5, 0.07, 5);
/** Coupelle basse : origine au centre de la dernière spire. */
export const seatLow = merge(
  latheY([[0, -0.13], [0.6, -0.13], [0.66, -0.08], [0.66, 0.06], [0.62, 0.06], [0.61, -0.05], [0.57, -0.075], [0, -0.075]]),
  latheY([[0, -0.08], [0.26, -0.08], [0.19, 0.0], [0.19, 0.3], [0.16, 0.33], [0, 0.33]], 32),
);
export const PAD_TOP = 0.33;
/** Assise haute : origine au centre de la première spire. */
export const seatTop = {
  rubber: latheY([[0.2, 0.06], [0.62, 0.05], [0.64, 0.075], [0.64, 0.12], [0.2, 0.12]]),
  cup: merge(
    latheY([[0, 0.115], [0.68, 0.115], [0.7, 0.06], [0.72, 0.06], [0.72, 0.15], [0, 0.15]]),
    latheY([[0, 0.12], [0.17, 0.12], [0.15, -0.08], [0, -0.08]], 32),
  ),
};
export const BUMP = { top: -0.04, length: 1.1 };
export const bump = latheY([
  [0, 0], [0.22, 0], [0.24, -0.06], [0.24, -0.3], [0.18, -0.37], [0.23, -0.45], [0.22, -0.68], [0.16, -0.75],
  [0.19, -0.83], [0.15, -1.02], [0.08, -1.1], [0, -1.1],
], 40);

/* ---------- Amortisseur : axe Y ---------- */

export const damper = {
  /** Origine à l'œil inférieur, vers le haut. */
  body: merge(
    ringX(0.2, 0.13, -0.17, 0.17),
    latheY([[0, 0.17], [0.2, 0.18], [0.24, 0.24], [0.24, 1.9], [0.2, 1.95], [0.08, 1.95], [0.08, 1.9], [0, 1.9]]),
  ),
  /** Origine à l'œil supérieur, vers le bas. */
  rod: latheY([[0, -0.15], [0.07, -0.15], [0.07, -2.42], [0, -2.42]], 28),
  shield: merge(
    ringX(0.19, 0.13, -0.16, 0.16),
    latheY([[0.07, -0.18], [0.27, -0.2], [0.3, -0.25], [0.3, -1.05], [0.28, -1.05], [0.28, -0.26], [0.07, -0.23]]),
  ),
};
export const damperBolt = {
  metal: merge(
    rod([-0.4, 0, 0], [0.4, 0, 0], 0.055),
    hexBolt([0.29, 0, 0], [0.4, 0, 0], 0.12),
    hexBolt([-0.4, 0, 0], [-0.29, 0, 0], 0.12),
  ),
  rubber: ringX(0.128, 0.055, -0.2, 0.2),
};
/** Chape haute : origine à l'œil supérieur, appui sur la joue de caisse côté intérieur. */
export const damperBracket = merge(
  box(0.06, 0.5, 0.42, [-0.25, 0.06, 0], 0.02),
  box(0.06, 0.5, 0.42, [0.25, 0.06, 0], 0.02),
  box(0.82, 0.07, 0.46, [-0.13, 0.3, 0], 0.02),
  box(0.07, 0.72, 0.62, [-0.51, 0.1, 0], 0.02),
  hexBolt([-0.49, -0.14, 0.2], [-0.4, -0.14, 0.2], 0.08),
  hexBolt([-0.49, -0.14, -0.2], [-0.4, -0.14, -0.2], 0.08),
);

/* ---------- Moyeu et frein : X mesuré depuis le plan médian de la roue ---------- */

export const spindle = merge(
  latheX([[ARM_PLATE, 0], [ARM_PLATE, 0.4], [-0.63, 0.4], [-0.61, 0.3], [-0.46, 0.27], [-0.4, 0.2], [0.12, 0.2], [0.14, 0.12], [0.34, 0.12], [0.34, 0]]),
);
export const spindleBolts = merge(
  hexBolt([0.17, 0, 0], [0.29, 0, 0], 0.2),
  ringX(0.215, 0.12, 0.13, 0.17),
  ...ringOf(4, 0.335, (y, z) => hexBolt([-0.64, y, z], [-0.57, y, z], 0.055)),
);

export const bearing = {
  outer: ringX(0.343, 0.302, -0.38, 0.13),
  inner: ringX(0.24, 0.202, -0.38, 0.13),
  balls: merge(
    ...ringOf(16, 0.271, (y, z) => ball(0.042, [-0.25, y, z], 12)),
    ...ringOf(16, 0.271, (y, z) => ball(0.042, [0, y, z], 12)),
  ),
};

export const hub = latheX([
  [-0.42, 0.345], [-0.42, 0.44], [0.08, 0.46], [0.16, 0.6], [0.18, 0.62], [0.26, 0.62], [0.28, 0.6], [0.28, 0.24],
  [0.17, 0.24], [0.17, 0.345],
]);

export const encoder = merge(
  ringX(0.48, 0.36, -0.5, -0.42, 56),
  ...ringOf(40, 1, (_y, _z, a) => block(0.07, 0.12, 0.045, [-0.46, 0.525, 0]).rotateX(a)),
);

/** Le capteur est placé au rayon de la couronne, en haut et vers l'arrière. */
const SENSOR: P2 = [0.4, -0.35];
export const sensor = {
  body: merge(
    rod([-1.02, ...SENSOR], [-0.52, ...SENSOR], 0.065),
    box(0.16, 0.2, 0.2, [-1.02, ...SENSOR], 0.04),
    box(0.04, 0.16, 0.36, [-0.65, SENSOR[0] + 0.05, SENSOR[1] - 0.1], 0.015),
  ),
  /** Suit le bras jusqu'à l'axe des silentblocs, où il rejoint la caisse sans décalage. */
  armCable: pipe([
    [W.x - 1.08, ...SENSOR], [5.78, 0.6, 0.1], [5.42, 0.62, 0.9], [5.0, 0.8, 1.9], [4.62, 0.95, 2.7], [4.15, 0.75, 3.5], [3.95, P.y, P.z],
  ], 0.035, 90, 10),
  bodyCable: pipe([[3.95, P.y, P.z], [3.82, 0.25, 4.7], [3.5, 0.35, 5.3], [3.35, 0.75, 5.5]], 0.035, 40, 10),
};

export const backing = merge(
  latheX([
    [-0.62, 0.31], [-0.62, 1.12], [-0.55, 1.3], [-0.45, 1.33], [-0.45, 1.29], [-0.52, 1.265], [-0.58, 1.1], [-0.58, 0.31],
  ], 72),
  // Point fixe inférieur des mâchoires, puis support du cylindre.
  box(0.5, 0.2, 0.58, [-0.35, -0.9, 0], 0.03),
  box(0.3, 0.18, 0.3, [-0.45, 0.84, 0], 0.03),
);

export const drum = latheX([
  [-0.47, 1.12], [-0.47, 1.25], [-0.3, 1.25], [-0.28, 1.22], [-0.12, 1.22], [-0.1, 1.25], [-0.04, 1.25], [-0.02, 1.22],
  [0.2, 1.22], [0.3, 1.13], [0.34, 0.95], [0.35, 0.66], [0.35, 0.26], [0.28, 0.26], [0.28, 0.66], [0.26, 0.9],
  [0.2, 1.05], [0.13, 1.12],
], 80);

/** Une mâchoire de chaque côté de l'essieu : le même secteur, tourné vers l'avant ou l'arrière. */
const SHOE_X = -0.17;
const facing = (g: BufferGeometry, dir: 1 | -1) => g.translate(SHOE_X, 0, 0).rotateX((dir * Math.PI) / 2);
const makeShoe = (dir: 1 | -1) => ({
  steel: merge(
    facing(plateYZ(sector(0.74, 0.99, 1.12), [], 0.05, 0.008), dir),
    facing(plateYZ(sector(0.98, 1.012, 1.02, 28), [], 0.46, 0.004), dir),
  ),
  lining: facing(plateYZ(sector(1.012, 1.065, 0.95, 28), [], 0.44, 0.006), dir),
});
export const shoes = { front: makeShoe(1), rear: makeShoe(-1) };
/** Articulation basse de chaque mâchoire, en [y, |z|]. */
export const SHOE_PIVOT: P2 = [-0.8, 0.35];
/** Ouverture qui amène la garniture au contact du tambour. */
export const SHOE_OPEN = 0.064;

export const cylinder = merge(
  ringZ(0.12, 0.085, 0.5, [SHOE_X, 0.83, 0]),
  ringZ(0.14, 0.12, 0.08, [SHOE_X, 0.83, 0]),
  box(0.18, 0.15, 0.2, [SHOE_X - 0.14, 0.83, 0], 0.03),
);
const piston = (dir: 1 | -1) => rod([SHOE_X, 0.83, dir * 0.06], [SHOE_X, 0.83, dir * 0.335], 0.08);
export const pistons = { front: piston(1), rear: piston(-1) };
export const boots = merge(...[1, -1].map((dir) => ringZ(0.112, 0.08, 0.05, [SHOE_X, 0.83, dir * 0.265])));

export const RETURN = {
  x: -0.27,
  top: { y: 0.655, length: 0.86 },
  low: { y: -0.7, length: 0.62 },
};
export const makeReturn = () => new CoilGeometry(0.04, 0.013, 15, 240, 6);

export const adjuster = {
  strut: merge(
    rod([SHOE_X, 0.555, -0.46], [SHOE_X, 0.555, -0.02], 0.04),
    rod([SHOE_X, 0.555, -0.05], [SHOE_X, 0.555, 0.3], 0.024),
    box(0.1, 0.09, 0.16, [SHOE_X, 0.555, 0.4], 0.015),
  ),
  lever: merge(
    box(0.02, 0.07, 0.36, [SHOE_X + 0.075, 0.625, 0.22], 0.008),
    rod([SHOE_X + 0.05, 0.63, 0.38], [SHOE_X + 0.11, 0.63, 0.38], 0.035),
  ),
  /** Molette crantée, dans son propre repère, axe Z. */
  wheel: merge(
    ringZ(0.066, 0.02, 0.05, [0, 0, 0]),
    ...Array.from({ length: 14 }, (_, i) => block(0.024, 0.02, 0.05, [0, 0.07, 0]).rotateZ((i / 14) * Math.PI * 2)),
  ),
  wheelAt: [SHOE_X, 0.555, 0.06] as P3,
};

/* ---------- Frein de stationnement ---------- */

/** Levier porté par la mâchoire arrière, puis câble jusqu'au flasque. */
export const PARK_PIVOT: P3 = [-0.235, 0.6, -0.6];
export const parkLever = merge(
  plateYZ([[-0.07, 0.08], [0.07, 0.08], [0.06, -0.5], [0.02, -1.08], [-0.08, -1.08], [-0.07, -0.5]], [], 0.035, 0.006),
  rod([-0.03, 0, 0], [0.09, 0, 0], 0.05),
  box(0.05, 0.09, 0.09, [0, -1.02, 0], 0.01),
);
export const parkInner = rod([-0.235, -0.45, -0.6], [-0.3, -0.62, 0.34], 0.02, 0.02, 10);
export const parkFerrule = rod([-0.52, -0.66, 0.36], [-0.7, -0.64, 0.42], 0.07, 0.05);

const SHEATH = 0.048;
export const parkArmCable = pipe([
  [W.x - 0.28, -0.63, 0.3], [W.x - 0.55, -0.66, 0.38], [6.1, -0.62, 0.6], [5.5, -0.58, 1.2], [5.0, -0.36, 2.0], [4.45, -0.18, 2.8], [3.95, 0.12, 3.6], [3.7, P.y, P.z],
], SHEATH, 110, 10);
export const parkBodyCable = pipe([
  [3.7, P.y, P.z], [3.45, 0.42, 4.7], [2.8, 0.05, 5.5], [1.8, -0.25, 6.3], [0.95, -0.2, 7], [0.55, -0.08, 7.5],
], SHEATH, 80, 10);
export const parkStop = rod([0.66, -0.11, 7.24], [0.53, -0.07, 7.62], 0.09);
/** Câbles nus, entre l'arrêt de gaine et le palonnier. */
export const parkPull = merge(
  rod([0.63, -0.1, 7.32], [0.27, 0, 8.4], 0.022, 0.022, 10),
  rod([-0.63, -0.1, 7.32], [-0.27, 0, 8.4], 0.022, 0.022, 10),
);
/** Palonnier et tige de traction, entre les câbles et le levier. */
export const equaliser = merge(
  box(0.72, 0.09, 0.12, [0, 0, 8.42], 0.03),
  rod([0, 0, 8.42], [0, 0.1, 10.6], 0.035),
);
export const HANDLE: P3 = [0, 0.98, 10.6];
export const handle = merge(
  rod([0, 0, 0], [0, 0.34, 1.5], 0.07, 0.075),
  rod([-0.16, 0, 0], [0.16, 0, 0], 0.09),
  box(0.07, 1, 0.14, [0, -0.44, 0], 0.02),
);
export const handleGrip = merge(rod([0, 0.3, 1.35], [0, 0.52, 2.35], 0.11, 0.125), ball(0.125, [0, 0.52, 2.35]));

/* ---------- Bosse de démonstration ---------- */

export const hump = plateYZ([[-HUMP.half, -0.02], ...humpProfile(), [HUMP.half, -0.02]], [], 2.6, 0.004);
