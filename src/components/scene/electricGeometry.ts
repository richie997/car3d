import type { BufferGeometry } from "three";
import { ACCESSORY, ACCESSORY_X, accessoryLoop, CYLINDERS, EPT, inCar, onInjector } from "@/lib/engine";
import { type Circuit, EDGES, HARNESS, laneOf, type Node, NODES, SPOT, WIRES } from "@/lib/wiring";
import { ball, box, circle, hexBolt, latheX, latheY, latheZ, merge, type P2, type P3, pipe, plateXZ, ringX, ringY, ringZ, rod } from "./builders";
import { around, plate, toothed } from "./drivelineGeometry";
import { band } from "./engineGeometry";
import { halfWidth, topAt } from "./structureGeometry";
import { injector, plateXY } from "./systemGeometry";

/**
 * Organes électriques et faisceaux. Repère du véhicule, sauf mention contraire.
 * Formes, emplacements et trajets originaux et pédagogiques : ni plan ni schéma constructeur.
 */

const both = (make: (s: number) => BufferGeometry) => merge(make(1), make(-1));
/** Boîte à connecteur, avec sa languette. */
const plug = (w: number, h: number, d: number, at: P3) => merge(box(w, h, d, at, 0.025), box(w * 0.5, h * 0.3, d * 1.08, at, 0.01));

/* ---------- 1 à 5 : batterie et câbles ---------- */

const [BX, BY, BZ] = SPOT[1];
const POST = { plus: [BX + 0.75, BY + 1.02, BZ - 0.4] as P3, minus: [BX - 0.75, BY + 1.02, BZ - 0.4] as P3 };
export const battery = {
  case: merge(box(2.4, 1.6, 1.7, [BX, BY - 0.12, BZ], 0.08), ...[-0.8, -0.4, 0, 0.4, 0.8].map((x) => box(0.05, 1.2, 1.74, [BX + x, BY - 0.15, BZ], 0.02))),
  lid: merge(box(2.44, 0.28, 1.74, [BX, BY + 0.8, BZ], 0.06), ...Array.from({ length: 6 }, (_, i) => rod([BX - 0.9 + i * 0.36, BY + 0.92, BZ + 0.3], [BX - 0.9 + i * 0.36, BY + 0.98, BZ + 0.3], 0.1, 0.1, 20))),
};
export const tray = merge(
  box(2.7, 0.08, 1.95, [BX, BY - 0.98, BZ], 0.03),
  ...[-1, 1].map((s) => box(2.7, 0.3, 0.06, [BX, BY - 0.84, BZ + s * 0.95], 0.02)),
  box(0.5, 0.14, 0.2, [BX, BY - 0.86, BZ + 0.9], 0.03),
  rod([BX - 0.2, BY - 0.98, BZ - 0.2], [BX - 0.2, 2.2, BZ - 0.2], 0.12),
);
const clamp = ([x, y, z]: P3) => merge(rod([x, y - 0.14, z], [x, y + 0.08, z], 0.1, 0.085, 20), ringY(0.17, 0.1, y - 0.08, y + 0.02, 24), box(0.12, 0.09, 0.26, [x, y - 0.03, z - 0.24], 0.02), hexBolt([x - 0.09, y - 0.03, z - 0.27], [x + 0.09, y - 0.03, z - 0.27], 0.045));
export const terminals = { plus: clamp(POST.plus), minus: clamp(POST.minus) };
const lead = ([x, y, z]: P3, points: P3[], r = 0.085) => pipe([[x, y - 0.03, z - 0.32], ...points], r, 90, 12);
const STUD = inCar([-1.06, 0.42, 1.85]);
const B_PLUS = inCar([-2.16, 0.5, 1.5]);
export const powerCables = merge(
  lead(POST.plus, [[5.3, 4.5, 3.3], [5.75, 4.35, 3.3]], 0.07),
  lead(POST.plus, [[4.4, 4.5, 3.05], [3.4, 3.55, 3], [2, 3.2, 2.95], [0.9, 2.6, 3], [0.1, 2.45, 3.7], [-0.6, 2.5, 3.85], STUD]),
  pipe([STUD, [-1.4, 2.5, 3.8], [-1.85, 2.5, 3.65], B_PLUS], 0.06, 40, 10),
  ...[STUD, B_PLUS].map(([x, y, z]) => ball(0.1, [x, y, z], 14)),
);
const eyelet = ([x, y, z]: P3) => merge(ringY(0.15, 0.06, y - 0.02, y + 0.02, 20).translate(x, 0, z), hexBolt([x, y, z], [x, y + 0.09, z], 0.09));
export const groundCables = merge(
  lead(POST.minus, [[3.4, 3.6, 3.1], [3.7, 2.7, 2.9], [3.8, 2.32, 2.8]]),
  eyelet([3.8, 2.31, 2.8]),
  pipe([[2.7, 2.3, 2.7], [3.1, 2.6, 2.6], [3.6, 2.45, 2.4], [3.8, 2.32, 2.2]], 0.07, 40, 8),
  eyelet([3.8, 2.31, 2.2]),
  pipe([[-3.05, 3.4, 1.6], [-3.35, 3.1, 1.5], [-3.6, 2.6, 1.3], [-3.85, 2.32, 1.2]], 0.07, 40, 8),
  eyelet([-3.85, 2.31, 1.2]),
);

/* ---------- 6 à 13 : charge et démarrage, repère du moteur, origine sur l'axe de chaque machine ---------- */

export const ALTERNATOR: P3 = [0, ACCESSORY.alternator.at[1], ACCESSORY.alternator.at[0]];
const vents = (x: number) => around(12, (a) => box(0.05, 0.1, 0.06, [x, 0.36, 0], 0.01).rotateX(a));
export const alternator = {
  housing: merge(
    latheX([[-3.38, 0.12], [-3.38, 0.3], [-3.3, 0.45], [-2.98, 0.48], [-2.98, 0.42], [-3.27, 0.4], [-3.34, 0.27], [-3.34, 0.12]], 48),
    latheX([[-2.66, 0.42], [-2.66, 0.48], [-2.34, 0.45], [-2.25, 0.34], [-2.25, 0.1], [-2.29, 0.1], [-2.29, 0.31], [-2.37, 0.4]], 48),
    ...vents(-3.335),
    ...vents(-2.27),
    ...around(2, (a) => ringX(0.12, 0.06, -3.2, -2.9, 20).translate(0, 0.54, 0).rotateX(a + 0.6)),
    rod([-2.3, 0.18, -0.12], [-2.13, 0.18, -0.12], 0.05),
  ),
  stator: merge(ringX(0.46, 0.36, -2.97, -2.67, 48), ...around(24, (a) => box(0.4, 0.05, 0.05, [-2.82, 0.36, 0], 0.012).rotateX(a))),
  windings: merge(ringX(0.42, 0.34, -3.06, -2.98, 40), ringX(0.42, 0.34, -2.66, -2.58, 40)),
  rotor: merge(rod([-3.5, 0, 0], [-2.36, 0, 0], 0.05), latheX([[-3.02, 0.05], [-3.02, 0.24], [-2.96, 0.33], [-2.68, 0.33], [-2.62, 0.24], [-2.62, 0.05]], 36), ...around(12, (a) => box(0.3, 0.04, 0.07, [-2.82, 0.33, 0], 0.012).rotateY(a % 1 > 0.5 ? 0.2 : -0.2).rotateX(a))),
  diodes: merge(plate(circle(0, 0, 0.31, 32), [circle(0, 0, 0.1)], -2.5, -2.46), ...around(6, (a) => rod([-2.46, 0.22, 0], [-2.38, 0.22, 0], 0.05, 0.05, 14).rotateX(a))),
  regulator: merge(box(0.12, 0.26, 0.2, [-2.2, -0.12, 0.14], 0.02), box(0.1, 0.12, 0.12, [-2.12, -0.14, 0.14], 0.02), rod([-2.42, -0.03, 0.05], [-2.24, -0.08, 0.1], 0.025)),
};
export const accessoryBelt = band(accessoryLoop, ACCESSORY_X, 0.09, 0.03, 160);
const AR = ACCESSORY.alternator.r;
export const alternatorPulley = merge(latheX([[-3.53, 0.05], [-3.53, AR], [-3.5, AR - 0.025], [-3.47, AR], [-3.43, AR], [-3.43, 0.05]], 36), hexBolt([-3.54, 0, 0], [-3.5, 0, 0], 0.08), ball(0.015, [-3.53, AR * 0.75, 0], 8));
export const accessoryRoller = merge(ringX(ACCESSORY.roller.r, 0.05, ACCESSORY_X - 0.05, ACCESSORY_X + 0.05, 32), ball(0.015, [ACCESSORY_X - 0.05, 0.1, 0], 8));
export const accessoryArm = merge(rod([ACCESSORY_X - 0.05, 0, 0], [-3.2, 0, 0], 0.05), box(0.06, 0.12, 0.44, [-3.22, 0.02, -0.16], 0.02));

export const STARTER: P3 = [0, -0.1, 1.42];
const gap = Math.hypot(STARTER[1], STARTER[2]);
/** Direction de la couronne au pignon, comptée depuis +Y : l'engrènement s'y produit. */
export const STARTER_LINE = Math.atan2(STARTER[2], STARTER[1]);
export const PINION_TEETH = 14;
export const starter = {
  body: merge(
    latheX([[-1.28, 0], [-1.28, 0.28], [-1.22, 0.33], [-1.16, 0.36], [-0.42, 0.36], [-0.34, 0.3], [-0.24, 0.28], [-0.24, 0], [-0.5, 0]], 44),
    plate([[-0.42, -0.2], [0, -0.33], [0.42, -0.2], [0.42, 0.2], [0, 0.33], [-0.42, 0.2]], [circle(0, 0, 0.2)], -0.2, -0.12),
    ...[-1, 1].map((s) => hexBolt([-0.26, 0, s * 0.34], [-0.18, 0, s * 0.34], 0.055)),
    ...[-1.08, -0.5].map((x) => ringX(0.375, 0.35, x - 0.03, x + 0.03, 44)),
  ),
  /** Solénoïde, dressé au-dessus et devant le démarreur. */
  solenoid: merge(
    rod([-1.02, 0.4, 0.43], [-0.3, 0.4, 0.43], 0.19, 0.19, 32),
    rod([-1.09, 0.4, 0.43], [-1.02, 0.4, 0.43], 0.15, 0.15, 28),
    ...[0.09, -0.09].map((z) => hexBolt([-1.17, 0.42, 0.43 + z], [-1.08, 0.42, 0.43 + z], 0.045)),
    box(0.5, 0.2, 0.2, [-0.6, 0.28, 0.27], 0.03),
    box(0.1, 0.3, 0.12, [-0.3, 0.26, 0.28], 0.02),
  ),
  shaft: rod([-0.4, 0, 0], [0.1, 0, 0], 0.07),
  /** Pignon, dessiné au repos ; il avance de 0,19 pour rejoindre la couronne. */
  pinion: merge(plate(toothed(PINION_TEETH, gap - 1.21, gap - 1.175), [circle(0, 0, 0.075)], -0.13, -0.05), ringX(0.16, 0.075, -0.2, -0.13, 28)),
};

/* ---------- 14 à 19 : commandes et boîtiers ---------- */

/** Neiman et clé : repère local, -Z vers le conducteur. */
export const ignition = {
  body: merge(rod([0, 0, 0.25], [0, 0, -0.32], 0.2, 0.2, 32), box(0.36, 0.34, 0.22, [0, 0, 0.32], 0.04), box(0.55, 0.16, 0.24, [0.3, 0, 0.05], 0.03)),
  ring: merge(ringZ(0.29, 0.21, 0.12, [0, 0, -0.27]), box(0.2, 0.12, 0.12, [0, -0.32, -0.27], 0.02)),
  key: {
    blade: merge(box(0.13, 0.03, 0.5, [0, 0, -0.38], 0.008), ...[-0.28, -0.36, -0.44].map((z) => box(0.05, 0.034, 0.03, [0.05, 0, z], 0.006))),
    head: merge(box(0.44, 0.15, 0.62, [0, 0, -0.92], 0.07), ringY(0.09, 0.05, -0.02, 0.02, 20).translate(0, 0, -1.26)),
    button: rod([0, 0.07, -0.88], [0, 0.1, -0.88], 0.09, 0.09, 22),
  },
};
const [FX, FY, FZ] = SPOT[15];
const fuse = (x: number, y: number, z: number) => box(0.05, 0.12, 0.14, [x, y, z], 0.012);
export const engineBox = {
  tray: merge(
    box(0.84, 0.06, 1.5, [FX, FY - 0.3, FZ], 0.02),
    ...[-1, 1].flatMap((s) => [box(0.05, 0.5, 1.5, [FX + s * 0.4, FY - 0.06, FZ], 0.015), box(0.84, 0.5, 0.05, [FX, FY - 0.06, FZ + s * 0.73], 0.015)]),
    box(0.5, 0.3, 0.3, [FX - 0.1, FY - 0.46, FZ - 0.4], 0.04),
  ),
  lid: box(0.86, 0.16, 1.52, [FX, FY + 0.58, FZ], 0.05),
};
const [HX, HY, HZ] = SPOT[16];
export const cabinBox = merge(box(0.34, 0.9, 1.1, [HX, HY, HZ], 0.04), box(0.05, 0.7, 0.9, [HX + 0.19, HY, HZ], 0.02));
export const fuses = {
  maxi: merge(...[-0.52, -0.3, -0.08].flatMap((z) => [-0.2, 0.02].map((x) => box(0.09, 0.24, 0.17, [FX + x, FY - 0.02, FZ + z], 0.02)))),
  small: merge(...Array.from({ length: 8 }, (_, i) => fuse(FX + 0.26, FY - 0.08, FZ - 0.56 + i * 0.16)), ...Array.from({ length: 15 }, (_, i) => box(0.09, 0.11, 0.05, [HX + 0.23, HY + 0.24 - Math.floor(i / 5) * 0.22, HZ - 0.32 + (i % 5) * 0.16], 0.01))),
};
const cube = ([x, y, z]: P3) => merge(box(0.24, 0.28, 0.24, [x, y, z], 0.025), box(0.16, 0.02, 0.16, [x, y + 0.14, z], 0.006));
export const relays = merge(...([[-0.22, 0.24], [0.08, 0.24], [-0.22, 0.54]] as P2[]).map(([x, z]) => cube([FX + x, FY, FZ + z])), box(0.2, 0.2, 0.22, [HX + 0.24, HY - 0.34, HZ + 0.26], 0.02), box(0.2, 0.2, 0.22, [HX + 0.24, HY - 0.34, HZ - 0.02], 0.02));
/** Relais du motoventilateur, voisin des autres. */
export const fanRelay = cube([FX + 0.08, FY, FZ + 0.54]);
export const uch = {
  box: merge(box(1.25, 0.95, 0.34, SPOT[19], 0.05), ...[-0.4, 0, 0.4].map((x) => box(0.05, 0.8, 0.38, [SPOT[19][0] + x, SPOT[19][1], SPOT[19][2]], 0.01))),
  plugs: merge(...[-0.36, 0, 0.36].map((x) => plug(0.3, 0.2, 0.24, [SPOT[19][0] + x, SPOT[19][1] - 0.54, SPOT[19][2]]))),
};

/* ---------- 20 à 25 : faisceaux ---------- */

const sleeve = (number: number, r: number) => {
  const mine = EDGES.filter(([, , region]) => HARNESS[region] === number);
  const nodes = [...new Set(mine.flatMap(([a, b]) => [a, b]))];
  return merge(...mine.map(([a, b]) => rod(NODES[a], NODES[b], r, r, 12)), ...nodes.map((n) => ball(r, NODES[n], 12)));
};
export const looms = { engine: sleeve(20, 0.12), dash: sleeve(21, 0.11), cabin: sleeve(22, 0.1) };
const JOINTS: Node[] = ["boitier", "baie", "moteurG", "avantG", "avantD", "bordG", "bordC", "bordD", "console", "piedG", "piedD", "passageG", "passageD", "coffreC", "hayonH"];
export const joints = {
  blocks: merge(...JOINTS.map((n) => plug(0.4, 0.3, 0.44, NODES[n]))),
  lugs: merge(...([[3.95, 2.31, 1.6], [6.9, -0.05, -6.2], [-6.9, -0.05, -6.2], [4.4, 2.45, -28.6], [-4.4, 2.45, -28.6], [1.35, 0.85, -7.2]] as P3[]).map(eyelet)),
};
const bellows = (a: P3, b: P3, r: number) =>
  merge(...Array.from({ length: 7 }, (_, i) => {
    const at = (t: number): P3 => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t) as P3;
    return rod(at(i / 7), at((i + 0.8) / 7), i % 2 ? r : r * 1.35, i % 2 ? r : r * 1.35, 16);
  }));
export const passages = merge(
  bellows([4.9, 5.05, -2.5], [4.9, 4.9, -3.6], 0.2),
  ringZ(0.36, 0.13, 0.12, [4.9, 4.97, -3.05]),
  both((s) => merge(bellows([s * 7.1, 3.25, -5], [s * 7.55, 3.38, -5.5], 0.17), bellows([s * 6.95, 0.8, -14.6], [s * 7.45, 2.2, -15.05], 0.15))),
  bellows([4.4, 9.4, -23.9], [3.9, 9.95, -24.3], 0.16),
  ...(["mur", "auvent", "seuilG", "seuilD", "milieuG", "milieuD", "arriereG", "arriereD", "pavillon"] as Node[]).map((n) => box(0.3, 0.12, 0.3, NODES[n], 0.03)),
);

/** Brins d'un circuit : chaque tronçon commun n'est tracé qu'une fois. */
export function strands(circuit: Circuit, r: number, keep: (from: number, to: number) => boolean = () => true) {
  const [dx, dy, dz] = laneOf(circuit);
  const on = (n: Node): P3 => [NODES[n][0] + dx, NODES[n][1] + dy, NODES[n][2] + dz];
  const seen = new Set<string>();
  const parts: BufferGeometry[] = [];
  const draw = (key: string, a: P3, b: P3) => {
    if (seen.has(key) || Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3) return;
    seen.add(key);
    parts.push(rod(a, b, r, r, 7), ball(r, b, 6));
  };
  for (const w of WIRES) {
    if (w.circuit !== circuit || !keep(w.from, w.to)) continue;
    for (let i = 1; i < w.nodes.length; i++) draw([w.nodes[i - 1], w.nodes[i]].sort().join(), on(w.nodes[i - 1]), on(w.nodes[i]));
    for (const end of [0, w.points.length - 1]) draw(`${w.points[end]}`, w.points[end ? end - 1 : 1], w.points[end]);
  }
  return merge(...parts);
}
export const network = strands("communication", 0.05, (a) => a !== 86 && a !== 88);
export const diagnosis = strands("communication", 0.032, (a) => a === 86);

/* ---------- 27 à 43 : gestion du moteur ---------- */

const radial = (at: P2, dir: P2, x: number, r0: number, r1: number): [P3, P3] => [[x, at[0] + dir[0] * r0, at[1] + dir[1] * r0], [x, at[0] + dir[0] * r1, at[1] + dir[1] * r1]];
/** Sonde vissée : corps métallique, puis connecteur. Repère du moteur. */
const probe = ([a, b]: [P3, P3], r: number) => {
  const mid = a.map((v, i) => v + (b[i] - v) * 0.45) as P3;
  return { metal: merge(rod(a, mid, r * 0.6), hexBolt(a.map((v, i) => v + (b[i] - v) * 0.32) as P3, mid, r * 1.2)), plug: merge(rod(mid, b, r), plug(r * 2.2, r * 2.2, r * 2.4, b)) };
};
export const crankSensor = probe(radial([0, 0], [0.981, 0.194], 0.07, 1.23, 1.7), 0.075);
export const camSensor = probe([[-3.22, 3.52, 0.34], [-2.96, 3.6, 0.44]], 0.07);
export const fuelTemp = probe(radial([EPT.pump[1], EPT.pump[2]], [0.45, 0.89], -2.65, 0.33, 0.62), 0.065);
export const boost = probe(radial([EPT.plenum[1], EPT.plenum[2]], [0.53, 0.85], -2.2, 0.18, 0.46), 0.075);
export const oilPressure = probe([[-1.2, 0.42, 0.56], [-1.2, 0.42, 1]], 0.08);
export const pedalSensor = {
  box: merge(box(0.34, 0.5, 0.5, SPOT[29], 0.05), plug(0.2, 0.2, 0.2, [1.25, 4.6, -4.28]), box(0.5, 0.6, 0.08, [1.25, 4.5, -4.3], 0.02)),
  /** Origine sur l'axe de la pédale. */
  arm: merge(rod([0.22, 0, 0], [-0.22, 0, 0], 0.09), pipe([[0.05, 0, 0], [0.05, -0.9, -0.35], [0.05, -1.9, -0.7]], 0.07, 24, 10), box(0.36, 0.95, 0.12, [0.05, -2.2, -0.86], 0.05)),
};
const [CX, CY, CZ] = SPOT[33];
export const airTemp = probe([[CX, CY - 0.18, CZ], [CX, CY + 0.2, CZ + 0.03]], 0.07);
export const airMeter = { tube: ringX(0.28, 0.2, 0.75, 0.94, 36).translate(0, SPOT[34][1], SPOT[34][2]), box: merge(box(0.18, 0.2, 0.34, [0.85, SPOT[34][1] + 0.34, SPOT[34][2]], 0.03), plug(0.14, 0.14, 0.2, [0.85, SPOT[34][1] + 0.42, SPOT[34][2] + 0.2])) };
export const injectorPlugs = merge(...CYLINDERS.map((x) => merge(injector.plug.clone().rotateX(EPT.lean).translate(x, EPT.tip[0], EPT.tip[1]), pipe([onInjector(x, 1.58), [x + 0.05, 3.76, 0.86], [x + 0.18, 3.8, 1.02]], 0.03, 16, 7))), rod([-2.5, 3.8, 1.02], [-0.25, 3.8, 1.02], 0.05, 0.05, 12));
export const egrMotor = merge(latheY([[0, 0.14], [0.17, 0.14], [0.17, 0.42], [0.12, 0.48], [0, 0.48]], 30), plug(0.16, 0.16, 0.2, [0, 0.34, 0.2])).translate(0.3, 2.43, 1.25);
const [WX, WY, WZ] = SPOT[40];
const CAN = inCar([EPT.turbo[0] - 0.28, EPT.turbo[1] + 0.1, EPT.turbo[2] - 0.52]);
export const boostValve = {
  body: merge(box(0.42, 0.4, 0.5, [WX, WY, WZ], 0.05), rod([WX, WY + 0.18, WZ], [WX, WY + 0.42, WZ], 0.13), plug(0.2, 0.18, 0.2, [WX, WY + 0.46, WZ]), box(0.5, 0.05, 0.3, [WX - 0.3, WY - 0.2, WZ], 0.015)),
  hose: pipe([[WX + 0.2, WY, WZ + 0.1], [WX + 0.7, WY - 0.15, WZ + 0.15], [CAN[0] - 0.7, CAN[1] + 0.35, CAN[2] - 0.35], CAN], 0.04, 50, 8),
};
export const glowBox = merge(box(0.8, 0.34, 0.6, SPOT[41], 0.05), ...[-0.2, 0, 0.2].map((z) => box(0.7, 0.05, 0.06, [SPOT[41][0], SPOT[41][1] + 0.19, SPOT[41][2] + z], 0.015)), plug(0.24, 0.2, 0.3, [SPOT[41][0] - 0.44, SPOT[41][1], SPOT[41][2]]));
const plugAt = (x: number): [P3, P3] => [[x + 0.1, 2.2, 0.2], [x + 0.22, 2.9, 0.78]];
export const glowPlugs = {
  body: merge(...CYLINDERS.map((x) => {
    const [tip, head] = plugAt(x);
    const on = (t: number): P3 => tip.map((v, i) => v + (head[i] - v) * t) as P3;
    return merge(rod(on(0.3), on(0.8), 0.045), hexBolt(on(0.76), on(0.88), 0.07), rod(on(0.88), head, 0.025));
  })),
  tips: merge(...CYLINDERS.map((x) => {
    const [tip, head] = plugAt(x);
    return rod(tip, tip.map((v, i) => v + (head[i] - v) * 0.3) as P3, 0.02, 0.028, 14);
  })),
  bar: merge(...CYLINDERS.slice(1).map((x, i) => rod(plugAt(CYLINDERS[i])[1], plugAt(x)[1], 0.028, 0.028, 8))),
};

/* ---------- 49 à 58 : sécurité ---------- */

export const brakeSwitch = merge(rod([2.4, 5, -4.42], [2.4, 5, -4.3], 0.05), rod([2.4, 5, -4.3], [2.4, 5, -3.95], 0.12), plug(0.18, 0.18, 0.2, [2.4, 5, -3.88]), box(0.5, 0.5, 0.05, [2.4, 5, -4.08], 0.02));
export const parkSwitch = merge(box(0.2, 0.28, 0.34, SPOT[50], 0.03), rod([0.4, 1.02, -13.98], [0.4, 1.02, -14.12], 0.04), plug(0.14, 0.14, 0.16, [0.4, 0.88, -13.58]));
export const fluidSensor = merge(rod([2.4, 5.24, -0.35], [2.4, 5.42, -0.35], 0.16, 0.14, 24), plug(0.22, 0.18, 0.26, [2.4, 5.5, -0.35]));
export const airbagUnit = merge(box(1.15, 0.36, 1.2, [0, 0.98, -6.4], 0.05), ...[-1, 1].map((s) => box(0.26, 0.05, 0.9, [s * 0.66, 0.81, -6.4], 0.015)), plug(0.7, 0.24, 0.24, [0, 0.98, -5.76]));
/** Coussin replié du conducteur : repère du volant. */
export const airbags = {
  driver: merge(latheY([[0, 0.05], [0.46, 0.05], [0.52, 0.16], [0.44, 0.3], [0.2, 0.36], [0, 0.36]], 44), box(0.7, 0.03, 0.03, [0, 0.33, 0], 0.01)),
  passenger: merge(box(2.5, 0.5, 0.95, [-3.6, 6.08, -6.7], 0.1), box(2.2, 0.03, 0.04, [-3.6, 6.34, -6.7], 0.01)),
  bag: merge(...[-0.24, -0.08, 0.08, 0.24].map((z) => box(2.1, 0.08, 0.12, [-3.6, 6.12, -6.7 + z], 0.03)), box(2, 0.16, 0.5, [-3.6, 5.94, -6.7], 0.05)),
};
const sideBag = (s: number) => box(0.22, 1.7, 0.42, [s * SPOT[55][0], SPOT[55][1], SPOT[55][2]], 0.07);
export const sideAirbags = { bag: both(sideBag), sensor: both((s) => plug(0.24, 0.4, 0.4, [s * 7.5, 1.7, -14.35])) };
const [QX, QY, QZ] = SPOT[56];
export const pretensioners = {
  tube: both((s) => merge(rod([s * QX, QY - 0.5, QZ + 0.6], [s * QX, QY - 0.1, QZ - 0.35], 0.09), ball(0.09, [s * QX, QY - 0.1, QZ - 0.35], 12), rod([s * QX, QY - 0.1, QZ - 0.35], [s * QX, QY + 0.9, QZ - 0.2], 0.035))),
  buckle: both((s) => merge(box(0.2, 0.5, 0.3, [s * QX, QY + 1.1, QZ - 0.17], 0.05), plug(0.16, 0.14, 0.2, [s * QX, QY - 0.52, QZ + 0.66]))),
};
export const clockSpring = {
  case: merge(ringY(0.44, 0.13, -0.42, -0.36, 40), ringY(0.44, 0.41, -0.42, -0.31, 40), plug(0.24, 0.12, 0.18, [0, -0.42, -0.42])),
  tape: merge(...[0.18, 0.23, 0.28, 0.33].map((r) => ringY(r + 0.01, r, -0.36, -0.31, 36))),
};

/* ---------- 59 à 69 : éclairage ---------- */

/** Manchons des commodos existants : repère du volant. */
const stalk = (s: number) => {
  const on = (t: number): P3 => [s * (0.35 + 1.15 * t), -0.68 + 0.18 * t, 0.05 + 0.05 * t];
  return merge(rod(on(0.45), on(0.72), 0.095), rod(on(0.76), on(1.04), 0.105), box(0.26, 0.3, 0.34, [s * 0.52, -0.66, 0.06], 0.04));
};
export const stalks = { light: stalk(1), wiper: stalk(-1) };

const [LX, LY, LZ] = SPOT[60];
export const headlights = {
  shell: both((s) => merge(box(1.9, 1.05, 0.62, [s * LX, LY, LZ - 0.12], 0.14), rod([s * (LX + 0.4), LY, LZ - 0.6], [s * (LX + 0.4), LY, LZ - 0.4], 0.24), rod([s * (LX - 0.45), LY, LZ - 0.6], [s * (LX - 0.45), LY, LZ - 0.4], 0.24))),
  lens: both((s) => box(1.84, 1, 0.2, [s * LX, LY, LZ + 0.26], 0.09)),
  low: both((s) => latheZ([[0, 0], [0.4, 0.16], [0.42, 0.18], [0, 0.05]], 36).translate(s * (LX + 0.4), LY, LZ + 0.1)),
  high: both((s) => latheZ([[0, 0], [0.4, 0.16], [0.42, 0.18], [0, 0.05]], 36).translate(s * (LX - 0.45), LY, LZ + 0.1)),
  side: both((s) => ball(0.1, [s * (LX - 0.02), LY - 0.34, LZ + 0.22], 14)),
};
export const BEAMS: { at: P3; lamp: "croisement" | "route" | "brouillard" }[] = [1, -1].flatMap((s) => [
  { at: [s * (LX + 0.4), LY, LZ + 0.4] as P3, lamp: "croisement" as const },
  { at: [s * (LX - 0.45), LY, LZ + 0.4] as P3, lamp: "route" as const },
  { at: [s * SPOT[65][0], SPOT[65][1], SPOT[65][2] + 0.25] as P3, lamp: "brouillard" as const },
]);
const [IX, IY, IZ] = SPOT[61];
const REAR: P3 = SPOT[63];
const wing = (s: number): P3 => [s * (halfWidth(3.6, -2.6) - 0.02), 3.6, -2.6];
const blinkers = (s: number) => merge(box(0.6, 0.85, 0.5, [s * IX, IY, IZ], 0.12), box(0.1, 0.24, 0.44, wing(s), 0.04), box(1, 0.5, 0.34, [s * REAR[0], REAR[1] - 1.02, REAR[2]], 0.08));
export const indicators = { left: blinkers(1), right: blinkers(-1) };
export const rearLamps = {
  back: both((s) => box(1.06, 3.4, 0.2, [s * REAR[0], REAR[1] - 0.58, REAR[2] + 0.26], 0.08)),
  side: both((s) => box(1, 0.62, 0.34, [s * REAR[0], REAR[1] - 0.42, REAR[2]], 0.08)),
  stop: merge(both((s) => box(1, 0.95, 0.34, [s * REAR[0], REAR[1] + 0.42, REAR[2]], 0.09)), box(1.7, 0.16, 0.2, [0, topAt(-24.6) + 0.05, -24.75], 0.05)),
};
export const reverse = {
  lamp: both((s) => box(1, 0.42, 0.34, [s * REAR[0], REAR[1] - 1.52, REAR[2]], 0.07)),
  contact: merge(hexBolt([3.1, 1.95, 1.62], [3.1, 1.95, 1.76], 0.13), rod([3.1, 1.95, 1.76], [3.1, 1.95, 2], 0.1), plug(0.18, 0.18, 0.2, [3.1, 1.95, 2.04])),
};
export const fogs = {
  shell: both((s) => latheZ([[0, -0.3], [0.2, -0.28], [0.36, 0], [0.36, 0.1], [0.32, 0.1], [0, -0.1]], 36).translate(s * SPOT[65][0], SPOT[65][1], SPOT[65][2])),
  lens: both((s) => rod([s * SPOT[65][0], SPOT[65][1], SPOT[65][2] + 0.06], [s * SPOT[65][0], SPOT[65][1], SPOT[65][2] + 0.13], 0.31, 0.31, 36)),
  rear: box(1, 0.36, 0.34, [REAR[0], REAR[1] - 1.94, REAR[2]], 0.07),
};
export const plateLight = {
  body: merge(box(1.5, 0.12, 0.26, [0, SPOT[66][1] + 0.08, SPOT[66][2] + 0.06], 0.03), box(3.4, 0.75, 0.04, [0, SPOT[66][1] - 0.6, SPOT[66][2] + 0.1], 0.02)),
  lens: merge(...[-0.45, 0.45].map((x) => box(0.4, 0.06, 0.2, [x, SPOT[66][1] - 0.01, SPOT[66][2] + 0.04], 0.02))),
};
export const levellers = both((s) => merge(box(0.36, 0.4, 0.34, [s * SPOT[67][0], LY - 0.2, SPOT[67][2] - 0.06], 0.05), rod([s * SPOT[67][0], LY - 0.2, SPOT[67][2] + 0.1], [s * SPOT[67][0], LY - 0.2, LZ - 0.4], 0.05), plug(0.16, 0.16, 0.18, [s * SPOT[67][0], LY - 0.2, SPOT[67][2] - 0.28])));
const [NX, NY] = SPOT[68];
export const horn = merge(latheZ([[0, 0.02], [0.3, 0.02], [0.4, 0.08], [0.4, 0.13], [0.3, 0.2], [0.1, 0.24], [0, 0.24]], 40), ...[0.14, 0.22, 0.3].map((r) => ringZ(r + 0.015, r - 0.015, 0.03, [0, 0, 0.21])), rod([0, 0, -0.1], [0, 0, 0.03], 0.13), plug(0.18, 0.16, 0.14, [0, 0.05, -0.12]), box(0.12, 0.6, 0.05, [0, 0.4, 0.02], 0.015)).translate(NX, NY + 0.1, 5.65);
export const dome = { base: box(1.4, 0.12, 0.8, [0, 11.14, -11], 0.05), lens: box(1.1, 0.12, 0.56, [0, 11.04, -11], 0.05) };

/* ---------- 70 à 85 : habitacle ---------- */

/** Combiné : la façade regarde le conducteur, vers -Z. */
const FACE = -8.7;
export const DIALS: P2[] = [[4.05, 6.55], [2.75, 6.55]];
export const cluster = {
  case: merge(box(2.6, 0.86, 0.5, [3.4, 6.52, -8.4], 0.1)),
  face: merge(...DIALS.map(([x, y]) => rod([x, y, FACE + 0.06], [x, y, FACE + 0.02], 0.36, 0.36, 44)), box(0.5, 0.26, 0.05, [3.4, 6.36, FACE + 0.04], 0.02)),
  ticks: merge(...DIALS.flatMap(([x, y]) => Array.from({ length: 11 }, (_, i) => box(0.018, 0.07, 0.012, [0, 0.3, 0], 0.003).rotateZ(-2.2 + i * 0.44).translate(x, y, FACE + 0.015)))),
  /** Aiguille : origine sur l'axe du cadran. */
  needle: merge(box(0.028, 0.3, 0.014, [0, 0.12, 0], 0.005), rod([0, 0, 0.01], [0, 0, -0.02], 0.045, 0.045, 16)),
};
export const telltaleAt = (i: number): P3 => [3.4 + (3.5 - i) * 0.17, 6.83, FACE + 0.03];
export const telltale = rod([0, 0, 0.02], [0, 0, -0.03], 0.06, 0.06, 18);
/** Bouton de détresse : origine en son centre. */
export const hazardButton = merge(box(0.42, 0.26, 0.16, [0, 0, 0], 0.05), ...[0, 1, 2].map((i) => box(0.18, 0.022, 0.02, [0, 0.055, -0.085], 0.004).rotateZ((i * Math.PI * 2) / 3)));
export const display = { case: box(1.7, 0.5, 0.7, [0, 6.68, -7.35], 0.1), glass: box(1.4, 0.3, 0.05, [0, 6.7, -7.7], 0.02), marks: merge(...[-0.42, -0.2, 0.2, 0.42].map((x) => box(0.12, 0.18, 0.02, [x, 6.7, -7.73], 0.004)), ...[-0.05, 0.05].map((y) => box(0.03, 0.03, 0.02, [0, 6.7 + y, -7.73], 0.004))) };

/** Balai : origine sur l'axe, couché vers -X, vitre dans le plan XY. */
const wiperArm = (reach: number) => ({
  arm: merge(rod([0, 0, 0.02], [0, 0, 0.24], 0.11), box(reach * 0.62, 0.09, 0.06, [-reach * 0.31, 0, 0.22], 0.02), ball(0.06, [-reach * 0.62, 0, 0.2], 12)),
  blade: merge(box(reach * 0.94, 0.05, 0.05, [-reach * 0.62, 0, 0.13], 0.015), box(reach * 0.94, 0.02, 0.08, [-reach * 0.62, 0, 0.07], 0.005)),
});
export const wiper = wiperArm(4.1);
export const rearWiper = wiperArm(2.7);
export const wiperMotor = merge(rod([1.5, 5.75, -2], [0.7, 5.75, -2], 0.26), box(0.5, 0.5, 0.5, [0.6, 5.75, -2], 0.08), rod([4.6, 6.55, -2.6], [0.6, 6.05, -2.25], 0.06), rod([-0.1, 6.55, -2.6], [0.6, 6.05, -2.25], 0.06), ...[4.6, -0.1].map((x) => rod([x, 6.5, -2.45], [x, 7.2, -2.9], 0.1)));
export const rearWiperMotor = merge(box(1.3, 0.5, 0.4, [0, 6.3, -27.7], 0.08), rod([0.65, 6.3, -27.7], [1.2, 6.3, -27.7], 0.2), rod([0, 6.5, -27.7], [0, 7.05, -28.02], 0.1));
export const washer = {
  tank: merge(box(1.25, 1.7, 1, [-5.6, 2.1, 4.4], 0.16), rod([-5.6, 2.9, 4.4], [-5.5, 3.9, 4.3], 0.14), rod([-5.5, 3.88, 4.3], [-5.49, 4, 4.29], 0.22)),
  pump: merge(rod([-5, 1.25, 4.7], [-5, 1.8, 4.7], 0.16), plug(0.2, 0.18, 0.2, [-5, 1.9, 4.7]), pipe([[-4.9, 1.35, 4.7], [-4.75, 2.6, 3.9], [-4.6, 4.2, 1.4], [-3, 6.1, -1.6], [-2.2, 6.75, -2.5]], 0.035, 80, 7)),
};
const DOOR = SPOT[75];
export const windowLifts = {
  rail: both((s) => merge(box(0.1, 4.3, 0.2, [s * DOOR[0], 3.5, DOOR[2]], 0.02), box(0.12, 0.2, 1.1, [s * DOOR[0], 5.6, DOOR[2]], 0.03), ...[1.5, 5.5].map((y) => ringX(0.18, 0.05, s * DOOR[0] - 0.06, s * DOOR[0] + 0.06, 24).translate(0, y, DOOR[2])), pipe([[s * (DOOR[0] - 0.05), 1.5, DOOR[2] + 0.18], [s * (DOOR[0] - 0.05), 3.5, DOOR[2] + 0.2], [s * (DOOR[0] - 0.05), 5.5, DOOR[2] + 0.18]], 0.025, 20, 6))),
  motor: both((s) => merge(ringX(0.3, 0.06, s * DOOR[0] - 0.14, s * DOOR[0] + 0.08, 30).translate(0, 3, DOOR[2] + 0.45), rod([s * (DOOR[0] - 0.05), 3, DOOR[2] + 0.6], [s * (DOOR[0] - 0.05), 2.6, DOOR[2] + 1.4], 0.17), box(0.3, 0.12, 0.5, [s * 7.05, 5, -7.6], 0.03))),
};
const LOCKS: P3[] = [[7.45, 4.4, -13.3], [-7.45, 4.4, -13.3], [7.35, 4.4, -20.4], [-7.35, 4.4, -20.4], [0, 3.05, -29.9]];
export const locks = {
  case: merge(...LOCKS.map(([x, y, z]) => merge(box(0.26, 0.75, 0.5, [x, y, z], 0.05), plug(0.18, 0.2, 0.2, [x, y - 0.44, z + 0.1])))),
  /** Tirettes : elles descendent quand la voiture se verrouille. */
  pin: merge(...LOCKS.map(([x, y, z]) => merge(rod([x, y + 0.3, z], [x, y + 0.85, z], 0.05), ball(0.09, [x, y + 0.88, z], 14)))),
};
export const mirrors = {
  shell: both((s) => merge(box(1.15, 0.78, 0.5, [s * SPOT[78][0], SPOT[78][1], SPOT[78][2]], 0.18), box(0.6, 0.24, 0.34, [s * 7.95, 6.75, -4.85], 0.07))),
  glass: both((s) => box(0.98, 0.62, 0.04, [s * SPOT[78][0], SPOT[78][1], SPOT[78][2] - 0.26], 0.02)),
};
const onGlass = (x: number, z: number): P3 => {
  const y = topAt(z);
  return [x, y + 0.28 * (1 - (x / halfWidth(y, z)) ** 2) + 0.03, z];
};
export const heatedGlass = merge(
  ...Array.from({ length: 11 }, (_, i) => pipe([-4.4, -2.2, 0, 2.2, 4.4].map((x) => onGlass(x, -25.2 - i * 0.28)), 0.018, 14, 5)),
  ...[-4.4, 4.4].map((x) => pipe([-25.2, -26.6, -28].map((z) => onGlass(x, z)), 0.045, 10, 6)),
);
export const radio = {
  unit: merge(box(1.8, 0.55, 1.1, [0, 5.35, -8.35], 0.04)),
  front: merge(...[-0.72, 0.72].map((x) => rod([x, 5.35, -8.88], [x, 5.35, -9.02], 0.11, 0.1, 24)), box(1, 0.2, 0.04, [0, 5.44, -8.91], 0.015), ...Array.from({ length: 6 }, (_, i) => box(0.13, 0.08, 0.05, [-0.42 + i * 0.168, 5.22, -8.92], 0.015))),
  speakers: both((s) => merge(latheX([[-0.12, 0], [-0.12, 0.3], [0.06, 0.62], [0.12, 0.66], [0.12, 0.56], [0, 0.2], [0, 0]], 40).translate(s * 7.45, 1.9, -11), latheX([[-0.12, 0], [-0.12, 0.3], [0.06, 0.62], [0.12, 0.66], [0.12, 0.56], [0, 0.2], [0, 0]], 40).translate(s * 7.4, 2.4, -18.4))),
  antenna: merge(rod([0, 11.2, -22.9], [0, 11.36, -22.9], 0.2, 0.14), rod([0, 11.34, -22.9], [0, 13.4, -25], 0.045, 0.02, 10)),
};
export const socket = merge(ringZ(0.22, 0.14, 0.42, [0, 3.7, -8.25]), rod([0, 3.7, -8.08], [0, 3.7, -8.02], 0.2), ringZ(0.28, 0.14, 0.05, [0, 3.7, -8.47]), plug(0.2, 0.16, 0.16, [0, 3.7, -7.96]));
export const heating = {
  panel: box(1.9, 0.62, 0.3, [0, 4.5, -8.4], 0.05),
  knobs: merge(...[-0.58, 0, 0.58].map((x) => merge(rod([x, 4.5, -8.54], [x, 4.5, -8.74], 0.2, 0.17, 28), box(0.03, 0.17, 0.03, [x, 4.58, -8.75], 0.008)))),
};
export const blower = {
  case: merge(ringY(0.92, 0.86, 3.7, 4.5, 48).translate(-2.6, 0, -5.2), box(0.9, 0.75, 0.7, [-1.72, 4.1, -5.1], 0.06), rod([-2.6, 3.4, -5.2], [-2.6, 3.72, -5.2], 0.3), plug(0.4, 0.2, 0.3, [-3.2, 3.62, -5.2])),
  /** Roue : origine sur l'axe. */
  wheel: merge(ringY(0.78, 0.1, 0, 0.05, 40), ...around(20, (a) => box(0.03, 0.6, 0.16, [0.7, 0.33, 0], 0.006).rotateY(a))),
};
export const COMPRESSOR: P3 = [0, -0.45, 1.1];
export const compressor = {
  body: merge(latheX([[-3.3, 0], [-3.3, 0.24], [-3.22, 0.32], [-2.3, 0.34], [-2.16, 0.28], [-2.12, 0.1], [-2.12, 0]], 44), ...around(4, (a) => box(0.9, 0.1, 0.1, [-2.76, 0.34, 0], 0.03).rotateX(a + 0.5)), rod([-2.4, 0.2, 0.2], [-2.4, 0.36, 0.42], 0.09), rod([-2.62, 0.2, 0.2], [-2.62, 0.36, 0.42], 0.07)),
  coil: ringX(0.3, 0.14, -3.42, -3.32, 40),
  pulley: merge(ringX(0.345, 0.3, ACCESSORY_X - 0.05, ACCESSORY_X + 0.09, 44), ringX(0.31, 0.12, ACCESSORY_X - 0.05, ACCESSORY_X - 0.02, 40), ball(0.02, [ACCESSORY_X - 0.05, 0.24, 0], 8)),
};
export const coolantLine = { pipe: pipe([[2.4, 1.1, 5.3], [2.42, 1.5, 5.42], [2.42, 2.4, 5.42], [2.4, 3.3, 5.3]], 0.06, 40, 10), sensor: merge(hexBolt([2.42, 1.9, 5.46], [2.42, 1.9, 5.58], 0.1), rod([2.42, 1.9, 5.56], [2.42, 1.9, 5.78], 0.085), plug(0.16, 0.16, 0.18, [2.42, 1.9, 5.84])) };

/* ---------- 86 à 88 : diagnostic ---------- */

const [OX, OY, OZ] = SPOT[86];
const OBD: P2[] = [[-0.42, 0.13], [0.42, 0.13], [0.36, -0.13], [-0.36, -0.13]];
export const socket16 = {
  shell: merge(plateXY(OBD, [OBD.map(([x, y]): P2 => [x * 0.88, y * 0.7])], 0.3, 0.01).translate(OX, OY, OZ), box(0.9, 0.36, 0.05, [OX, OY, OZ + 0.17], 0.02)),
  pins: merge(...Array.from({ length: 16 }, (_, i) => box(0.022, 0.03, 0.18, [OX - 0.26 + (i % 8) * 0.075, OY + (i < 8 ? 0.045 : -0.045), OZ + 0.04], 0.004))),
};
const [VX, VY, VZ] = SPOT[88];
/** Tablette posée sur le siège passager, écran vers le haut et l'arrière. */
const lay = (g: BufferGeometry) => g.rotateX(-0.35).translate(VX, VY, VZ);
export const tablet = {
  shell: merge(lay(box(2, 0.18, 1.4, [0, 0, 0], 0.07)), pipe([[VX + 1, VY + 0.05, VZ + 0.2], [VX + 1.7, VY - 0.2, VZ + 0.9], [-0.4, 2.2, -10.6], [OX, OY - 0.3, OZ - 1.2], [OX, OY, OZ - 0.4]], 0.05, 80, 10), box(0.7, 0.26, 0.36, [OX, OY, OZ - 0.32], 0.05)),
  screen: lay(box(1.66, 0.03, 1.1, [0, 0.095, 0], 0.01)),
  rows: lay(merge(...[-0.36, -0.16, 0.04, 0.24].map((z, i) => box(1.3 - (i % 2) * 0.35, 0.012, 0.07, [-(i % 2) * 0.17, 0.117, z], 0.004)))),
};

/* ---------- Décor : sièges et console, non sélectionnables ---------- */

const seat = (x: number) => merge(box(2.9, 0.6, 3.1, [x, 1.95, -13.9], 0.22), box(2.7, 4.4, 0.75, [0, 2.1, 0], 0.28).rotateX(-0.3).translate(x, 2.1, -15.6), box(1.5, 0.95, 0.5, [x, 7.1, -17.2], 0.2), ...[-1, 1].map((s) => box(0.16, 1.5, 2.6, [x + s, 0.85, -13.9], 0.04)));
export const cabin = merge(seat(3.4), seat(-3.4), plateXZ([[-1.05, -7.2], [1.05, -7.2], [1, -8.3], [-1, -8.3]], [], 3.6, 0.03).translate(0, 2.9, 0), box(1.5, 0.5, 5, [0, 0.98, -10.6], 0.12));
