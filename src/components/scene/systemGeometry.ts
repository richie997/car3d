import type { BufferGeometry } from "three";
import { BELT, BELT_X, beltLoop, CYLINDERS, EPT, inCar, onInjector } from "@/lib/engine";
import { ball, box, circle, hexBolt, latheX, latheY, latheZ, loft, merge, type P2, type P3, pipe, plateXZ, plateYZ, ringX, ringY, ringZ, rod, route } from "./builders";
import { around, envelope, plate } from "./drivelineGeometry";
import { band, inside, timingWheel, VALVE_X } from "./engineGeometry";

/**
 * Distribution, injection, suralimentation, refroidissement et échappement.
 * Repère du moteur pour ce qui y est vissé, repère du véhicule pour le reste.
 * Formes et trajets originaux, choisis pour être lisibles : aucun plan constructeur.
 */

/** Plaque perpendiculaire à Z, contour en [x, y]. */
export const plateXY = (outline: P2[], holes: P2[][], thickness: number, bevel = 0.02) => plateYZ(outline, holes, thickness, bevel).rotateY(Math.PI / 2);
/** Ruban plat qui suit une ligne du plan [z, y], centré en x. */
export function ribbon(x: number, points: P2[], width: number, thick: number) {
  return loft(
    points.map(([z, y], i): P3[] => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nz, ny] = [(-(b[1] - a[1]) / l) * (thick / 2), ((b[0] - a[0]) / l) * (thick / 2)];
      return [[x - width / 2, y - ny, z - nz], [x + width / 2, y - ny, z - nz], [x + width / 2, y + ny, z + nz], [x - width / 2, y + ny, z + nz]];
    }),
    true,
  );
}
/** Colliers serrés aux deux bouts d'une durite. */
const collar = (at: P3, toward: P3, r: number) => {
  const d = Math.hypot(...at.map((v, i) => toward[i] - v)) || 1;
  const on = (s: number): P3 => at.map((v, i) => v + ((toward[i] - v) / d) * s) as P3;
  return rod(on(0.08), on(0.16), r + 0.02, r + 0.02, 24);
};
export const collars = (points: P3[], r: number) => merge(collar(points[0], points[1], r), collar(points[points.length - 1], points[points.length - 2], r));

/* ---------- Distribution : repère du moteur ---------- */

const OUT = BELT_X;
export const belt = band(beltLoop, OUT, 0.13, 0.03, 260);
export const crankSprocket = timingWheel(20, BELT.crank.r, 0.13);
export const camWheel = timingWheel(40, BELT.cam.r, 0.06, 5);
export const pumpWheel = timingWheel(32, BELT.pump.r, 0.055, 4);
const roller = (r: number) => ({
  wheel: merge(ringX(r, r * 0.62, OUT - 0.08, OUT + 0.08, 40), ringX(r * 0.45, r * 0.3, OUT - 0.07, OUT + 0.07, 28), ball(0.02, [OUT - 0.08, r * 0.8, 0], 8)),
  core: merge(rod([OUT - 0.09, 0, 0], [-3.12, 0, 0], r * 0.3), hexBolt([OUT - 0.09, 0, 0], [OUT - 0.02, 0, 0], r * 0.42)),
});
export const tensioner = { ...roller(BELT.tensioner.r), arm: merge(plate(envelope([[0, 0, 0.1], [0.2, 0.05, 0.05]]), [], -3.21, -3.17), box(0.03, 0.05, 0.14, [-3.22, -0.12, 0.05], 0.01)) };
export const idler = roller(BELT.idler.r);
const PUMP_R = BELT.water.r;
export const waterPump = {
  pulley: merge(timingWheel(26, PUMP_R, 0.05, 4), rod([-3.36, 0, 0], [-2.96, 0, 0], 0.04)),
  body: merge(ringX(0.3, 0.07, -3.2, -3.12, 36), ringX(0.15, 0.06, -3.24, -3.1, 28), ...around(5, (a) => hexBolt([-3.24, 0.26, 0], [-3.19, 0.26, 0], 0.03).rotateX(a))),
  rotor: merge(ringX(0.2, 0.04, -3.1, -3.08, 32), ...around(7, (a) => box(0.09, 0.15, 0.02, [-3.03, 0.12, 0], 0.005).rotateX(a))),
};
const COVER: [number, number, number][] = Object.values(BELT).map(({ at, r }) => [at[1], at[0], r + 0.05]);
export const timingCover = merge(plate(envelope(COVER), [envelope(COVER, 0.035)], -3.385, -3.215), plate(envelope(COVER), [circle(0, 0, 0.17, 30)], -3.41, -3.38), ...[[1.9, 0.75], [2.6, 0.5], [0.5, 0.75]].map(([y, z]) => hexBolt([-3.43, y, z], [-3.4, y, z], 0.045)));

/* ---------- Injection : repère du moteur ---------- */

/** Pompe haute pression : origine sur son axe, abscisses réelles. */
const HX = EPT.pump[0];
export const PISTON_X = HX;
/** Rayon intérieur de la came à quatre bossages, à l'angle a. */
export const camRing = (a: number) => 0.142 + 0.016 * Math.cos(4 * a);
export const hpPump = {
  body: merge(
    latheX([[-3.1, 0.09], [-3.1, 0.42], [-3.04, 0.42], [-3.02, 0.35], [-2.16, 0.35], [-2.1, 0.3], [-2.1, 0.1], [-2.42, 0.1], [-2.42, 0.235], [-2.92, 0.235], [-2.92, 0.09]], 48),
    ...around(3, (a) => merge(ringX(0.1, 0.045, -3.1, -3.03, 20).translate(0, 0.45, 0), hexBolt([-3.15, 0.45, 0], [-3.1, 0.45, 0], 0.06)).rotateX(a + 0.5)),
    // Raccords d'arrivée, de retour et de sortie haute pression.
    rod([-2.3, 0.3, 0.1], [-2.3, 0.46, 0.16], 0.055),
    rod([-2.75, 0.32, 0], [-2.75, 0.47, 0], 0.05),
    hexBolt([-2.32, 0.05, 0.3], [-2.32, 0.1, 0.46], 0.075),
  ),
  head: rod([-2.72, 0, 0], [-2.1, 0, 0], 0.095, 0.095, 32),
  shaft: merge(rod([-3.39, 0, 0], [-2.86, 0, 0], 0.07), rod([-2.88, 0, 0], [-2.82, 0, 0], 0.215, 0.215, 40)),
  ring: plate(circle(0, 0, 0.215, 48), [Array.from({ length: 64 }, (_, i): P2 => {
    const a = (i / 64) * Math.PI * 2;
    return [camRing(a) * Math.sin(a), camRing(a) * Math.cos(a)];
  })], -2.83, -2.47),
  vane: merge(ringX(0.16, 0.07, -3, -2.94, 32), ...around(4, (a) => box(0.05, 0.05, 0.02, [-2.97, 0.175, 0], 0.004).rotateX(a))),
  /** Piston posé sur l'axe, prolongé vers +Y ; le galet finit à un rayon de 1. */
  plunger: rod([0, -0.075, 0], [0, -0.02, 0], 0.036, 0.036, 20),
  shoe: merge(box(0.12, 0.02, 0.09, [0, -0.022, 0], 0.005), rod([-0.055, -0.013, 0], [0.055, -0.013, 0], 0.013, 0.013, 14)),
  duct: merge(rod([-2.6, 0, 0], [-2.12, 0, 0], 0.024, 0.024, 12), rod([-2.32, 0, 0], [-2.32, 0.04, 0.32], 0.018, 0.018, 10)),
};
/** Actuateur de débit, dressé sur l'arrière de la pompe. */
export const actuator = {
  body: merge(latheY([[0.06, 0.3], [0.13, 0.3], [0.13, 0.72], [0.1, 0.76], [0, 0.76], [0, 0.7], [0.1, 0.7], [0.1, 0.36], [0.06, 0.36]], 32), box(0.14, 0.13, 0.17, [0, 0.62, 0.17], 0.02)).translate(-2.5, 0, 0),
  coil: ringY(0.095, 0.05, 0.42, 0.66, 30).translate(-2.5, 0, 0),
  valve: rod([0, 0.24, 0], [0, 0.6, 0], 0.036, 0.036, 18).translate(-2.5, 0, 0),
};

const [, RY, RZ] = EPT.rail;
export const rail = merge(rod([-2.92, RY, RZ], [-0.34, RY, RZ], 0.1, 0.1, 28), ...CYLINDERS.map((x) => hexBolt([x, RY, RZ], [x, RY + 0.15, RZ - 0.04], 0.055)), ...[-2.3, -0.86].map((x) => box(0.14, 0.12, 0.44, [x, RY - 0.12, RZ - 0.22], 0.02)));
export const railSensor = merge(hexBolt([-0.34, RY, RZ], [-0.26, RY, RZ], 0.1), rod([-0.27, RY, RZ], [-0.12, RY, RZ], 0.07), box(0.1, 0.12, 0.12, [-0.08, RY, RZ], 0.02));
const HP_LINE: P3[] = [[-2.32, 1.32, 1.6], [-2.32, 1.6, 1.68], [-2.5, 2.3, 1.62], [-2.62, 2.7, 1.4], [-2.62, RY - 0.05, RZ + 0.1]];
export const hpLine = merge(pipe(HP_LINE, 0.032, 60, 10, 0.3), hexBolt(HP_LINE[0], [-2.32, 1.44, 1.63], 0.065), hexBolt([-2.62, RY - 0.17, RZ + 0.19], [-2.62, RY - 0.06, RZ + 0.1], 0.06));
const ENTRY = 1.24;
const injectorLine = (x: number): P3[] => {
  const [, y, z] = onInjector(x, ENTRY);
  return [[x, RY + 0.15, RZ - 0.04], [x, RY + 0.36, RZ - 0.06], [x + 0.06, y + 0.24, z + 0.26], [x, y + 0.05, z + 0.11]];
};
export const injectorLines = merge(...CYLINDERS.map((x) => merge(pipe(injectorLine(x), 0.026, 40, 8, 0.4), hexBolt([x, RY + 0.13, RZ - 0.04], [x, RY + 0.24, RZ - 0.05], 0.05))));

/** Injecteur : origine au nez, Y vers la tête. */
export const injector = {
  body: merge(
    latheY([[0.014, 0.02], [0.034, 0.02], [0.038, 0.2], [0.062, 0.24], [0.062, 0.56], [0.088, 0.62], [0.088, 1.06], [0.04, 1.06], [0.04, 0.6], [0.024, 0.5], [0.024, 0.12], [0.014, 0.06]], 28),
    latheY([[0.074, 1.06], [0.088, 1.06], [0.1, 1.1], [0.1, 1.42], [0.06, 1.48], [0, 1.48], [0, 1.42], [0.074, 1.4]], 28),
    hexBolt([0, 1.2, 0.08], [0, 1.23, 0.17], 0.05),
  ),
  coil: ringY(0.072, 0.034, 1.14, 1.36, 28),
  needle: merge(rod([0, 0.03, 0], [0, 0.12, 0], 0.003, 0.013, 14), rod([0, 0.12, 0], [0, 0.98, 0], 0.013, 0.02, 14), rod([0, 0.98, 0], [0, 1.1, 0], 0.036, 0.036, 18)),
  fuel: merge(ringY(0.022, 0.0145, 0.1, 0.56, 18), rod([0.055, 0.6, 0], [0.055, 1.05, 0], 0.012, 0.012, 8)),
  plug: box(0.12, 0.12, 0.13, [0, 1.52, 0.02], 0.02),
};
export const injectorSeal = merge(ringY(0.058, 0.036, 0.2, 0.225, 24), box(0.16, 0.05, 0.28, [0, 1.09, -0.12], 0.015), hexBolt([0, 1.02, -0.2], [0, 1.16, -0.2], 0.04));
export const spray = merge(...around(6, (a) => rod([0, 0, 0], [0.2, -0.1, 0], 0.006, 0.035, 8).rotateY(a)));

const top = (x: number) => inCar(onInjector(x, 1.4));
/** Retour du gazole : injecteurs, puis tablier. Repère du véhicule. */
export const RETURN_HOSE: P3[] = [...[...CYLINDERS].flatMap((x, i): P3[] => {
  const [a, b, c] = top(x);
  const point: P3 = [a, b + 0.06, c + 0.1];
  return i < 3 ? [point, [a - 0.36, b + 0.18, c + 0.14]] : [point];
}), [-3.15, 4.75, 1.4], [-3.3, 4.7, -0.6], [-2.7, 4.3, -2.3], [-2.05, 3.6, -2.8]];
export const returnHose = merge(pipe(RETURN_HOSE, 0.036, 150, 8, 0.4), pipe([inCar([-2.75, 1.67, 1.15]), [-2.9, 3.6, 2.35], [-3.1, 4.4, 1.9], [-3.15, 4.75, 1.4]], 0.032, 50, 8));

/* ---------- Carburant : repère du véhicule ---------- */

/** Profil du réservoir en [z, y] : il épouse la remontée du plancher. */
export const TANK: P2[] = [[-18.6, 0.24], [-18.6, 0.4], [-19, 0.98], [-19.4, 1.52], [-19.8, 1.75], [-21.3, 1.75], [-21.36, 0.3], [-21.2, 0.2], [-18.7, 0.2]];
export const tank = merge(plateYZ(TANK, [], 5.2, 0.08), ringY(0.42, 0.3, 1.74, 1.8, 36).translate(-0.9, 0, -19.8), ...[-1.7, 0.6, 1.7].map((x) => box(0.16, 0.05, 2.3, [x, 0.2, -20], 0.02)));
const M: P3 = [-0.9, 0, -19.8];
export const gauge = merge(
  latheY([[0, 1.8], [0.38, 1.8], [0.38, 1.86], [0.2, 1.9], [0, 1.9]], 36).translate(...M),
  rod([-0.98, 0.35, -19.8], [-0.98, 1.82, -19.8], 0.05),
  latheY([[0, 0.28], [0.2, 0.28], [0.2, 0.55], [0, 0.55]], 28).translate(-0.98, 0, -19.8),
  rod([-0.98, 0.9, -19.8], [-0.35, 0.72, -20.3], 0.018),
  box(0.4, 0.14, 0.2, [-0.25, 0.72, -20.35], 0.04),
  box(0.16, 0.12, 0.14, [-0.8, 1.94, -19.8], 0.02),
);
/** Conduite sous plancher : elle s'abaisse au droit des traverses. */
const underline = (x: number): P3[] => [
  [x, 0.02, -18.4], [x, -0.72, -17.75], [x, -1.08, -17.45], [x, -1.08, -16.5], [x, -0.84, -16.1], [x, -0.84, -12.2], [x, -1.08, -11.95], [x, -1.08, -11.05],
  [x, -0.84, -10.7], [x, -0.84, -6.5], [x, -1, -6], [x, -1, -5], [x, -0.75, -4], [x, 0.7, -3.25],
];
export const SUPPLY: P3[] = [[-1.05, 1.92, -19.7], [-1.5, 1.72, -19.42], [-2, 1.16, -18.98], ...underline(-2.3), [-2.45, 3.4, -2.7], [-3.1, 4.7, -1.8], [-3.62, 4.92, -0.6]];
export const PRIME: [P3, P3] = [[-3.62, 4.92, -0.6], [-3.62, 4.92, 0.3]];
const AFTER: P3[] = [PRIME[1], [-3.6, 4.9, 1.6], [-3.2, 4.7, 2.9], [-3, 4.35, 3.4], [-3, 4.05, 3.5]];
export const supplyLine = merge(route(SUPPLY, 0.05, 0.22), pipe(AFTER, 0.05, 50, 8), rod([-1.05, 1.86, -19.72], [-1.05, 1.96, -19.68], 0.07));
export const RETURN_LINE: P3[] = [[-2.05, 3.6, -2.8], ...underline(-2.05).reverse(), [-1.75, 1.2, -19.02], [-1.3, 1.7, -19.4], [-0.75, 1.92, -19.62]];
export const returnLine = route(RETURN_LINE, 0.04, 0.2);
export const primer = merge(
  latheZ([[0, -0.36], [0.07, -0.36], [0.16, -0.24], [0.17, 0], [0.16, 0.24], [0.07, 0.36], [0, 0.36]], 30),
  rod([0, 0, -0.46], [0, 0, -0.34], 0.065),
  rod([0, 0, 0.34], [0, 0, 0.46], 0.065),
).translate(-3.62, 4.92, -0.15);
const F: P3 = [-2.9, 3.5, 3.5];
export const FILTER_OUT: P3[] = [[-2.8, 4.05, 3.5], [-2.65, 4.3, 3.3], [-2.4, 3.9, 2.9], inCar([-2.3, 1.68, 1.32])];
export const fuelFilter = {
  body: merge(latheY([[0, -0.6], [0.32, -0.6], [0.42, -0.48], [0.42, 0.38], [0.3, 0.5], [0, 0.5]], 40).translate(...F), ringY(0.45, 0.41, 0.05, 0.2, 40).translate(...F), box(0.5, 0.1, 0.3, [-3.25, 3.62, 3.5], 0.02), hexBolt([-2.9, 2.9, 3.5], [-2.9, 2.8, 3.5], 0.08)),
  ends: merge(rod([-3, 3.98, 3.5], [-3, 4.12, 3.5], 0.06), rod([-2.8, 3.98, 3.5], [-2.8, 4.12, 3.5], 0.06), pipe(FILTER_OUT, 0.045, 40, 8)),
};

export const ecu = {
  box: merge(box(0.34, 1.5, 1.3, [4.05, 3.5, 0.6], 0.04), ...[-0.4, -0.2, 0, 0.2, 0.4].map((z) => box(0.05, 1.2, 0.07, [3.87, 3.5, 0.6 + z], 0.01)), ...[1, -1].map((s) => box(0.1, 0.12, 1.6, [4.15, 3.5 + s * 0.7, 0.6], 0.02))),
  plug: merge(box(0.3, 0.26, 0.5, [4.02, 4.34, 0.3], 0.03), box(0.3, 0.26, 0.5, [4.02, 4.34, 0.9], 0.03), pipe([[4.02, 4.45, 0.6], [4.2, 4.9, 0.8], [4.9, 5, 1.1]], 0.1, 30, 10)),
};

/* ---------- Admission et turbo ---------- */

export const airBox = {
  lower: merge(box(2.3, 0.6, 1.6, [2.25, 4.1, 2.4], 0.08), pipe([[3, 4.05, 3.15], [2.7, 4.1, 3.7], [2.1, 4.2, 4.6], [1.9, 4.35, 5.1]], 0.24, 40, 18), rod([1.15, 4.35, 2.3], [0.95, 4.35, 2.3], 0.25)),
  lid: merge(box(2.32, 0.42, 1.62, [2.25, 4.66, 2.4], 0.1), ...[-0.7, 0, 0.7].map((x) => box(0.12, 0.06, 1.3, [2.25 + x, 4.88, 2.4], 0.02)), ...[-0.8, 0.8].map((x) => box(0.16, 0.26, 0.05, [2.25 + x, 4.42, 3.22], 0.01))),
  paper: merge(...Array.from({ length: 16 }, (_, i) => box(0.05, 0.2, 1.4, [1.25 + i * 0.133, 4.42, 2.4], 0.01))),
};
const TV = inCar(EPT.turbo);
export const DUCT: P3[] = [[0.72, 4.35, 2.3], [0.2, 4.9, 2], [-0.6, 5.28, 1.1], [-1.6, 5.22, 0], [-2.6, 4.7, -0.95], [-3.15, 3.6, -0.75], [-3.1, 2.65, -0.05], [-2.62, TV[1], TV[2]]];
export const intakeDuct = merge(pipe(DUCT, 0.21, 130, 18, 0.5), ...[0.4, 0.44, 0.48, 0.52].map((k) => ball(0.235, [-0.6 - (k - 0.4) * 9, 5.28 - (k - 0.4) * 0.6, 1.1 - (k - 0.4) * 9], 16)));
export const ductCollars = collars(DUCT, 0.21);

/** Volute : tube dont la section grandit en tournant, prolongé par une bride tangente. */
function volute(R: number, r0: number, r1: number, end: number, sweep: number, reach: number, inset = 0) {
  const ring = (a: number, r: number, slide = 0): P3[] =>
    Array.from({ length: 16 }, (_, j) => {
      const u = (j / 16) * Math.PI * 2;
      const c = R + r1 * 0.98 * (r / r1) + (r - inset) * Math.cos(u);
      return [(r - inset) * Math.sin(u), c * Math.cos(a) + slide * Math.sin(a), c * Math.sin(a) - slide * Math.cos(a)];
    });
  const n = 40;
  const rows = Array.from({ length: n + 1 }, (_, i) => ring(end + sweep * (1 - i / n), r0 + (r1 - r0) * (i / n)));
  return loft([...rows, ring(end, r1, reach)]);
}
const housing = (R: number, r0: number, r1: number, end: number, reach: number) => merge(volute(R, r0, r1, end, Math.PI * 1.9, reach), inside(volute(R, r0, r1, end, Math.PI * 1.9, reach, 0.022)));
const blades = (n: number, r: number, hub: number, width: number, lean: number) => around(n, (a) => box(width, r - hub, 0.016, [0, (r + hub) / 2, 0], 0.004).rotateY(lean).rotateX(a));
/** Abscisses comptées depuis le milieu du turbo. */
const [CX, TX] = [-0.45, 0.45];
export const compressor = {
  shell: merge(
    housing(0.27, 0.05, 0.125, -Math.PI / 2, 0.34).translate(CX, 0, 0),
    latheX([[CX - 0.5, 0.17], [CX - 0.5, 0.23], [CX - 0.44, 0.23], [CX - 0.42, 0.21], [CX - 0.12, 0.23], [CX - 0.06, 0.3], [CX - 0.03, 0.3], [CX - 0.03, 0.26], [CX - 0.12, 0.165]], 48),
    latheX([[CX + 0.06, 0.06], [CX + 0.06, 0.33], [CX + 0.1, 0.33], [CX + 0.1, 0.06]], 48),
  ),
  wheel: merge(latheX([[CX - 0.2, 0], [CX - 0.2, 0.05], [CX - 0.08, 0.075], [CX + 0.02, 0.2], [CX + 0.045, 0.24], [CX + 0.055, 0.24], [CX + 0.055, 0]], 36), ...blades(10, 0.155, 0.05, 0.2, 0.45).map((g) => g.translate(CX - 0.1, 0, 0)), ...blades(10, 0.235, 0.1, 0.07, 0.3).map((g) => g.translate(CX + 0.005, 0, 0)), hexBolt([CX - 0.25, 0, 0], [CX - 0.19, 0, 0], 0.04)),
};
export const turbine = {
  shell: merge(
    housing(0.25, 0.05, 0.13, Math.PI / 2, 0.42).translate(TX, 0, 0),
    latheX([[TX - 0.1, 0.07], [TX - 0.1, 0.31], [TX - 0.06, 0.31], [TX - 0.06, 0.07]], 48),
    latheX([[TX + 0.03, 0.25], [TX + 0.03, 0.29], [TX + 0.12, 0.25], [TX + 0.38, 0.24], [TX + 0.38, 0.32], [TX + 0.44, 0.32], [TX + 0.44, 0.19], [TX + 0.12, 0.19]], 48),
    box(0.4, 0.05, 0.34, [TX, 0.44, 0.38], 0.01),
  ),
  wheel: merge(latheX([[TX - 0.05, 0], [TX - 0.05, 0.21], [TX - 0.035, 0.21], [TX + 0.05, 0.08], [TX + 0.17, 0.05], [TX + 0.17, 0]], 36), ...blades(11, 0.215, 0.06, 0.09, -0.35).map((g) => g.translate(TX + 0.01, 0, 0)), ...blades(11, 0.17, 0.05, 0.12, -0.6).map((g) => g.translate(TX + 0.1, 0, 0))),
};
export const turboShaft = {
  shaft: rod([CX, 0, 0], [TX, 0, 0], 0.042, 0.042, 24),
  bearings: merge(...[-0.16, 0.16].map((x) => ringX(0.075, 0.045, x - 0.06, x + 0.06, 28)), ringX(0.12, 0.045, -0.29, -0.26, 28)),
  housing: latheX([[-0.35, 0.05], [-0.35, 0.2], [-0.27, 0.24], [0.27, 0.24], [0.35, 0.2], [0.35, 0.05], [0.26, 0.05], [0.24, 0.078], [0.08, 0.078], [0.06, 0.14], [-0.06, 0.14], [-0.08, 0.078], [-0.24, 0.078], [-0.26, 0.05]], 44),
};
const [AX, AY, AZ] = EPT.turbo;
export const OIL_IN: P3[] = [[-1.9, 0.55, -0.88], [-1.95, 1.2, -0.95], [-1.75, 2.15, -1], [AX, 2.25, AZ + 0.02], [AX, AY + 0.22, AZ]];
export const OIL_OUT: P3[] = [[AX, AY - 0.2, AZ], [AX, 1.1, AZ + 0.05], [-1.55, 0.3, -1.12], [-1.5, -0.45, -0.96], [-1.5, -0.6, -0.8]];
export const turboOil = {
  feed: merge(pipe(OIL_IN, 0.032, 70, 10), ringY(0.075, 0.03, AY + 0.22, AY + 0.27, 24).translate(AX, 0, AZ), hexBolt([-1.9, 0.55, -0.82], [-1.9, 0.55, -0.94], 0.06)),
  back: merge(pipe(OIL_OUT, 0.075, 60, 14), box(0.3, 0.05, 0.22, [AX, AY - 0.24, AZ], 0.01), box(0.26, 0.2, 0.05, [-1.5, -0.6, -0.85], 0.01)),
};
/** Soupape de décharge : origine au milieu du turbo. */
export const wastegate = {
  can: merge(latheY([[0, -0.08], [0.13, -0.08], [0.17, -0.02], [0.17, 0.03], [0.13, 0.09], [0, 0.09]], 32).rotateZ(Math.PI / 2).translate(-0.28, 0.1, -0.44), box(0.05, 0.2, 0.3, [-0.2, 0.05, -0.32], 0.01)),
  rod: merge(rod([-0.2, 0.1, -0.44], [0.62, 0.1, -0.44], 0.018, 0.018, 12), ball(0.03, [0.62, 0.1, -0.44], 12)),
  flap: merge(rod([0.62, 0.1, -0.44], [0.62, -0.06, -0.4], 0.022), rod([0.62, -0.06, -0.4], [0.62, -0.06, -0.2], 0.028), rod([0.58, -0.16, -0.24], [0.62, -0.16, -0.24], 0.085), box(0.03, 0.12, 0.04, [0.62, -0.1, -0.24], 0.01)),
};

const SCROLL = inCar([AX + CX, AY - 0.34, AZ - 0.392]);
export const CHARGE_A: P3[] = [SCROLL, [-2.3, 1.3, 0.05], [-3.05, 1.04, 0.55], [-3.3, 0.75, 1.2], [-3.31, 0.34, 2], [-3.27, 0.22, 3.5], [-3.1, 0.35, 4.7], [-2.75, 0.45, 5.3]];
export const CHARGE_B: P3[] = [[2.35, 0.45, 5.35], [2.85, 0.7, 5.1], [2.98, 1.5, 4.5], [2.75, 2.2, 3.95], [2.1, 2.72, 3.6], [1.35, 3.05, 3.35], [0.55, 3.28, 3.2], [-0.05, 3.42, 2.8], inCar([-0.34, 2, 1.02])];
export const chargePipes = merge(pipe(CHARGE_A, 0.15, 130, 16), pipe(CHARGE_B, 0.15, 130, 16));
export const chargeCollars = merge(collars(CHARGE_A, 0.15), collars(CHARGE_B, 0.15));
export const intercooler = merge(
  box(4.3, 0.76, 0.26, [-0.2, 0.44, 5.36], 0.02),
  ...Array.from({ length: 6 }, (_, i) => box(4.3, 0.05, 0.32, [-0.2, 0.13 + i * 0.125, 5.36], 0.01)),
  box(0.42, 0.86, 0.36, [-2.52, 0.44, 5.36], 0.08),
  box(0.42, 0.86, 0.36, [2.12, 0.44, 5.36], 0.08),
);
const [, PY, PZ] = EPT.plenum;
export const intakeManifold = merge(
  rod([-2.92, PY, PZ], [-0.34, PY, PZ], 0.2, 0.2, 32),
  ball(0.2, [-2.92, PY, PZ], 24),
  ...CYLINDERS.map((x) => pipe([[x - VALVE_X, PY + 0.08, PZ - 0.04], [x - VALVE_X, 2.4, 0.95], [x - VALVE_X, 2.5, 0.65]], 0.12, 26, 16)),
  ...CYLINDERS.map((x) => box(0.34, 0.3, 0.05, [x - VALVE_X, 2.5, 0.67], 0.02)),
);
export const EGR_LINE: P3[] = [[-0.22, 2.38, -0.93], [0.1, 2.05, -0.86], [0.17, 1.72, -0.3], [0.17, 1.72, 0.55], [0.26, 2, 1.1], [0.3, 2.2, 1.25]];
export const egr = merge(pipe(EGR_LINE, 0.075, 80, 14), latheY([[0, -0.24], [0.13, -0.24], [0.15, -0.2], [0.15, 0.1], [0.11, 0.14], [0, 0.14]], 30).translate(0.3, 2.43, 1.25), pipe([[0.24, 2.36, 1.22], [-0.1, 2.36, 1.16], [-0.42, 2.2, 1.06], [-0.46, 2.12, 1.03]], 0.08, 30, 12), ...[0.08, 0.17].map((k) => ringY(0.1, 0.07, k + 1.7, k + 1.74, 20).translate(0.17, -0.02 * k, 0.6)));
export const BREATHER: P3[] = [inCar([-0.62, 3.76, -0.22]), [-0.66, 4.95, 0.55], [-0.72, 5.12, 0.75], [-0.78, 5.18, 0.9]];
export const breather = merge(pipe(BREATHER, 0.07, 30, 12), latheY([[0, -0.08], [0.14, -0.08], [0.14, 0.06], [0.08, 0.1], [0, 0.1]], 26).translate(...inCar([-0.62, 3.76, -0.22])));

/* ---------- Refroidissement ---------- */

const jacket: P2[] = [[-3, -0.52], [-0.14, -0.52], [-0.14, 0.52], [-3, 0.52]];
export const waterJacket = merge(
  plateXZ(jacket, CYLINDERS.map((x) => circle(x, 0, 0.367, 36)), 1.26, 0).translate(0, 1.42, 0),
  plateXZ(jacket, CYLINDERS.flatMap((x) => [circle(x - VALVE_X, 0, 0.12, 20), circle(x + VALVE_X, 0, 0.12, 20), circle(x, 0.18, 0.08, 14)]), 0.14, 0).translate(0, 2.38, 0),
);
const T = EPT.thermostat;
export const thermostat = merge(ringX(0.17, 0.12, 0.1, 0.13, 32), rod([0, 0, 0], [0.22, 0, 0], 0.05), ...around(3, (a) => rod([0.12, 0.13, 0], [0.24, 0.03, 0], 0.014, 0.014, 8).rotateX(a)), ringX(0.12, 0.04, 0.09, 0.115, 28));
export const thermostatBox = merge(
  latheX([[-0.07, 0.19], [-0.07, 0.28], [-0.03, 0.28], [-0.03, 0.22], [0.28, 0.22], [0.36, 0.14], [0.36, 0.1], [0.27, 0.18], [0, 0.18]], 40),
  rod([0.33, 0, 0], [0.5, 0.02, 0.06], 0.13, 0.13),
  rod([0.1, 0.2, 0], [0.1, 0.4, -0.06], 0.075),
  rod([0.12, -0.06, -0.2], [0.14, -0.08, -0.36], 0.075),
  ...around(3, (a) => hexBolt([-0.02, 0.26, 0], [0.02, 0.26, 0], 0.04).rotateX(a + 0.9)),
);
export const waterSensor = merge(hexBolt([0.17, 0.2, 0.06], [0.17, 0.28, 0.08], 0.065), box(0.11, 0.15, 0.11, [0.17, 0.35, 0.1], 0.02));

const RAD = { x0: -3, x1: 2.4, y0: 0.05, y1: 3.65, z: 4.86 };
const MX = (RAD.x0 + RAD.x1) / 2;
const MY = (RAD.y0 + RAD.y1) / 2;
export const radiator = {
  core: merge(box(RAD.x1 - RAD.x0, RAD.y1 - RAD.y0 - 0.1, 0.12, [MX, MY, RAD.z], 0.01), ...Array.from({ length: 24 }, (_, i) => box(RAD.x1 - RAD.x0, 0.05, 0.2, [MX, RAD.y0 + 0.14 + i * 0.144, RAD.z], 0.01))),
  tanks: merge(...[RAD.x0 - 0.1, RAD.x1 + 0.1].map((x) => box(0.28, RAD.y1 - RAD.y0 + 0.1, 0.34, [x, MY, RAD.z], 0.07)), rod([2.5, 3.35, 4.76], [2.5, 3.35, 4.5], 0.13), rod([-3.1, 0.35, 4.76], [-3.1, 0.35, 4.5], 0.13)),
};
export const FAN: P3 = [-0.4, 1.9, 4.42];
export const fan = {
  shroud: merge(
    plateXY([[-2.6, 0.2], [2, 0.2], [2, 3.55], [-2.6, 3.55]], [circle(FAN[0], FAN[1], 1.42, 56)], 0.07).translate(0, 0, 4.62),
    latheZ([[1.42, -0.16], [1.47, -0.16], [1.47, 0.18], [1.42, 0.18]], 56).translate(...FAN),
    ...around(4, (a) => box(0.08, 1.2, 0.05, [0, 0.84, -0.13], 0.01).rotateZ(a + 0.4)).map((g) => g.translate(...FAN)),
  ),
  motor: latheZ([[0, -0.3], [0.26, -0.3], [0.3, -0.24], [0.3, -0.02], [0, -0.02]], 36).translate(...FAN),
  /** Origine sur l'axe. */
  blades: merge(latheZ([[0, 0], [0.34, 0], [0.34, 0.1], [0, 0.14]], 36), ...around(7, (a) => box(0.42, 1.06, 0.03, [0, 0.84, 0.05], 0.01).rotateY(0.45).rotateZ(a))),
};
const HOUSE = inCar(T);
export const HOSE_HOT: P3[] = [[0.52, HOUSE[1] + 0.03, HOUSE[2] + 0.06], [0.88, 3.66, 1.85], [0.95, 3.68, 2.7], [1.35, 3.62, 3.7], [2.2, 3.45, 4.25], [2.5, 3.35, 4.5]];
export const HOSE_COLD: P3[] = [[-3.1, 0.35, 4.5], [-2.98, 0.05, 4], [-2.9, -0.44, 2.9], [-2.92, -0.46, 1.6], [-2.95, 0.3, 0.78], [-2.95, 1.2, 0.56], [-2.94, 2, 0.75], inCar([-2.95, 1.2, -0.66])];
export const hoses = merge(pipe(HOSE_HOT, 0.14, 100, 16), pipe(HOSE_COLD, 0.14, 130, 16));
export const hoseCollars = merge(collars(HOSE_HOT, 0.14), collars(HOSE_COLD, 0.14));
export const expansion = {
  tank: merge(box(1.2, 1, 1.2, [-5.2, 3.95, 2.4], 0.16), rod([-5.2, 4.4, 2.4], [-5.2, 4.62, 2.4], 0.26)),
  liquid: box(1.1, 0.5, 1.1, [-5.2, 3.74, 2.4], 0.12),
  cap: merge(rod([-5.2, 4.6, 2.4], [-5.2, 4.82, 2.4], 0.33, 0.31, 32), ...around(10, (a) => box(0.05, 0.18, 0.05, [0.33, 4.71, 0], 0.01).rotateY(a)).map((g) => g.translate(-5.2, 0, 2.4))),
};
export const heater = merge(box(1.4, 1.15, 0.24, [-0.6, 3.6, -4.9], 0.02), ...Array.from({ length: 9 }, (_, i) => box(1.4, 0.04, 0.34, [-0.6, 3.12 + i * 0.12, -4.9], 0.01)), ...[-1.36, 0.16].map((x) => box(0.16, 1.2, 0.4, [x, 3.6, -4.9], 0.05)));
export const HEAT_IN: P3[] = [inCar([0.12, 2.95, 0.36]), [0.4, 4.7, 0.4], [0.75, 4.75, -1], [0.4, 4.3, -2.8], [0.16, 3.95, -4.7]];
export const HEAT_OUT: P3[] = [[-1.36, 3.3, -4.7], [-1.3, 3.8, -2.9], [-0.7, 4.3, -1.6], [0.25, 4.1, -0.3], [0.4, 3.75, 0.7], inCar([0.16, 2.47, 0.06])];
export const DEGAS: P3[] = [[0.4, 4.68, 0.42], [-0.4, 5.02, 1.75], [-2.4, 5.05, 2.2], [-4, 4.75, 2.4], [-4.7, 4.3, 2.4]];
const FILL: P3[] = [[-5, 3.46, 2.7], [-4.6, 2.75, 3.4], [-3.75, 2.55, 4.1], [-3.2, 1.2, 4.25], [-3.06, 0.4, 4.35]];
export const smallHoses = merge(pipe(HEAT_IN, 0.08, 80, 12), pipe(HEAT_OUT, 0.08, 80, 12), pipe(DEGAS, 0.045, 80, 10), pipe(FILL, 0.06, 60, 10));
export const smallCollars = merge(...[HEAT_IN, HEAT_OUT].map((p) => collars(p, 0.08)), collars(DEGAS, 0.045), collars(FILL, 0.06));

/* ---------- Échappement ---------- */

export const LOG: P3 = [0, 2.42, -0.93];
export const exhaustManifold = merge(
  rod([-2.62, LOG[1], LOG[2]], [-0.22, LOG[1], LOG[2]], 0.15, 0.15, 28),
  ball(0.15, [-2.62, LOG[1], LOG[2]], 20),
  ...CYLINDERS.map((x) => pipe([[x + VALVE_X, 2.5, -0.62], [x + VALVE_X, 2.5, -0.78], [x + VALVE_X - 0.06, LOG[1], LOG[2]]], 0.115, 20, 14)),
  ...CYLINDERS.map((x) => box(0.34, 0.3, 0.05, [x + VALVE_X, 2.5, -0.67], 0.02)),
  rod([AX + TX, LOG[1], LOG[2]], [AX + TX, AY + 0.46, AZ + 0.378], 0.14, 0.14, 24),
);
const EXIT = inCar([AX + TX + 0.44, AY, AZ]);
export const CATALYST: P3[] = [EXIT, [-0.5, EXIT[1] - 0.03, EXIT[2] - 0.02], [-0.42, 2.12, -0.06], [-0.42, 1.8, -0.18]];
export const catalyst = {
  shell: merge(
    pipe(CATALYST, 0.2, 40, 18),
    latheY([[0.19, 1.86], [0.23, 1.86], [0.42, 1.64], [0.42, 0.98], [0.2, 0.76], [0.17, 0.76], [0.38, 1], [0.38, 1.62]], 44).translate(-0.42, 0, -0.18),
    ...[1.58, 1.04].map((y) => ringY(0.44, 0.41, y - 0.03, y + 0.03, 44).translate(-0.42, 0, -0.18)),
  ),
  brick: latheY([[0, 1.04], [0.37, 1.04], [0.37, 1.58], [0, 1.58]], 40).translate(-0.42, 0, -0.18),
};
export const DOWN: P3[] = [[-0.42, 0.8, -0.18], [-0.36, 0.2, -0.42], [-0.32, -0.7, -0.44], [-0.24, -1.1, -0.85], [-0.05, -1.13, -1.6], [0, -1.13, -2.1]];
export const FLEX: P3[] = [[0, -1.13, -2.1], [0, -1.13, -3.1]];
export const LINE: P3[] = [[0, -1.13, -3.1], [0, -0.9, -4], [0, -0.32, -5.2], [0, -0.27, -7], [0, -0.27, -12], [0, -0.27, -17.4], [0, -0.44, -19], [-0.2, -0.46, -21.8], [-0.8, -0.38, -23.6], [-1.6, 0.15, -24.8], [-1.75, 0.35, -25.4]];
export const TAIL: P3[] = [[-2.85, 0.35, -27.4], [-3.2, 0.1, -28.3], [-3.4, -0.75, -29.3], [-3.4, -1.12, -30], [-3.4, -1.12, -30.8]];
export const downPipe = merge(pipe(DOWN, 0.14, 70, 16), ringZ(0.24, 0.13, 0.06, [0, -1.13, -2.08]));
export const flexible = merge(rod(FLEX[0], FLEX[1], 0.145), ...Array.from({ length: 12 }, (_, i) => ringZ(0.21, 0.14, 0.045, [0, -1.13, -2.2 - i * 0.072])), ringZ(0.2, 0.13, 0.1, [0, -1.13, -2.14]), ringZ(0.2, 0.13, 0.1, [0, -1.13, -3.06]));
export const midPipe = pipe(LINE, 0.14, 240, 16, 0.3);
export const silencer = merge(
  loft([-25.4, -25.46, -27.34, -27.4].map((z, i): P3[] => Array.from({ length: 28 }, (_, j) => {
    const a = (j / 28) * Math.PI * 2;
    const k = i === 0 || i === 3 ? 0.93 : 1;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [-2.3 + k * 1.05 * Math.sign(c) * Math.abs(c) ** 0.6, 0.35 + k * 0.4 * Math.sign(s) * Math.abs(s) ** 0.7, z];
  })), true),
  ...[-25.9, -26.9].map((z) => box(1.9, 0.86, 0.05, [-2.3, 0.35, z], 0.02)),
);
export const tail = merge(pipe(TAIL, 0.12, 60, 16), latheZ([[0.12, 0], [0.16, 0], [0.16, 0.34], [0.12, 0.34]], 30).translate(-3.4, -1.12, -31.02));
const hanger = (x: number, y: number, z: number, up: number) => ({
  rubber: merge(ringZ(0.17, 0.07, 0.16, [x, y, z]), box(0.12, 0.2, 0.12, [x, y + 0.16, z], 0.04)),
  steel: merge(rod([x, y - 0.12, z - 0.18], [x, y - 0.12, z + 0.18], 0.028), rod([x, y + 0.22, z - 0.16], [x, y + 0.22, z + 0.16], 0.028), rod([x, y + 0.22, z], [x, y + up, z], 0.03)),
});
/** Points de suspension : tunnel, puis arrière. */
export const HANGERS: P3[] = [[0.42, 0.02, -7.6], [0.42, 0.02, -13.2], [-1.35, 0.62, -25.1], [-3.45, 0.75, -26.4]];
const hangers = HANGERS.map(([x, y, z], i) => hanger(x, y, z, i < 2 ? 0.55 : 1.4));
export const hangerRubber = merge(...hangers.map((h) => h.rubber));
export const hangerSteel = merge(
  ...hangers.map((h) => h.steel),
  rod([0, -0.27, -7.6], [0.42, -0.1, -7.6], 0.028),
  rod([0, -0.27, -13.2], [0.42, -0.1, -13.2], 0.028),
  rod([-1.7, 0.36, -25.2], [-1.35, 0.5, -25.1], 0.028),
  rod([-3.3, 0.4, -26.4], [-3.45, 0.63, -26.4], 0.028),
  ...[-5.6, -18.2].map((z) => merge(ringZ(0.19, 0.135, 0.22, [0, z < -10 ? -0.36 : -0.31, z]), hexBolt([-0.2, z < -10 ? -0.36 : -0.31, z], [0.2, z < -10 ? -0.36 : -0.31, z], 0.035).translate(0, 0.2, 0))),
);

/** Courbes suivies par les fluides, dans le repère du véhicule. */
const car = (points: P3[]) => points.map(inCar);
const [TXV, TYV, TZV] = TV;
export const STREAMS = {
  gazole: [SUPPLY, [PRIME[0], ...AFTER], FILTER_OUT, car([...HP_LINE, [-2.62, RY, RZ]]), car([[-2.62, RY, RZ], [-0.5, RY, RZ]]), ...CYLINDERS.map((x) => car([...injectorLine(x), onInjector(x, 0.9), onInjector(x, 0.05)])), RETURN_HOSE, RETURN_LINE],
  air: [
    [[1.9, 4.35, 5.1], [2.1, 4.2, 4.6], [2.7, 4.1, 3.7], [2.3, 4.4, 2.5], [1.1, 4.35, 2.3]] as P3[],
    [...DUCT, [TXV + CX - 0.1, TYV, TZV] as P3], CHARGE_A, [[-2.7, 0.45, 5.36], [2.3, 0.45, 5.36]] as P3[], [...CHARGE_B, inCar([-2.6, PY, PZ])],
    ...CYLINDERS.map((x) => car([[x - VALVE_X, PY + 0.08, PZ], [x - VALVE_X, 2.4, 0.95], [x - VALVE_X, 2.5, 0.65], [x - VALVE_X, 2.38, 0.1]])),
  ],
  gaz: [
    ...CYLINDERS.map((x) => car([[x + VALVE_X, 2.38, -0.1], [x + VALVE_X, 2.5, -0.62], [x + VALVE_X - 0.06, LOG[1], LOG[2]], [AX + TX, LOG[1], LOG[2]], [AX + TX, AY + 0.3, AZ + 0.38]])),
    [...car([[AX + TX + 0.1, AY, AZ]]), ...CATALYST, [-0.42, 1, -0.18] as P3, ...DOWN], [...FLEX], LINE, [LINE[LINE.length - 1], [-2.3, 0.35, -26.4] as P3, ...TAIL],
  ],
  egr: [[...car(EGR_LINE), ...car([[-0.1, 2.36, 1.16], [-0.46, 2.12, 1.03]])]],
  eau: [
    HOSE_HOT, [[2.5, 3.3, 4.86], [-3, 2.6, 4.86], [-3.1, 0.4, 4.86]] as P3[], [[2.5, 3.2, 4.86], [2.4, 1.4, 4.86], [-3.1, 0.7, 4.86]] as P3[], HOSE_COLD,
    car([[-2.95, 1.2, -0.45], [-2.3, 1, -0.44], [-0.4, 1, -0.44], [-0.2, 2.38, -0.3], [-0.2, 2.38, 0.42], [0.3, 2.55, 0.42]]),
    car([[-2.95, 1.2, 0.44], [-1.6, 1, 0.44], [-0.3, 1.4, 0.44], [-0.2, 2.38, 0.42], [0.3, 2.55, 0.42]]),
    HEAT_IN, [[0.16, 3.9, -4.9], [-1.36, 3.4, -4.9]] as P3[], HEAT_OUT, DEGAS,
  ],
} satisfies Record<string, P3[][]>;

export type Shape = BufferGeometry;
