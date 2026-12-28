import { Matrix4, TorusGeometry, Vector3 } from "three";
import { PT } from "@/lib/kinematics";
import {
  COLUMN_LENGTH,
  PINION_NORMAL,
  PINION_RADIUS,
  PINION_TEETH,
  RACK_PITCH,
  SHAFT_LENGTH,
  SPT,
} from "@/lib/steering";
import { ball, box, hexBolt, latheX, latheY, merge, type P2, plateXZ, ringX, ringY, rod } from "./builders";

/**
 * Géométries originales de la direction, dessinées pour l'enseignement.
 * Les arbres sont décrits le long de Y, +Y allant vers le conducteur.
 */

const R = PT.rackEnd;
const MODULE = 0.021;

/* ---------- Pignon et crémaillère ---------- */

/** Pignon à denture simplifiée ; une dent pointe vers la barre au repos. */
const pinionOutline = (() => {
  const step = (Math.PI * 2) / PINION_TEETH;
  const tip = PINION_RADIUS + MODULE * 0.9;
  const root = PINION_RADIUS - MODULE * 1.15;
  const pts: P2[] = [];
  for (let i = 0; i < PINION_TEETH; i++) {
    const a = -Math.PI / 2 + i * step;
    for (const [r, k] of [[root, -0.34], [PINION_RADIUS, -0.23], [tip, -0.11], [tip, 0.11], [PINION_RADIUS, 0.23], [root, 0.34]]) {
      pts.push([r * Math.cos(a + k * step), r * Math.sin(a + k * step)]);
    }
  }
  return pts;
})();

/** Origine au centre du pignon. */
export const pinion = merge(
  plateXZ(pinionOutline, [], 0.34, 0.004),
  // S'arrête sous le pignon : une face interne se verrait dans la coupe.
  rod([0, -0.215, 0], [0, -0.171, 0], 0.05),
  rod([0, 0.16, 0], [0, 1.02, 0], 0.05, 0.05),
  rod([0, 0.74, 0], [0, 1.02, 0], 0.066),
);

/** Dents de la barre, tournées vers le pignon ; un creux lui fait face au repos. */
const toothedBar = (() => {
  const pitch = (Math.PI * 2 * PINION_RADIUS) / PINION_TEETH;
  const n = 13;
  const tip = RACK_PITCH + MODULE * 0.9;
  const root = RACK_PITCH - MODULE * 1.15;
  const top: P2[] = [];
  for (let i = -n; i < n; i++) {
    const x = (i + 0.5) * pitch;
    top.push([x - pitch * 0.34, root], [x - pitch * 0.11, tip], [x + pitch * 0.11, tip], [x + pitch * 0.34, root]);
  }
  const half = n * pitch;
  const outline: P2[] = [[-half, -0.05], [-half, root], ...top, [half, root], [half, -0.05]];
  // plateXZ étend en [x, z] ; la base place Z sur la normale à la denture.
  return { half, geo: plateXZ(outline, [], 0.13, 0.002) };
})();

const toRack = new Matrix4().makeBasis(
  new Vector3(1, 0, 0),
  PINION_NORMAL.clone().cross(new Vector3(1, 0, 0)),
  PINION_NORMAL,
);
const BAR = 0.1;
const TEETH: P2 = [SPT.pinion.x - toothedBar.half, SPT.pinion.x + toothedBar.half];
/** Logement de l'articulation interne : une cuvette qui enferme la bille de la biellette. */
const socket = latheX([
  [-0.34, 0], [-0.34, 0.15], [-0.28, 0.185], [0.08, 0.185], [0.11, 0.165], [0.11, 0.125], [0.07, 0.137], [0, 0.153],
  [-0.07, 0.137], [-0.12, 0.097], [-0.15, 0.03], [-0.15, 0],
], 40);

/** Barre complète, origine au centre du véhicule sur l'axe de crémaillère. */
export const rackBar = merge(
  rod([-R.x + 0.3, 0, 0], [TEETH[0], 0, 0], BAR),
  rod([TEETH[1], 0, 0], [R.x - 0.3, 0, 0], BAR),
  toothedBar.geo.clone().translate(SPT.pinion.x, 0, 0).applyMatrix4(toRack),
  // Dos de la barre, sous la denture.
  rod([TEETH[0] - 0.02, 0, -0.035], [TEETH[1] + 0.02, 0, -0.035], 0.063).applyMatrix4(toRack),
  socket.clone().translate(R.x, 0, 0),
  socket.clone().rotateY(Math.PI).translate(-R.x, 0, 0),
);

/* ---------- Carter ---------- */

const RACK_AT = -(RACK_PITCH + PINION_RADIUS);
const BORE = 0.125;
const notch: P2[] = Array.from({ length: 21 }, (_, i) => {
  const a = Math.PI - (i / 20) * Math.PI;
  return [0.115 * Math.cos(a), 0.115 * Math.sin(a)];
});
const square: P2[] = [[-0.34, RACK_AT - 0.25], [0.34, RACK_AT - 0.25], [0.34, 0.13], [0.2, 0.24], [-0.2, 0.24], [-0.34, 0.13]];

/** Boîtier de pignon, évidé pour la coupe. Origine au centre du pignon, Y dans son axe. */
export const pinionCase = merge(
  box(0.68, 0.44, 0.125, [0, 0, RACK_AT - 0.1875], 0.02),
  plateXZ([[-0.34, RACK_AT + BORE], [-0.115, RACK_AT + BORE], ...notch, [0.115, RACK_AT + BORE], [0.34, RACK_AT + BORE], [0.34, 0.13], [0.2, 0.24], [-0.2, 0.24], [-0.34, 0.13]], [], 0.44, 0.006),
  plateXZ(square, [notch.concat(notch.map(([x, z]): P2 => [-x, -z]))], 0.1, 0.01).translate(0, 0.19, 0),
  plateXZ(square, [], 0.1, 0.01).translate(0, -0.27, 0),
  ringY(0.19, 0.115, 0.22, 0.62),
  ringY(0.17, 0.052, 0.6, 0.68),
);

/** Tube et pattes de fixation, origine au centre du véhicule sur l'axe de crémaillère. */
export const housing = merge(
  ringX(0.2, BORE, -1.75, SPT.pinion.x - 0.3),
  ringX(0.2, BORE, SPT.pinion.x + 0.3, 1.75),
  ringX(0.215, 0.101, -1.8, -1.56),
  ringX(0.215, 0.101, 1.64, 1.8),
  ...[-1.2, 0.3].flatMap((x) => [
    box(0.4, 0.16, 0.44, [x, -0.25, 0], 0.05),
    ringX(0.235, 0.19, x - 0.16, x + 0.16),
    hexBolt([x, -0.24, 0.27], [x, -0.14, 0.27], 0.07),
  ]),
);

/* ---------- Soufflets ---------- */

export const GAITER_START = 1.68;
/** Distance entre la bille et le collier serré sur la biellette. */
export const GAITER_GRIP = 0.56;
const FOLDS = 9;
const fold = (i: number) => 0.1 + (i * 0.76) / FOLDS;
/** Profil de longueur 1 le long de X. */
export const gaiter = latheX([
  [0, 0.225], [0.06, 0.225], [0.07, 0.23],
  // Les plis gardent leur diamètre jusqu'au bout : la cuvette y coulisse sur toute la course.
  ...Array.from({ length: FOLDS }, (_, i): P2[] => [[fold(i), 0.23], [fold(i + 0.5), 0.3]]).flat(),
  [0.87, 0.22], [0.94, 0.1], [1, 0.1], [1, 0.078], [0.935, 0.078], [0.865, 0.2],
  ...Array.from({ length: FOLDS }, (_, i): P2[] => [[fold(FOLDS - i - 0.5), 0.278], [fold(FOLDS - i - 1), 0.208]]).flat(),
  [0, 0.205],
], 40, 0.3);
export const gaiterClamp = ringX(0.238, 0.224, 0.02, 0.075);

/* ---------- Colonne : origine au centre du volant ---------- */

const RIM = 1.75;
const spoke = (a: number) => box(0.34, 0.1, RIM - 0.45, [0, -0.1, (RIM + 0.45) / 2], 0.04).rotateY(a);

export const steeringWheel = {
  rim: new TorusGeometry(RIM, 0.155, 18, 80).rotateX(Math.PI / 2),
  /** Repère à midi, pour lire l'angle du volant. */
  mark: box(0.2, 0.33, 0.33, [0, 0, RIM], 0.06),
  spokes: merge(spoke(Math.PI / 2), spoke(-Math.PI / 2), spoke(Math.PI)),
  hub: latheY([[0, -0.3], [0.45, -0.3], [0.58, -0.16], [0.56, 0.02], [0.4, 0.1], [0, 0.12]]),
};

export const columnShaft = rod([0, -COLUMN_LENGTH + 0.36, 0], [0, -0.2, 0], 0.095);

/** Partie fixe : tube, commodos et platine de fixation. */
export const columnTube = merge(
  ringY(0.21, 0.13, -COLUMN_LENGTH + 0.95, -0.75),
  ringY(0.25, 0.11, -COLUMN_LENGTH + 0.88, -COLUMN_LENGTH + 1.0),
  box(1.3, 0.09, 0.7, [0, -2.35, 0.32], 0.03),
  box(0.08, 0.9, 0.5, [-0.34, -2.1, 0.12], 0.02),
  box(0.08, 0.9, 0.5, [0.34, -2.1, 0.12], 0.02),
  hexBolt([-0.52, -2.31, 0.5], [-0.52, -2.2, 0.5], 0.09),
  hexBolt([0.52, -2.31, 0.5], [0.52, -2.2, 0.5], 0.09),
);
export const columnShroud = merge(
  box(0.86, 0.85, 0.72, [0, -0.86, 0], 0.16),
  rod([0.35, -0.68, 0.05], [1.5, -0.5, 0.1], 0.05, 0.075),
  rod([-0.35, -0.68, 0.05], [-1.5, -0.5, 0.1], 0.05, 0.075),
);

/** Arbre intermédiaire, origine au cardan supérieur, vers le bas. */
export const midShaft = merge(
  rod([0, -0.42, 0], [0, -SHAFT_LENGTH * 0.58, 0], 0.13),
  rod([0, -SHAFT_LENGTH * 0.52, 0], [0, -SHAFT_LENGTH + 0.42, 0], 0.085),
  ringY(0.155, 0.08, -SHAFT_LENGTH * 0.6, -SHAFT_LENGTH * 0.56),
);

/* ---------- Cardans : origine au centre du croisillon ---------- */

/** Fourche tournée vers +Y ou -Y ; ses paliers sont sur X. */
const makeFork = (dir: 1 | -1) => {
  const y = (n: number) => dir * n;
  const cheek = (s: number) =>
    merge(
      box(0.065, 0.42, 0.22, [s * 0.205, y(0.1), 0], 0.025),
      rod([s * 0.165, 0, 0], [s * 0.255, 0, 0], 0.095),
    );
  return merge(
    cheek(1),
    cheek(-1),
    box(0.47, 0.1, 0.24, [0, y(0.31), 0], 0.03),
    rod([0, y(0.3), 0], [0, y(0.56), 0], 0.15),
    hexBolt([-0.2, y(0.45), 0.1], [0.2, y(0.45), 0.1], 0.045),
  );
};
export const forkUp = makeFork(1);
export const forkDown = makeFork(-1);
/** Croisillon : tourillons sur X et Y. */
export const cross = merge(
  rod([-0.2, 0, 0], [0.2, 0, 0], 0.058),
  rod([0, -0.2, 0], [0, 0.2, 0], 0.058),
  ball(0.092, [0, 0, 0]),
);

/* ---------- Assistance électrique de colonne ---------- */

const EPS_Y = -3.35;
export const assist = {
  case: merge(
    latheY([[0.12, EPS_Y - 0.26], [0.42, EPS_Y - 0.26], [0.5, EPS_Y - 0.2], [0.5, EPS_Y + 0.18], [0.4, EPS_Y + 0.26], [0.26, EPS_Y + 0.3], [0.24, EPS_Y + 0.62], [0.12, EPS_Y + 0.62]]),
    rod([-0.52, EPS_Y, 0.44], [0.6, EPS_Y, 0.44], 0.2),
    box(0.5, 0.36, 0.5, [0, EPS_Y, 0.25], 0.05),
  ),
  motor: merge(
    rod([0.58, EPS_Y, 0.44], [0.68, EPS_Y, 0.44], 0.4),
    rod([0.66, EPS_Y, 0.44], [1.56, EPS_Y, 0.44], 0.35),
    rod([1.54, EPS_Y, 0.44], [1.62, EPS_Y, 0.44], 0.35, 0.25),
  ),
  unit: merge(
    box(0.8, 0.62, 0.2, [-0.72, EPS_Y + 0.12, 0.66], 0.05),
    box(0.2, 0.14, 0.12, [-0.9, EPS_Y - 0.24, 0.66], 0.03),
  ),
};
