import { Plane, Vector3 } from "three";
import { PT, type SidePose } from "./kinematics.ts";
import { onArm, type RearPose, RPT } from "./rear.ts";

/**
 * Freinage pédagogique : pédale, assistance, pression par roue, cycle ABS et flexibles.
 * Repère du véhicule (+X gauche, +Y haut, +Z avant). Aucune valeur n'est une cote ni une performance.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const X_AXIS = v(1, 0, 0);

export type Wheel = "fl" | "fr" | "rl" | "rr";
export const WHEELS: Wheel[] = ["fl", "fr", "rl", "rr"];
export const WHEEL_NAMES: Record<Wheel, string> = {
  fl: "Avant gauche",
  fr: "Avant droite",
  rl: "Arrière gauche",
  rr: "Arrière droite",
};
/** Répartition en diagonale, retenue à titre d'illustration : à confirmer sur le véhicule. */
export const CIRCUIT: Record<Wheel, 1 | 2> = { fl: 1, rr: 1, fr: 2, rl: 2 };

/* ---------- Pédale et servo-frein ---------- */

export const BPT = {
  pedalPivot: v(2.4, 5.5, -4.7),
  /** Axe de chape entre la pédale et la tige de poussée. */
  clevis: v(2.4, 4.3, -4.95),
  /** Face arrière du servo-frein, contre le tablier ; son axe est parallèle à Z. */
  servo: v(2.4, 4.3, -2.85),
  /** Entrée de la tige dans le servo-frein, au repos. */
  rodTip: v(2.4, 4.3, -3.42),
  abs: v(2.75, 2.75, 2.3),
  pump: v(0.2, 4.3, 0.9),
} as const;

export const PEDAL_TURN = 0.22;
export const ROD_LENGTH = BPT.rodTip.distanceTo(BPT.clevis);

export interface PedalPose {
  /** Rotation de la pédale autour de X. */
  angle: number;
  clevis: Vector3;
  /** Inclinaison de la tige et avance commune au plateau et au piston primaire. */
  tilt: number;
  travel: number;
}
export const createPedal = (): PedalPose => ({ angle: 0, clevis: BPT.clevis.clone(), tilt: 0, travel: 0 });

/** La tige garde sa longueur : la rotation de la pédale impose l'avance du servo-frein. */
export function solvePedal(press: number, out: PedalPose): PedalPose {
  out.angle = -press * PEDAL_TURN;
  out.clevis.copy(BPT.clevis).sub(BPT.pedalPivot).applyAxisAngle(X_AXIS, out.angle).add(BPT.pedalPivot);
  const dy = BPT.rodTip.y - out.clevis.y;
  const dz = Math.sqrt(ROD_LENGTH ** 2 - dy * dy);
  out.tilt = -Math.atan2(dy, dz);
  out.travel = out.clevis.z + dz - BPT.rodTip.z;
  return out;
}

/* ---------- Flexibles ---------- */

export const CALIPER_ANGLE = 1.2;

export interface HosePose {
  from: Vector3;
  c0: Vector3;
  c1: Vector3;
  to: Vector3;
}
export const createHose = (): HosePose => ({ from: v(0, 0, 0), c0: v(0, 0, 0), c1: v(0, 0, 0), to: v(0, 0, 0) });

export const HOSE = {
  /** Côté caisse, puis raccord sur le corps d'étrier. */
  front: {
    from: v(4.55, 2.05, 1.3),
    out: v(0, -1, 0),
    to: v(PT.wheel.x - 0.9, Math.cos(CALIPER_ANGLE), Math.sin(CALIPER_ANGLE)),
    back: v(-1, 0.1, 0.2).normalize(),
    length: 3.4,
  },
  /** Dans le repère de l'essieu arrière : côté caisse, puis canalisation portée par le bras. */
  rear: {
    from: v(3.3, 1, 5.6),
    out: v(0.3, -0.25, -1).normalize(),
    to: v(4.5, 0.9, 2.9),
    back: v(-0.35, 0.1, 1).normalize(),
    length: 3.3,
  },
} as const;

const a = new Vector3();
const b = new Vector3();
export function bezier(h: HosePose, t: number, out: Vector3) {
  const u = 1 - t;
  return out
    .copy(h.from)
    .multiplyScalar(u * u * u)
    .addScaledVector(h.c0, 3 * u * u * t)
    .addScaledVector(h.c1, 3 * u * t * t)
    .addScaledVector(h.to, t * t * t);
}
export function hoseLength(h: HosePose, n = 28) {
  let sum = 0;
  a.copy(h.from);
  for (let i = 1; i <= n; i++) {
    bezier(h, i / n, b);
    sum += a.distanceTo(b);
    a.copy(b);
  }
  return sum;
}

const back = new Vector3();
/** Règle le mou du flexible pour que sa longueur reste constante quand la roue bouge. */
function slack(h: HosePose, out: Vector3, length: number) {
  let lo = 0;
  let hi = 6;
  for (let i = 0; i < 26; i++) {
    const k = (lo + hi) / 2;
    h.c0.copy(h.from).addScaledVector(out, k);
    h.c1.copy(h.to).addScaledVector(back, k);
    if (hoseLength(h) < length) lo = k;
    else hi = k;
  }
  return h;
}

export function solveFrontHose(pose: SidePose, h: HosePose) {
  h.from.copy(HOSE.front.from);
  h.to.copy(HOSE.front.to).sub(PT.ball).applyQuaternion(pose.knuckle).add(pose.ball);
  back.copy(HOSE.front.back).applyQuaternion(pose.knuckle);
  return slack(h, HOSE.front.out, HOSE.front.length);
}
export function solveRearHose(pose: RearPose, h: HosePose) {
  h.from.copy(HOSE.rear.from);
  onArm(HOSE.rear.to, pose.angle, h.to);
  back.copy(HOSE.rear.back).applyAxisAngle(X_AXIS, pose.angle);
  return slack(h, HOSE.rear.out, HOSE.rear.length);
}

/* ---------- ABS ---------- */

export type AbsPhase = "roulage" | "application" | "maintien" | "reduction" | "reapplication" | "arret";
export const ABS_NAMES: Record<AbsPhase, string> = {
  roulage: "Roulage, sans freinage",
  application: "Montée en pression",
  maintien: "Maintien de la pression",
  reduction: "Réduction de la pression",
  reapplication: "Réapplication de la pression",
  arret: "Véhicule arrêté",
};

export interface AbsState {
  phase: AbsPhase;
  pedal: number;
  /** Vitesse relative du véhicule, puis pression et vitesse relative de chaque roue. */
  vehicle: number;
  pressure: Record<Wheel, number>;
  speed: Record<Wheel, number>;
  /** Électrovanne d'admission fermée, électrovanne d'échappement ouverte, pompe en marche. */
  inletClosed: boolean;
  outletOpen: boolean;
  pump: boolean;
}
export const createAbs = (): AbsState => ({
  phase: "roulage",
  pedal: 0,
  vehicle: 1,
  pressure: { fl: 0, fr: 0, rl: 0, rr: 0 },
  speed: { fl: 1, fr: 1, rl: 1, rr: 1 },
  inletClosed: false,
  outletOpen: false,
  pump: false,
});

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (x: number, y: number, t: number) => x + (y - x) * clamp01(t);
const START = 0.12;
const FIRST = 0.2;
const LAST = 0.78;
const STOP = 0.88;
const CYCLES = 5;
const HIGH = 0.8;
const LOW = 0.32;

/**
 * Scénario qualitatif d'un freinage où une roue tend à se bloquer.
 * @param t avancement, de 0 (roulage) à 1 (arrêt puis relâchement)
 * Les seuils et les durées sont choisis pour être lisibles ; ce n'est pas la loi du calculateur.
 */
export function absAt(t: number, slipping: Wheel, out: AbsState): AbsState {
  out.vehicle = t < START ? 1 : mix(1, 0, (t - START) / (STOP - START));
  out.pedal = t < 0.93 ? clamp01((t - START) / (FIRST - START)) : 1 - clamp01((t - 0.93) / 0.05);
  out.inletClosed = false;
  out.outletOpen = false;
  let pressure = out.pedal * HIGH;
  let slip = pressure * 0.2;
  out.phase = t < START ? "roulage" : t < STOP ? "application" : "arret";

  if (t >= FIRST && t < LAST) {
    const u = (((t - FIRST) / (LAST - FIRST)) * CYCLES) % 1;
    if (u < 0.22) {
      out.phase = "maintien";
      out.inletClosed = true;
      slip = mix(0.16, 0.55, u / 0.22);
    } else if (u < 0.42) {
      out.phase = "reduction";
      out.inletClosed = true;
      out.outletOpen = true;
      pressure = mix(HIGH, LOW, (u - 0.22) / 0.2);
      slip = 0.55 + 0.17 * Math.sin(((u - 0.22) / 0.2) * Math.PI);
    } else if (u < 0.6) {
      out.phase = "maintien";
      out.inletClosed = true;
      pressure = LOW;
      slip = mix(0.55, 0.08, (u - 0.42) / 0.18);
    } else {
      out.phase = "reapplication";
      pressure = mix(LOW, HIGH, (u - 0.6) / 0.4);
      slip = mix(0.08, 0.16, (u - 0.6) / 0.4);
    }
  }
  out.pump = t >= FIRST && t < LAST;
  for (const w of WHEELS) {
    const own = w === slipping;
    out.pressure[w] = own ? pressure : out.pedal * HIGH;
    out.speed[w] = out.vehicle * (1 - (own ? slip : out.pedal * 0.1));
  }
  return out;
}

/* ---------- Plans de coupe ---------- */

/** Coupe du servo-frein et du maître-cylindre par leur axe ; la moitié gauche est conservée. */
export const servoPlane = () => new Plane().setFromNormalAndCoplanarPoint(v(1, 0, 0), BPT.servo);

const centre = new Vector3();
const normal = new Vector3();
/** Coupe de l'étrier par l'axe du piston ; elle suit le porte-fusée. */
export function caliperPlane(pose: SidePose, mirror: 1 | -1, out: Plane) {
  centre.copy(PT.wheel).sub(PT.ball).applyQuaternion(pose.knuckle).add(pose.ball);
  normal.set(0, Math.sin(CALIPER_ANGLE), -Math.cos(CALIPER_ANGLE)).applyQuaternion(pose.knuckle);
  centre.x *= mirror;
  normal.x *= mirror;
  return out.setFromNormalAndCoplanarPoint(normal, centre);
}

/** Canalisation rigide portée par le bras arrière, du flexible au cylindre de roue. */
export const ARM_LINE: [number, number, number][] = [
  [HOSE.rear.to.x, HOSE.rear.to.y, HOSE.rear.to.z],
  [4.62, 0.84, 2.3],
  [4.98, 0.66, 1.4],
  [5.24, 0.5, 0.6],
  [5.6, 0.62, 0.1],
  [6, 0.83, 0],
  [RPT.wheel.x - 0.6, 0.83, 0],
];
