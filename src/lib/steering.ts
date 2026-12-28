import { MathUtils, Matrix4, Plane, Quaternion, Vector3 } from "three";
import { LIMITS, PT } from "./kinematics.ts";

/**
 * Chaîne de direction pédagogique : volant, colonne, deux cardans, pignon, crémaillère.
 * Repère du véhicule (+X gauche, +Y haut, +Z avant). Aucune coordonnée n'est une cote constructeur.
 *
 * Tous les angles sont comptés autour d'axes dirigés vers le conducteur :
 * une valeur positive tourne vers la gauche, comme le volant vu du siège.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const X_AXIS = v(1, 0, 0);

/** Course du volant de chaque côté, en radians : 1,25 tour, valeur illustrative. */
export const WHEEL_LOCK = 2.5 * Math.PI;
/** Rayon primitif du pignon : il relie exactement la rotation à la course de crémaillère. */
export const PINION_RADIUS = LIMITS.rack / WHEEL_LOCK;
export const PINION_TEETH = 8;
/** Distance entre l'axe de la barre et la ligne primitive de sa denture. */
export const RACK_PITCH = 0.065;

/** Axe du pignon, puis normale à la denture (perpendiculaire au pignon et à la barre). */
export const PINION_AXIS = v(0, 0.7, -0.714).normalize();
export const PINION_NORMAL = X_AXIS.clone().cross(PINION_AXIS);

const PINION_X = 1.3;
export const SPT = {
  pinion: v(PINION_X, PT.rackEnd.y, PT.rackEnd.z).addScaledVector(PINION_NORMAL, RACK_PITCH + PINION_RADIUS),
  /** Centres des deux cardans et centre du volant. */
  lower: v(0, 0, 0),
  upper: v(3.4, 3.4, -6.2),
  wheel: v(3.4, 5.9, -11),
};
SPT.lower.copy(SPT.pinion).addScaledVector(PINION_AXIS, 1.25);

export const COLUMN_AXIS = SPT.wheel.clone().sub(SPT.upper).normalize();
export const COLUMN_LENGTH = SPT.wheel.distanceTo(SPT.upper);
export const SHAFT_AXIS = SPT.upper.clone().sub(SPT.lower).normalize();
export const SHAFT_LENGTH = SPT.upper.distanceTo(SPT.lower);

const matrix = new Matrix4();
const side = new Vector3();
/** Orientation dont Y suit `axis` et X suit `ref`, perpendiculaires entre eux. */
export function frame(ref: Vector3, axis: Vector3, out = new Quaternion()) {
  return out.setFromRotationMatrix(matrix.makeBasis(ref, axis, side.crossVectors(ref, axis)));
}

export interface SteeringPose {
  /** Angle du volant, puis du pignon : ils diffèrent légèrement à cause des cardans. */
  angle: number;
  pinion: number;
  /** Déplacement de la crémaillère vers la gauche du véhicule. */
  rack: number;
  column: Quaternion;
  shaft: Quaternion;
  /** Fourche basse de l'arbre intermédiaire, puis fourche du pignon. */
  shaftLow: Quaternion;
  pinionFork: Quaternion;
  crossUpper: Quaternion;
  crossLower: Quaternion;
}

export const createSteering = (): SteeringPose => ({
  angle: 0,
  pinion: 0,
  rack: 0,
  column: new Quaternion(),
  shaft: new Quaternion(),
  shaftLow: new Quaternion(),
  pinionFork: new Quaternion(),
  crossUpper: new Quaternion(),
  crossLower: new Quaternion(),
});

const p1 = new Vector3();
const q1 = new Vector3();
const p2 = new Vector3();
const q2 = new Vector3();

/**
 * Entraîne les tourillons des deux croisillons.
 * Un croisillon porte deux axes perpendiculaires, chacun tenu par la fourche d'un arbre :
 * le second axe est donc perpendiculaire à la fois au premier et à l'arbre suivant.
 */
function drive(angle: number, phase: number) {
  p1.copy(X_AXIS).applyAxisAngle(COLUMN_AXIS, angle);
  q1.crossVectors(SHAFT_AXIS, p1).normalize();
  p2.copy(q1).applyAxisAngle(SHAFT_AXIS, phase);
  q2.crossVectors(PINION_AXIS, p2).normalize();
}

const restPin = (phase: number) => {
  drive(0, phase);
  return q2.clone();
};

const across = new Vector3();
function pinionAngle(rest: Vector3, near: number) {
  const angle = Math.atan2(across.crossVectors(rest, q2).dot(PINION_AXIS), rest.dot(q2));
  // Même tour que le volant : l'écart entre les deux reste de quelques degrés.
  return near + MathUtils.euclideanModulo(angle - near + Math.PI, Math.PI * 2) - Math.PI;
}

/** Calage des deux fourches de l'arbre intermédiaire qui compense au mieux les cardans. */
const PHASE = (() => {
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < 90; i++) {
    const phase = (i / 90) * Math.PI;
    const rest = restPin(phase);
    let worst = 0;
    for (let a = 0; a < Math.PI * 2; a += 0.2) {
      drive(a, phase);
      worst = Math.max(worst, Math.abs(pinionAngle(rest, a) - a));
    }
    if (worst < least) {
      least = worst;
      best = phase;
    }
  }
  return best;
})();
const REST_PIN = restPin(PHASE);

/** @param value braquage demandé, de -1 (gauche) à 1 (droite) */
export function solveSteering(value: number, out: SteeringPose): SteeringPose {
  out.angle = -value * WHEEL_LOCK;
  drive(out.angle, PHASE);
  out.pinion = pinionAngle(REST_PIN, out.angle);
  out.rack = -out.pinion * PINION_RADIUS;
  frame(p1, COLUMN_AXIS, out.column);
  frame(q1, SHAFT_AXIS, out.shaft);
  frame(p2, SHAFT_AXIS, out.shaftLow);
  frame(q2, PINION_AXIS, out.pinionFork);
  frame(p1, q1, out.crossUpper);
  frame(p2, q2, out.crossLower);
  return out;
}

/** Plan de coupe perpendiculaire au pignon, contenant l'axe de la barre. */
export const rackPlane = () =>
  new Plane().setFromNormalAndCoplanarPoint(PINION_AXIS.clone().negate(), SPT.pinion);
