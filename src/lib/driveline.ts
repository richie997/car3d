import { Plane, Quaternion, Vector3 } from "three";
import { PT, type SidePose } from "./kinematics.ts";

/**
 * Chaîne de transmission pédagogique : embrayage à câble, boîte à cinq rapports, différentiel ouvert, demi-arbres.
 * Repère du véhicule (+X gauche, +Y haut, +Z avant). Les nombres de dents sont choisis pour que le modèle
 * engrène correctement : ce ne sont ni des rapports, ni des cotes constructeur.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const X_AXIS = v(1, 0, 0);
type YZ = readonly [number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/* ---------- Rapports ---------- */

/** -1 : marche arrière, 0 : point mort. */
export type Gear = -1 | 0 | 1 | 2 | 3 | 4 | 5;
export type Forward = 1 | 2 | 3 | 4 | 5;
export const GEARS: Gear[] = [-1, 0, 1, 2, 3, 4, 5];
export const FORWARD: Forward[] = [1, 2, 3, 4, 5];
export const GEAR_NAMES: Record<Gear, string> = {
  [-1]: "Marche arrière",
  0: "Point mort",
  1: "1re",
  2: "2e",
  3: "3e",
  4: "4e",
  5: "5e",
};

/** Rayon primitif pour une dent : tous les pignons ont le même module. */
export const PER_TOOTH = 0.02;
/** Dents illustratives : arbre primaire, puis arbre secondaire. */
export const TEETH: Record<Forward, [number, number]> = { 1: [11, 32], 2: [16, 27], 3: [20, 23], 4: [24, 19], 5: [27, 16] };
export const REVERSE = { input: 10, idler: 10, output: 25 };
/** Pignon d'attaque puis couronne. */
export const FINAL = { pinion: 11, crown: 47 };
/** Planétaire puis satellite. */
export const BEVEL = { side: 16, planet: 10 };

/** Tours de couronne pour un tour d'arbre primaire ; négatif en marche arrière. */
export function ratioOf(gear: Gear) {
  if (gear === 0) return 0;
  const final = FINAL.pinion / FINAL.crown;
  if (gear === -1) return (-REVERSE.input / REVERSE.output) * final;
  const [a, b] = TEETH[gear];
  return (a / b) * final;
}

/* ---------- Implantation des axes, en [y, z] ---------- */

/** Point situé à `ra` de `a` et à `rb` de `b`, du côté haut. */
function meet(a: YZ, b: YZ, ra: number, rb: number): YZ {
  const [dy, dz] = [b[0] - a[0], b[1] - a[1]];
  const d = Math.hypot(dy, dz);
  const along = (ra * ra - rb * rb + d * d) / (2 * d);
  const h = Math.sqrt(ra * ra - along * along);
  const [uy, uz] = [dy / d, dz / d];
  return [a[0] + uy * along + uz * h, a[1] + uz * along - uy * h];
}

const INPUT: YZ = [1.2, 1.95];
const DIFF: YZ = [0.45, 0.15];
const OUTPUT = meet(DIFF, INPUT, (FINAL.pinion + FINAL.crown) * PER_TOOTH, (TEETH[1][0] + TEETH[1][1]) * PER_TOOTH);
const IDLER = meet(OUTPUT, INPUT, (REVERSE.output + REVERSE.idler) * PER_TOOTH, (REVERSE.input + REVERSE.idler) * PER_TOOTH);
export const AXES = { input: INPUT, output: OUTPUT, idler: IDLER, diff: DIFF, rail: [1.86, 1.5] as YZ };

/** Abscisses le long des arbres, du moteur vers le bout de boîte. */
export const STATION = {
  crown: 1.34,
  reverse: 1.64,
  gears: { 1: 1.84, 2: 2.26, 3: 2.46, 4: 2.86, 5: 3.11 } as Record<Forward, number>,
  low: 2.05,
  mid: 2.66,
  high: 3.3,
  /** Centre du différentiel. */
  diff: 1.78,
};
/** Course d'un baladeur, puis du pignon intermédiaire de marche arrière. */
export const SLEEVE_TRAVEL = 0.065;
export const IDLER_TRAVEL = 0.18;

const bearing = (from: YZ, to: YZ) => Math.atan2(to[1] - from[1], to[0] - from[0]);
export const LINE = {
  inputToOutput: bearing(INPUT, OUTPUT),
  outputToInput: bearing(OUTPUT, INPUT),
  inputToIdler: bearing(INPUT, IDLER),
  idlerToOutput: bearing(IDLER, OUTPUT),
  crownToOutput: bearing(DIFF, OUTPUT),
};

/**
 * Angle d'une roue menée qui place un creux en face de chaque dent de la roue menante.
 * @param line direction de la ligne des centres, comptée de +Y vers +Z depuis la roue menante
 */
export const meshAngle = (angle: number, driver: number, driven: number, line: number) =>
  line + Math.PI - Math.PI / driven + ((line - angle) * driver) / driven;

/* ---------- Commande de vitesses ---------- */

/** Grille du levier : x vers la gauche, z vers l'avant. */
export function gateOf(gear: Gear): { x: number; z: number } {
  if (gear === 0) return { x: 0, z: 0 };
  if (gear === -1) return { x: -1, z: -1 };
  return { x: gear <= 2 ? 1 : gear <= 4 ? 0 : -1, z: gear % 2 === 1 ? 1 : -1 };
}
export type Sleeve = "low" | "mid" | "high" | "reverse";
/** Position de chaque baladeur : -1 vers l'embrayage, +1 vers le bout de boîte. */
export function sleevesOf(gear: Gear): Record<Sleeve, number> {
  return {
    low: gear === 1 ? -1 : gear === 2 ? 1 : 0,
    mid: gear === 3 ? -1 : gear === 4 ? 1 : 0,
    high: gear === 5 ? -1 : 0,
    reverse: gear === -1 ? 1 : 0,
  };
}
/** Ordre de la démonstration automatique. */
export const SEQUENCE: Gear[] = [0, 1, 2, 3, 4, 5, 0, -1];
export const sequenceAt = (t: number) => SEQUENCE[Math.min(SEQUENCE.length - 1, Math.floor(clamp01(t) * SEQUENCE.length))];

/* ---------- Embrayage à câble ---------- */

/** Direction de la fourchette autour de l'arbre primaire : vers le haut et l'arrière. */
export const FORK_ANGLE = -0.61;
export const CPT = {
  pedalPivot: v(4.35, 5.2, -4.7),
  /** Rayon du secteur sur lequel le câble s'enroule. */
  sector: 0.45,
  /** Arrêts de gaine : tablier, puis patte sur la boîte. */
  firewall: v(4.35, 5.65, -2.85),
  stop: v(1.72, INPUT[0] + 1.65 * Math.cos(FORK_ANGLE), INPUT[1] + 1.65 * Math.sin(FORK_ANGLE)),
} as const;
export const CLUTCH_TURN = 0.42;
export const FORK = {
  x: 0.93,
  /** Distance de l'arbre primaire au pivot, puis du pivot à l'extrémité tirée par le câble. */
  pivot: 0.72,
  end: 0.93,
};
export const DIAPHRAGM = { tip: 0.28, pivot: 0.8, rim: 0.95, x: 0.5, tipX: 0.68 };

export interface ClutchPose {
  pedal: number;
  /** Câble tiré par le secteur, puis rotation de la fourchette. */
  cable: number;
  fork: number;
  /** Avance de la butée vers le moteur. */
  bearing: number;
  /** Pente du diaphragme, recul du plateau, puis recul du disque libéré. */
  slope: number;
  lift: number;
  disc: number;
  /** Couple transmissible, de 0 (libre) à 1 (serré), sans valeur physique. */
  coupling: number;
}
const slopeAt = (bearingTravel: number) =>
  (DIAPHRAGM.tipX - bearingTravel - DIAPHRAGM.x) / (DIAPHRAGM.tip - DIAPHRAGM.pivot);
const rimAt = (slope: number) => (DIAPHRAGM.rim - DIAPHRAGM.pivot) * slope;

export const createClutch = (): ClutchPose => ({ pedal: 0, cable: 0, fork: 0, bearing: 0, slope: slopeAt(0), lift: 0, disc: 0, coupling: 1 });

/** De la pédale au disque : chaque déplacement se déduit du précédent, sans jeu. */
export function solveClutch(press: number, out: ClutchPose): ClutchPose {
  out.pedal = -press * CLUTCH_TURN;
  out.cable = press * CLUTCH_TURN * CPT.sector;
  out.fork = Math.asin(out.cable / FORK.end);
  out.bearing = FORK.pivot * Math.sin(out.fork);
  out.slope = slopeAt(out.bearing);
  out.lift = rimAt(out.slope) - rimAt(slopeAt(0));
  out.disc = out.lift / 2;
  out.coupling = 1 - smooth((press - 0.35) / 0.4);
  return out;
}

/* ---------- Demi-arbres ---------- */

export const HALF = {
  /** Centre du joint extérieur, porté par le porte-fusée, puis du tripode au repos. */
  outer: v(5.8, 0, 0),
  inner: v(2.75, DIFF[0], DIFF[1]),
};
export const HALF_LENGTH = HALF.outer.distanceTo(HALF.inner);

export interface ShaftPose {
  outer: Vector3;
  /** Le tripode coulisse le long de X dans la tulipe. */
  inner: Vector3;
  shaft: Quaternion;
  /** Cage à billes : plan bissecteur entre l'arbre et la fusée. */
  cage: Quaternion;
  /** Écart d'angle entre la roue et la tulipe dû à l'inclinaison du porte-fusée. */
  twist: number;
  outerAngle: number;
  innerAngle: number;
}
export const createShaft = (): ShaftPose => ({
  outer: HALF.outer.clone(),
  inner: HALF.inner.clone(),
  shaft: new Quaternion(),
  cage: new Quaternion(),
  twist: 0,
  outerAngle: 0,
  innerAngle: 0,
});

const dir = new Vector3();
const stub = new Vector3();
const turn = new Quaternion();

/** L'arbre garde sa longueur : la suspension et le braquage font coulisser le tripode. */
export function solveShaft(pose: SidePose, out: ShaftPose): ShaftPose {
  out.outer.copy(HALF.outer).sub(PT.ball).applyQuaternion(pose.knuckle).add(pose.ball);
  const dy = out.outer.y - HALF.inner.y;
  const dz = out.outer.z - HALF.inner.z;
  out.inner.set(out.outer.x - Math.sqrt(HALF_LENGTH ** 2 - dy * dy - dz * dz), HALF.inner.y, HALF.inner.z);
  dir.copy(out.outer).sub(out.inner).normalize();
  stub.copy(X_AXIS).applyQuaternion(pose.knuckle);
  // La plus petite rotation d'un axe à l'autre : c'est la condition d'une liaison homocinétique.
  out.shaft.setFromUnitVectors(stub, dir).multiply(pose.knuckle);
  out.cage.copy(pose.knuckle).slerp(out.shaft, 0.5);
  turn.setFromUnitVectors(dir, X_AXIS).multiply(out.shaft);
  out.twist = 2 * Math.atan2(turn.x, turn.w);
  out.outerAngle = stub.angleTo(dir);
  out.innerAngle = dir.angleTo(X_AXIS);
  return out;
}

/** Écart relatif de vitesse entre les roues en virage, d'après la géométrie du modèle ; positif vers la droite. */
export function cornerSplit(steerAngle: number, rack: number, wheelbase: number) {
  return (Math.sign(rack) * PT.wheel.x * Math.tan(Math.abs(steerAngle))) / wheelbase;
}

/* ---------- État de la chaîne ---------- */

export interface DriveState {
  gear: Gear;
  press: number;
  clutch: ClutchPose;
  gate: { x: number; z: number };
  sleeves: Record<Sleeve, number>;
  /** Vitesses du moteur, de l'arbre primaire et de la couronne. */
  omega: { engine: number; input: number; crown: number };
  engine: number;
  input: number;
  output: number;
  idler: number;
  crown: number;
  sideL: number;
  sideR: number;
  split: number;
  /** Rotation du disque par rapport à son moyeu, retenue par les ressorts de torsion. */
  windup: number;
}
export const createDrive = (): DriveState => ({
  gear: 0,
  press: 0,
  clutch: createClutch(),
  gate: { x: 0, z: 0 },
  sleeves: { low: 0, mid: 0, high: 0, reverse: 0 },
  omega: { engine: 0, input: 0, crown: 0 },
  engine: 0,
  input: 0,
  output: 0,
  idler: 0,
  crown: 0,
  sideL: 0,
  sideR: 0,
  split: 0,
  windup: 0,
});

/* ---------- Plans de coupe ---------- */

const at = (n: Vector3, [y, z]: YZ) => new Plane().setFromNormalAndCoplanarPoint(n.normalize(), v(0, y, z));
/** Contient l'arbre primaire et la fourchette ; la moitié arrière est conservée. */
export const clutchPlane = () => at(v(0, Math.sin(FORK_ANGLE), -Math.cos(FORK_ANGLE)), INPUT);
/** Contient les deux arbres ; la moitié basse est conservée. */
export const boxPlane = () => at(v(0, INPUT[1] - OUTPUT[1], OUTPUT[0] - INPUT[0]).negate(), INPUT);
/** Contient l'axe des roues ; la moitié avant est conservée. */
export const diffPlane = () => at(v(0, 0, 1), DIFF);

/** Contient le demi-arbre et suit son mouvement ; la moitié arrière est conservée. */
export function jointPlane(pose: ShaftPose, mirror: 1 | -1, out: Plane) {
  dir.copy(pose.outer).sub(pose.inner).normalize();
  stub.set(0, 0, -1).addScaledVector(dir, dir.z).normalize();
  stub.x *= mirror;
  dir.copy(pose.outer);
  dir.x *= mirror;
  return out.setFromNormalAndCoplanarPoint(stub, dir);
}
