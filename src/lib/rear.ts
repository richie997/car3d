import { Plane, Quaternion, Vector3 } from "three";

/**
 * Cinématique pédagogique de l'essieu arrière à traverse déformable.
 *
 * Même orientation que le train avant (+X gauche, +Y haut, +Z avant), mais l'origine
 * est au milieu de l'essieu arrière. Aucune coordonnée n'est une cote constructeur.
 *
 * Simplification assumée : chaque bras tourne autour de l'axe de ses silentblocs et la
 * traverse se vrille entre les deux. Les variations de carrossage et de pince sont négligées.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Position longitudinale de l'essieu arrière dans le repère du véhicule. */
export const REAR_Z = -24.7;

export const RPT = {
  /** Axe d'articulation des bras (parallèle à X), centre du silentbloc gauche. */
  pivot: v(4.75, 0.45, 4.1),
  wheel: v(7, 0, 0),
  /** Centre de la dernière spire, sur l'assise basse. */
  seatLow: v(4.2, -0.3, 0.75),
  /** Centre de la première spire, sous l'assise haute. */
  seatTop: v(4.2, 1.56, 0.75),
  damperLow: v(5.35, -0.3, -1.1),
  damperTop: v(5.3, 3.2, -1.7),
} as const;

export const REAR_LIMITS = { bump: 0.75, droop: 0.6, roll: 0.42 } as const;

/** Bosse de démonstration : hauteur, demi-longueur et distance parcourue de part et d'autre. */
export const HUMP = { height: 0.72, half: 2.4, reach: 6.5 } as const;
export const TYRE_RADIUS = 2.9;

const WHEEL = RPT.wheel.clone().sub(RPT.pivot);
const WHEEL_RADIUS = Math.hypot(WHEEL.y, WHEEL.z);
const WHEEL_ANGLE = Math.asin(WHEEL.y / WHEEL_RADIUS);
const X_AXIS = v(1, 0, 0);
const UP = v(0, 1, 0);

export interface RearPose {
  /** Rotation du bras autour de l'axe des silentblocs, positive quand la roue monte. */
  angle: number;
  /** Longueur du ressort, puis décalage longitudinal de son assise basse. */
  spring: number;
  drift: number;
  damperLow: Vector3;
  damper: Quaternion;
  damperLength: number;
}

export const createRearPose = (): RearPose => ({
  angle: 0,
  spring: RPT.seatTop.y - RPT.seatLow.y,
  drift: 0,
  damperLow: RPT.damperLow.clone(),
  damper: new Quaternion(),
  damperLength: RPT.damperTop.distanceTo(RPT.damperLow),
});

/** Position d'un point du bras après rotation autour de l'axe des silentblocs. */
export function onArm(rest: Vector3, angle: number, out: Vector3) {
  return out.copy(rest).sub(RPT.pivot).applyAxisAngle(X_AXIS, angle).add(RPT.pivot);
}

const probe = new Vector3();

/** Résout un côté de l'essieu pour un déplacement vertical du centre de roue. */
export function solveRear(travel: number, out: RearPose): RearPose {
  out.angle = Math.asin((WHEEL.y + travel) / WHEEL_RADIUS) - WHEEL_ANGLE;

  onArm(RPT.seatLow, out.angle, probe);
  out.spring = RPT.seatTop.y - probe.y;
  out.drift = probe.z - RPT.seatTop.z;

  onArm(RPT.damperLow, out.angle, out.damperLow);
  probe.copy(RPT.damperTop).sub(out.damperLow);
  out.damperLength = probe.length();
  out.damper.setFromUnitVectors(UP, probe.normalize());
  return out;
}

const humpAt = (z: number) =>
  Math.abs(z) < HUMP.half ? HUMP.height * Math.cos((Math.PI * z) / (2 * HUMP.half)) ** 2 : 0;

/** Contour de la bosse, en [z, y]. */
export const humpProfile = (n = 32) =>
  Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const z = -HUMP.half + (2 * HUMP.half * i) / n;
    return [z, humpAt(z)];
  });

/** Hauteur à laquelle un pneu rond et rigide repose sur la bosse centrée en `center`. */
export function humpLift(center: number) {
  let lift = 0;
  for (let i = -40; i <= 40; i++) {
    const dz = (i / 40) * TYRE_RADIUS;
    const under = TYRE_RADIUS - Math.sqrt(TYRE_RADIUS ** 2 - dz ** 2);
    lift = Math.max(lift, humpAt(dz - center) - under);
  }
  return lift;
}

const centre = new Vector3();

/** Plan de coupe du tambour, par l'axe de roue ; la moitié avant est conservée. */
export function drumPlane(pose: RearPose, out: Plane) {
  onArm(RPT.wheel, pose.angle, centre);
  centre.z += REAR_Z;
  out.normal.set(0, 0, 1).applyAxisAngle(X_AXIS, pose.angle);
  return out.setFromNormalAndCoplanarPoint(out.normal, centre);
}
