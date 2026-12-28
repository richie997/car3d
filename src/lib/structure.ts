import { PT } from "./kinematics.ts";
import { REAR_Z, RPT, TYRE_RADIUS } from "./rear.ts";

/**
 * Points de liaison et chemins d'efforts de la caisse autoporteuse.
 * Tout est décrit côté gauche puis affiché en miroir. Les chemins sont qualitatifs :
 * ils montrent par où passent les efforts, sans valeur ni calcul de résistance.
 */
type P3 = [number, number, number];
const at = (p: { x: number; y: number; z: number }, z = 0): P3 => [p.x, p.y, p.z + z];

/** Abaissement des trains en vue éclatée de structure. */
export const DROP = 6.5;

/** Lignes moyennes des poutres, partagées entre la géométrie et les chemins d'efforts. */
export const RAIL = {
  front: [3.95, 1.75, -2.5] as P3,
  low: [3.95, -0.74, -5.4] as P3,
  rearLow: [3.95, -0.76, -16.9] as P3,
  rearHigh: [4.2, 2, -19.7] as P3,
  sill: 7.45,
  sillY: -0.55,
};

/** Fixations du berceau, des jambes de force et de l'essieu, dans le repère du véhicule. */
export const MOUNTS: { id: number; train: "avant" | "arriere"; name: string; at: P3 }[] = [
  { id: 15, train: "avant", name: "Berceau, fixation avant", at: [3.95, 1.22, 0.95] },
  { id: 15, train: "avant", name: "Berceau, fixation arrière", at: [3.9, 1.16, -1.95] },
  { id: 13, train: "avant", name: "Jambe de force", at: at(PT.top) },
  { id: 16, train: "arriere", name: "Palier d'essieu", at: at(RPT.pivot, REAR_Z) },
  { id: 17, train: "arriere", name: "Appui de ressort", at: at(RPT.seatTop, REAR_Z) },
  { id: 14, train: "arriere", name: "Amortisseur", at: at(RPT.damperTop, REAR_Z) },
];

export interface LoadPath {
  name: string;
  color: string;
  points: P3[];
  /** Étapes lues dans l'ordre, de la roue vers la caisse. */
  steps: string[];
}

export const LOAD_PATHS: LoadPath[] = [
  {
    name: "Charge verticale avant",
    color: "#e0561b",
    points: [
      [PT.wheel.x, -TYRE_RADIUS, 0], at(PT.wheel), at(PT.clamp), at(PT.top), [4.4, 4.3, -0.4], [3.95, 2, -0.8], RAIL.front, RAIL.low, [3.95, -0.76, -11.5],
    ],
    steps: ["roue", "porte-fusée", "jambe de force", "chapelle", "passage de roue", "longeron avant", "plancher"],
  },
  {
    name: "Freinage et virage avant",
    color: "#1f78c8",
    points: [
      [PT.wheel.x, -TYRE_RADIUS, 0.3], [PT.wheel.x, -0.2, 0.2], at(PT.ball), [PT.armPivot.x, PT.armPivot.y, -0.8], [2.8, -0.75, -1.7], [3.9, 1.16, -1.95],
      RAIL.front, RAIL.low, [RAIL.sill, RAIL.sillY, -5.8], [RAIL.sill, RAIL.sillY, -12],
    ],
    steps: ["roue", "porte-fusée", "triangle", "berceau", "support de berceau", "longeron avant", "caisson", "bas de caisse"],
  },
  {
    name: "Freinage et virage arrière",
    color: "#8a45c0",
    points: [
      [RPT.wheel.x, -TYRE_RADIUS, REAR_Z], at(RPT.wheel, REAR_Z), [5.34, -0.05, REAR_Z + 0.25], at(RPT.pivot, REAR_Z), [4.75, 1.9, REAR_Z + 4.1],
      RAIL.rearHigh, RAIL.rearLow, [RAIL.sill, RAIL.sillY, -16.9], [RAIL.sill, RAIL.sillY, -12],
    ],
    steps: ["roue", "fusée", "bras tiré", "silentbloc et palier", "longeron arrière", "traverse", "bas de caisse"],
  },
  {
    name: "Charge verticale arrière",
    color: "#13917a",
    points: [
      [RPT.wheel.x, -TYRE_RADIUS, REAR_Z - 0.3], [RPT.wheel.x, -0.1, REAR_Z - 0.3], [5.2, -0.1, REAR_Z + 0.6], at(RPT.seatLow, REAR_Z), at(RPT.seatTop, REAR_Z),
      [4.2, 2, REAR_Z + 0.75], [4.2, 2, -21.9], [0, 2.05, -21.9],
    ],
    steps: ["roue", "bras tiré", "ressort", "appui de ressort", "longeron arrière", "traverse arrière"],
  },
];

/** Étape atteinte par un chemin pour un avancement de 0 à 1. */
export const stepAt = (path: LoadPath, value: number) =>
  path.steps[Math.min(path.steps.length - 1, Math.floor(value * path.steps.length))];
