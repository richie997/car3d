import { Plane, Vector3 } from "three";

/**
 * Moteur pédagogique à quatre cylindres en ligne : vilebrequin, bielles, arbre à cames, soupapes et courroie.
 *
 * Repère du moteur : X le long du vilebrequin (+X vers la boîte), Y le long des cylindres, Z vers l'avant.
 * Les proportions sont choisies pour que le modèle fonctionne sans choc : ce ne sont pas des cotes constructeur.
 * D'après le manuel d'atelier Renault du K9K : cylindre 1 côté volant, ordre d'injection 1-3-4-2.
 */
type P2 = [number, number];
type P3 = [number, number, number];
const TAU = Math.PI * 2;

/** Origine sur l'axe du vilebrequin, commun à l'arbre primaire ; le moteur penche vers l'arrière. */
export const ENGINE_AT: P3 = [0, 1.2, 1.95];
export const TILT = 0.327;
const [CT, ST] = [Math.cos(TILT), Math.sin(TILT)];
/** Du repère du moteur vers celui du véhicule. */
export const inCar = ([x, y, z]: P3): P3 => [x, ENGINE_AT[1] + y * CT + z * ST, ENGINE_AT[2] - y * ST + z * CT];
/** Déplacement exprimé dans le véhicule, ramené dans le repère du moteur. */
export const toEngine = ([x, y, z]: P3): P3 => [x, y * CT - z * ST, y * ST + z * CT];

export const CYLINDERS = [-0.5, -1.22, -1.94, -2.66];
export const MAINS = [-0.14, -0.86, -1.58, -2.3, -3.02];
export const CRANK = { radius: 0.4, rod: 1.34, crown: 0.4, bore: 0.32, deck: 2.15 };
export const CAM = { y: 3.27, base: 0.21, lift: 0.09, half: 1.15 };

/* ---------- Cycle à quatre temps ---------- */

/** Retard de chaque cylindre sur le premier, en angle de vilebrequin. */
export const LAG = [0, 3, 1, 2].map((k) => k * Math.PI);
const wrap = (a: number, period: number) => ((a % period) + period) % period;
/** Avancement du cycle d'un cylindre, de 0 à 4π ; 0 au point mort haut qui ouvre l'admission. */
export const phaseOf = (crank: number, cylinder: number) => wrap(crank - LAG[cylinder], 2 * TAU);
export const STROKES = ["Admission", "Compression", "Combustion et détente", "Échappement"] as const;
export const strokeOf = (crank: number, cylinder: number) => Math.min(3, Math.floor(phaseOf(crank, cylinder) / Math.PI));

/** Maneton, axe de piston et inclinaison de bielle pour un cylindre. */
export function slider(crank: number, cylinder: number) {
  const a = crank - LAG[cylinder];
  const y = CRANK.radius * Math.cos(a);
  const z = CRANK.radius * Math.sin(a);
  const rise = Math.sqrt(CRANK.rod ** 2 - z * z);
  return { y, z, pin: y + rise, tilt: -Math.asin(z / CRANK.rod) };
}

/** Milieu de l'ouverture de chaque soupape, en angle de cycle. */
const CENTRE = { inlet: (110 / 180) * Math.PI, exhaust: (610 / 180) * Math.PI };
export type Valve = keyof typeof CENTRE;
/** Angle propre d'une came : sa bosse regarde le poussoir au milieu de l'ouverture. */
export const camAngle = (cylinder: number, valve: Valve) => Math.PI - (CENTRE[valve] + LAG[cylinder]) / 2;
const bump = (u: number) => (Math.abs(u) >= 1 ? 0 : CAM.lift * (1 - u * u) ** 2);
/** Levée d'une soupape ; l'arbre à cames tourne deux fois moins vite que le vilebrequin. */
export function liftOf(crank: number, cylinder: number, valve: Valve) {
  const cam = crank / 2 - (CENTRE[valve] + LAG[cylinder]) / 2;
  return bump((wrap(cam + Math.PI, TAU) - Math.PI) / CAM.half);
}
/** Profil d'une came en [z, y], bosse vers +Y : enveloppe exacte d'un poussoir plat. */
export function camProfile(n = 72): P2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU - Math.PI;
    const u = a / CAM.half;
    const h = CAM.base + bump(u);
    const slope = Math.abs(u) >= 1 ? 0 : (-4 * CAM.lift * u * (1 - u * u)) / CAM.half;
    return [h * Math.sin(a) + slope * Math.cos(a), h * Math.cos(a) - slope * Math.sin(a)];
  });
}

/* ---------- Courroies et chaînes ---------- */

/** Roue d'une boucle : centre en [z, y], rayon, et côté de la courroie (1 : à l'intérieur, -1 : dans le dos). */
export interface Pulley {
  at: P2;
  r: number;
  side: 1 | -1;
}
export interface Loop {
  length: number;
  /** Position et tangente à la distance s, en [z, y]. */
  at: (s: number) => { p: P2; t: P2 };
}

/** Brins tangents et arcs d'une courroie fermée, parcourue dans le sens trigonométrique du plan [z, y]. */
export function makeLoop(pulleys: Pulley[]): Loop {
  const n = pulleys.length;
  const lines = pulleys.map((a, i) => {
    const b = pulleys[(i + 1) % n];
    const d: P2 = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
    const D = Math.hypot(...d);
    const u: P2 = [d[0] / D, d[1] / D];
    const k = (b.side * b.r - a.side * a.r) / D;
    const h = Math.sqrt(1 - k * k);
    // Normale à gauche du brin : la distance signée d'un centre au brin vaut son rayon signé.
    const m: P2 = [k * u[0] - h * u[1], k * u[1] + h * u[0]];
    const touch = (q: Pulley): P2 => [q.at[0] - m[0] * q.side * q.r, q.at[1] - m[1] * q.side * q.r];
    return { from: touch(a), to: touch(b) };
  });
  const parts: { length: number; at: (s: number) => { p: P2; t: P2 } }[] = [];
  lines.forEach((line, i) => {
    const d: P2 = [line.to[0] - line.from[0], line.to[1] - line.from[1]];
    const length = Math.hypot(...d);
    const t: P2 = [d[0] / length, d[1] / length];
    parts.push({ length, at: (s) => ({ p: [line.from[0] + t[0] * s, line.from[1] + t[1] * s], t }) });
    const q = pulleys[(i + 1) % n];
    const next = lines[(i + 1) % n].from;
    const a0 = Math.atan2(line.to[1] - q.at[1], line.to[0] - q.at[0]);
    const a1 = Math.atan2(next[1] - q.at[1], next[0] - q.at[0]);
    const sweep = wrap(q.side * (a1 - a0), TAU);
    parts.push({
      length: sweep * q.r,
      at: (s) => {
        const a = a0 + (q.side * s) / q.r;
        return { p: [q.at[0] + q.r * Math.cos(a), q.at[1] + q.r * Math.sin(a)], t: [-q.side * Math.sin(a), q.side * Math.cos(a)] };
      },
    });
  });
  const length = parts.reduce((sum, p) => sum + p.length, 0);
  return {
    length,
    at: (s) => {
      let rest = wrap(s, length);
      for (const part of parts) {
        if (rest <= part.length) return part.at(rest);
        rest -= part.length;
      }
      return parts[0].at(0);
    },
  };
}

/** Plan de la courroie de distribution, puis roues qu'elle entoure, en [z, y]. */
export const BELT_X = -3.31;
export const BELT = {
  crank: { at: [0, 0], r: 0.19, side: 1 },
  pump: { at: [1.15, 1.2], r: 0.3, side: 1 },
  cam: { at: [0, CAM.y], r: 0.38, side: 1 },
  tensioner: { at: [-0.68, 2.25], r: 0.17, side: -1 },
  water: { at: [-0.6, 1.2], r: 0.24, side: 1 },
  idler: { at: [-0.59, 0.55], r: 0.13, side: -1 },
} satisfies Record<string, Pulley>;
export const beltLoop = makeLoop([BELT.crank, BELT.pump, BELT.cam, BELT.tensioner, BELT.water, BELT.idler]);
/** Rotation d'une roue entraînée sans glissement par la courroie. */
export const geared = (crank: number, driver: Pulley, driven: Pulley) => (crank * driver.r * driven.side) / driven.r;

/** Chaîne de pompe à huile, puis courroie d'accessoires. */
export const CHAIN_X = -3.15;
export const CHAIN = { crank: { at: [0, 0], r: 0.17, side: 1 }, pump: { at: [0.15, -0.72], r: 0.15, side: 1 } } satisfies Record<string, Pulley>;
export const chainLoop = makeLoop([CHAIN.pump, CHAIN.crank]);
export const ACCESSORY_X = -3.48;
export const ACCESSORY = {
  crank: { at: [0, 0], r: 0.42, side: 1 },
  alternator: { at: [1.62, 0.32], r: 0.2, side: 1 },
  roller: { at: [0.86, 0.52], r: 0.14, side: -1 },
} satisfies Record<string, Pulley>;
export const accessoryLoop = makeLoop([ACCESSORY.crank, ACCESSORY.alternator, ACCESSORY.roller]);

/* ---------- Implantation des circuits, dans le repère du moteur ---------- */

export const EPT = {
  /** Pompe haute pression, rampe, collecteur d'admission. */
  pump: [-2.6, 1.2, 1.15] as P3,
  rail: [-1.58, 2.95, 1.12] as P3,
  plenum: [-1.58, 2.0, 1.02] as P3,
  /** Nez et inclinaison des injecteurs. */
  tip: [2.2, 0.12] as P2,
  lean: 0.42,
  turbo: [-1.6, 1.75, -1.3] as P3,
  thermostat: [0.02, 2.55, 0.42] as P3,
};
/** Point d'un injecteur à la distance s de son nez. */
export const onInjector = (x: number, s: number): P3 => [x, EPT.tip[0] + s * Math.cos(EPT.lean), EPT.tip[1] + s * Math.sin(EPT.lean)];

/* ---------- Plans de coupe, dans le repère du véhicule ---------- */

const UP = new Vector3(0, CT, -ST);
const FRONT = new Vector3(0, ST, CT);
const at = (n: Vector3, p: P3) => new Plane().setFromNormalAndCoplanarPoint(n, new Vector3(...inCar(p)));
/** Contient l'axe des cylindres ; la moitié arrière est conservée. */
export const lengthPlane = () => at(FRONT.clone().negate(), [0, 0, 0]);
/** Passe par le premier cylindre ; les trois autres restent visibles derrière. */
export const crossPlane = () => at(new Vector3(-1, 0, 0), [CYLINDERS[0], 0, 0]);
export const turboPlane = () => at(new Vector3(0, 0, -1), EPT.turbo);
export const pumpPlane = () => at(FRONT.clone().negate(), EPT.pump);
export const injectorPlane = crossPlane;
export const ENGINE_AXES = { up: UP, front: FRONT };

/* ---------- Régulations illustratives ---------- */

const ease = (v: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Ouverture du thermostat pendant l'animation : fermé à froid, puis ouvert. Aucune température. */
export const thermostatAt = (v: number) => ease(v, 0.28, 0.42) - ease(v, 0.95, 1);
/** Ouverture de la soupape de décharge pendant l'animation d'admission. */
export const wastegateAt = (v: number) => ease(v, 0.55, 0.68) - ease(v, 0.9, 1);
