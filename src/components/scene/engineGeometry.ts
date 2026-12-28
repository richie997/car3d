import type { BufferAttribute, BufferGeometry } from "three";
import { ACCESSORY_X, BELT_X, CAM, camAngle, camProfile, CHAIN, CHAIN_X, chainLoop, CRANK, CYLINDERS, LAG, type Loop, MAINS } from "@/lib/engine";
import { ball, box, circle, hexBolt, latheX, latheY, latheZ, loft, merge, type P2, type P3, pipe, plateXZ, plateYZ, ringX, ringY, rod, sector } from "./builders";
import { around, envelope, plate, toothed } from "./drivelineGeometry";

/**
 * Moteur pédagogique, dans son propre repère : X le long du vilebrequin, Y le long des cylindres.
 * Formes originales, dessinées pour montrer le principe ; aucune cote du K9K.
 */

/** Retourne une surface : parois intérieures visibles dans une coupe. */
export function inside(geo: BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of ["position", "normal"] as const) {
    const a = g.attributes[name] as BufferAttribute;
    for (let i = 0; i < a.count; i += 3) {
      const [x, y, z] = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)];
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
  const n = g.attributes.normal as BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

const [XA, XB] = [-3.1, -0.05];
/** Contour rectangulaire en [x, z]. */
const rect = (x0: number, x1: number, z: number): P2[] => [[x0, -z], [x1, -z], [x1, z], [x0, z]];
/** Couche horizontale entre deux hauteurs. */
const slab = (outline: P2[], holes: P2[][], y0: number, y1: number, bevel = 0.01) => plateXZ(outline, holes, y1 - y0, bevel).translate(0, (y0 + y1) / 2, 0);
const shell = (z: number, wall: number, y0: number, y1: number) => slab(rect(XA, XB, z), [rect(XA + wall, XB - wall, z - wall)], y0, y1);
const bores = CYLINDERS.map((x) => circle(x, 0, CRANK.bore, 40));
export const VALVE_X = 0.15;
const valves = CYLINDERS.flatMap((x) => [x - VALVE_X, x + VALVE_X]);
const passages = CYLINDERS.flatMap((x) => [[x + 0.36, 0.44], [x + 0.36, -0.44]] as P2[]).filter(([x]) => x < XB - 0.1).map(([x, z]) => circle(x, z, 0.045, 14));
const half = (r: number, from = 0): P2[] => Array.from({ length: 17 }, (_, i): P2 => [-r * Math.cos((i / 16) * Math.PI), from + r * Math.sin((i / 16) * Math.PI)]);

/* ---------- Bloc ---------- */

const DECK = CRANK.deck;
export const block = merge(
  ...CYLINDERS.map((x) => ringY(0.36, CRANK.bore, 0.74, DECK, 44).translate(x, 0, 0)),
  shell(0.62, 0.08, 0.72, DECK - 0.07),
  slab(rect(XA, XB, 0.62), [...bores, ...passages], DECK - 0.08, DECK),
  slab(rect(XA, XB, 0.86), bores, 0.68, 0.76),
  ...[1, -1].map((s) => box(XB - XA, 1.04, 0.08, [(XA + XB) / 2, 0.2, s * 0.82], 0.02)),
  ...MAINS.map((x) => plateYZ([[-0.8, 0], ...half(0.275), [0.8, 0], [0.8, 0.7], [-0.8, 0.7]], [], 0.12, 0.008).translate(x, 0, 0)),
  // Bossage du palier intermédiaire de transmission, puis nervures.
  box(0.3, 0.42, 0.28, [-2.1, -0.1, -0.97], 0.04),
  ...[-2.7, -1.94, -1.22, -0.45].map((x) => box(0.06, 0.6, 0.06, [x, 1.4, -0.64], 0.02)),
);
export const caps = merge(
  ...MAINS.map((x) => plateYZ([[-0.5, 0], [-0.5, -0.24], [-0.3, -0.37], [0.3, -0.37], [0.5, -0.24], [0.5, 0], ...half(0.275).map(([z, y]): P2 => [-z, -y])], [], 0.14, 0.01).translate(x, 0, 0)),
  ...MAINS.flatMap((x) => [0.39, -0.39].map((z) => hexBolt([x, -0.28, z], [x, -0.37, z], 0.06))),
);
const halves = (ri: number, ro: number, x: number, w: number) => [0, Math.PI].map((a) => plate(sector(ri, ro, Math.PI / 2 - 0.03, 20), [], x - w / 2, x + w / 2).rotateX(a));
export const mainShells = merge(...MAINS.flatMap((x) => halves(0.243, 0.274, x, 0.11)));
export const thrust = merge(...[-1, 1].flatMap((s) => [0, Math.PI].map((a) => plate(sector(0.25, 0.4, 1.35, 20), [], -0.0165, 0.0165).rotateX(a).translate(MAINS[2] + s * 0.0785, 0, 0))));

/* ---------- Équipage mobile ---------- */

const web = (s: number) => envelope([[0.4 * s, 0, 0.25], [0, 0, 0.31], [-0.27 * s, 0.12, 0.3], [-0.27 * s, -0.12, 0.3]]);
const side = LAG.map((lag) => Math.round(Math.cos(lag)));
export const crank = merge(
  ...CYLINDERS.flatMap((x, i) => [-1, 1].map((d) => plate(web(side[i]), [], x + d * 0.185 - 0.07, x + d * 0.185 + 0.07))),
  rod([-0.06, 0, 0], [0, 0, 0], 0.3),
  rod([-3.2, 0, 0], [-3.6, 0, 0], 0.13),
);
export const journals = merge(...[[-0.25, -0.05], [-0.97, -0.75], [-1.69, -1.47], [-2.41, -2.19], [-3.21, -2.91]].map(([a, b]) => rod([a, 0, 0], [b, 0, 0], 0.24, 0.24, 36)));
export const pins = merge(...CYLINDERS.map((x, i) => rod([x - 0.12, 0.4 * side[i], 0], [x + 0.12, 0.4 * side[i], 0], 0.21, 0.21, 32)));
export const drillings = merge(...CYLINDERS.map((x, i) => pipe([[x + 0.36, 0, 0], [x + 0.2, 0.2 * side[i], 0], [x, 0.4 * side[i], 0], [x, 0.59 * side[i], 0]], 0.028, 24, 8)));

/** Bielle : origine au maneton, pied à la distance L. */
const L = CRANK.rod;
export const conrod = merge(
  plate(sector(0.236, 0.31, Math.PI / 2, 20), [], -0.09, 0.09),
  ...[1, -1].map((s) => box(0.16, 0.14, 0.1, [0, 0.07, s * 0.32], 0.02)),
  loft([[-0.055, 0.27, 0.15], [-0.05, 0.6, 0.1], [-0.05, L - 0.12, 0.08]].map(([x, y, z]): P3[] => [[x, y, -z], [-x, y, -z], [-x, y, z], [x, y, z]]), true),
  ringX(0.155, 0.096, -0.07, 0.07, 32).translate(0, L, 0),
);
export const rodCap = merge(
  plate(sector(0.236, 0.31, Math.PI / 2, 20), [], -0.09, 0.09).rotateX(Math.PI),
  ...[1, -1].map((s) => merge(box(0.16, 0.12, 0.1, [0, -0.065, s * 0.32], 0.02), hexBolt([0, -0.12, s * 0.32], [0, -0.18, s * 0.32], 0.045))),
);
export const rodShells = merge(...halves(0.213, 0.235, 0, 0.16));

/** Piston : origine sur son axe. */
const P = 0.312;
const G = 0.286;
export const piston = merge(
  latheY([[0, 0.27], [0.1, 0.25], [0.17, 0.29], [0.16, 0.4], [P, 0.4], [P, 0.36], [G, 0.36], [G, 0.33], [P, 0.33], [P, 0.3], [G, 0.3], [G, 0.27], [P, 0.27], [P, 0.235], [G, 0.235], [G, 0.195], [P, 0.195], [P, -0.3], [0.265, -0.3], [0.265, 0.12], [0, 0.13]], 48, 0.4),
  ...[-1, 1].map((s) => ringX(0.15, 0.094, s * 0.19 - 0.09, s * 0.19 + 0.09, 28)),
);
export const pistonRings = merge(...[[0.33, 0.36], [0.27, 0.3], [0.195, 0.235]].map(([a, b]) => ringY(0.319, G, a + 0.003, b - 0.003, 48)));
export const wristPin = ringX(0.093, 0.045, -0.27, 0.27, 28);

/* ---------- Culasse ---------- */

export const headGasket = slab(rect(XA, XB, 0.62), [...bores, ...passages], DECK, DECK + 0.03, 0);
const HEAD = DECK + 0.03;
const bearingX = [-0.13, -0.86, -1.58, -2.3, -2.93, -3.06];
export const CAM_Y = CAM.y;
export const head = merge(
  shell(0.6, 0.09, HEAD, 2.95),
  slab(rect(XA, XB, 0.6), [...valves.map((x) => circle(x, 0, 0.105, 24)), ...CYLINDERS.map((x) => circle(x, 0.16, 0.05, 14))], HEAD, 2.3),
  slab(rect(XA, XB, 0.6), [...valves.map((x) => circle(x, 0, 0.046, 16)), ...CYLINDERS.map((x) => circle(x, 0.25, 0.09, 16))], 2.46, 2.56),
  slab(rect(XA, XB, 0.6), [...valves.map((x) => circle(x, 0, 0.137, 26)), ...CYLINDERS.map((x) => circle(x, 0.42, 0.1, 16))], 2.86, 2.94),
  ...bearingX.map((x) => plateYZ([[-0.24, 2.93], [0.24, 2.93], [0.24, CAM_Y], ...half(0.148).map(([z, y]): P2 => [-z, CAM_Y - y]), [-0.24, CAM_Y]], [], 0.1, 0.006).translate(x, 0, 0)),
  ...bearingX.map((x) => plateYZ([[-0.24, CAM_Y], ...half(0.148, CAM_Y), [0.24, CAM_Y], [0.2, CAM_Y + 0.21], [-0.2, CAM_Y + 0.21]], [], 0.1, 0.006).translate(x, 0, 0)),
  // Brides des conduits d'admission, à l'avant, et d'échappement, à l'arrière.
  ...CYLINDERS.flatMap((x) => [box(0.3, 0.26, 0.05, [x - VALVE_X, 2.5, 0.62], 0.02), box(0.3, 0.26, 0.05, [x + VALVE_X, 2.5, -0.62], 0.02)]),
);
export const headCover = merge(
  shell(0.56, 0.07, 2.95, 3.62),
  slab(rect(XA, XB, 0.56), [], 3.6, 3.68, 0.02),
  ...CYLINDERS.map((x) => box(0.1, 0.05, 0.9, [x + 0.36, 3.7, 0], 0.02)),
  ringY(0.17, 0.09, 3.66, 3.78, 28).translate(-2.3, 0, 0.1),
  latheY([[0, 3.76], [0.2, 3.76], [0.2, 3.84], [0, 3.86]], 28).translate(-2.3, 0, 0.1),
);

/* ---------- Distribution interne ---------- */

export const camshaft = merge(rod([-3.24, 0, 0], [-0.06, 0, 0], 0.1), ...bearingX.map((x) => ringX(0.145, 0.09, x - 0.055, x + 0.055, 32)));
const profile = camProfile();
export const lobes = merge(
  ...CYLINDERS.flatMap((x, i) => (["inlet", "exhaust"] as const).map((v) => plateYZ(profile, [], 0.17, 0.006).rotateX(camAngle(i, v)).translate(x + (v === "inlet" ? -VALVE_X : VALVE_X), 0, 0))),
);
const valve = (r: number) => latheY([[0, HEAD], [r, HEAD], [r, HEAD + 0.02], [0.034, HEAD + 0.12], [0.022, HEAD + 0.18], [0.022, 3.03], [0, 3.03]], 30, 0.4);
export const inletValve = valve(0.13);
export const exhaustValve = valve(0.115);
export const guides = merge(...valves.map((x) => ringY(0.045, 0.024, 2.4, 2.74, 20).translate(x, 0, 0)));
export const SPRING = { top: 2.93, seat: 2.58 };
export const retainer = merge(ringY(0.1, 0.03, 2.93, 2.955, 26), latheY([[0.023, 2.945], [0.05, 2.945], [0.036, 3], [0.023, 3]], 20));
export const tappet = latheY([[0, 3.06], [0.128, 3.06], [0.135, 3.05], [0.135, 2.87], [0.118, 2.87], [0.118, 3.03], [0, 3.03]], 30);

/* ---------- Lubrification ---------- */

export const sump = merge(shell(0.84, 0.06, -1.14, -0.32), slab(rect(XA, XB, 0.84), [], -1.2, -1.12, 0.02), slab(rect(XA, XB, 0.9), [rect(XA + 0.1, XB - 0.1, 0.76)], -0.34, -0.29));
export const drain = merge(hexBolt([-1.2, -1.2, -0.5], [-1.2, -1.29, -0.5], 0.08), ringY(0.1, 0.05, -1.215, -1.2, 24).translate(-1.2, 0, -0.5));
const OP = CHAIN.pump.at;
export const strainer = merge(
  pipe([[-2.95, OP[1] - 0.14, OP[0]], [-2.7, -0.95, 0.1], [-2.3, -0.96, 0.05]], 0.05, 40, 10),
  latheY([[0, -0.92], [0.06, -0.92], [0.2, -1.02], [0.2, -1.07], [0, -1.07]], 28).translate(-2.25, 0, 0.05),
);
const GEARS: P2 = [OP[0], OP[0] - 0.27];
const pumpShape = (r: number) => envelope(GEARS.map((z): [number, number, number] => [OP[1], z, r]));
export const oilPump = merge(plate(pumpShape(0.2), [pumpShape(0.155)], -3, -2.88), plate(pumpShape(0.2), [], -2.88, -2.84), box(0.12, 0.42, 0.2, [-2.93, OP[1] + 0.4, OP[0] - 0.13], 0.03));
export const pumpGear = plate(toothed(10, 0.105, 0.15), [], -2.99, -2.89);
export const PUMP_GEARS = GEARS;
export const pumpShaft = rod([-3.2, 0, 0], [-2.88, 0, 0], 0.04);
export const sprocket = (teeth: number, r: number, x: number, w: number, bore: number) => plate(toothed(teeth, r - 0.025, r + 0.008), [circle(0, 0, bore, 24)], x - w / 2, x + w / 2);
export const chainCrank = sprocket(17, CHAIN.crank.r, CHAIN_X, 0.03, 0.125);
export const chainPump = sprocket(15, CHAIN.pump.r, CHAIN_X, 0.03, 0.04);

/** Ruban fermé qui suit une boucle dans le plan [z, y]. */
export function band(loop: Loop, x: number, width: number, thick: number, n = 200) {
  const rows = Array.from({ length: n + 1 }, (_, i): P3[] => {
    const { p, t } = loop.at((i / n) * loop.length);
    const [nz, ny] = [-t[1] * (thick / 2), t[0] * (thick / 2)];
    return [[x - width / 2, p[1] - ny, p[0] - nz], [x + width / 2, p[1] - ny, p[0] - nz], [x + width / 2, p[1] + ny, p[0] + nz], [x - width / 2, p[1] + ny, p[0] + nz]];
  });
  return loft(rows);
}
export const chainBand = band(chainLoop, CHAIN_X, 0.045, 0.018, 90);

const FILTER: P3 = [-1.75, 0.35, 0];
export const GALLERY: P3 = [0, 0.52, 0.5];
export const galleries = merge(
  rod([-3, GALLERY[1], GALLERY[2]], [-0.12, GALLERY[1], GALLERY[2]], 0.045, 0.045, 14),
  ...MAINS.map((x) => rod([x, GALLERY[1], GALLERY[2]], [x, 0.2, 0.18], 0.03, 0.03, 10)),
  pipe([[-0.14, GALLERY[1], GALLERY[2]], [-0.14, 1.2, 0.5], [-0.14, 2.6, 0.5], [-0.14, 3.1, 0.3], [-0.14, CAM_Y, 0.16]], 0.032, 60, 8, 0.2),
  pipe([[-2.94, OP[1] + 0.1, OP[0]], [-2.8, -0.2, 0.7], [-2.2, 0.2, 0.86], [-1.75, 0.35, 0.92]], 0.042, 50, 10, 0.3),
  rod([-1.75, 0.45, 0.9], [-1.75, GALLERY[1], GALLERY[2]], 0.042, 0.042, 12),
);
export const oilFilter = latheZ([[0, 0.97], [0.27, 0.97], [0.29, 1], [0.29, 1.42], [0.24, 1.5], [0, 1.5]], 40).translate(...FILTER);
export const filterBase = latheZ([[0, 0.86], [0.2, 0.86], [0.24, 0.97], [0, 0.97]], 32).translate(...FILTER);

/** Compartiment de chaîne, fermé côté distribution. */
const CASE: P2[] = [[-0.8, 0.7], [-0.8, -0.3], [-0.3, -1.05], [0.42, -1.05], [0.8, -0.3], [0.8, 0.7]];
const INNER: P2[] = [[-0.72, 0.62], [-0.72, -0.28], [-0.26, -0.97], [0.38, -0.97], [0.72, -0.28], [0.72, 0.62]];
export const carrier = merge(plateYZ(CASE, [INNER], 0.08, 0.006).translate(-3.145, 0, 0), plateYZ(CASE, [circle(0, 0, 0.18, 30)], 0.03, 0.006).translate(-3.2, 0, 0));
export const frontSeal = latheX([[-3.23, 0.131], [-3.23, 0.178], [-3.19, 0.178], [-3.19, 0.15], [-3.205, 0.131]]);
export const rearSeal = latheX([[-0.055, 0.302], [-0.055, 0.38], [-0.02, 0.38], [-0.02, 0.33], [-0.035, 0.302]]);

const V = [-0.05, -0.02, 0.01, 0.04].flatMap((x): P2[] => [[ACCESSORY_X + x, 0.42], [ACCESSORY_X + x + 0.015, 0.395]]);
export const accessoryPulley = merge(
  latheX([[ACCESSORY_X - 0.06, 0.36], [ACCESSORY_X - 0.06, 0.42], ...V, [ACCESSORY_X + 0.06, 0.42], [ACCESSORY_X + 0.06, 0.36]], 48, 0.2),
  ringX(0.37, 0.1, ACCESSORY_X - 0.03, ACCESSORY_X + 0.03, 40),
  ringX(0.17, 0.1, ACCESSORY_X - 0.05, ACCESSORY_X + 0.09, 30),
  hexBolt([ACCESSORY_X - 0.03, 0, 0], [ACCESSORY_X - 0.065, 0, 0], 0.1),
  // Repère blanc du mouvement.
  ball(0.03, [ACCESSORY_X - 0.035, 0.28, 0], 10),
);

/* ---------- Supports, dans le repère du véhicule ---------- */

const bush = (at: P3) => ({
  metal: merge(ringY(0.34, 0.26, -0.18, 0.18, 32).translate(...at), rod([at[0], at[1] - 0.2, at[2]], [at[0], at[1] + 0.24, at[2]], 0.09)),
  rubber: ringY(0.26, 0.09, -0.15, 0.15, 32).translate(...at),
});
const right = bush([-3.95, 2.5, 0.6]);
const left = bush([3.95, 2.5, 1.5]);
export const mounts = {
  metal: merge(
    right.metal,
    left.metal,
    rod([-3.7, 2.55, 0.65], [-3.1, 3, 1], 0.12, 0.14),
    box(0.6, 0.12, 0.5, [-3.95, 2.3, 0.6], 0.03),
    rod([3.7, 2.5, 1.5], [3.1, 1.95, 1.5], 0.12, 0.16),
    box(0.6, 0.12, 0.5, [3.95, 2.3, 1.5], 0.03),
    rod([-0.9, 0.35, 1.05], [-0.7, -0.5, -0.45], 0.07),
    ringX(0.17, 0.1, -1.02, -0.8, 28).translate(0, 0.35, 1.05),
    ringX(0.2, 0.12, -0.82, -0.58, 28).translate(0, -0.52, -0.5),
  ),
  rubber: merge(right.rubber, left.rubber, ringX(0.12, 0.04, -0.8, -0.6, 24).translate(0, -0.52, -0.5)),
};

/** Couronnes dentées de la courroie de distribution. */
export const timingWheel = (teeth: number, r: number, bore: number, spokes = 0) =>
  merge(
    plate(toothed(teeth, r - 0.03, r - 0.004), [circle(0, 0, spokes ? r * 0.78 : bore, 40)], BELT_X - 0.075, BELT_X + 0.075),
    ringX(r + 0.02, r - 0.05, BELT_X + 0.075, BELT_X + 0.09, 48),
    ...(spokes ? [ringX(r * 0.36, bore, BELT_X - 0.05, BELT_X + 0.05, 30), ...around(spokes, (a) => box(0.06, r * 0.56, 0.1, [BELT_X, r * 0.55, 0], 0.015).rotateX(a))] : []),
    ball(0.022, [BELT_X - 0.07, r * 0.88, 0], 10),
  );
