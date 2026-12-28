import { BufferAttribute, BufferGeometry } from "three";
import { AXES, BEVEL, CPT, DIAPHRAGM, FINAL, FORK, FORK_ANGLE, HALF, HALF_LENGTH, PER_TOOTH, REVERSE, STATION, TEETH } from "@/lib/driveline";
import { ball, box, circle, hexBolt, latheX, latheY, loft, merge, type P2, type P3, pipe, plateYZ, ringX, ringY, rod, sector } from "./builders";

/**
 * Géométries originales de la transmission, dessinées pour l'enseignement.
 * Les organes tournants sont décrits autour de X, à leur abscisse réelle dans le véhicule ;
 * l'angle zéro d'une denture place une dent vers +Y.
 */

export const around = (n: number, make: (a: number) => BufferGeometry) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2));
export const polar = (r: number, a: number): P2 => [r * Math.sin(a), r * Math.cos(a)];

/** Contour denté en [z, y]. */
export function toothed(n: number, root: number, tip: number): P2[] {
  const step = (Math.PI * 2) / n;
  return Array.from({ length: n }, (_, i) =>
    ([[root, -0.32], [tip, -0.13], [tip, 0.13], [root, 0.32]] as const).map(([r, k]) => polar(r, (i + k) * step)),
  ).flat();
}
const MODULE = PER_TOOTH * 2;
/** Pignon à denture droite, centré en x. */
const spur = (teeth: number, x: number, width: number, bore: number) => {
  const r = teeth * PER_TOOTH;
  return plateYZ(toothed(teeth, r - MODULE * 0.62, r + MODULE * 0.45), [circle(0, 0, bore)], width, 0).translate(x, 0, 0);
};
const splined = (n: number, r: number, x0: number, x1: number, bore = 0) =>
  plateYZ(toothed(n, r - 0.012, r), bore ? [circle(0, 0, bore)] : [], x1 - x0, 0).translate((x0 + x1) / 2, 0, 0);

/** Enveloppe convexe de cercles [y, z, rayon], en [z, y]. */
export function envelope(circles: [number, number, number][], inset = 0): P2[] {
  const pts = circles.flatMap(([y, z, r]) => circle(z, y, r - inset, 40)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: P2[]) => {
    const out: P2[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2], out[out.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(pts), ...half([...pts].reverse())];
}
export const plate = (outline: P2[], holes: P2[][], x0: number, x1: number) => plateYZ(outline, holes, x1 - x0, 0.01).translate((x0 + x1) / 2, 0, 0);

const [IY, IZ] = AXES.input;
const [OY, OZ] = AXES.output;
const [DY, DZ] = AXES.diff;
const [RY, RZ] = AXES.rail;
const hole = ([y, z]: readonly [number, number], r: number) => circle(z, y, r, 28);


/* ---------- Embrayage : autour de l'arbre primaire ---------- */

export const flywheel = merge(
  latheX([[0, 0], [0, 1.12], [0.03, 1.15], [0.18, 1.15], [0.2, 1.13], [0.2, 0.58], [0.15, 0.54], [0.15, 0]], 64),
  ...around(6, (a) => hexBolt([0.14, 0.24, 0], [0.19, 0.24, 0], 0.045).rotateX(a)),
);
export const ringGear = plate(toothed(72, 1.17, 1.215), [circle(0, 0, 1.13, 64)], 0.03, 0.11);

const SPRINGS = 6;
const SPRING_R = 0.42;
export const disc = {
  linings: merge(ringX(1, 0.64, 0.205, 0.24, 64), ringX(1, 0.64, 0.26, 0.295, 64)),
  /** Voile percé de fenêtres pour les ressorts. */
  web: plate(circle(0, 0, 0.96, 64), [circle(0, 0, 0.2), ...around6((a) => window6(a))], 0.24, 0.26),
  hub: merge(
    ringX(0.19, 0.11, 0.17, 0.4),
    plate(circle(0, 0, 0.56, 48), [circle(0, 0, 0.17), ...around6((a) => window6(a))], 0.262, 0.274),
  ),
};
function around6(make: (a: number) => P2[]) {
  return Array.from({ length: SPRINGS }, (_, i) => make((i / SPRINGS) * Math.PI * 2));
}
function window6(a: number): P2[] {
  return ([[-0.13, -0.065], [0.13, -0.065], [0.13, 0.065], [-0.13, 0.065]] as P2[]).map(([t, r]) => {
    const [z, y] = [t, SPRING_R + r];
    return [z * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - z * Math.sin(a)];
  });
}
/** Ressorts tangents, vus à travers les fenêtres. */
export const springs = merge(
  ...around(SPRINGS, (a) => {
    const turns = 5;
    const pts = Array.from({ length: turns * 8 + 1 }, (_, i): P3 => {
      const t = (i / 8) * Math.PI * 2;
      return [0.25 + 0.044 * Math.sin(t), SPRING_R + 0.044 * Math.cos(t), -0.115 + (0.23 * i) / (turns * 8)];
    });
    return pipe(pts, 0.013, 90, 6).rotateX(a);
  }),
);

export const pressurePlate = latheX([[0.3, 0.62], [0.3, 1], [0.38, 1], [0.38, 0.985], [0.43, 0.965], [0.43, 0.925], [0.38, 0.9], [0.36, 0.62]], 64);
export const clutchCover = merge(
  latheX([[0.2, 1.03], [0.2, 1.13], [0.225, 1.13], [0.24, 1.065], [0.5, 1.045], [0.56, 0.98], [0.575, 0.72], [0.55, 0.72], [0.535, 0.96], [0.48, 1.02], [0.21, 1.035]], 64),
  ...around(6, (a) => hexBolt([0.22, 1.1, 0], [0.26, 1.1, 0], 0.032).rotateX(a + 0.2)),
  // Appuis autour desquels le diaphragme bascule.
  ringX(0.82, 0.78, 0.525, 0.56),
);

/** Ressort conique fendu : sa pente change, son pivot reste en place. */
export class DiaphragmGeometry extends BufferGeometry {
  private rest: Float32Array;
  private last = NaN;

  constructor() {
    super();
    const fingers = 18;
    const step = (Math.PI * 2) / fingers;
    const inner = Array.from({ length: fingers }, (_, i) =>
      ([[0.7, -0.5 - 0.07], [0.7, -0.5 + 0.07], [DIAPHRAGM.tip, -0.5 + 0.14], [DIAPHRAGM.tip, 0.5 - 0.14]] as const).map(([r, k]) => polar(r, (i + k) * step)),
    ).flat();
    const flat = plateYZ(circle(0, 0, DIAPHRAGM.rim, 72), [inner], 0.03, 0);
    this.rest = Float32Array.from(flat.attributes.position.array);
    this.setAttribute("position", new BufferAttribute(this.rest.slice(), 3));
    this.setAttribute("normal", flat.attributes.normal.clone());
  }

  lean(slope: number) {
    if (Math.abs(slope - this.last) < 1e-5) return;
    this.last = slope;
    const pos = this.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(this.rest[i * 3 + 1], this.rest[i * 3 + 2]);
      pos.setX(i, DIAPHRAGM.x + this.rest[i * 3] + (r - DIAPHRAGM.pivot) * slope);
    }
    pos.needsUpdate = true;
    this.computeBoundingSphere();
  }
}

export const releaseBearing = {
  race: latheX([[0.7, 0.2], [0.7, 0.31], [0.72, 0.33], [0.78, 0.33], [0.78, 0.2]]),
  balls: merge(...around(14, (a) => ball(0.026, [0.79, 0.265, 0], 8).rotateX(a))),
  sleeve: merge(
    latheX([[0.76, 0.175], [0.76, 0.21], [0.8, 0.21], [0.8, 0.35], [0.86, 0.35], [0.86, 0.23], [0.98, 0.21], [0.98, 0.175]]),
    // Appuis des deux branches de la fourchette.
    ...[1, -1].map((s) => box(0.05, 0.14, 0.1, [0.875, 0, s * 0.3], 0.015)),
  ),
};
export const guide = latheX([[0.62, 0.13], [0.62, 0.17], [1.02, 0.17], [1.02, 0.36], [1.08, 0.36], [1.08, 0.16], [1, 0.16], [1, 0.13]]);

/** Origine au pivot, Y vers l'extrémité tirée par le câble. */
export const releaseFork = merge(
  ...[1, -1].map((s) => merge(rod([0, -FORK.pivot, s * 0.3], [0, -0.32, s * 0.24], 0.038, 0.05), rod([0, -0.34, s * 0.25], [0, -0.1, 0], 0.05, 0.075))),
  rod([0, -0.12, 0], [0, 0.14, 0], 0.1),
  rod([0, 0.1, 0], [0, FORK.end, 0], 0.085, 0.06),
  ringX(0.1, 0.03, -0.045, 0.045, 24).translate(0, FORK.end, 0),
);
/** Même repère : tête sphérique et tige vissée dans la cloison. */
export const forkPivot = merge(ball(0.065, [0.085, 0, 0]), rod([0.1, 0, 0], [0.18, 0, 0], 0.045), hexBolt([0.12, 0, 0], [0.155, 0, 0], 0.075));

/* ---------- Carters : coordonnées véhicule ---------- */

const RAIL: [number, number, number] = [RY, RZ, 0.17];
const BAY: [number, number, number][] = [[OY, OZ, 0.74], [IY, IZ, 0.6], [AXES.idler[0], AXES.idler[1], 0.3], RAIL];
const DEEP: [number, number, number][] = [[DY, DZ, 1.03], ...BAY];
const SHALLOW: [number, number, number][] = [[DY, DZ, 0.56], ...BAY];
const LID: [number, number, number][] = [[OY, OZ, 0.42], [IY, IZ, 0.64], RAIL];
const SKIN = 0.06;
const shell = (circles: [number, number, number][], x0: number, x1: number) => plate(envelope(circles), [envelope(circles, SKIN)], x0, x1);

export const bell = merge(
  ringX(1.37, 1.3, 0, 0.72, 72),
  // La fenêtre laisse sortir la fourchette.
  plate(sector(1.3, 1.37, Math.PI - 0.13, 60), [], 0.72, 1.09).rotateX(FORK_ANGLE + Math.PI),
  ringX(1.47, 1.3, 0, 0.06, 72),
  ...around(8, (a) => hexBolt([0.05, 1.42, 0], [0.11, 1.42, 0], 0.045).rotateX(a + 0.3)),
).translate(0, IY, IZ);
export const bellWall = merge(
  plate(envelope([[IY, IZ, 1.37], [DY, DZ, 1.03], [OY, OZ, 0.74], RAIL]), [hole(AXES.input, 0.155), hole(AXES.diff, 0.36)], 1.08, 1.16),
);
/** Patte d'arrêt de gaine. */
const STOP: P3 = [CPT.stop.x, CPT.stop.y, CPT.stop.z];
export const cableStop = merge(
  rod([1.12, IY + 1.3 * Math.cos(FORK_ANGLE - 0.16), IZ + 1.3 * Math.sin(FORK_ANGLE - 0.16)], [STOP[0], STOP[1] - 0.05, STOP[2] - 0.17], 0.06),
  ringX(0.13, 0.035, STOP[0] - 0.03, STOP[0] + 0.03, 24).translate(0, STOP[1], STOP[2]),
  box(0.06, 0.12, 0.16, [STOP[0], STOP[1] - 0.04, STOP[2] - 0.13], 0.02),
);

export const gearCase = merge(
  shell(DEEP, 1.16, 1.58),
  plate(envelope(DEEP), [envelope(SHALLOW, SKIN)], 1.54, 1.6),
  shell(SHALLOW, 1.6, 2.24),
  plate(envelope(SHALLOW), [envelope(BAY, SKIN), hole(AXES.diff, 0.2)], 2.24, 2.31),
  shell(BAY, 2.31, 2.97),
  plate(envelope(BAY), [hole(AXES.input, 0.26), hole(AXES.output, 0.26)], 2.97, 3.05),
  ...[0.4, 1.3, 2.3, 3.4, 4.5, 5.6].map((a) => box(0.5, 0.05, 0.05, [2.62, OY + 0.75 * Math.cos(a), OZ + 0.75 * Math.sin(a)], 0.02)).slice(2, 5),
);
export const gearLid = merge(shell(LID, 3.065, 3.42), plate(envelope(LID), [], 3.41, 3.46));
export const lidGasket = plateYZ(envelope(LID, -0.015), [envelope(LID, SKIN + 0.01)], 0.016, 0).translate(3.057, 0, 0);
/** Joint à lèvre de l'arbre primaire, autour de son axe. */
export const inputSeal = latheX([[1.02, 0.1], [1.02, 0.15], [1.1, 0.155], [1.1, 0.115], [1.06, 0.1]]);

/* ---------- Arbres et pignons de boîte ---------- */

export const inputShaft = merge(
  rod([0.02, 0, 0], [0.16, 0, 0], 0.07),
  rod([0.16, 0, 0], [1.1, 0, 0], 0.098),
  splined(20, 0.112, 0.18, 0.5),
  rod([1.1, 0, 0], [3.38, 0, 0], 0.115),
);
export const outputShaft = merge(rod([1.1, 0, 0], [3.22, 0, 0], 0.125), rod([1.44, 0, 0], [1.58, 0, 0], 0.16));

const SHAFT_BORE = { input: 0.112, output: 0.122 };
const HALF_GEAR = 0.07;
/** Crabot tourné vers le baladeur, à droite (+1) ou à gauche (-1) du pignon. */
const dogs = (hub: number, dir: 1 | -1) => {
  const [a, b] = [hub - dir * 0.145, hub - dir * 0.105].sort((p, q) => p - q);
  return merge(splined(24, 0.282, a, b, 0.13), ringX(0.235, 0.13, ...([hub - dir * 0.108, hub - dir * 0.078].sort((p, q) => p - q) as P2), 32));
};
const pair = (n: 1 | 2 | 3 | 4, hub: number, dir: 1 | -1) => ({
  input: spur(TEETH[n][0], STATION.gears[n], HALF_GEAR * 2, SHAFT_BORE.input),
  output: merge(spur(TEETH[n][1], STATION.gears[n], HALF_GEAR * 2, SHAFT_BORE.output + 0.006), dogs(hub, dir)),
});
export const gears = {
  1: pair(1, STATION.low, 1),
  2: pair(2, STATION.low, -1),
  3: pair(3, STATION.mid, 1),
  4: pair(4, STATION.mid, -1),
  5: {
    input: merge(spur(TEETH[5][0], STATION.gears[5], 0.1, SHAFT_BORE.input + 0.006), dogs(STATION.high, 1)),
    output: spur(TEETH[5][1], STATION.gears[5], 0.1, SHAFT_BORE.output),
  },
};
export const reverse = {
  input: spur(REVERSE.input, STATION.reverse, 0.1, SHAFT_BORE.input),
  output: spur(REVERSE.output, STATION.reverse, 0.1, SHAFT_BORE.output),
  /** Abscisse mesurée depuis le pignon lui-même : il coulisse. */
  idler: merge(spur(REVERSE.idler, 0, 0.1, 0.075), ringX(0.12, 0.075, -0.13, -0.05, 28), ringX(0.15, 0.075, -0.15, -0.125, 28)),
  axle: rod([1.18, 0, 0], [1.82, 0, 0], 0.072),
};

/** Synchroniseurs, centrés sur leur propre abscisse. */
export const synchro = {
  hub: splined(24, 0.27, -0.07, 0.07, 0.118),
  ring: merge(splined(24, 0.28, -0.009, 0.009, 0.236), ringX(0.25, 0.236, -0.02, 0.012, 32)),
  sleeve: latheX([[-0.08, 0.284], [-0.08, 0.345], [-0.025, 0.345], [-0.025, 0.31], [0.025, 0.31], [0.025, 0.345], [0.08, 0.345], [0.08, 0.284]]),
};
/** Place d'une bague de chaque côté du moyeu. */
export const RING_AT = 0.087;

/** Fourchette centrée en x = 0, du manchon à l'axe commun. */
function selector([y, z]: readonly [number, number], r: number, boss: P2) {
  const [dy, dz] = [RY - y, RZ - z];
  const length = Math.hypot(dy, dz);
  return merge(
    plate(sector(r, r + 0.085, 1.5, 28), [], -0.02, 0.02),
    box(0.04, length - r - 0.12, 0.13, [0, (length + r) / 2 - 0.02, 0], 0.015),
    ringX(0.11, 0.062, ...boss, 28).translate(0, length, 0),
  )
    .rotateX(Math.atan2(dz, dy))
    .translate(0, y, z);
}
export const selectors = {
  low: selector(AXES.output, 0.313, [-0.06, 0.24]),
  mid: selector(AXES.output, 0.313, [-0.24, 0.06]),
  high: selector(AXES.input, 0.313, [-0.14, 0.05]),
  reverse: selector(AXES.idler, 0.123, [-0.05, 0.1]),
};
export const rail = rod([1.17, RY, RZ], [3.4, RY, RZ], 0.058);

export const rolling = (ri: number, ro: number, x0: number, x1: number, n = 12) => {
  const mid = (ri + ro) / 2;
  const t = (ro - ri) * 0.26;
  return {
    rings: merge(ringX(ro, ro - t, x0, x1), ringX(ri + t, ri, x0, x1)),
    balls: merge(...around(n, (a) => ball((ro - ri) * 0.25, [(x0 + x1) / 2, mid, 0], 10).rotateX(a))),
  };
};
export const boxBearings = [
  { axis: AXES.input, x: 1.15, geo: rolling(0.117, 0.255, 1.1, 1.2), shaft: "input" },
  { axis: AXES.output, x: 1.15, geo: rolling(0.127, 0.255, 1.1, 1.2), shaft: "output" },
  { axis: AXES.input, x: 3, geo: rolling(0.117, 0.255, 2.97, 3.045), shaft: "input" },
  { axis: AXES.output, x: 3, geo: rolling(0.127, 0.255, 2.97, 3.045), shaft: "output" },
] as const;

/* ---------- Commande ---------- */

/** Levier, origine à sa rotule. */
export const lever = {
  stick: merge(rod([0, -0.5, 0], [0, 2.25, -0.15], 0.055, 0.045), ball(0.12, [0, 0, 0]), ball(0.075, [0, -0.5, 0])),
  knob: latheY([[0, 2.2], [0.1, 2.2], [0.19, 2.35], [0.2, 2.5], [0.13, 2.6], [0, 2.62]]).translate(0, 0, -0.15),
  boot: latheY([[0.07, 0.75], [0.1, 0.75], [0.2, 0.5], [0.24, 0.42], [0.36, 0.25], [0.4, 0.15], [0.56, 0], [0.5, 0], [0.34, 0.14]]),
};
export const leverBase = merge(ringY(0.6, 0.14, -0.06, 0.02), box(0.5, 0.24, 0.5, [0, -0.16, 0], 0.05));
export const LEVER: P3 = [0, 0.8, -10.4];
/** Axe de sélection vertical, au-dessus de la boîte. */
export const PICK: P3 = [2.36, 2.02, 1.35];
export const shiftRod = merge(
  pipe([[0, 0.3, -10.4], [0, 0.3, -8], [0, 0.3, -4.4], [0.5, 1.3, -2.5], [1.6, 2.25, 0], [PICK[0] - 0.35, 2.38, PICK[2]]], 0.055, 110, 10, 0.4),
  ball(0.08, [PICK[0] - 0.35, 2.38, PICK[2]]),
);
/** Origine sur l'axe : bras vers la barre, doigt vers les fourchettes. */
export const picker = merge(
  rod([0, -0.16, 0], [0, 0.42, 0], 0.055),
  rod([0, 0.36, 0], [-0.35, 0.36, 0], 0.05, 0.04),
  rod([0, -0.1, 0], [0, -0.13, 0.14], 0.045, 0.035),
);

/** Pédale, origine à son axe. */
export const clutchPedal = {
  arm: merge(
    rod([-0.24, 0, 0], [0.24, 0, 0], 0.11),
    rod([0, 0, 0], [0, -1.9, 0.06], 0.085, 0.075),
    rod([0, -1.88, 0.06], [0, -4, -0.42], 0.075, 0.07),
    box(0.12, 0.3, 0.09, [-0.08, 0.2, 0], 0.02),
  ),
  pad: box(0.62, 0.42, 0.12, [0, -4.08, -0.5], 0.04).rotateX(0),
};
/** Secteur à rochet et ressort de rattrapage, à côté du bras. */
export const adjuster = {
  sector: merge(
    plate(sector(0.1, CPT.sector - 0.035, 1.35, 24), [], -0.05, 0.05),
    plate(sector(CPT.sector - 0.05, CPT.sector + 0.03, 1.35, 30), [], -0.075, -0.05),
    plate(sector(CPT.sector - 0.05, CPT.sector + 0.03, 1.35, 30), [], 0.05, 0.075),
    ...Array.from({ length: 13 }, (_, i) => box(0.05, 0.05, 0.03, [0.1, CPT.sector - 0.03, 0], 0.008).rotateX(-1.2 + i * 0.2)),
  ),
  spring: merge(...[0, 1, 2, 3].map((i) => ringX(0.17, 0.14, 0.09 + i * 0.045, 0.115 + i * 0.045, 28))),
  pawl: merge(box(0.06, 0.24, 0.08, [0.1, CPT.sector + 0.1, -0.05], 0.02), rod([0.02, 0.62, -0.05], [0.2, 0.62, -0.05], 0.04)),
};

const F = CPT.firewall;
/** Gaine, du tablier à la patte de la boîte. */
export const sheath = merge(
  pipe([[F.x, F.y, F.z], [4.3, 5.6, -2.2], [3.85, 4.7, -1.2], [3.9, 3.1, -0.4], [3.3, 2.6, 0.5], [2.4, 2.53, 0.98], STOP], 0.06, 150, 10),
);
export const sheathEnds = merge(rod([F.x, F.y, F.z - 0.12], [F.x, F.y, F.z + 0.2], 0.13, 0.1), rod([STOP[0] - 0.05, STOP[1], STOP[2]], [STOP[0] + 0.2, STOP[1], STOP[2]], 0.09, 0.08));
/** Brin nu entre le secteur et le tablier, puis repère qui montre son glissement. */
export const pedalStrand = rod([F.x, F.y, CPT.pedalPivot.z], [F.x, F.y, F.z], 0.024, 0.024, 10);
export const pedalFerrule = rod([F.x, F.y, F.z - 0.85], [F.x, F.y, F.z - 0.72], 0.05, 0.05, 16);
/** Brin de longueur 1 le long de X, étiré entre la fourchette et l'arrêt de gaine. */
export const forkStrand = rod([0, 0, 0], [1, 0, 0], 0.024, 0.024, 10);
export const forkFerrule = merge(rod([-0.12, 0, 0], [-0.05, 0, 0], 0.075, 0.075, 16), rod([-0.05, 0, 0], [0.12, 0, 0], 0.03, 0.03, 12));

/* ---------- Couple final et différentiel : autour de l'axe des roues ---------- */

export const attackPinion = spur(FINAL.pinion, STATION.crown, 0.2, 0.122);
export const crownWheel = merge(
  spur(FINAL.crown, STATION.crown, 0.18, 0.5),
  ...around(8, (a) => hexBolt([1.2, 0.58, 0], [1.26, 0.58, 0], 0.05).rotateX(a)),
);

const C = STATION.diff;
const cap = (s: 1 | -1) => {
  const at = (x: number, r: number): P2 => [C + s * x, r];
  return latheX([at(0.25, 0.2), at(0.25, 0.465), at(0.34, 0.465), at(0.4, 0.4), at(0.42, 0.205), at(0.36 + (s < 0 ? 0.32 : 0.12), 0.2), at(0.36 + (s < 0 ? 0.32 : 0.12), 0.145), at(0.3, 0.145)]);
};
export const diffCase = merge(
  cap(1),
  cap(-1),
  // Deux ponts portent l'axe ; les grandes fenêtres laissent voir les pignons.
  ...[0, Math.PI].map((a) => plate(sector(0.415, 0.465, 0.6), [], C - 0.27, C + 0.27).rotateX(a)),
  ringX(0.66, 0.4, 1.43, 1.49, 56),
);

/** Pignon conique centré sur le sommet commun ; tourné vers +X. */
function bevel(teeth: number, r: number, d: number, bore: number) {
  const m = (2 * r) / teeth;
  const ring = (k: number): P3[] => toothed(teeth, r - m * 0.55, r + m * 0.4).map(([z, y]) => [d * k, y * k, z * k]);
  return merge(loft([ring(0.62), ring(1)], true), ringX(r * 0.72, bore, d - 0.005, d + 0.05, 32));
}
const SIDE = { r: BEVEL.side * PER_TOOTH, d: BEVEL.planet * PER_TOOTH };
const sideGear = bevel(BEVEL.side, SIDE.r, SIDE.d, 0.11);
export const sideGears = {
  left: sideGear.clone().translate(C, 0, 0),
  right: sideGear.clone().rotateY(Math.PI).translate(C, 0, 0),
};
/** Un creux fait face à chaque planétaire. */
const planet = bevel(BEVEL.planet, SIDE.d, SIDE.r, 0.06).rotateX(Math.PI / BEVEL.planet);
export const planets = { top: planet.clone().rotateZ(Math.PI / 2), bottom: planet.clone().rotateZ(-Math.PI / 2) };
export const planetPin = rod([C, -0.46, 0], [C, 0.46, 0], 0.056);

export const diffBearings = { right: rolling(0.202, 0.355, 1.1, 1.2, 16), left: rolling(0.202, 0.355, 2.14, 2.235, 16) };
export const outputSeals = {
  right: latheX([[1.02, 0.113], [1.02, 0.2], [1.09, 0.205], [1.09, 0.14], [1.05, 0.113]]),
  left: latheX([[2.32, 0.133], [2.32, 0.195], [2.25, 0.195], [2.25, 0.155], [2.29, 0.133]]),
};

/* ---------- Demi-arbres : côté gauche, le droit est son symétrique ---------- */

const trefoil: P2[] = [0, 1, 2].flatMap((k) => {
  const a = (k / 3) * Math.PI * 2;
  const [w, end, core] = [0.092, 0.225, 0.15];
  const turn = ([y, z]: P2): P2 => [y * Math.sin(a) + z * Math.cos(a), y * Math.cos(a) - z * Math.sin(a)];
  const tip = Array.from({ length: 11 }, (_, i): P2 => {
    const t = -Math.PI / 2 + (i / 10) * Math.PI;
    return [end + w * Math.cos(t), w * Math.sin(t)];
  });
  const from = Math.asin(w / core);
  const arc = [0, 0.25, 0.5, 0.75, 1].map((t): P2 => {
    const b = from + t * ((Math.PI * 2) / 3 - 2 * from);
    return [core * Math.cos(b), core * Math.sin(b)];
  });
  return [...tip, ...arc].map(turn);
});
export const TULIP_END = 3.04;
/** Autour de l'axe du différentiel. */
export const tulip = merge(
  plate(circle(0, 0, 0.36, 48), [trefoil], 2.4, TULIP_END),
  latheX([[2.34, 0], [2.34, 0.2], [2.37, 0.34], [2.41, 0.36], [2.41, 0]]),
);
/** Queue de la tulipe gauche, cannelée dans le planétaire. */
export const tulipStem = merge(rod([1.99, 0, 0], [2.36, 0, 0], 0.13), splined(18, 0.112, 1.93, 2.02));

/** Origine au centre du tripode, +X vers la roue. */
export const tripod = merge(
  ringX(0.115, 0.07, -0.075, 0.075, 28),
  ...around(3, (a) => rod([0, 0.09, 0], [0, 0.27, 0], 0.045).rotateX(a)),
);
export const rollers = merge(...around(3, (a) => latheY([[0.048, 0.165], [0.08, 0.165], [0.09, 0.19], [0.09, 0.24], [0.08, 0.265], [0.048, 0.265]], 24).rotateX(a)));
export const halfShaft = merge(
  rod([-0.11, 0, 0], [0.16, 0, 0], 0.068),
  rod([0.14, 0, 0], [0.3, 0, 0], 0.068, 0.085),
  rod([0.3, 0, 0], [HALF_LENGTH - 0.3, 0, 0], 0.085),
  rod([HALF_LENGTH - 0.3, 0, 0], [HALF_LENGTH - 0.14, 0, 0], 0.085, 0.068),
  rod([HALF_LENGTH - 0.16, 0, 0], [HALF_LENGTH + 0.1, 0, 0], 0.068),
);
export const shaftSplines = merge(splined(18, 0.08, -0.085, 0.14), splined(18, 0.08, HALF_LENGTH - 0.14, HALF_LENGTH + 0.075));
export const stubSplines = splined(22, 0.112, 6.12, 6.95);
export const shaftClips = merge(ringX(0.1, 0.06, -0.098, -0.082, 24), ringX(0.1, 0.06, HALF_LENGTH + 0.08, HALF_LENGTH + 0.095, 24));

/** Joint extérieur : bol et fusée en coordonnées véhicule, le reste autour du centre du joint. */
const J = HALF.outer.x;
export const outerJoint = {
  bell: merge(
    latheX([[J - 0.2, 0.335], [J - 0.2, 0.395], [J + 0.06, 0.395], [J + 0.19, 0.27], [J + 0.19, 0], [J + 0.13, 0], [J + 0.13, 0.19], [J + 0.02, 0.33]]),
    rod([J + 0.18, 0, 0], [7.22, 0, 0], 0.1),
    rod([7.2, 0, 0], [7.42, 0, 0], 0.08),
  ),
  race: latheX([[-0.09, 0.07], [-0.09, 0.17], [0, 0.205], [0.09, 0.17], [0.09, 0.07]], 36),
  cage: latheX([[-0.1, 0.235], [-0.1, 0.27], [-0.06, 0.29], [0.06, 0.29], [0.1, 0.27], [0.1, 0.235]], 36),
  balls: merge(...around(6, (a) => ball(0.068, [0, 0.262, 0], 14).rotateX(a))),
};
export const nut = merge(hexBolt([7.3, 0, 0], [7.41, 0, 0], 0.14), rod([7.28, 0, 0], [7.31, 0, 0], 0.142));

/** Soufflet conique de longueur 1 le long de X. */
const boot = (wide: number, narrow: number, folds = 5) => {
  const at = (t: number) => 0.12 + t * 0.7;
  const r = (t: number) => wide + (narrow + 0.05 - wide) * t;
  const T = 0.016;
  const outer = Array.from({ length: folds }, (_, i): P2[] => [[at(i / folds), r(i / folds) - 0.05], [at((i + 0.5) / folds), r((i + 0.5) / folds)]]).flat();
  return latheX([[0, wide - 0.012], [0.1, wide - 0.012], ...outer, [0.86, narrow], [1, narrow], [1, narrow - T], [0.85, narrow - T], ...[...outer].reverse().map(([x, y]): P2 => [x, y - T]), [0.09, wide - 0.012 - T], [0, wide - 0.012 - T]], 40, 0.3);
};
export const innerBoot = boot(0.39, 0.105);
export const outerBoot = boot(0.42, 0.105);
/** Distances le long de l'arbre, depuis le centre de chaque joint, des petits colliers. */
export const BOOT = { inner: 1.2, outer: 1.12, innerFrom: TULIP_END - 0.08, outerFrom: 0.1 };
const clamp = (r: number, x: number) => merge(ringX(r + 0.012, r - 0.004, x - 0.025, x + 0.025, 40), box(0.05, 0.03, 0.07, [x, r + 0.018, 0], 0.01));
export const clamps = {
  tulip: clamp(0.38, BOOT.innerFrom + 0.04),
  bell: clamp(0.41, J - BOOT.outerFrom - 0.04),
  shaft: merge(clamp(0.107, BOOT.inner - 0.05), clamp(0.107, HALF_LENGTH - BOOT.outer + 0.05)),
};

/** Arbre intermédiaire droit, en coordonnées véhicule autour de l'axe du différentiel. */
export const midShaft = merge(rod([-2.36, 0, 0], [1.6, 0, 0], 0.11), rod([-2.0, 0, 0], [-1.9, 0, 0], 0.13), splined(18, 0.118, 1.54, 1.64));
const MID = -2.1;
export const midBearing = rolling(0.112, 0.225, MID - 0.06, MID + 0.06, 12);
export const midSupport = merge(
  ringX(0.29, 0.227, MID - 0.08, MID + 0.08),
  box(0.14, 0.2, 0.75, [MID, 0.36, 0.52], 0.04),
  box(0.2, 0.5, 0.1, [MID, 0.4, 0.86], 0.03),
);
export const midClip = ringX(0.135, 0.1, MID + 0.07, MID + 0.085, 24);
