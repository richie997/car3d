import { Plane, Quaternion, Vector3 } from "three";

/**
 * Cinématique pédagogique d'un demi-train MacPherson.
 *
 * Repère véhicule : +X = côté gauche (conducteur), +Y = haut, +Z = avant.
 * L'unité est une unité de scène, choisie pour donner des proportions plausibles.
 * Aucune coordonnée n'est une cote constructeur.
 *
 * Le côté droit est résolu dans le même repère puis affiché en miroir.
 */
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export const PT = {
  /** Axe d'articulation du triangle (parallèle à Z). */
  armPivot: v(3.3, -0.95, 0),
  /** Centre de la rotule de suspension. */
  ball: v(6.25, -1.15, 0.05),
  /** Appui supérieur de la jambe de force. */
  top: v(5.3, 5.4, -0.3),
  /** Point de l'axe d'amortisseur au niveau du collier du porte-fusée. */
  clamp: v(5.86, 1.2, -0.05),
  /**
   * Centre de la rotule de direction, décalé vers l'intérieur par rapport à l'axe de pivot :
   * les bras convergent vers l'essieu arrière et la roue intérieure braque davantage.
   */
  steer: v(5.78, 0.12, -1.2),
  /** Articulation intérieure de la biellette, en bout de crémaillère. */
  rackEnd: v(2.9, 0.15, -1.3),
  wheel: v(7, 0, 0),
  /** Axe de torsion de la barre (parallèle à X). */
  barAxis: v(0, -0.45, -2.2),
  barEnd: v(4.6, -0.45, -0.35),
  linkFoot: v(4.6, -1.04, -0.35),
} as const;

export const LIMITS = { bump: 0.9, droop: 0.6, rack: 0.6, roll: 0.55 } as const;

/** Direction de l'axe d'amortisseur au repos, vers le haut. */
export const STRUT_AXIS = PT.top.clone().sub(PT.clamp).normalize();
export const STRUT_QUAT = new Quaternion().setFromUnitVectors(v(0, 1, 0), STRUT_AXIS);

const TIE_REST = PT.steer.clone().sub(PT.rackEnd);
const LINK_REST = PT.barEnd.clone().sub(PT.linkFoot);
export const TIE_LENGTH = TIE_REST.length();
export const LINK_LENGTH = LINK_REST.length();
const TIE_DIR = TIE_REST.clone().normalize();
const LINK_DIR = LINK_REST.clone().normalize();

const ARM = PT.ball.clone().sub(PT.armPivot);
const ARM_RADIUS = Math.hypot(ARM.x, ARM.y);
const ARM_ANGLE = Math.atan2(ARM.y, ARM.x);
const TOP_FROM_BALL = PT.top.clone().sub(PT.ball);
const STEER_FROM_BALL = PT.steer.clone().sub(PT.ball);
const FOOT_FROM_PIVOT = PT.linkFoot.clone().sub(PT.armPivot);
const BAR_ARM = PT.barEnd.clone().sub(PT.barAxis);
const Z_AXIS = v(0, 0, 1);
const X_AXIS = v(1, 0, 0);

export interface SidePose {
  /** Rotation du triangle autour de son axe. */
  armAngle: number;
  ball: Vector3;
  /** Orientation du porte-fusée (et de l'axe d'amortisseur). */
  knuckle: Quaternion;
  /** Enfoncement de l'amortisseur, positif en compression. */
  compression: number;
  /** Rotation autour de l'axe de pivot. */
  steerAngle: number;
  rackEnd: Vector3;
  steer: Vector3;
  tie: Quaternion;
  linkFoot: Vector3;
  barEnd: Vector3;
  link: Quaternion;
  barAngle: number;
}

export function createPose(): SidePose {
  return {
    armAngle: 0,
    ball: PT.ball.clone(),
    knuckle: new Quaternion(),
    compression: 0,
    steerAngle: 0,
    rackEnd: PT.rackEnd.clone(),
    steer: PT.steer.clone(),
    tie: new Quaternion(),
    linkFoot: PT.linkFoot.clone(),
    barEnd: PT.barEnd.clone(),
    link: new Quaternion(),
    barAngle: 0,
  };
}

function bisect(f: (x: number) => number, lo: number, hi: number) {
  let a = lo;
  let b = hi;
  const fa = f(a);
  for (let i = 0; i < 44; i++) {
    const m = (a + b) / 2;
    if (f(m) > 0 === fa > 0) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

const localTop = new Vector3();
const pivotAxis = new Vector3();
const align = new Quaternion();
const turn = new Quaternion();
const probe = new Vector3();

/**
 * Résout la position d'un demi-train.
 * @param travel déplacement vertical de la rotule (positif = roue qui monte)
 * @param rack déplacement de la crémaillère vers l'extérieur de ce côté
 */
export function solveSide(travel: number, rack: number, out: SidePose): SidePose {
  // 1. Le triangle pivote : la rotule décrit un arc de cercle.
  const angle = Math.asin((ARM.y + travel) / ARM_RADIUS);
  out.armAngle = angle - ARM_ANGLE;
  out.ball.copy(ARM).applyAxisAngle(Z_AXIS, out.armAngle).add(PT.armPivot);

  // 2. L'axe d'amortisseur, solidaire du porte-fusée, doit passer par l'appui supérieur.
  pivotAxis.copy(PT.top).sub(out.ball);
  const along = TOP_FROM_BALL.dot(STRUT_AXIS);
  out.compression =
    along - Math.sqrt(along * along - TOP_FROM_BALL.lengthSq() + pivotAxis.lengthSq());
  localTop.copy(TOP_FROM_BALL).addScaledVector(STRUT_AXIS, -out.compression).normalize();
  pivotAxis.normalize();
  align.setFromUnitVectors(localTop, pivotAxis);

  // 3. La biellette de longueur constante impose l'angle de braquage.
  out.rackEnd.copy(PT.rackEnd);
  out.rackEnd.x += rack;
  const place = (delta: number) => {
    turn.setFromAxisAngle(pivotAxis, delta).multiply(align);
    return probe.copy(STEER_FROM_BALL).applyQuaternion(turn).add(out.ball);
  };
  out.steerAngle = bisect((d) => place(d).distanceTo(out.rackEnd) - TIE_LENGTH, -0.95, 0.95);
  out.steer.copy(place(out.steerAngle));
  out.knuckle.copy(turn);
  out.tie.setFromUnitVectors(TIE_DIR, probe.copy(out.steer).sub(out.rackEnd).normalize());

  // 4. La liaison de longueur constante impose la rotation de la barre.
  out.linkFoot.copy(FOOT_FROM_PIVOT).applyAxisAngle(Z_AXIS, out.armAngle).add(PT.armPivot);
  const barEnd = (phi: number) =>
    probe.copy(BAR_ARM).applyAxisAngle(X_AXIS, phi).add(PT.barAxis);
  out.barAngle = bisect((p) => barEnd(p).distanceTo(out.linkFoot) - LINK_LENGTH, -0.7, 0.7);
  out.barEnd.copy(barEnd(out.barAngle));
  out.link.setFromUnitVectors(LINK_DIR, probe.copy(out.barEnd).sub(out.linkFoot).normalize());
  return out;
}

const axis = new Vector3();
const normal = new Vector3();
const origin = new Vector3();

/** Plan de coupe contenant l'axe d'amortisseur ; la moitié arrière est conservée. */
export function strutPlane(pose: SidePose, mirror: 1 | -1, out: Plane) {
  axis.copy(STRUT_AXIS).applyQuaternion(pose.knuckle);
  axis.x *= mirror;
  origin.copy(PT.top);
  origin.x *= mirror;
  normal.set(0, 0, -1);
  normal.addScaledVector(axis, -normal.dot(axis)).normalize();
  return out.setFromNormalAndCoplanarPoint(normal, origin);
}
