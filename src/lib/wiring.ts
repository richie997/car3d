/**
 * Implantation et câblage pédagogiques, dans le repère du véhicule.
 * Les trajets montrent quels organes sont reliés, par famille de circuit.
 * Ce n'est pas un schéma constructeur : ni brochage, ni couleur de fil, ni calibre.
 */
type P3 = [number, number, number];

export const CIRCUITS = {
  alimentation: {
    name: "Alimentation",
    color: "#d92b2b",
    role: "Amener le courant de la batterie et de l'alternateur aux consommateurs.",
    how: "Le courant part de la borne positive, traverse un fusible, puis un interrupteur, un relais ou un calculateur avant d'atteindre l'organe.",
  },
  masse: {
    name: "Masse",
    color: "#3c464e",
    role: "Ramener le courant à la borne négative.",
    how: "La caisse et le moteur servent de conducteurs communs. Une mauvaise masse affaiblit plusieurs organes à la fois.",
  },
  commande: {
    name: "Signaux de commande",
    color: "#8a45c0",
    role: "Transmettre les demandes du conducteur.",
    how: "Un contacteur ou un commodo envoie un faible courant. L'unité centrale ou un relais commande ensuite la puissance.",
  },
  capteurs: {
    name: "Capteurs",
    color: "#13917a",
    role: "Informer les calculateurs.",
    how: "Un capteur transforme une grandeur physique, comme une vitesse ou une température, en signal électrique.",
  },
  actionneurs: {
    name: "Actionneurs",
    color: "#e07a10",
    role: "Exécuter les ordres des calculateurs.",
    how: "Une bobine ou un moteur transforme un ordre électrique en mouvement, en chaleur ou en lumière.",
  },
  communication: {
    name: "Communication",
    color: "#1f78c8",
    role: "Échanger des informations entre calculateurs et avec l'outil de diagnostic.",
    how: "Les calculateurs partagent des messages. L'étendue du réseau en 2003 reste à confirmer sur le véhicule.",
  },
} as const;
export type Circuit = keyof typeof CIRCUITS;
export const CIRCUIT_KEYS = Object.keys(CIRCUITS) as Circuit[];

/** Position de chaque organe électrique ; les pièces paires sont décrites à gauche. */
export const SPOT: Record<number, P3> = {
  1: [4.35, 3.3, 4.15],
  2: [4.35, 2.4, 4.15],
  3: [4.35, 4.35, 3.7],
  6: [-2.8, 2.02, 3.38],
  11: [-0.75, 1.57, 3.33],
  12: [-0.75, 2.1, 3.7],
  13: [-0.03, 1.57, 3.33],
  14: [2.75, 5.05, -9.25],
  15: [6, 3.75, 3.75],
  16: [6.5, 5.2, -7.7],
  17: [6, 4.05, 3.75],
  18: [6, 4.05, 4.2],
  19: [5.9, 4.3, -5.9],
  26: [4.05, 3.5, 0.6],
  27: [-0.06, 2.72, 1.75],
  28: [-3.1, 4.6, 1.2],
  29: [1.25, 4.4, -4.6],
  30: [-2.95, 4.36, 2.06],
  31: [-2.65, 3.1, 3.05],
  32: [-2.2, 3.7, 2.5],
  33: [1.35, 3.35, 3.35],
  34: [0.95, 4.35, 2.3],
  35: [0.3, 3.9, 1.5],
  36: [-1.2, 1.95, 2.85],
  37: [-1.58, 5.2, 1.55],
  38: [-2.1, 2.75, 2.75],
  39: [0.3, 3.9, 2.35],
  40: [-3.85, 3.9, -1.6],
  41: [5.7, 4.85, 1.7],
  42: [-1.58, 3.35, 2.1],
  43: [-0.4, 1.9, 4.45],
  44: [-0.9, 1.95, -19.8],
  45: [2.75, 3.3, 3.0],
  46: [5.5, 2.4, -0.7],
  47: [5.5, 2.5, -0.7],
  48: [2.75, 2.75, 1.4],
  49: [2.4, 5.0, -4.35],
  50: [0.4, 0.95, -13.8],
  51: [2.4, 5.6, -0.35],
  52: [4.6, 4.9, -7.8],
  53: [0, 1, -6.4],
  54: [-3.6, 6.05, -7],
  55: [4.95, 4.2, -16.2],
  56: [1.75, 0.95, -15],
  57: [3.4, 5.72, -10.65],
  58: [2.75, 5.1, -9.5],
  59: [4.3, 5.6, -10.2],
  60: [5.6, 2.9, 6],
  61: [7.05, 2.95, 5.35],
  62: [0.75, 6.12, -8.85],
  63: [6.6, 4.1, -29.6],
  64: [3.1, 1.95, 1.9],
  65: [5.2, -0.1, 6.5],
  66: [0, 3.9, -30.35],
  67: [5.6, 2.9, 5.25],
  68: [-2.3, 1.2, 5.6],
  69: [0, 11, -11],
  70: [3.4, 6.6, -8.45],
  71: [0, 6.72, -7.3],
  72: [1, 5.75, -1.95],
  73: [0, 6.2, -28],
  74: [-5.6, 1.6, 4.4],
  75: [7.45, 3, -9],
  76: [7.5, 4.4, -13.2],
  77: [2.75, 5.3, -10.1],
  78: [8.6, 7, -4.9],
  79: [0, 8.9, -26.4],
  80: [0, 5.35, -8.6],
  81: [0, 3.7, -8.2],
  82: [0, 4.5, -8.4],
  83: [-2.6, 4.1, -5.2],
  84: [-2.7, 1.13, 3.14],
  85: [2.4, 1.9, 5.45],
  86: [0.95, 3.5, -7.9],
  88: [-3.4, 2.62, -13.4],
};

/** Nœuds du faisceau. */
export const NODES = {
  batterie: [4.6, 4.75, 3],
  boitier: [5.6, 4.6, 3],
  baie: [5.3, 5, 1.2],
  mur: [4.9, 5.1, -2.2],
  dedans: [4.9, 4.8, -4.3],
  avantG: [4.9, 2.2, 5.35],
  avantC: [0.4, 3.45, 5.55],
  avantD: [-4.9, 2.2, 5.35],
  traversee: [2.9, 5.1, 1.1],
  moteurG: [0.4, 4.95, 1.9],
  moteurD: [-2.9, 4.95, 1.9],
  moteurB: [-1.1, 3, 3.75],
  auvent: [-1.2, 5.8, -2.35],
  murD: [-4.9, 5.1, -2.2],
  bordG: [5.4, 5.3, -6.4],
  bordC: [0.9, 5.5, -6.4],
  bordD: [-5, 5.3, -6.4],
  console: [0.4, 3.9, -7],
  tunnel: [0.5, 1, -7.2],
  levier: [0.6, 1, -13.4],
  piedG: [7, 3.2, -4.9],
  piedD: [-7, 3.2, -4.9],
  seuilG: [6.75, 0.2, -6],
  seuilD: [-6.75, 0.2, -6],
  milieuG: [6.75, 0.2, -14.35],
  milieuD: [-6.75, 0.2, -14.35],
  passageG: [6.4, 1.2, -20.6],
  passageD: [-6.4, 1.2, -20.6],
  coffreC: [0, 2.75, -20.4],
  arriereG: [6, 3.2, -28.6],
  arriereD: [-6, 3.2, -28.6],
  porteG: [7.6, 3.4, -5.6],
  porteD: [-7.6, 3.4, -5.6],
  porteAG: [7.55, 2.6, -15.2],
  porteAD: [-7.55, 2.6, -15.2],
  montant: [6.6, 8.5, -6],
  pavillon: [5.6, 10.6, -10],
  plafond: [0, 11.1, -10.6],
  custode: [6.5, 6, -23.6],
  hayonH: [3.6, 10.2, -24.4],
  hayonL: [5.6, 7, -27.9],
  hayonB: [1.2, 5.6, -29.2],
} satisfies Record<string, P3>;
export type Node = keyof typeof NODES;

type Region = "moteur" | "bord" | "habitacle";
/** Tronçons du faisceau et repère qui les présente : EL-20, EL-21 ou EL-22. */
export const EDGES: [Node, Node, Region][] = [
  ["batterie", "boitier", "moteur"], ["boitier", "baie", "moteur"], ["baie", "mur", "moteur"], ["mur", "dedans", "moteur"],
  ["boitier", "avantG", "moteur"], ["avantG", "avantC", "moteur"], ["avantC", "avantD", "moteur"],
  ["baie", "traversee", "moteur"], ["traversee", "moteurG", "moteur"], ["moteurG", "moteurD", "moteur"], ["moteurG", "moteurB", "moteur"],
  ["mur", "auvent", "moteur"], ["auvent", "murD", "moteur"],
  ["dedans", "bordG", "bord"], ["bordG", "bordC", "bord"], ["bordC", "bordD", "bord"], ["bordC", "console", "bord"], ["console", "tunnel", "bord"],
  ["tunnel", "levier", "habitacle"],
  ["bordG", "piedG", "habitacle"], ["bordD", "piedD", "habitacle"], ["piedG", "seuilG", "habitacle"], ["piedD", "seuilD", "habitacle"],
  ["seuilG", "milieuG", "habitacle"], ["seuilD", "milieuD", "habitacle"], ["milieuG", "passageG", "habitacle"], ["milieuD", "passageD", "habitacle"],
  ["passageG", "coffreC", "habitacle"], ["passageG", "arriereG", "habitacle"], ["passageD", "arriereD", "habitacle"], ["passageD", "coffreC", "habitacle"],
  ["piedG", "porteG", "habitacle"], ["piedD", "porteD", "habitacle"], ["milieuG", "porteAG", "habitacle"], ["milieuD", "porteAD", "habitacle"],
  ["bordG", "montant", "habitacle"], ["montant", "pavillon", "habitacle"], ["pavillon", "plafond", "habitacle"],
  ["passageG", "custode", "habitacle"], ["custode", "hayonH", "habitacle"], ["hayonH", "hayonL", "habitacle"], ["hayonL", "hayonB", "habitacle"],
];
export const HARNESS: Record<Region, number> = { moteur: 20, bord: 21, habitacle: 22 };

/** Nœud où se raccorde chaque organe. */
const PLUG: Record<number, Node> = {
  1: "batterie", 3: "batterie", 6: "moteurB", 11: "moteurB", 12: "moteurB", 14: "bordC", 15: "boitier", 16: "bordG", 18: "boitier", 19: "dedans",
  26: "baie", 27: "moteurG", 28: "moteurD", 29: "bordC", 30: "moteurD", 31: "moteurD", 32: "moteurD", 33: "moteurG", 34: "moteurG", 35: "moteurG", 36: "moteurB", 37: "moteurG",
  38: "moteurD", 39: "moteurG", 40: "moteurD", 41: "baie", 42: "moteurG", 43: "avantC", 44: "coffreC", 45: "traversee", 46: "mur", 48: "traversee", 49: "dedans", 50: "levier",
  51: "mur", 52: "bordG", 53: "tunnel", 54: "bordD", 55: "milieuG", 56: "levier", 57: "bordC", 58: "bordC", 59: "bordG", 60: "avantG", 61: "avantG", 62: "bordC", 63: "arriereG",
  64: "traversee", 65: "avantG", 66: "hayonB", 67: "avantG", 68: "avantC", 69: "plafond", 70: "bordG", 71: "bordC", 72: "auvent", 73: "hayonB", 74: "avantD", 75: "porteG",
  76: "porteG", 78: "porteG", 79: "hayonL", 80: "bordC", 81: "console", 82: "console", 83: "bordD", 84: "moteurB", 85: "avantC", 86: "console", 88: "console",
};
/** Exemplaires symétriques : côté droit, et portes arrière pour le verrouillage. */
const TWIN: Partial<Record<Node, Node>> = { avantG: "avantD", arriereG: "arriereD", porteG: "porteD", milieuG: "milieuD", mur: "murD" };
const PAIRED = [46, 55, 60, 61, 63, 65, 67, 75, 76, 78];

type Link = [Circuit, number, number];
/** Liaisons affichées, du départ vers l'arrivée du courant ou du signal. */
export const LINKS: Link[] = [
  ...[15, 11, 6].map((n): Link => ["alimentation", 1, n]),
  ...[16, 26, 45, 43, 41, 60, 68, 52].map((n): Link => ["alimentation", 15, n]),
  ...[19, 14, 70, 72, 73, 75, 79, 80, 81, 83, 69, 53].map((n): Link => ["alimentation", 16, n]),
  ...[11, 60, 63, 72, 79, 83, 26, 45, 19, 43, 73].map((n): Link => ["masse", n, 1]),
  ...([[14, 19], [19, 12], [59, 19], [62, 19], [72, 19], [49, 63], [49, 45], [50, 70], [82, 83], [75, 16], [64, 63], [58, 19], [59, 68]] as [number, number][]).map(([a, b]): Link => ["commande", a, b]),
  ...[27, 28, 29, 30, 31, 32, 33, 34, 35].map((n): Link => ["capteurs", n, 26]),
  ...([[46, 45], [44, 70], [36, 70], [51, 70], [85, 26]] as [number, number][]).map(([a, b]): Link => ["capteurs", a, b]),
  ...[37, 38, 39, 40, 41, 43, 84].map((n): Link => ["actionneurs", 26, n]),
  ...([[41, 42], [45, 48], [19, 76], [19, 61], [19, 72], [19, 73], [15, 65], [19, 66], [15, 67], [16, 78], [19, 69], [53, 54], [53, 55], [53, 56]] as [number, number][]).map(([a, b]): Link => ["actionneurs", a, b]),
  ...([[26, 19], [45, 26], [19, 70], [53, 70], [86, 26], [86, 45], [86, 19], [86, 53], [88, 86]] as [number, number][]).map(([a, b]): Link => ["communication", a, b]),
];

const distance = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Plus court chemin dans le faisceau. */
export function through(from: Node, to: Node): Node[] {
  const cost = new Map<Node, number>([[from, 0]]);
  const back = new Map<Node, Node>();
  const open = new Set<Node>([from]);
  while (open.size) {
    const here = [...open].reduce((a, b) => (cost.get(a)! <= cost.get(b)! ? a : b));
    open.delete(here);
    if (here === to) break;
    for (const [a, b] of EDGES) {
      const next = a === here ? b : b === here ? a : null;
      if (!next) continue;
      const c = cost.get(here)! + distance(NODES[here], NODES[next]);
      if (c < (cost.get(next) ?? Infinity)) {
        cost.set(next, c);
        back.set(next, here);
        open.add(next);
      }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(back.get(path[0])!);
  return path;
}

export interface Wire {
  circuit: Circuit;
  from: number;
  to: number;
  nodes: Node[];
  /** Points de passage, organes compris. */
  points: P3[];
}

const mirror = ([x, y, z]: P3): P3 => [-x, y, z];
/** Chaque circuit longe la gaine sur sa propre génératrice : les fils ne se confondent pas. */
export const laneOf = (circuit: Circuit): P3 => {
  const a = (CIRCUIT_KEYS.indexOf(circuit) / CIRCUIT_KEYS.length) * Math.PI * 2;
  return [0.17 * Math.cos(a), 0.17 * Math.sin(a), 0.1 * Math.cos(a + 0.8)];
};

function wire([circuit, from, to]: Link, flip: boolean): Wire {
  const end = (n: number): [P3, Node] => {
    const turned = flip && PAIRED.includes(n);
    return [turned ? mirror(SPOT[n]) : SPOT[n], turned ? (TWIN[PLUG[n]] ?? PLUG[n]) : PLUG[n]];
  };
  const [[a, na], [b, nb]] = [end(from), end(to)];
  const nodes = through(na, nb);
  const [dx, dy, dz] = laneOf(circuit);
  return { circuit, from, to, nodes, points: [a, ...nodes.map((n): P3 => [NODES[n][0] + dx, NODES[n][1] + dy, NODES[n][2] + dz]), b] };
}
export const WIRES: Wire[] = LINKS.flatMap((link) =>
  PAIRED.includes(link[1]) || PAIRED.includes(link[2]) ? [wire(link, false), wire(link, true)] : [wire(link, false)],
);

/** Organes électriques reliés par chaque circuit, sous leur numéro EL. */
export const CIRCUIT_PARTS = Object.fromEntries(
  CIRCUIT_KEYS.map((c) => [c, [...new Set(LINKS.filter(([k]) => k === c).flatMap(([, a, b]) => [a, b]))].sort((a, b) => a - b)]),
) as Record<Circuit, number[]>;
CIRCUIT_PARTS.alimentation.push(2, 3, 4, 7, 8, 9, 10, 13, 17, 18, 20, 21, 22);
CIRCUIT_PARTS.masse.push(3, 5, 23);
CIRCUIT_PARTS.capteurs.push(47);
CIRCUIT_PARTS.communication.push(25, 87);

/* ---------- Scénarios ---------- */

const ramp = (t: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Démarrage : clé, antidémarrage, démarreur, moteur, recharge. Durées relatives et illustratives. */
export const START_STEPS = [
  { until: 0.12, name: "Clé sur contact", text: "les voyants s'allument" },
  { until: 0.3, name: "Antidémarrage", text: "la bague lit la clé, l'unité centrale autorise le calculateur" },
  { until: 0.38, name: "Lanceur", text: "le solénoïde avance le pignon vers la couronne" },
  { until: 0.56, name: "Démarreur", text: "la batterie entraîne le moteur à faible vitesse" },
  { until: 0.66, name: "Mise en route", text: "l'injection commence, le pignon recule" },
  { until: 1, name: "Recharge", text: "l'alternateur alimente le véhicule et recharge la batterie" },
] as const;
export const startStep = (v: number) => START_STEPS.findIndex((s) => v <= s.until + 1e-9);

/** Tours de vilebrequin du scénario : un nombre pair, pour boucler sans saut. */
export const START_TURNS = 14;
export function startAt(v: number) {
  const slow = 1.5 * Math.max(0, Math.min(1, (v - 0.38) / 0.2)) ** 1.3;
  const fast = v < 0.56 ? 0 : ((v - 0.56) / 0.44) ** 1.5;
  return {
    /** Position de la clé : 1 pour le contact, 2 pour le démarreur. */
    key: ramp(v, 0.02, 0.08) + ramp(v, 0.3, 0.33) - ramp(v, 0.6, 0.63),
    contact: v > 0.06,
    reading: v > 0.12 && v < 0.3,
    allowed: v >= 0.26,
    engaged: ramp(v, 0.32, 0.38) - ramp(v, 0.6, 0.64),
    cranking: v > 0.38 && v < 0.6,
    running: v > 0.58,
    charging: ramp(v, 0.66, 0.74),
    /** Réserve relative de la batterie, sans unité. */
    charge: 1 - 0.3 * ramp(v, 0.36, 0.6) + 0.3 * ramp(v, 0.68, 1),
    speed: v < 0.38 ? 0 : v < 0.58 ? 0.2 : 0.2 + 0.8 * ramp(v, 0.58, 0.72),
    crank: (slow + (START_TURNS - 1.5) * fast) * Math.PI * 2,
  };
}

export type Lamp = "position" | "croisement" | "route" | "gauche" | "droite" | "stop" | "recul" | "brouillard" | "plaque" | "plafonnier";
export const LIGHT_STEPS: { name: string; lamps: Lamp[]; blink?: boolean }[] = [
  { name: "Feux de position", lamps: ["position", "plaque"] },
  { name: "Feux de croisement", lamps: ["position", "plaque", "croisement"] },
  { name: "Feux de route", lamps: ["position", "plaque", "croisement", "route"] },
  { name: "Antibrouillard", lamps: ["position", "plaque", "croisement", "brouillard"] },
  { name: "Clignotant gauche", lamps: ["gauche"], blink: true },
  { name: "Clignotant droit", lamps: ["droite"], blink: true },
  { name: "Feux de détresse", lamps: ["gauche", "droite"], blink: true },
  { name: "Feux stop", lamps: ["stop"] },
  { name: "Marche arrière", lamps: ["recul"] },
  { name: "Plafonnier", lamps: ["plafonnier"] },
];
export const lightStep = (v: number) => LIGHT_STEPS[Math.min(LIGHT_STEPS.length - 1, Math.floor(v * LIGHT_STEPS.length))];

export const LOCK_STEPS = ["Appui sur la télécommande", "L'unité centrale reconnaît la clé", "Les moteurs verrouillent", "Portes verrouillées", "Déverrouillage"] as const;
export function lockAt(v: number) {
  const locked = ramp(v, 0.3, 0.42) - ramp(v, 0.8, 0.9);
  const step = v < 0.12 ? 0 : v < 0.28 ? 1 : v < 0.44 ? 2 : v < 0.76 ? 3 : 4;
  return { step, locked, key: v < 0.12 || (v > 0.72 && v < 0.8), blink: (v > 0.44 && v < 0.5) || (v > 0.9 && v < 0.93) || (v > 0.95 && v < 0.98) };
}

export const TELLTALES = ["huile", "charge", "injection", "préchauffage", "frein", "ABS", "airbag", "température"] as const;
export type Telltale = (typeof TELLTALES)[number];
export const TELLTALE_STEPS: { name: string; on: readonly Telltale[]; text: string }[] = [
  { name: "Contact mis", on: TELLTALES, text: "tous les voyants s'allument : c'est leur essai" },
  { name: "Attente", on: ["huile", "charge", "préchauffage", "frein"], text: "les calculateurs ont fini leur contrôle, le moteur est encore arrêté" },
  { name: "Moteur tournant", on: ["frein"], text: "seul le frein à main reste signalé" },
  { name: "Frein desserré", on: [], text: "tout est éteint" },
  { name: "Alerte fictive", on: ["huile"], text: "rouge, moteur tournant : on s'arrête et on coupe le moteur" },
];
export const telltaleStep = (v: number) => TELLTALE_STEPS[Math.min(TELLTALE_STEPS.length - 1, Math.floor(v * TELLTALE_STEPS.length))];

/* ---------- Diagnostic fictif ---------- */

export interface Unit {
  key: string;
  name: string;
  part: number;
  state: string;
  faults: { code: string; text: string; hint: string; part: number }[];
  values: { name: string; at: (t: number) => string }[];
}
const wave = (t: number, a: number, b: number, w: number) => Math.round(a + ((b - a) * (1 + Math.sin(t * w))) / 2);
/** Calculateurs de la valise virtuelle. Codes et valeurs inventés, exprimés sur une échelle de 0 à 100. */
export const UNITS: Unit[] = [
  {
    key: "moteur", name: "Calculateur moteur", part: 26, state: "Répond, contact mis",
    faults: [{ code: "FICTIF-M01", text: "Signal de phase absent", hint: "Contrôler d'abord le connecteur, puis le faisceau, enfin le capteur.", part: 28 }],
    values: [{ name: "Régime (échelle)", at: (t) => `${wave(t, 20, 24, 1.3)}` }, { name: "Température (échelle)", at: () => "48" }, { name: "Pédale (échelle)", at: (t) => `${wave(t, 0, 35, 0.6)}` }],
  },
  {
    key: "abs", name: "Calculateur ABS", part: 45, state: "Répond, système au repos",
    faults: [{ code: "FICTIF-A03", text: "Signal de roue avant gauche intermittent", hint: "Observer la boucle du faisceau et le connecteur près de la roue.", part: 46 }],
    values: [{ name: "Vitesse de roue (échelle)", at: (t) => `${wave(t, 28, 31, 2)}` }, { name: "Contact de pédale", at: (t) => (Math.sin(t) > 0.6 ? "appuyé" : "relâché") }],
  },
  {
    key: "uch", name: "Unité centrale habitacle", part: 19, state: "Répond, clé reconnue",
    faults: [],
    values: [{ name: "Portes", at: () => "fermées" }, { name: "Antidémarrage", at: () => "autorisé" }],
  },
  {
    key: "airbag", name: "Calculateur d'airbags", part: 53, state: "Lecture seule dans cet exercice",
    faults: [],
    values: [{ name: "Voyant", at: () => "éteint" }],
  },
];

/** Liaisons parcourues pendant un scénario ; renvoie la liste des paires actives. */
export function activeLinks(anim: string | null, v: number): [number, number][] | "communication" | null {
  if (anim === "demarrage") {
    const s = startAt(v);
    if (s.charging > 0) return [[1, 6]];
    if (s.cranking) return [[1, 11], [26, 37], [27, 26], [28, 26]];
    if (s.engaged > 0.02) return [[14, 19], [19, 12]];
    if (s.reading) return [[58, 19], [26, 19]];
    return [[16, 14], [16, 70], [16, 19]];
  }
  if (anim === "eclairage") {
    const { lamps } = lightStep(v);
    const has = (l: Lamp) => lamps.includes(l);
    return [
      ...(has("position") ? ([[59, 19], [15, 60], [19, 66]] as [number, number][]) : []),
      ...(has("brouillard") ? ([[15, 65]] as [number, number][]) : []),
      ...(has("gauche") || has("droite") ? ([[has("gauche") && has("droite") ? 62 : 59, 19], [19, 61]] as [number, number][]) : []),
      ...(has("stop") ? ([[49, 63]] as [number, number][]) : []),
      ...(has("recul") ? ([[64, 63]] as [number, number][]) : []),
      ...(has("plafonnier") ? ([[19, 69]] as [number, number][]) : []),
    ];
  }
  if (anim === "essuyage") return [[72, 19], [19, 72], [19, 73]];
  if (anim === "verrouillage") return lockAt(v).step === 3 ? [] : [[19, 76]];
  if (anim === "voyants") return [[16, 70], [50, 70], [36, 70], [19, 70], [53, 70]];
  if (anim === "diagnostic") return "communication";
  return null;
}
