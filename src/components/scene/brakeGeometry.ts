import type { BufferGeometry } from "three";
import { ARM_LINE, BPT, HOSE, ROD_LENGTH } from "@/lib/brakes";
import { REAR_Z } from "@/lib/rear";
import {
  ball,
  block,
  box,
  hexBolt,
  latheX,
  latheZ,
  merge,
  type P2,
  type P3,
  pipe,
  plateYZ,
  ringX,
  ringY,
  ringZ,
  rod,
  route,
} from "./builders";

/**
 * Géométries originales du freinage, dessinées pour l'enseignement.
 * Les disques, plaquettes, corps d'étrier, tambours, mâchoires et capteurs restent dans
 * `geometry.ts` et `rearGeometry.ts` : ils ne sont pas redessinés ici.
 */

const ringOf = (n: number, make: (a: number) => BufferGeometry) =>
  Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2));

/* ---------- Pédale : origine à son axe ---------- */

const C: P3 = [0, BPT.clevis.y - BPT.pedalPivot.y, BPT.clevis.z - BPT.pedalPivot.z];
export const pedal = {
  arm: merge(
    plateYZ(
      [[-0.14, 0.16], [0.14, 0.16], [0.1, -1.2], [-0.08, -2.6], [-0.62, -4.45], [-0.86, -4.4], [-0.4, -2.6], [-0.36, -1.2]],
      [],
      0.13,
      0.02,
    ),
    rod([-0.3, 0, 0], [0.3, 0, 0], 0.13),
    rod([-0.17, C[1], C[2]], [0.17, C[1], C[2]], 0.06),
  ),
  pad: merge(
    box(0.95, 0.62, 0.12, [0, 0, 0], 0.05),
    ...[-0.3, -0.1, 0.1, 0.3].map((x) => box(0.07, 0.5, 0.05, [x, 0, -0.07], 0.02)),
  )
    .rotateX(0.5)
    .translate(0, -4.52, -0.86),
};
/** Support fixe, du tablier à l'axe de la pédale. Coordonnées du véhicule. */
export const pedalBox = merge(
  ...[-0.4, 0.4].map((x) =>
    plateYZ([[-4.95, 5.7], [-4.45, 5.8], [-3.05, 5.3], [-3.2, 3.6], [-3.35, 3.6], [-3.5, 4.9], [-4.95, 5.25]], [], 0.06, 0.01).translate(
      BPT.pedalPivot.x + x,
      0,
      0,
    ),
  ),
  rod([BPT.pedalPivot.x - 0.48, 5.5, -4.7], [BPT.pedalPivot.x + 0.48, 5.5, -4.7], 0.06),
);

/* ---------- Tige de poussée ---------- */

/** Origine à l'entrée du servo-frein, vers la pédale. */
export const pushRod = merge(
  rod([0, 0, 0], [0, 0, -ROD_LENGTH + 0.2], 0.06),
  ball(0.085, [0, 0, 0]),
  box(0.05, 0.2, 0.34, [-0.11, 0, -ROD_LENGTH + 0.08], 0.02),
  box(0.05, 0.2, 0.34, [0.11, 0, -ROD_LENGTH + 0.08], 0.02),
  box(0.26, 0.16, 0.07, [0, 0, -ROD_LENGTH + 0.24], 0.02),
);

/* ---------- Servo-frein : origine sur sa face arrière, Z vers l'avant ---------- */

export const SERVO = { front: 1.3, seam: 0.64, plate: 0.3, springFrom: 1.2 };

export const servoShell = {
  shell: merge(
    latheZ([
      [0.3, 0], [0.84, 0.05], [1, 0.18], [1.04, 0.56], [1.1, 0.59], [1.1, 0.69], [1.04, 0.72], [1, 1.02], [0.8, 1.22], [0.3, 1.3],
      [0.3, 1.24], [0.77, 1.16], [0.94, 0.99], [0.98, 0.7], [0.98, 0.56], [0.94, 0.22], [0.8, 0.11], [0.3, 0.06],
    ], 64),
    ringZ(0.3, 0.24, 0.62, [0, 0, -0.27]),
  ),
  studs: merge(
    ...([[0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]] as P2[]).map(([x, y]) => hexBolt([x, y, -0.32], [x, y, 0.08], 0.06)),
  ),
};
/** Corps de valve, solidaire du plateau : il coulisse dans le manchon arrière. */
export const valveBody = merge(
  latheZ([[0.09, -0.56], [0.22, -0.56], [0.22, 0.28], [0.34, 0.3], [0.34, 0.36], [0.09, 0.36]], 36),
);
export const membrane = {
  plate: latheZ([[0.2, 0.3], [0.8, 0.3], [0.82, 0.33], [0.8, 0.36], [0.2, 0.36]], 56),
  /** Bord souple de longueur 1, étiré entre le sertissage et le plateau. */
  roll: latheZ([[0.985, 0], [0.955, 0], [0.79, -1], [0.83, -1]], 56),
};
/** Volumes d'air, de longueur 1 le long de Z. Dessinés seulement dans la coupe. */
export const chamber = latheZ([[0.35, 0], [0.93, 0], [0.93, 1], [0.35, 1]], 56);
export const outputRod = rod([0, 0, 0.34], [0, 0, 1.56], 0.065);

/* ---------- Maître-cylindre : même origine que le servo-frein ---------- */

const PORT = [1.95, 2.55];
export const MASTER = { primary: 1.56, secondary: 2.16, length: 0.2, end: 2.74, ports: PORT };
export const master = {
  body: merge(
    latheZ([
      [0.18, 1.3], [0.46, 1.3], [0.46, 1.4], [0.29, 1.42], [0.28, 2.76], [0.24, 2.84], [0, 2.84], [0, 2.74], [0.18, 2.74],
    ], 40),
    ...PORT.map((z) => ringY(0.13, 0.07, 0.26, 0.42, 20).translate(0, 0, z)),
    ...PORT.map((z) => rod([0.24, -0.08, z], [0.4, -0.08, z], 0.09, 0.09, 16)),
    hexBolt([-0.38, 0, 1.38], [-0.38, 0, 1.52], 0.08),
    hexBolt([0.38, 0, 1.38], [0.38, 0, 1.52], 0.08),
  ),
  piston: merge(
    latheZ([[0, 0], [0.172, 0], [0.172, 0.06], [0.14, 0.07], [0.14, 0.13], [0.172, 0.14], [0.172, 0.2], [0, 0.2]], 32),
  ),
  /** Volume de liquide de longueur 1, dessiné seulement dans la coupe. */
  fluid: latheZ([[0, 0], [0.176, 0], [0.176, 1], [0, 1]], 32),
};
export const reservoir = {
  tank: merge(
    box(0.8, 0.52, 1.3, [0, 0.74, 2.2], 0.12),
    ...PORT.map((z) => rod([0, 0.34, z], [0, 0.52, z], 0.11, 0.12, 20)),
  ),
  cap: merge(
    rod([0, 0.98, 1.9], [0, 1.16, 1.9], 0.24, 0.22, 28),
    ...ringOf(12, (a) => box(0.05, 0.14, 0.05, [0.235 * Math.cos(a), 1.07, 1.9 + 0.235 * Math.sin(a)], 0.01)),
  ),
  liquid: box(0.72, 0.28, 1.22, [0, 0.65, 2.2], 0.08),
};

/* ---------- Dépression ---------- */

/** Position du clapet sur la face avant du servo-frein, puis sur la pompe. Coordonnées du véhicule. */
const VALVE: P3 = [BPT.servo.x - 0.52, BPT.servo.y + 0.5, BPT.servo.z + 1.2];
const PUMP: P3 = [BPT.pump.x, BPT.pump.y, BPT.pump.z];
export const checkValve = merge(
  ringZ(0.15, 0.06, 0.14, [VALVE[0], VALVE[1], VALVE[2] + 0.02]),
  rod([VALVE[0], VALVE[1], VALVE[2] + 0.04], [VALVE[0], VALVE[1], VALVE[2] + 0.3], 0.1, 0.1),
  rod([VALVE[0], VALVE[1], VALVE[2] + 0.3], [VALVE[0], VALVE[1], VALVE[2] + 0.38], 0.14, 0.14),
  rod([VALVE[0], VALVE[1], VALVE[2] + 0.38], [VALVE[0], VALVE[1], VALVE[2] + 0.56], 0.075, 0.065),
);
export const vacuumHose = pipe(
  [
    [VALVE[0], VALVE[1], VALVE[2] + 0.46], [VALVE[0] - 0.05, VALVE[1] + 0.02, VALVE[2] + 0.9], [VALVE[0] - 0.5, VALVE[1] + 0.25, VALVE[2] + 1.35],
    [PUMP[0] + 0.45, PUMP[1] + 0.95, PUMP[2] - 0.45], [PUMP[0], PUMP[1] + 0.9, PUMP[2] - 0.05], [PUMP[0], PUMP[1] + 0.55, PUMP[2]],
  ],
  0.095,
  110,
  12,
);
export const pump = {
  body: merge(
    latheX([[-0.35, 0], [-0.35, 0.42], [-0.28, 0.48], [0.14, 0.48], [0.16, 0.6], [0.26, 0.6], [0.26, 0]], 48),
    rod([0, 0.4, 0], [0, 0.62, 0], 0.11, 0.1),
    ...ringOf(3, (a) => ringX(0.13, 0.05, 0.14, 0.27, 20).translate(0, 0.62 * Math.cos(a), 0.62 * Math.sin(a))),
    // Sa bride s'appuie sur le bout de culasse, côté droit du véhicule.
  ).rotateY(Math.PI).translate(...PUMP),
  drive: merge(rod([0.26, 0, 0], [0.5, 0, 0], 0.12), box(0.16, 0.09, 0.4, [0.54, 0, 0], 0.02)).rotateY(Math.PI).translate(...PUMP),
  cover: merge(ringX(0.36, 0.3, -0.38, -0.34), ...ringOf(5, (a) => hexBolt([-0.4, 0.4 * Math.cos(a), 0.4 * Math.sin(a)], [-0.33, 0.4 * Math.cos(a), 0.4 * Math.sin(a)], 0.04))).rotateY(Math.PI).translate(...PUMP),
};

/* ---------- Bloc ABS : origine au centre du bloc ---------- */

const A = BPT.abs;
/** Abscisse de chaque voie, dans l'ordre avant gauche, avant droite, arrière gauche, arrière droite. */
export const LANES = [0.27, 0.09, -0.09, -0.27];
const TOP = 0.36;
export const absBlock = merge(
  box(0.86, 0.72, 0.6, [0, 0, 0], 0.03),
  ...LANES.map((x) => rod([x, TOP - 0.02, 0.12], [x, TOP + 0.09, 0.12], 0.06, 0.05, 14)),
  ...[0.18, -0.18].map((x) => rod([x, TOP - 0.02, -0.14], [x, TOP + 0.09, -0.14], 0.07, 0.06, 14)),
  // Patte vers le longeron.
  box(0.62, 0.08, 0.5, [0.66, -0.4, 0], 0.02),
  box(0.08, 0.3, 0.5, [0.93, -0.28, 0], 0.02),
  hexBolt([0.7, -0.36, 0.14], [0.7, -0.28, 0.14], 0.06),
);
export const absUnit = merge(
  box(0.92, 0.78, 0.36, [0, 0, 0.5], 0.05),
  box(0.3, 0.2, 0.16, [-0.24, -0.46, 0.5], 0.03),
  ...[-0.3, -0.1, 0.1, 0.3].map((x) => box(0.05, 0.5, 0.05, [x, 0.02, 0.69], 0.01)),
);
/** Une électrovanne : corps serti dans le bloc, bobine côté calculateur. Origine sur la face du bloc. */
export const valve = {
  coil: merge(ringZ(0.078, 0.035, 0.16, [0, 0, 0.16])),
  stem: merge(rod([0, 0, 0], [0, 0, 0.28], 0.034, 0.034, 14), ringZ(0.07, 0.03, 0.05, [0, 0, 0.03])),
};
export const VALVE_ROWS = { inlet: 0.17, outlet: -0.15, z: 0.3 };
export const absMotor = {
  can: merge(latheZ([[0, -1.05], [0.26, -1.05], [0.31, -0.99], [0.31, -0.34], [0.36, -0.33], [0.36, -0.29], [0, -0.29]], 40)),
  shaft: merge(rod([0, 0, -0.32], [0, 0, 0.16], 0.05), rod([0.03, 0, -0.06], [0.03, 0, 0.1], 0.1)),
};
export const returnPump = {
  bodies: merge(...[1, -1].map((s) => merge(rod([s * 0.17, 0, 0.02], [s * 0.4, 0, 0.02], 0.095), rod([s * 0.38, 0, 0.02], [s * 0.45, 0, 0.02], 0.12, 0.12, 6)))),
  piston: rod([0.13, 0, 0.02], [0.24, 0, 0.02], 0.055),
};

/* ---------- Canalisations rigides, en coordonnées du véhicule ---------- */

const R = 0.045;
const S = BPT.servo;
const outlet = (z: number): P3 => [S.x + 0.38, S.y - 0.08, S.z + z];
const lane = (i: number, y = A.y + TOP + 0.05): P3 => [A.x + LANES[i], y, A.z + 0.12];
const inletPort = (x: number, y = A.y + TOP + 0.05): P3 => [A.x + x, y, A.z - 0.14];
const FH = HOSE.front.from;
const RH = HOSE.rear.from;

/** Dernier tronçon avant : traverse la joue de passage de roue jusqu'au support de flexible. */
const frontEnd = (s: 1 | -1, y: number, zIn: number): P3[] => [
  [s * 4.15, y, zIn], [s * 4.15, 2.72, zIn], [s * 4.15, 2.72, FH.z], [s * FH.x, 2.72, FH.z], [s * FH.x, FH.y + 0.08, FH.z],
];
/** Sous le plancher, le tube passe sous les traverses puis remonte devant l'essieu. */
const underfloor = (x: number, s: 1 | -1): P3[] => [
  [s * x, -0.76, -10.8], [s * x, -1.05, -11.1], [s * x, -1.05, -11.9], [s * x, -0.76, -12.2],
  [s * x, -0.76, -16.3], [s * x, -1.05, -16.6], [s * x, -1.05, -17.5], [s * x, -0.7, -17.9], [s * RH.x, RH.y, REAR_Z + RH.z],
];
const BAY = -3.05;

export const lines = {
  /** Du maître-cylindre au bloc ABS, un tube par circuit. */
  feed1: route([outlet(MASTER.ports[0]), [3.3, S.y - 0.08, S.z + MASTER.ports[0]], [3.3, 3.75, S.z + MASTER.ports[0]], [3.3, 3.75, A.z - 0.14], inletPort(0.18, 3.75), inletPort(0.18)], R),
  feed2: route([outlet(MASTER.ports[1]), [3.05, S.y - 0.08, S.z + MASTER.ports[1]], [3.05, 3.58, S.z + MASTER.ports[1]], [3.05, 3.58, A.z - 0.5], [A.x - 0.18, 3.58, A.z - 0.5], [A.x - 0.18, 3.58, A.z - 0.14], inletPort(-0.18)], R, 0.16),
  fl: route([lane(0), lane(0, 3.45), ...frontEnd(1, 3.45, A.z + 0.12)], R),
  fr: route([
    lane(1), lane(1, 3.34), [3.75, 3.34, A.z + 0.12], [3.75, 3.34, BAY], [3.75, 2.9, BAY], [-4.15, 2.9, BAY], ...frontEnd(-1, 2.9, 0.4),
  ], R),
  rl: route([
    lane(2), lane(2, 3.23), [3.6, 3.23, A.z + 0.12], [3.6, 3.23, BAY + 0.12], [3.3, 2.6, BAY], [3.3, -0.76, BAY], ...underfloor(3.3, 1),
  ], R),
  rr: route([
    lane(3), lane(3, 3.12), [3.45, 3.12, A.z + 0.12], [3.45, 3.12, BAY + 0.24], [3.1, 2.5, BAY], [3.1, -0.76, BAY], [3.1, -0.76, -5.6],
    [-3.3, -0.76, -5.6], ...underfloor(3.3, -1),
  ], R),
};
/** Pattes qui tiennent le raccord entre tube et flexible, côté caisse. */
const tab = (x: number, y: number, z: number, wide: P3) =>
  merge(box(...wide, [x, y, z], 0.02), rod([x, y - 0.1, z], [x, y + 0.12, z], 0.075, 0.075, 6));
export const lineTabs = merge(
  ...[1, -1].map((s) => tab(s * FH.x, FH.y + 0.04, FH.z, [0.36, 0.06, 0.26])),
  ...[1, -1].map((s) => tab(s * RH.x, RH.y, REAR_Z + RH.z, [0.3, 0.06, 0.3])),
);
/** Dans le repère de l'essieu arrière, porté par le bras. */
export const armLine = pipe(ARM_LINE, R, 90, 10);

/* ---------- Sous-pièces des freins avant : repère de l'étrier, Y radial ---------- */

const PIN_Y = 1.16;
const PIN_Z = 0.56;
export const caliperParts = {
  pins: merge(
    ...[1, -1].map((s) =>
      merge(
        hexBolt([-0.84, PIN_Y, s * PIN_Z], [-0.72, PIN_Y, s * PIN_Z], 0.085),
        rod([-0.72, PIN_Y, s * PIN_Z], [-0.2, PIN_Y, s * PIN_Z], 0.045),
      ),
    ),
  ),
  boots: merge(
    ...[1, -1].map((s) =>
      latheX([[-0.7, 0.05], [-0.7, 0.085], [-0.67, 0.07], [-0.64, 0.085], [-0.61, 0.07], [-0.58, 0.085], [-0.55, 0.085], [-0.55, 0.05]], 24).translate(0, PIN_Y, s * PIN_Z),
    ),
  ),
  /** Joint carré dans l'alésage, puis soufflet entre le corps et le piston. */
  seals: merge(
    ringX(0.262, 0.222, -0.62, -0.57),
    latheX([[-0.47, 0.232], [-0.47, 0.285], [-0.445, 0.285], [-0.43, 0.25], [-0.415, 0.27], [-0.4, 0.228], [-0.415, 0.224], [-0.43, 0.236]], 40),
  ).translate(0, 1, 0),
  /** Liquide derrière le piston, de longueur 1 : dessiné seulement dans la coupe. */
  fluid: latheX([[0, 0], [0, 0.232], [1, 0.232], [1, 0]], 32),
  bleeder: merge(rod([-0.68, 1.27, -0.12], [-0.78, 1.42, -0.14], 0.045, 0.04, 6), rod([-0.78, 1.42, -0.14], [-0.82, 1.49, -0.15], 0.028)),
  bleederCap: rod([-0.8, 1.455, -0.146], [-0.86, 1.55, -0.158], 0.05, 0.035, 14),
};
/** Fond du liquide dans l'alésage et arrière du piston au repos. */
export const FLUID = { from: -0.74, to: -0.7 };
/** Raccord du flexible avant, dans le repère de la roue. */
export const banjo = merge(ringX(0.1, 0.03, -0.92, -0.85), hexBolt([-0.98, 0, 0], [-0.9, 0, 0], 0.075)).translate(0, 1, 0);

/** Couronne avant : tourne avec le moyeu, contre le roulement. X depuis le plan médian de la roue. */
export const frontTarget = merge(
  ringX(0.38, 0.226, -0.985, -0.935, 56),
  ...ringOf(36, (a) => block(0.05, 0.07, 0.036, [-0.96, 0.405, 0]).rotateX(a)),
);

/* ---------- Sous-pièces des freins arrière : repère de la roue ---------- */

/** Fixation de maintien : tige, coupelle et petit ressort, à mi-hauteur d'une mâchoire. */
const holdDown = (dir: 1 | -1) =>
  merge(
    rod([-0.65, 0, dir * 0.86], [-0.02, 0, dir * 0.86], 0.02, 0.02, 10),
    rod([-0.66, 0, dir * 0.86], [-0.625, 0, dir * 0.86], 0.06),
    ...[0, 1, 2, 3].map((i) => ringX(0.075, 0.05, -0.135 + i * 0.03, -0.118 + i * 0.03, 20).translate(0, 0, dir * 0.86)),
    ringX(0.095, 0.02, -0.02, 0.005, 24).translate(0, 0, dir * 0.86),
  );
export const holdDowns = merge(holdDown(1), holdDown(-1));
export const rearBleeder = merge(rod([-0.6, 0.98, 0.1], [-0.76, 1.02, 0.1], 0.045, 0.04, 6), rod([-0.76, 1.02, 0.1], [-0.84, 1.04, 0.1], 0.028));
export const rearBleederCap = rod([-0.8, 1.03, 0.1], [-0.92, 1.06, 0.1], 0.05, 0.035, 14);

/* ---------- Levier de frein à main : origine à son axe ---------- */

const TEETH = 13;
const toothed: P2[] = Array.from({ length: TEETH }, (_, i): P2[] => {
  const a = 0.16 + (i / TEETH) * 0.95;
  const b = a + 0.95 / TEETH;
  // Flanc court puis flanc long : le cliquet ne passe que dans un sens.
  return [[0.66 * Math.cos(a), 0.66 * Math.sin(a)], [0.58 * Math.cos(b), 0.58 * Math.sin(b)]];
}).flat();
export const ratchet = {
  /** Fixe sur le tunnel. */
  sector: merge(
    plateYZ([[0.12, -0.12], ...toothed, [-0.1, 0.42], [-0.22, 0.1], [-0.3, -0.32], [0.3, -0.32]], [], 0.05, 0.004).translate(0.13, 0, 0),
    box(0.62, 0.05, 1, [0, -0.205, 0.05], 0.02),
    box(0.06, 0.34, 0.4, [-0.13, -0.05, 0], 0.02),
  ),
  /** Porté par le levier. */
  pawl: merge(
    rod([0.04, 0.17, 0.74], [0.2, 0.17, 0.74], 0.045),
    box(0.06, 0.09, 0.2, [0.13, 0.155, 0.7], 0.015),
  ),
};
