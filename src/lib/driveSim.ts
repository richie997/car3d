import { type Gear, ratioOf } from "./driveline.ts";
import { LIMITS } from "./kinematics.ts";
import { REAR_LIMITS, REAR_Z } from "./rear.ts";

/**
 * Simulations de conduite pédagogiques.
 * Toutes les grandeurs (régime, vitesse, pente, distances) sont illustratives :
 * elles ne reproduisent ni une Clio réelle, ni une mesure constructeur.
 */

export type ScenarioId =
  | "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H"
  | "09" | "10" | "11" | "12" | "13" | "14" | "15" | "16" | "17" | "18" | "19"
  | "20" | "21" | "22" | "23" | "24" | "25" | "26" | "27" | "28";
export type DriveMode = "demo" | "interactif";
export type SimView = "route" | "conducteur" | "mecanique" | "coupe" | "eclate";
export type Surface = "asphalte" | "ville" | "montagne" | "irregulier" | "piste" | "parking" | "mouille" | "atelier";
export type LampName = "position" | "croisement" | "route" | "gauche" | "droite" | "stop" | "recul" | "brouillard";
export type DiagFault = "aucun" | "batterie" | "temperature" | "abs" | "injection";

export interface ScenarioInfo {
  id: ScenarioId;
  title: string;
  road: string;
  duration: number;
  hint: string;
  place: "route" | "atelier";
  section?: "moteurLong" | "differentiel" | "boite" | "embrayage" | "turbo" | "injecteur";
}

export const SCENARIOS: ScenarioInfo[] = [
  { id: "A", title: "01 — Démarrage complet", road: "Aire de départ", duration: 42, hint: "Le conducteur s'installe, met le contact et laisse le moteur arriver au ralenti. Point mort, roues immobiles.", place: "route" },
  { id: "B", title: "02 — Première et rapports", road: "Route droite", duration: 54, hint: "Départ en première, puis passages jusqu'à la cinquième. Les roues avant sont motrices.", place: "route" },
  { id: "C", title: "03 — Circulation urbaine", road: "Ville et feux", duration: 58, hint: "Arrêts, reprises et frein de stationnement. Le freinage hydraulique et le frein à main restent distincts.", place: "route" },
  { id: "D", title: "04 — Montée et descente", road: "Route de montagne", duration: 56, hint: "La pente et la charge changent le régime, le rapport et l'effort. Comparaison avec le terrain plat.", place: "route" },
  { id: "E", title: "05 — Route irrégulière", road: "Bosses et gravier", duration: 40, hint: "Les quatre roues suivent le relief. Une bosse d'un seul côté fait travailler la barre et la traverse.", place: "route" },
  { id: "F", title: "06 — Direction et trajectoire", road: "Virages et slalom", duration: 48, hint: "Le volant braque les roues avant. La roue intérieure braque davantage. Pas d'ESP représenté.", place: "route" },
  { id: "G", title: "07 — Freinage et ABS", road: "Piste fermée", duration: 36, hint: "Freinage progressif, puis régulation ABS pédagogique. Ce n'est pas un calcul de distance réelle.", place: "route" },
  { id: "H", title: "08 — Marche arrière", road: "Place de stationnement", duration: 40, hint: "Arrêt, marche arrière, braquage, puis frein à main.", place: "route" },
  { id: "09", title: "09 — Démarrage à froid", road: "Atelier", duration: 40, hint: "Comparaison moteur froid et moteur chaud : bougies, calculateur, démarreur, injection et montée en température.", place: "atelier" },
  { id: "10", title: "10 — Cycle diesel", road: "Atelier", duration: 24, hint: "Les quatre cylindres en coupe : admission, compression, combustion-détente, échappement, sur 720°.", place: "atelier", section: "moteurLong" },
  { id: "11", title: "11 — Distribution", road: "Atelier", duration: 22, hint: "Courroie, poulies, galets, vilebrequin et arbre à cames. Les soupapes s'ouvrent au bon moment.", place: "atelier", section: "moteurLong" },
  { id: "12", title: "12 — Circuit de gazole", road: "Atelier", duration: 24, hint: "Du réservoir au filtre, à la pompe, à la rampe et aux injecteurs, avec le retour selon le montage.", place: "atelier", section: "injecteur" },
  { id: "13", title: "13 — Turbo", road: "Atelier", duration: 24, hint: "Les gaz entraînent la turbine, l'arbre et le compresseur. La suralimentation suit la charge.", place: "atelier", section: "turbo" },
  { id: "14", title: "14 — Lubrification", road: "Atelier", duration: 24, hint: "Huile aspirée, filtrée, envoyée aux paliers et au turbo, puis retour par gravité.", place: "atelier" },
  { id: "15", title: "15 — Refroidissement", road: "Atelier", duration: 28, hint: "Pompe, thermostat, radiateur, ventilateur et vase. Froid, température normale, puis forte charge.", place: "atelier" },
  { id: "16", title: "16 — Échappement et EGR", road: "Atelier", duration: 24, hint: "Des soupapes au collecteur, au turbo, au catalyseur et au silencieux. EGR selon le régime.", place: "atelier", section: "turbo" },
  { id: "17", title: "17 — Recharge batterie", road: "Atelier", duration: 26, hint: "Alternateur, régulateur, redresseur et consommateurs. Moteur arrêté, puis moteur en marche.", place: "atelier" },
  { id: "18", title: "18 — Accélération et dépassement", road: "Piste", duration: 36, hint: "Depuis une vitesse stabilisée : accélération, rétrogradage si besoin, régime, injection et couple aux roues.", place: "route" },
  { id: "19", title: "19 — Frein moteur", road: "Route droite", duration: 32, hint: "Accélérateur relâché, puis rapport inférieur à une vitesse compatible. L'effort revient des roues vers le moteur.", place: "route" },
  { id: "20", title: "20 — Démarrage en côte", road: "Rampe", duration: 34, hint: "Frein à main, embrayage, accélérateur et levier. Point de patinage illustratif, sans valeur universelle.", place: "route" },
  { id: "21", title: "21 — Route mouillée", road: "Piste humide", duration: 34, hint: "Adhérence réduite. Ni antipatinage ni ESP ne sont représentés : l'équipement n'est pas confirmé.", place: "route" },
  { id: "22", title: "22 — Différentiel en virage", road: "Piste", duration: 30, hint: "Coupe du différentiel : ligne droite puis virage. Vitesses des deux roues avant et satellites.", place: "route", section: "differentiel" },
  { id: "23", title: "23 — Dos-d'âne", road: "Ralentisseur", duration: 28, hint: "Les roues avant puis arrière franchissent l'obstacle. Débattements, tangage, retour à l'équilibre.", place: "route" },
  { id: "24", title: "24 — Charge du véhicule", road: "Route droite", duration: 36, hint: "Conducteur seul, puis passagers et bagages dans une charge pédagogique. Ressorts, hauteur, accélération, freinage.", place: "route" },
  { id: "25", title: "25 — Éclairage", road: "Atelier", duration: 32, hint: "Position, croisement, route, clignotants, détresse, stop, recul et antibrouillard si présents.", place: "atelier" },
  { id: "26", title: "26 — Essuie-glaces", road: "Atelier", duration: 28, hint: "Pluie, réservoir, pompe, gicleurs, moteur, tringlerie, balais avant et arrière. Intermittent puis continu.", place: "atelier" },
  { id: "27", title: "27 — Chauffage et ventilation", road: "Atelier", duration: 28, hint: "Air froid et chaud, pulseur, volets, radiateur de chauffage, désembuage et recyclage. Clim selon équipement.", place: "atelier" },
  { id: "28", title: "28 — Diagnostic OBD", road: "Atelier", duration: 32, hint: "Anomalies fictives, voyants et codes illustratifs. Un code désigne un système, pas automatiquement la pièce à remplacer.", place: "atelier" },
];

export const scenarioOf = (id: ScenarioId) => SCENARIOS.find((s) => s.id === id)!;

/** Régime de ralenti illustratif, en tr/min. */
export const IDLE_RPM = 820;
/** Régime haut illustratif, sans valeur constructeur. */
export const HIGH_RPM = 4100;
/** Correspondance illustrative entre vitesse de scène et km/h affichés. */
export const KMH = 26;

export interface DriveInput {
  throttle: number;
  clutch: number;
  brake: number;
  park: number;
  steer: number;
  gear: Gear;
  key: 0 | 1 | 2;
  belt: boolean;
  seated: boolean;
}

export interface DriveSim {
  scenario: ScenarioId;
  mode: DriveMode;
  time: number;
  duration: number;
  playing: boolean;
  rate: number;
  input: DriveInput;
  throttle: number;
  clutch: number;
  brake: number;
  park: number;
  steer: number;
  gear: Gear;
  wanted: Gear;
  rpm: number;
  speed: number;
  along: number;
  lateral: number;
  yaw: number;
  slope: number;
  load: number;
  temp: number;
  glow: number;
  contact: boolean;
  starter: boolean;
  running: boolean;
  charging: boolean;
  abs: boolean;
  absOn: boolean;
  seated: boolean;
  belt: boolean;
  key: 0 | 1 | 2;
  phase: string;
  step: number;
  wheel: { fl: number; fr: number; rl: number; rr: number };
  travel: { fl: number; fr: number; rl: number; rr: number };
  light: "rouge" | "orange" | "vert";
  path: { along: number; lateral: number; yaw: number }[];
  crank: number;
  degrees: number;
  inject: number;
  turbo: number;
  fan: number;
  wipe: number;
  wash: number;
  rain: number;
  hvac: number;
  heatMix: number;
  recycle: number;
  defrost: number;
  lamps: Record<LampName, number>;
  grip: number;
  slip: number;
  payload: number;
  pitch: number;
  cold: boolean;
  fault: DiagFault;
  wheelSpin: { fl: number; fr: number; rl: number; rr: number };
  assist: boolean;
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
const ramp = (t: number, a: number, b: number) => smooth((t - a) / Math.max(1e-6, b - a));

const blankInput = (): DriveInput => ({
  throttle: 0, clutch: 0, brake: 0, park: 0, steer: 0, gear: 0, key: 0, belt: false, seated: false,
});

export function createSim(scenario: ScenarioId = "A"): DriveSim {
  return {
    scenario,
    mode: "demo",
    time: 0,
    duration: scenarioOf(scenario).duration,
    playing: false,
    rate: 1,
    input: blankInput(),
    throttle: 0,
    clutch: 0,
    brake: 0,
    park: 0,
    steer: 0,
    gear: 0,
    wanted: 0,
    rpm: 0,
    speed: 0,
    along: 0,
    lateral: 0,
    yaw: 0,
    slope: 0,
    load: 0,
    temp: 0.18,
    glow: 0,
    contact: false,
    starter: false,
    running: false,
    charging: false,
    abs: scenario === "G",
    absOn: false,
    seated: false,
    belt: false,
    key: 0,
    phase: "À l'arrêt",
    step: 0,
    wheel: { fl: 0, fr: 0, rl: 0, rr: 0 },
    travel: { fl: 0, fr: 0, rl: 0, rr: 0 },
    light: "rouge",
    path: [],
    crank: 0,
    degrees: 0,
    inject: 0,
    turbo: 0,
    fan: 0,
    wipe: 0,
    wash: 0,
    rain: 0,
    hvac: 0,
    heatMix: 0,
    recycle: 0,
    defrost: 0,
    lamps: { position: 0, croisement: 0, route: 0, gauche: 0, droite: 0, stop: 0, recul: 0, brouillard: 0 },
    grip: scenario === "21" ? 0.42 : 1,
    slip: 0,
    payload: scenario === "24" ? 0 : 0,
    pitch: 0,
    cold: scenario === "09" || scenario === "A",
    fault: "aucun",
    wheelSpin: { fl: 0, fr: 0, rl: 0, rr: 0 },
    assist: assistOn,
  };
}

/** Embrayage assisté : le passage de rapport débraye, puis l'embrayage revient tout seul. */
export let assistOn = true;

export const sim = createSim();

export function resetSim(scenario = sim.scenario, mode = sim.mode) {
  const next = createSim(scenario);
  next.mode = mode;
  next.playing = sim.playing;
  next.rate = sim.rate;
  next.assist = sim.assist;
  Object.assign(sim, next);
  applyInput(blankInput());
}

const applyInput = (input: DriveInput) => {
  sim.input = { ...input };
  sim.throttle = input.throttle;
  sim.clutch = input.clutch;
  sim.brake = input.brake;
  sim.park = input.park;
  sim.steer = input.steer;
  sim.wanted = input.gear;
  sim.key = input.key;
  sim.belt = input.belt;
  sim.seated = input.seated;
};

/** Relief de la route sous un point, dans le repère de la piste. Hauteurs illustratives. */
export function roadHeight(scenario: ScenarioId, along: number, lateral: number) {
  if (scenario === "D") {
    const climb = along < 90 ? along * 0.045 : along < 150 ? 4.05 - (along - 90) * 0.05 : 1.05;
    return climb + 0.18 * Math.sin(along * 0.08) * Math.sin(lateral * 0.2);
  }
  if (scenario === "E") {
    const bump = (at: number, width: number, height: number, side = 0) => {
      const d = along - at;
      if (Math.abs(d) > width) return 0;
      const across = side === 0 ? 1 : clamp(1 - Math.abs(lateral - side) / 5.2);
      return height * Math.cos((d / width) * Math.PI * 0.5) ** 2 * across;
    };
    return (
      bump(18, 3.2, 0.42) +
      bump(32, 2.4, -0.28) +
      bump(46, 2.8, 0.55, 3.4) +
      bump(62, 3.6, 0.34) +
      0.04 * Math.sin(along * 1.7) * Math.cos(lateral * 0.9)
    );
  }
  if (scenario === "C") return 0.02 * Math.sin(along * 0.15);
  if (scenario === "20") return along < 8 ? 0 : Math.min(2.4, (along - 8) * 0.06);
  if (scenario === "23") {
    const d = along - 22;
    return Math.abs(d) < 3.4 ? 0.48 * Math.cos((d / 3.4) * Math.PI * 0.5) ** 2 : 0;
  }
  if (scenario === "24") return 0;
  return 0;
}

export function roadSlope(scenario: ScenarioId, along: number) {
  return (roadHeight(scenario, along + 1.2, 0) - roadHeight(scenario, along - 1.2, 0)) / 2.4;
}

export function surfaceOf(scenario: ScenarioId): Surface {
  if (scenarioOf(scenario).place === "atelier") return "atelier";
  if (scenario === "C") return "ville";
  if (scenario === "D" || scenario === "20") return "montagne";
  if (scenario === "E" || scenario === "23") return "irregulier";
  if (scenario === "G" || scenario === "18" || scenario === "22") return "piste";
  if (scenario === "21") return "mouille";
  if (scenario === "A" || scenario === "H") return "parking";
  return "asphalte";
}

export const STATIONARY: ScenarioId[] = ["A", "09", "10", "11", "12", "13", "14", "15", "16", "17", "25", "26", "27", "28"];

const WHEEL_AT = {
  fl: [7, 0] as const,
  fr: [-7, 0] as const,
  rl: [7, REAR_Z] as const,
  rr: [-7, REAR_Z] as const,
};

function sampleWheels() {
  for (const key of ["fl", "fr", "rl", "rr"] as const) {
    const [x, z] = WHEEL_AT[key];
    const h = roadHeight(sim.scenario, sim.along + z, sim.lateral + x);
    sim.wheel[key] = h;
    const limit = key.startsWith("f") ? LIMITS : REAR_LIMITS;
    const sag = sim.payload * (key.startsWith("f") ? 0.22 : 0.28);
    sim.travel[key] = clamp(h * 1.15 + sag, -limit.droop, limit.bump);
  }
  sim.pitch = (sim.travel.fl + sim.travel.fr - sim.travel.rl - sim.travel.rr) * 0.08;
}

/** Entrées du conducteur en démonstration, selon le temps du scénario. */
export function demoInput(scenario: ScenarioId, time: number): { input: DriveInput; phase: string; step: number; light: DriveSim["light"] } {
  const t = time;
  const input = blankInput();
  let phase = "À l'arrêt";
  let step = 0;
  let light: DriveSim["light"] = "vert";

  if (scenario === "A") {
    input.seated = t > 2;
    input.belt = t > 5;
    input.key = t > 8 ? (t > 16 && t < 24 ? 2 : 1) : 0;
    input.gear = 0;
    const steps = [
      [0, "Le conducteur s'approche"],
      [2, "Il s'assoit"],
      [5, "Ceinture attachée"],
      [8, "Clé insérée, contact"],
      [11, "Calculateurs et voyants"],
      [14, "Préchauffage diesel"],
      [16, "Démarreur et couronne"],
      [19, "Vilebrequin, bielles, pistons"],
      [21, "Distribution et soupapes"],
      [23, "Gazole, pompe, rampe, injecteurs"],
      [25, "Air, compression, combustion, échappement"],
      [28, "Huile et liquide de refroidissement"],
      [32, "Ralenti, alternateur en charge"],
    ] as const;
    for (let i = 0; i < steps.length; i++) if (t >= steps[i][0]) { phase = steps[i][1]; step = i; }
    return { input, phase, step, light };
  }

  input.seated = true;
  input.belt = true;
  input.key = t > 1.2 ? (t > 2.4 && t < 6.2 ? 2 : 1) : 0;

  if (scenario === "B") {
    if (t < 8) { phase = "Démarrage au point mort"; step = 0; }
    else if (t < 11) { input.clutch = 1; input.gear = 1; phase = "Débrayage, première"; step = 1; }
    else if (t < 18) { input.gear = 1; input.throttle = ramp(t, 11, 13) * 0.72; input.clutch = 1 - ramp(t, 11, 13.2); phase = "Démarrage en première"; step = 2; }
    else if (t < 21) { input.clutch = 1; input.gear = 2; input.throttle = 0.15; phase = "Passage en deuxième"; step = 3; }
    else if (t < 28) { input.gear = 2; input.throttle = 0.7; phase = "Deuxième"; step = 4; }
    else if (t < 31) { input.clutch = 1; input.gear = 3; input.throttle = 0.15; phase = "Passage en troisième"; step = 5; }
    else if (t < 37) { input.gear = 3; input.throttle = 0.68; phase = "Troisième"; step = 6; }
    else if (t < 40) { input.clutch = 1; input.gear = 4; input.throttle = 0.15; phase = "Passage en quatrième"; step = 7; }
    else if (t < 46) { input.gear = 4; input.throttle = 0.62; phase = "Quatrième"; step = 8; }
    else if (t < 49) { input.clutch = 1; input.gear = 5; input.throttle = 0.12; phase = "Passage en cinquième"; step = 9; }
    else if (t < 52) { input.gear = 5; input.throttle = 0.45; phase = "Cinquième"; step = 10; }
    else { input.clutch = 1; input.gear = 0; input.brake = 0.35; phase = "Retour au point mort"; step = 11; }
    return { input, phase, step, light };
  }

  if (scenario === "C") {
    light = t < 22 ? "vert" : t < 26 ? "orange" : t < 38 ? "rouge" : "vert";
    if (t < 8) { phase = "Démarrage"; step = 0; }
    else if (t < 11) { input.clutch = 1; input.gear = 1; phase = "Première"; step = 1; }
    else if (t < 18) { input.gear = 1; input.throttle = 0.55; input.clutch = 1 - ramp(t, 11, 13); phase = "Circulation"; step = 2; }
    else if (t < 21) { input.gear = 2; input.clutch = ramp(t, 18, 19) * (1 - ramp(t, 20, 21)); input.throttle = 0.4; phase = "Deuxième"; step = 3; }
    else if (t < 26) { input.gear = 2; input.throttle = 0; phase = "Relâchement, ralentissement"; step = 4; }
    else if (t < 32) { input.gear = 2; input.brake = ramp(t, 26, 28) * (1 - ramp(t, 31, 32.4)); input.clutch = ramp(t, 29.5, 31); phase = "Freinage hydraulique"; step = 5; }
    else if (t < 38) { input.gear = 0; input.clutch = 1; input.brake = 0.55; phase = "Arrêt au feu, ralenti"; step = 6; }
    else if (t < 42) { input.clutch = 1; input.gear = 1; input.brake = 1 - ramp(t, 38, 39); phase = "Reprise"; step = 7; }
    else if (t < 50) { input.gear = 1; input.throttle = 0.5; input.clutch = 1 - ramp(t, 42, 44); phase = "Redémarrage"; step = 8; }
    else { input.gear = 0; input.clutch = 1; input.brake = 0.4; input.park = ramp(t, 52, 54); phase = "Frein de stationnement"; step = 9; }
    return { input, phase, step, light };
  }

  if (scenario === "D") {
    if (t < 8) { phase = "Démarrage"; step = 0; }
    else if (t < 12) { input.clutch = 1; input.gear = 1; phase = "Première"; step = 1; }
    else if (t < 18) { input.gear = 1; input.throttle = 0.7; input.clutch = 1 - ramp(t, 12, 14); phase = "Approche de la côte"; step = 2; }
    else if (t < 22) { input.clutch = 1; input.gear = 2; input.throttle = 0.2; phase = "Deuxième pour la montée"; step = 3; }
    else if (t < 34) { input.gear = 2; input.throttle = 0.88; phase = "Montée : charge, injection, turbo"; step = 4; }
    else if (t < 38) { input.gear = 2; input.throttle = 0.1; phase = "Sommet"; step = 5; }
    else if (t < 48) { input.gear = 2; input.throttle = 0; input.brake = 0.28 + 0.12 * Math.sin(t); phase = "Descente : frein moteur et freinage contrôlé"; step = 6; }
    else { input.clutch = 1; input.gear = 0; input.brake = 0.5; phase = "Retour au plat"; step = 7; }
    return { input, phase, step, light };
  }

  if (scenario === "E") {
    if (t < 8) { phase = "Démarrage"; step = 0; }
    else if (t < 11) { input.clutch = 1; input.gear = 1; phase = "Première"; step = 1; }
    else { input.gear = t < 28 ? 1 : 2; input.throttle = 0.28; input.clutch = t < 13 ? 1 - ramp(t, 11, 13) : t > 26 && t < 28 ? 1 : 0; phase = t < 24 ? "Bosses et creux" : "Bosse d'un seul côté"; step = t < 24 ? 2 : 3; }
    return { input, phase, step, light };
  }

  if (scenario === "F") {
    if (t < 8) { phase = "Démarrage"; step = 0; }
    else if (t < 12) { input.clutch = 1; input.gear = 2; phase = "Deuxième"; step = 1; }
    else {
      input.gear = 2;
      input.throttle = 0.38;
      input.clutch = t < 14 ? 1 - ramp(t, 12, 14) : 0;
      if (t < 20) { input.steer = 0.55; phase = "Virage à gauche"; step = 2; }
      else if (t < 26) { input.steer = -0.55; phase = "Virage à droite"; step = 3; }
      else if (t < 36) { input.steer = 0.72; phase = "Rond-point"; step = 4; }
      else { input.steer = Math.sin((t - 36) * 1.4) * 0.62; phase = "Slalom"; step = 5; }
    }
    return { input, phase, step, light };
  }

  if (scenario === "G") {
    if (t < 8) { phase = "Mise en vitesse sur piste"; step = 0; }
    else if (t < 12) { input.clutch = 1; input.gear = 2; phase = "Deuxième"; step = 1; }
    else if (t < 18) { input.gear = 2; input.throttle = 0.6; input.clutch = 1 - ramp(t, 12, 14); phase = "Accélération"; step = 2; }
    else if (t < 25) { input.gear = 2; input.brake = ramp(t, 18, 20) * 0.45; input.throttle = 0; phase = "Freinage progressif"; step = 3; }
    else if (t < 28) { input.gear = 2; input.throttle = 0.5; phase = "Relance"; step = 4; }
    else { input.gear = 2; input.brake = 0.95; input.clutch = ramp(t, 32, 34); phase = "Freinage ABS pédagogique"; step = 5; }
    return { input, phase, step, light };
  }

  if (scenario === "09") {
    input.seated = true;
    input.belt = true;
    const cold = t < 20;
    input.key = t > 1 ? (cold ? (t > 8 && t < 12 ? 2 : 1) : t > 22 && t < 25 ? 2 : t > 20 ? 1 : 0) : 0;
    if (t < 4) { phase = "Moteur froid : contact"; step = 0; }
    else if (t < 8) { phase = "Préchauffage long, voyant allumé"; step = 1; }
    else if (t < 12) { phase = "Démarreur, injection enrichie"; step = 2; }
    else if (t < 20) { phase = "Montée progressive en température"; step = 3; }
    else if (t < 22) { phase = "Moteur déjà chaud : contact"; step = 4; }
    else if (t < 25) { phase = "Préchauffage court ou inutile"; step = 5; }
    else { phase = "Ralenti chaud, température stable"; step = 6; }
    return { input, phase, step, light };
  }

  if (scenario === "10" || scenario === "11" || scenario === "12" || scenario === "13" || scenario === "14" || scenario === "15" || scenario === "16" || scenario === "17") {
    input.seated = true;
    input.belt = true;
    input.key = 1;
    input.throttle = scenario === "13" || scenario === "15" || scenario === "16" ? (t > 12 ? 0.75 : 0.2) : 0.15;
    const labels: Record<string, [string, string, string]> = {
      "10": ["Admission et compression", "Combustion-détente", "Échappement, cycle de 720°"],
      "11": ["Vilebrequin et courroie", "Arbre à cames à demi-vitesse", "Soupapes ouvertes au bon moment"],
      "12": ["Réservoir et filtre", "Pompe haute pression et rampe", "Injecteurs et retour de gazole"],
      "13": ["Gaz sur la turbine", "Compresseur et air d'admission", "Suralimentation selon la charge"],
      "14": ["Carter, crépine, pompe", "Filtre et galeries", "Paliers, turbo, retour par gravité"],
      "15": ["Moteur froid, thermostat fermé", "Température normale", "Forte charge, ventilateur"],
      "16": ["Collecteur et turbo", "Catalyseur et ligne", "EGR selon le régime"],
      "17": ["Moteur arrêté, batterie seule", "Alternateur entraîné", "Régulateur, redresseur, consommateurs"],
    };
    const row = labels[scenario];
    if (t < 8) { phase = row[0]; step = 0; }
    else if (t < 16) { phase = row[1]; step = 1; }
    else { phase = row[2]; step = 2; }
    return { input, phase, step, light };
  }

  if (scenario === "18") {
    input.seated = true; input.belt = true; input.key = t > 1 ? 1 : 0;
    if (t < 6) { input.gear = 4; input.throttle = 0.28; phase = "Vitesse stabilisée en quatrième"; step = 0; }
    else if (t < 9) { input.clutch = 1; input.gear = 3; input.throttle = 0.1; phase = "Rétrogradage en troisième"; step = 1; }
    else if (t < 20) { input.gear = 3; input.throttle = 0.9; input.clutch = 1 - ramp(t, 9, 11); phase = "Accélération et dépassement"; step = 2; }
    else if (t < 24) { input.clutch = 1; input.gear = 4; input.throttle = 0.2; phase = "Retour en quatrième"; step = 3; }
    else { input.gear = 4; input.throttle = 0.35; phase = "Vitesse de croisière"; step = 4; }
    return { input, phase, step, light };
  }

  if (scenario === "19") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 8) { input.gear = 4; input.throttle = 0.4; phase = "Quatrième stabilisée"; step = 0; }
    else if (t < 14) { input.gear = 4; input.throttle = 0; phase = "Accélérateur relâché, frein moteur"; step = 1; }
    else if (t < 18) { input.clutch = 1; input.gear = 3; phase = "Rétrogradage en troisième"; step = 2; }
    else if (t < 26) { input.gear = 3; input.throttle = 0; input.clutch = 1 - ramp(t, 18, 20); phase = "Régime remonte, injection réduite"; step = 3; }
    else { input.brake = 0.25; input.gear = 3; phase = "Ralentissement contrôlé"; step = 4; }
    return { input, phase, step, light };
  }

  if (scenario === "20") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 6) { input.gear = 0; input.park = 1; input.brake = 0.4; phase = "Arrêt en côte, frein à main"; step = 0; }
    else if (t < 10) { input.clutch = 1; input.gear = 1; input.park = 1; phase = "Débrayage, première"; step = 1; }
    else if (t < 16) { input.gear = 1; input.throttle = 0.45; input.clutch = 0.55; input.park = 1 - ramp(t, 12, 15); phase = "Point de patinage illustratif"; step = 2; }
    else if (t < 26) { input.gear = 1; input.throttle = 0.62; input.clutch = 1 - ramp(t, 16, 19); phase = "Reprise du mouvement"; step = 3; }
    else { input.gear = 1; input.throttle = 0.4; phase = "Montée engagée"; step = 4; }
    return { input, phase, step, light };
  }

  if (scenario === "21") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 8) { input.gear = 2; input.throttle = 0.25; phase = "Roulage prudent sur sol mouillé"; step = 0; }
    else if (t < 16) { input.gear = 2; input.throttle = 0.85; phase = "Accélération : les roues avant peuvent patiner"; step = 1; }
    else if (t < 22) { input.gear = 2; input.throttle = 0.2; input.steer = 0.35; phase = "Trajectoire moins précise"; step = 2; }
    else { input.gear = 2; input.brake = 0.55; input.throttle = 0; phase = "Freinage : allongement illustratif"; step = 3; }
    return { input, phase, step, light };
  }

  if (scenario === "22") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 8) { input.gear = 2; input.throttle = 0.35; phase = "Ligne droite : roues à même vitesse"; step = 0; }
    else if (t < 20) { input.gear = 2; input.throttle = 0.32; input.steer = 0.7; phase = "Virage serré : satellites en mouvement relatif"; step = 1; }
    else { input.gear = 2; input.throttle = 0.3; input.steer = 0; phase = "Retour en ligne droite"; step = 2; }
    return { input, phase, step, light };
  }

  if (scenario === "23") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 6) { input.gear = 1; input.throttle = 0.18; phase = "Approche au ralenti"; step = 0; }
    else if (t < 14) { input.gear = 1; input.throttle = 0.16; phase = "Roues avant sur le dos-d'âne"; step = 1; }
    else if (t < 22) { input.gear = 1; input.throttle = 0.16; phase = "Roues arrière, tangage de caisse"; step = 2; }
    else { input.gear = 1; input.throttle = 0.12; phase = "Retour à l'équilibre"; step = 3; }
    return { input, phase, step, light };
  }

  if (scenario === "24") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 10) { input.gear = 2; input.throttle = 0.45; phase = "Conducteur seul"; step = 0; }
    else if (t < 14) { input.gear = 2; input.brake = 0.4; input.throttle = 0; phase = "Freinage à vide"; step = 1; }
    else if (t < 26) { input.gear = 2; input.throttle = 0.45; phase = "Passagers et bagages : caisse plus basse"; step = 2; }
    else { input.gear = 2; input.brake = 0.4; input.throttle = 0; phase = "Freinage chargé, illustratif"; step = 3; }
    return { input, phase, step, light };
  }

  if (scenario === "25") {
    input.seated = true; input.belt = true; input.key = 1;
    const names = ["Feux de position", "Croisement", "Route", "Clignotant gauche", "Clignotant droit", "Détresse", "Feux stop", "Marche arrière", "Antibrouillard, si présent"];
    step = Math.min(names.length - 1, Math.floor(t / 3.4));
    phase = names[step];
    if (step === 6) input.brake = 0.6;
    if (step === 7) { input.gear = -1; input.clutch = 1; }
    return { input, phase, step, light };
  }

  if (scenario === "26") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 6) { phase = "Pluie, réservoir et pompe"; step = 0; }
    else if (t < 12) { phase = "Gicleurs et lave-glace"; step = 1; }
    else if (t < 20) { phase = "Balayage intermittent"; step = 2; }
    else { phase = "Balayage continu, avant et arrière"; step = 3; }
    return { input, phase, step, light };
  }

  if (scenario === "27") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 7) { phase = "Air froid, ventilation"; step = 0; }
    else if (t < 14) { phase = "Air réchauffé par le radiateur de chauffage"; step = 1; }
    else if (t < 21) { phase = "Désembuage du pare-brise"; step = 2; }
    else { phase = "Recyclage ; climatisation seulement si présente"; step = 3; }
    return { input, phase, step, light };
  }

  if (scenario === "28") {
    input.seated = true; input.belt = true; input.key = 1;
    if (t < 8) { phase = "Batterie faible : voyant de charge fictif"; step = 0; }
    else if (t < 16) { phase = "Capteur de température : mesure fictive"; step = 1; }
    else if (t < 24) { phase = "Capteur de roue ABS : système concerné"; step = 2; }
    else { phase = "Injection : le code n'ordonne pas un remplacement"; step = 3; }
    return { input, phase, step, light };
  }

  // H
  if (t < 8) { phase = "Démarrage"; step = 0; }
  else if (t < 12) { input.clutch = 1; input.gear = 1; phase = "Avance courte"; step = 1; }
  else if (t < 16) { input.gear = 1; input.throttle = 0.32; input.clutch = 1 - ramp(t, 12, 13.5); phase = "Placement"; step = 2; }
  else if (t < 20) { input.brake = 0.6; input.clutch = 1; input.gear = 0; input.throttle = 0; phase = "Arrêt et débrayage"; step = 3; }
  else if (t < 23) { input.clutch = 1; input.gear = -1; input.brake = 0.2; phase = "Marche arrière"; step = 4; }
  else if (t < 32) { input.gear = -1; input.throttle = 0.3; input.clutch = 1 - ramp(t, 23, 25); input.steer = t < 28 ? -0.6 : 0.35; phase = "Recul et braquage"; step = 5; }
  else { input.gear = 0; input.clutch = 1; input.brake = 0.5; input.park = ramp(t, 34, 36); input.steer = 0; phase = "Stationnement, frein à main"; step = 6; }
  return { input, phase, step, light };
}

function integrate(dt: number) {
  const idle = sim.running ? IDLE_RPM : 0;
  sim.contact = sim.key >= 1;
  sim.starter = sim.key === 2 && !sim.running;
  if (sim.starter) sim.rpm = lerp(sim.rpm, 640, 1 - Math.exp(-4 * dt));
  if (sim.running) {
    const ratio = ratioOf(sim.gear);
    const coupled = sim.clutch < 0.82 && ratio !== 0;
    const wheelRpm = coupled ? Math.abs(sim.speed) * 420 / Math.max(0.08, Math.abs(ratio) * 8) : 0;
    const free = idle + sim.throttle * (HIGH_RPM - idle) * (0.55 + 0.45 * sim.load);
    const target = coupled ? Math.max(idle * 0.92, wheelRpm) : free;
    sim.rpm = lerp(sim.rpm, target, 1 - Math.exp(-3.2 * dt));
  } else if (!sim.starter) {
    sim.rpm = lerp(sim.rpm, 0, 1 - Math.exp(-5 * dt));
  }
  if (sim.starter && sim.time > 0 && sim.rpm > 240 && sim.contact) {
    // La mise en route dépend du scénario : le démarreur ne tient pas indéfiniment.
  }
  if (!sim.running && sim.contact && sim.rpm > 520) sim.running = true;
  if (sim.running && sim.key === 0) sim.running = false;
  if (sim.running && sim.starter) sim.starter = false;
  sim.charging = sim.running;
  const glowRate = sim.scenario === "09" && sim.cold ? 0.35 : 0.7;
  sim.glow = sim.contact && !sim.running ? clamp(sim.glow + dt * glowRate) : clamp(sim.glow - dt * 1.4);

  if (sim.clutch > 0.88) sim.gear = sim.wanted;
  else if (sim.wanted === sim.gear) sim.gear = sim.wanted;

  const ratio = ratioOf(sim.gear);
  const grip = sim.running ? (1 - sim.clutch) * (ratio === 0 ? 0 : 1) : 0;
  const drive = grip * sim.throttle * (sim.gear === -1 ? -1 : 1) * (1.15 + 0.35 * Math.abs(ratio) * 10);
  const brake = sim.brake * 3.4 + sim.park * 4.2;
  const drag = 0.18 * sim.speed + 0.04 * sim.speed * Math.abs(sim.speed);
  const grade = sim.slope * 6.4;
  const mass = 1 + sim.payload * 0.35;
  let acc = (drive * sim.grip - Math.sign(sim.speed || drive) * brake * sim.grip - drag - grade) / mass;
  sim.slip = sim.grip < 0.7 && sim.throttle > 0.6 && sim.clutch < 0.5 ? clamp((sim.throttle - 0.55) * (1 - sim.grip) * 2) : lerp(sim.slip, 0, 0.2);
  if (Math.abs(sim.speed) < 0.04 && Math.abs(drive) < brake + Math.abs(grade) + 0.05) {
    sim.speed = 0;
    acc = 0;
  }
  sim.speed += acc * dt;
  if (sim.gear >= 0 && sim.speed < 0 && sim.gear !== 0) sim.speed = Math.max(sim.speed, -0.02);
  if (sim.mode === "demo" && STATIONARY.includes(sim.scenario)) sim.speed = 0;

  sim.along += sim.speed * dt;
  const yawRate = sim.speed * sim.steer * 0.085;
  sim.yaw += yawRate * dt;
  sim.lateral += Math.sin(sim.yaw) * sim.speed * dt * 0.35;
  sim.slope = roadSlope(sim.scenario, sim.along);
  sim.load = clamp(0.18 + sim.throttle * 0.55 + Math.max(0, sim.slope) * 1.8 + Math.abs(sim.speed) * 0.04);
  sim.temp = clamp(sim.temp + (sim.running ? 0.035 + sim.load * 0.04 : -0.02) * dt, 0.12, 0.92);
  if (sim.scenario === "09") sim.temp = sim.time < 20 ? clamp(0.16 + sim.time * 0.012) : clamp(0.62 + (sim.time - 20) * 0.004);
  if (sim.scenario === "15") sim.temp = sim.time < 9 ? 0.22 : sim.time < 18 ? 0.58 : 0.86;
  sim.absOn = sim.abs && sim.brake > 0.7 && Math.abs(sim.speed) > 0.35;
  sim.cold = sim.temp < 0.4;
  const engineBrake = sim.running && sim.throttle < 0.06 && sim.clutch < 0.5 && Math.abs(sim.speed) > 0.15;
  sim.inject = sim.running ? (engineBrake ? 0.03 : clamp(0.15 + sim.throttle * 0.7 + sim.load * 0.2)) : 0;
  sim.turbo = sim.running ? clamp(sim.load * (0.35 + sim.throttle * 0.65)) : 0;
  sim.fan = sim.temp > 0.72 || sim.scenario === "15" && sim.time > 18 ? 1 : 0;
  sim.crank += (sim.rpm / 60) * Math.PI * 2 * dt;
  sim.degrees = ((sim.crank * 180) / Math.PI) % 720;
  const split = Math.abs(sim.steer) * 0.18;
  const base = Math.abs(sim.speed) * 7;
  sim.wheelSpin.fl = base * (1 + (sim.steer > 0 ? split : -split)) + sim.slip * 4;
  sim.wheelSpin.fr = base * (1 + (sim.steer < 0 ? split : -split)) + sim.slip * 4;
  sim.wheelSpin.rl = base;
  sim.wheelSpin.rr = base;
  applyScenarioFx();
  sampleWheels();
  if (sim.path.length === 0 || Math.hypot(sim.along - sim.path.at(-1)!.along, sim.lateral - sim.path.at(-1)!.lateral) > 1.4) {
    sim.path.push({ along: sim.along, lateral: sim.lateral, yaw: sim.yaw });
    if (sim.path.length > 80) sim.path.shift();
  }
}

function maybeStart(dt: number) {
  if (sim.running || !sim.contact) return;
  if (sim.key === 2) {
    sim.rpm += 220 * dt;
    if (sim.rpm > 560) {
      sim.running = true;
      sim.starter = false;
      sim.rpm = IDLE_RPM;
    }
  }
}

export function seekSim(time: number) {
  const playing = sim.playing;
  const mode = sim.mode;
  const scenario = sim.scenario;
  const rate = sim.rate;
  resetSim(scenario, mode);
  sim.rate = rate;
  const goal = clamp(time, 0, sim.duration);
  const step = 1 / 30;
  while (sim.time < goal - 1e-6) stepSim(Math.min(step, goal - sim.time), true);
  sim.playing = playing;
}

export function stepSim(dt: number, force = false) {
  if (!force && !sim.playing) {
    sampleWheels();
    return;
  }
  const scaled = dt * sim.rate;
  sim.time = sim.mode === "interactif" ? sim.time + scaled : Math.min(sim.duration, sim.time + scaled);
  if (sim.mode === "demo") {
    const demo = demoInput(sim.scenario, sim.time);
    applyInput(demo.input);
    sim.phase = demo.phase;
    sim.step = demo.step;
    sim.light = demo.light;
  } else {
    applyInput(sim.input);
    if (sim.assist) applyAssist();
    sim.phase = sim.running ? (Math.abs(sim.speed) < 0.05 ? "Conduite à la souris, à l'arrêt" : "Conduite à la souris") : sim.contact ? "Contact mis" : "Contact coupé";
    sim.light = "vert";
  }
  sim.contact = sim.key >= 1;
  maybeStart(scaled);
  if ((sim.scenario === "A" && sim.time > 24 || sim.scenario === "09" && (sim.time > 12 && sim.time < 20 || sim.time > 26)) && sim.contact) {
    sim.running = true;
    sim.starter = false;
    if (sim.rpm < IDLE_RPM) sim.rpm = lerp(sim.rpm, IDLE_RPM, 1 - Math.exp(-3 * scaled));
  }
  if (sim.mode === "demo" && sim.time > 6.4 && !["A", "09", "17"].includes(sim.scenario)) {
    sim.running = true;
    sim.starter = false;
  }
  if (sim.mode === "demo" && ["18", "19", "20", "21", "22", "23", "24"].includes(sim.scenario)) {
    sim.running = true;
    sim.contact = true;
    sim.starter = false;
    if (sim.rpm < IDLE_RPM) sim.rpm = IDLE_RPM;
  }
  if (sim.mode === "demo" && sim.scenario === "18" && sim.time < 6) sim.speed = Math.max(sim.speed, 1.35);
  if (sim.mode === "demo" && sim.scenario === "19" && sim.time < 8) sim.speed = Math.max(sim.speed, 1.2);
  if (sim.scenario === "17") {
    sim.running = sim.time > 10;
    sim.charging = sim.running;
    sim.rpm = sim.running ? IDLE_RPM + 200 : 0;
    sim.contact = true;
    sim.key = 1;
  }
  if (["10", "11", "12", "13", "14", "15", "16"].includes(sim.scenario) && sim.mode === "demo") {
    sim.running = true;
    sim.contact = true;
    sim.rpm = IDLE_RPM + sim.throttle * 1600;
  }
  sim.payload = sim.scenario === "24" && sim.time > 14 ? 1 : 0;
  sim.grip = sim.scenario === "21" ? 0.42 : 1;
  sim.fault = sim.scenario === "28" ? (sim.time < 8 ? "batterie" : sim.time < 16 ? "temperature" : sim.time < 24 ? "abs" : "injection") : "aucun";
  integrate(scaled);
  if (sim.mode === "demo" && sim.time >= sim.duration) sim.playing = false;
}

export function setSimInput(partial: Partial<DriveInput>) {
  Object.assign(sim.input, partial);
}

export function setAssist(on: boolean) {
  assistOn = on;
  sim.assist = on;
}

function applyAssist() {
  if (sim.wanted !== sim.gear) {
    sim.input.clutch = 1;
    sim.clutch = 1;
    return;
  }
  if (!sim.running || sim.gear === 0) {
    sim.input.clutch = sim.wanted === 0 ? 1 : sim.input.clutch;
    return;
  }
  const hold = sim.throttle < 0.04 && Math.abs(sim.speed) < 0.08 ? 0.35 : 0;
  sim.input.clutch = hold;
  sim.clutch = hold;
}

const GEAR_LINE: Gear[] = [-1, 0, 1, 2, 3, 4, 5];
export function shiftBy(step: number) {
  const i = GEAR_LINE.indexOf(sim.input.gear);
  const next = GEAR_LINE[Math.min(GEAR_LINE.length - 1, Math.max(0, i + step))];
  setSimInput({ gear: next });
}

/** Fluides à montrer pour le scénario en cours, pendant que le moteur tourne ou que le circuit est actif. */
export function flowsOf(scenario: ScenarioId): ("gazole" | "air" | "gaz" | "eau" | "huile")[] {
  if (scenario === "12" || scenario === "A") return ["gazole"];
  if (scenario === "13") return ["air", "gaz"];
  if (scenario === "14") return ["huile"];
  if (scenario === "15") return ["eau"];
  if (scenario === "16") return ["gaz"];
  if (scenario === "10" || scenario === "11") return ["air", "gaz"];
  if (["B", "C", "D", "E", "F", "G", "H", "18", "19", "20", "21", "22", "23", "24"].includes(scenario)) return ["gazole", "air", "gaz", "eau", "huile"];
  return [];
}

function applyScenarioFx() {
  const t = sim.time;
  const lamps = sim.lamps;
  for (const key of Object.keys(lamps) as LampName[]) lamps[key] = 0;
  if (sim.brake > 0.08) lamps.stop = 1;
  if (sim.gear === -1) lamps.recul = 1;
  sim.wipe = 0;
  sim.wash = 0;
  sim.rain = 0;
  sim.hvac = 0;
  sim.heatMix = 0;
  sim.recycle = 0;
  sim.defrost = 0;
  if (sim.scenario === "25") {
    const step = Math.min(8, Math.floor(t / 3.4));
    if (step >= 0) lamps.position = 1;
    if (step >= 1) lamps.croisement = 1;
    if (step === 2) lamps.route = 1;
    if (step === 3) lamps.gauche = Math.sin(t * 10) > 0 ? 1 : 0;
    if (step === 4) lamps.droite = Math.sin(t * 10) > 0 ? 1 : 0;
    if (step === 5) lamps.gauche = lamps.droite = Math.sin(t * 10) > 0 ? 1 : 0;
    if (step === 8) lamps.brouillard = 1;
  }
  if (sim.scenario === "26") {
    sim.rain = 1;
    sim.wash = t > 6 && t < 12 ? 1 : 0;
    sim.wipe = t < 12 ? 0 : t < 20 ? (Math.sin(t * 1.4) > 0.55 ? 1 : 0) : (1 - Math.cos(t * 4)) / 2;
  }
  if (sim.scenario === "27") {
    sim.hvac = t < 7 ? 0.35 : 0.7;
    sim.heatMix = t < 7 ? 0.1 : 0.75;
    sim.defrost = t > 14 && t < 21 ? 1 : 0;
    sim.recycle = t > 21 ? 1 : 0;
  }
}

export const DIAG_CASES: { fault: DiagFault; code: string; lamp: string; system: string; hint: string }[] = [
  { fault: "batterie", code: "FICTIF-S28-B", lamp: "charge", system: "Charge et batterie", hint: "Contrôler la tension, la courroie et les connexions avant de conclure." },
  { fault: "temperature", code: "FICTIF-S28-T", lamp: "température", system: "Refroidissement", hint: "Une mesure incohérente peut venir du capteur, du faisceau ou du calculateur." },
  { fault: "abs", code: "FICTIF-S28-A", lamp: "ABS", system: "Freinage ABS", hint: "Le code désigne la boucle de roue, pas automatiquement le capteur à remplacer." },
  { fault: "injection", code: "FICTIF-S28-I", lamp: "injection", system: "Injection", hint: "Identifier d'abord le circuit concerné : alimentation, capteur ou commande." },
];

/** Régime, vitesse et rapport issus du même état, pour les compteurs. */
export function dashOf(state = sim) {
  const gear = state.gear === -1 ? "R" : state.gear === 0 ? "N" : String(state.gear);
  return {
    kmh: Math.abs(state.speed) * KMH,
    rpm: state.rpm,
    gear,
    throttle: state.throttle,
    clutch: state.clutch,
    brake: state.brake,
    temp: state.temp,
    slope: state.slope,
    phase: state.phase,
  };
}

export function compareFlat(state = sim) {
  const grade = Math.max(0, state.slope);
  return {
    flatLoad: clamp(0.18 + state.throttle * 0.55 + Math.abs(state.speed) * 0.04),
    hillLoad: state.load,
    extra: grade,
  };
}
