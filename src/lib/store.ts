import { create } from "zustand";
import type { Wheel } from "./brakes.ts";
import type { Gear } from "./driveline.ts";
import { type DriveMode, resetSim, type ScenarioId, scenarioOf, seekSim, setAssist, setSimInput, sim, type SimView, STATIONARY } from "./driveSim.ts";
import { AXLES, type Axle, axleOf, bodiesOf, bodyOf, brake, drive, elec, FUSED, GAITERS, type Group, hab, hull, markerOf, motor, partById, PARTS, partsOf, PINION, rear, steer, STEERING_ARM, sys } from "./parts.ts";
import { NETWORKS } from "./underbodyParts.ts";
import { type Circuit, CIRCUIT_PARTS } from "./wiring.ts";

export type Anim =
  | "suspension"
  | "direction"
  | "bosse"
  | "roulis"
  | "freinage"
  | "abs"
  | "stationnement"
  | "efforts"
  | "transmission"
  | "embrayage"
  | "rapports"
  | "virage"
  | "joints"
  | "cycle"
  | "distribution"
  | "huile"
  | "injection"
  | "air"
  | "refroidissement"
  | "echappement"
  | "demarrage"
  | "eclairage"
  | "essuyage"
  | "verrouillage"
  | "voyants"
  | "diagnostic"
  | "sieges"
  | "banquette"
  | "pedales"
  | "boiteGants"
  | "vitres"
  | "plafonnier";
/** Ensemble affiché : règle la caméra, la liste, l'éclatement et les animations proposées. */
export type Focus = Axle | "complet" | "simulations";
export type Section =
  | "amortisseur"
  | "tambour"
  | "cremaillere"
  | "servo"
  | "etrier"
  | "embrayage"
  | "boite"
  | "differentiel"
  | "joint"
  | "moteurLong"
  | "moteurTrans"
  | "turbo"
  | "pompeHP"
  | "injecteur";
/** Sous-rubriques : transmission, moteur, réseaux du soubassement, puis familles électriques. */
export type Zone =
  | "embrayage"
  | "boite"
  | "differentiel"
  | "arbres"
  | "bloc"
  | "equipage"
  | "culasse"
  | "soupapes"
  | "lubrification"
  | "carburant"
  | "freins"
  | "cables"
  | "echap"
  | "reseau"
  | "protections"
  | "alimentation"
  | "commande"
  | "gestion"
  | "securite"
  | "eclairage"
  | "habitacle"
  | "diagnostic"
  | "poste"
  | "places"
  | "retenue"
  | "garniture"
  | "bagages";
/** Présentations de l'onglet Structure. */
export type HullMode = "nue" | "assemblee" | "transparente";
export type View =
  | "quart"
  | "face"
  | "cote"
  | "dessous"
  | "dessus"
  | "coupe"
  | "frein"
  | "direction"
  | "barre"
  | "traverse"
  | "tambour"
  | "cremaillere"
  | "servo"
  | "etrier"
  | "commande"
  | "bloc"
  | "main"
  | "cable"
  | "levier"
  | "joints"
  | "coupeEmbrayage"
  | "coupeBoite"
  | "coupeDifferentiel"
  | "coupeJoint"
  | "moteurLong"
  | "moteurTrans"
  | "coupeTurbo"
  | "coupePompe"
  | "coupeInjecteur"
  | "reservoir"
  | "ligne"
  | "compartiment"
  | "planche"
  | "demarreur"
  | "conducteur"
  | "passager"
  | "banquette"
  | "coffre"
  | "piece";

export interface WorkshopState {
  focus: Focus;
  selected: number | null;
  hovered: number | null;
  /** Objets masqués ; les repères qui partagent un objet sont masqués ensemble. */
  hidden: number[];
  isolated: number | null;
  /** Éclatement demandé pour chaque ensemble, de 0 à 100. */
  explode: Record<Axle, number>;
  /** Opacité du châssis et de la caisse, de 0 à 100. */
  chassis: number;
  body: boolean;
  labels: boolean;
  /** Freinage : carters et organes voisins rendus translucides. */
  xray: boolean;
  /** Transmission : sous-rubrique affichée, carters translucides, puis rapport demandé. */
  zone: Zone | null;
  open: boolean;
  gear: Gear;
  /** Soubassement : opacité de la caisse et trains roulants affichés. */
  under: number;
  trains: boolean;
  /** Électricité : circuit isolé, circuits masqués, puis valise virtuelle ouverte. */
  circuit: Circuit | null;
  unwired: Circuit[];
  tool: boolean;
  /** Structure : opacité de la caisse, organes masqués, poutres seules, points de fixation. */
  shell: number;
  bare: boolean;
  skeleton: boolean;
  mounts: boolean;
  /** Roue qui tend à se bloquer pendant la démonstration de l'ABS. */
  slipping: Wheel;
  section: Section | null;
  anim: Anim | null;
  playing: boolean;
  /** Pause demandée : la rotation de la transmission s'arrête aussi. */
  held: boolean;
  speed: number;
  /** Position manuelle de l'animation, de -100 à 100. */
  manual: number;
  camera: { view: View; part: number | null; tick: number };
  /** Simulations de conduite : scénario, mode, vue et sons. */
  scenario: ScenarioId;
  driveMode: DriveMode;
  simView: SimView;
  sound: boolean;
  /** Volume des sons de simulation, de 0 à 100. */
  volume: number;
  /** Conduite à la souris : la caméra orbitale cède la place au volant. */
  cameraOrbit: boolean;
  assistClutch: boolean;

  setFocus: (focus: Focus) => void;
  select: (id: number | null) => void;
  hover: (id: number | null) => void;
  toggleHidden: (id: number) => void;
  isolate: (id: number | null) => void;
  showAll: () => void;
  /** Sans précision, agit sur l'ensemble affiché, ou sur tous en vue complète. */
  setExplode: (value: number, axle?: Axle) => void;
  setChassis: (value: number) => void;
  toggle: (key: "body" | "labels" | "xray" | "open" | "bare" | "skeleton" | "mounts" | "trains" | "tool") => void;
  setCircuit: (circuit: Circuit | null) => void;
  toggleCircuit: (circuit: Circuit) => void;
  setHullMode: (mode: HullMode) => void;
  setSlipping: (wheel: Wheel) => void;
  setZone: (zone: Zone | null) => void;
  setGear: (gear: Gear) => void;
  setSection: (section: Section | null) => void;
  setAnim: (anim: Anim | null) => void;
  setPlaying: (on: boolean) => void;
  setSpeed: (value: number) => void;
  setManual: (value: number) => void;
  /** Fige l'animation à la position indiquée. */
  hold: (value: number) => void;
  /** Braque depuis le volant ou son curseur, de -100 (gauche) à 100 (droite). */
  steerTo: (value: number) => void;
  /** Appuie sur la pédale depuis son curseur, de 0 à 100. */
  pressTo: (value: number) => void;
  goTo: (view: View, part?: number) => void;
  reset: () => void;
  setScenario: (scenario: ScenarioId) => void;
  setDriveMode: (mode: DriveMode) => void;
  setSimView: (view: SimView) => void;
  setSound: (on: boolean) => void;
  setVolume: (volume: number) => void;
  seekScenario: (time: number) => void;
  setCameraOrbit: (on: boolean) => void;
  setAssistClutch: (on: boolean) => void;
  beginDrive: () => void;
}

const INITIAL = {
  selected: null,
  hovered: null,
  hidden: [] as number[],
  isolated: null,
  explode: Object.fromEntries(AXLES.map((axle) => [axle, 0])) as Record<Axle, number>,
  chassis: 30,
  body: true,
  labels: false,
  xray: false,
  zone: null as Zone | null,
  open: true,
  gear: 1 as Gear,
  under: 28,
  trains: true,
  circuit: null as Circuit | null,
  unwired: [] as Circuit[],
  tool: false,
  shell: 100,
  bare: true,
  skeleton: false,
  mounts: false,
  slipping: "fl" as Wheel,
  section: null,
  anim: null,
  playing: false,
  held: false,
  speed: 1,
  manual: 0,
  scenario: "A" as ScenarioId,
  driveMode: "demo" as DriveMode,
  simView: "route" as SimView,
  sound: false,
  volume: 40,
  cameraOrbit: false,
  assistClutch: true,
};

/** Animations proposées pour chaque train, dans l'ordre d'affichage. */
export const FOCUS_ANIMS: Record<Focus, Anim[]> = {
  avant: ["suspension", "direction", "roulis", "freinage"],
  arriere: ["suspension", "bosse", "roulis", "freinage", "stationnement"],
  direction: ["direction", "suspension"],
  freinage: ["freinage", "abs", "stationnement"],
  structure: ["efforts", "suspension"],
  transmission: ["transmission", "embrayage", "rapports", "virage", "joints", "direction", "suspension"],
  moteur: ["cycle", "distribution", "huile"],
  distribution: ["distribution", "cycle"],
  injection: ["injection", "cycle"],
  air: ["air", "cycle"],
  refroidissement: ["refroidissement"],
  echappement: ["echappement", "cycle"],
  soubassement: ["injection", "echappement", "freinage", "stationnement", "abs", "suspension"],
  electricite: ["demarrage", "eclairage", "essuyage", "verrouillage", "voyants", "diagnostic"],
  habitacle: ["sieges", "banquette", "direction", "pedales", "rapports", "boiteGants", "vitres", "plafonnier"],
  complet: [
    "suspension", "direction", "bosse", "roulis", "freinage", "abs", "stationnement", "efforts", "transmission", "embrayage", "rapports", "virage",
    "cycle", "injection", "air", "refroidissement", "echappement", "demarrage", "eclairage", "essuyage",
    "sieges", "banquette", "pedales", "boiteGants", "vitres", "plafonnier",
  ],
  simulations: [],
};

const ANIM_VIEW: Record<Axle, Partial<Record<Anim, View>>> = {
  avant: { direction: "direction", roulis: "barre", freinage: "frein" },
  arriere: { roulis: "traverse", freinage: "tambour", stationnement: "tambour" },
  direction: {},
  freinage: { stationnement: "main" },
  structure: {},
  transmission: {},
  moteur: {},
  distribution: {},
  injection: {},
  air: {},
  refroidissement: {},
  echappement: {},
  soubassement: {},
  electricite: { demarrage: "compartiment", voyants: "planche", diagnostic: "planche" },
  habitacle: { sieges: "conducteur", banquette: "banquette", direction: "conducteur", pedales: "conducteur", rapports: "conducteur", boiteGants: "passager", vitres: "conducteur", plafonnier: "banquette" },
};

/** Onglets où l'angle choisi est conservé au lancement d'une animation. */
const STEADY: Focus[] = ["direction", "freinage", "structure", "transmission", "moteur", "distribution", "injection", "air", "refroidissement", "echappement", "soubassement", "habitacle"];

/** Onglets où chaque coupe est proposée ; le premier est ouvert si la coupe est demandée d'ailleurs. */
export const SECTION_AXLES: Record<Section, Axle[]> = {
  amortisseur: ["avant"],
  tambour: ["arriere", "freinage"],
  cremaillere: ["direction"],
  servo: ["freinage"],
  etrier: ["freinage"],
  embrayage: ["transmission"],
  boite: ["transmission"],
  differentiel: ["transmission"],
  joint: ["transmission"],
  moteurLong: ["moteur"],
  moteurTrans: ["moteur"],
  turbo: ["air", "echappement"],
  pompeHP: ["injection"],
  injecteur: ["injection"],
};
const SECTION_VIEW: Record<Section, View> = {
  amortisseur: "coupe",
  tambour: "tambour",
  cremaillere: "cremaillere",
  servo: "servo",
  etrier: "etrier",
  embrayage: "coupeEmbrayage",
  boite: "coupeBoite",
  differentiel: "coupeDifferentiel",
  joint: "coupeJoint",
  moteurLong: "moteurLong",
  moteurTrans: "moteurTrans",
  turbo: "coupeTurbo",
  pompeHP: "coupePompe",
  injecteur: "coupeInjecteur",
};

/** Animations qui restent lisibles dans chaque coupe. */
const SECTION_ANIMS: Record<Section, Anim[]> = {
  amortisseur: ["suspension"],
  tambour: ["freinage", "abs", "stationnement"],
  cremaillere: ["direction"],
  servo: ["freinage", "abs"],
  etrier: ["freinage", "abs"],
  embrayage: ["embrayage", "transmission", "rapports"],
  boite: ["rapports", "transmission", "embrayage"],
  differentiel: ["virage", "transmission"],
  joint: ["joints", "virage", "transmission", "direction", "suspension"],
  moteurLong: ["cycle", "distribution", "huile"],
  moteurTrans: ["cycle", "distribution", "huile"],
  turbo: ["air", "echappement", "cycle"],
  pompeHP: ["injection"],
  injecteur: ["injection", "cycle"],
};

/* ---------- Sous-rubriques ---------- */

export const ZONE_GROUP: Record<Zone, Group> = {
  embrayage: "Embrayage",
  boite: "Boîte de vitesses",
  differentiel: "Couple final et différentiel",
  arbres: "Transmissions aux roues",
  bloc: "Bloc-moteur",
  equipage: "Équipage mobile",
  culasse: "Culasse",
  soupapes: "Distribution",
  lubrification: "Lubrification",
  carburant: "Réseau de carburant",
  freins: "Freinage hydraulique",
  cables: "Câbles de frein à main",
  echap: "Ligne d'échappement",
  reseau: "Réseau électrique",
  protections: "Protections et fixations",
  alimentation: "Alimentation, charge et démarrage",
  commande: "Distribution, protection et commande",
  gestion: "Gestion électronique du moteur",
  securite: "Sécurité, direction et freinage",
  eclairage: "Éclairage et signalisation",
  habitacle: "Équipements de l'habitacle",
  diagnostic: "Diagnostic",
  poste: "Planche de bord et poste de conduite",
  places: "Sièges et banquette",
  retenue: "Sécurité des occupants",
  garniture: "Garnitures et ouvrants",
  bagages: "Coffre",
};
const TAB_ZONES: Partial<Record<Focus, Zone[]>> = {
  transmission: ["embrayage", "boite", "differentiel", "arbres"],
  moteur: ["bloc", "equipage", "culasse", "soupapes", "lubrification"],
  soubassement: ["carburant", "freins", "cables", "echap", "reseau", "protections"],
  electricite: ["alimentation", "commande", "gestion", "securite", "eclairage", "habitacle", "diagnostic"],
  habitacle: ["poste", "places", "retenue", "garniture", "bagages"],
};
/** Sous-rubriques de la transmission, puis celles d'un onglet quelconque. */
export const ZONES = TAB_ZONES.transmission as Zone[];
export const zonesOf = (focus: Focus): Zone[] => TAB_ZONES[focus] ?? [];
export const ZONE_AXLE = Object.fromEntries(AXLES.flatMap((axle) => zonesOf(axle).map((zone) => [zone, axle]))) as Record<Zone, Axle>;
export const zoneOf = (id: number) => zonesOf(axleOf(id)).find((zone) => ZONE_GROUP[zone] === partById(id).group) ?? null;
export const SECTION_ZONE: Partial<Record<Section, Zone>> = { embrayage: "embrayage", boite: "boite", differentiel: "differentiel", joint: "arbres" };
const CASTINGS = [1, 17, 18, 27].map(motor);
/** Pièces voisines gardées dans une sous-rubrique pour montrer la continuité du mouvement. */
const NEIGHBOURS: Record<Zone, number[]> = {
  embrayage: [drive(16)],
  boite: [drive(32), drive(33)],
  differentiel: [drive(17), drive(43), drive(49)],
  arbres: [drive(37), 2, 4, 5, 11, 13, 22, 23, STEERING_ARM],
  bloc: [motor(6), motor(17), motor(27), drive(14)],
  equipage: [motor(1)],
  culasse: [motor(1), motor(19), motor(21), motor(22)],
  soupapes: [motor(17), motor(12), sys(3)],
  lubrification: [motor(1), motor(6), motor(17), motor(19)],
  carburant: [sys(13), sys(14), ...CASTINGS],
  freins: [brake(3), brake(8), brake(9), brake(32), 25, 28, 29, rear(14)],
  cables: [brake(37), brake(38), rear(1), rear(2), rear(14)],
  echap: [sys(28), sys(29), sys(51), ...CASTINGS],
  reseau: [27, rear(21), brake(31), brake(32), sys(9), sys(10)],
  protections: [1, sys(9), sys(55), sys(56), ...CASTINGS],
  alimentation: [drive(2), drive(14), motor(37), ...CASTINGS],
  commande: [],
  gestion: [sys(14), sys(17), sys(20), sys(37), sys(38), sys(9), drive(2), sys(3), ...CASTINGS],
  securite: [28, 29, steer(5), steer(8), brake(1), brake(9), brake(37)],
  eclairage: [drive(15), steer(5), steer(8)],
  habitacle: [steer(5), steer(8), sys(49)],
  diagnostic: [sys(23), brake(31), elec(19), elec(53)],
  poste: [steer(6), steer(7), brake(2), drive(11), drive(31), sys(49), elec(83), elec(16), elec(19), elec(57)],
  places: [hab(42), hab(44), elec(55)],
  retenue: [steer(8), hab(26), hab(33), hab(36)],
  garniture: [elec(75), elec(76), elec(69), elec(80)],
  bagages: [hab(37), hab(38)],
};
/** Objets propres à une sous-rubrique, puis avec leurs voisins. */
const ZONE_OWN = Object.fromEntries(
  (Object.keys(ZONE_GROUP) as Zone[]).map((zone) => [zone, new Set(partsOf(ZONE_AXLE[zone]).filter((p) => p.group === ZONE_GROUP[zone]).flatMap((p) => bodiesOf(p.id)))]),
) as Record<Zone, Set<number>>;
const ZONE_BODIES = Object.fromEntries(
  (Object.keys(ZONE_GROUP) as Zone[]).map((zone) => [zone, new Set([...ZONE_OWN[zone], ...NEIGHBOURS[zone]])]),
) as Record<Zone, Set<number>>;

const SECTION_OF_ZONE: Partial<Record<Zone, Section>> = { embrayage: "embrayage", boite: "boite", differentiel: "differentiel", arbres: "joint" };
const ZONE_ANIMS: Partial<Record<Zone, Anim[]>> = {
  bloc: ["cycle"],
  equipage: ["cycle"],
  culasse: ["cycle", "distribution"],
  soupapes: ["distribution", "cycle"],
  lubrification: ["huile", "cycle"],
  carburant: ["injection"],
  freins: ["freinage", "abs"],
  cables: ["stationnement"],
  echap: ["echappement"],
  reseau: ["abs"],
  protections: [],
  alimentation: ["demarrage"],
  commande: ["demarrage", "verrouillage"],
  gestion: ["demarrage"],
  securite: ["voyants"],
  eclairage: ["eclairage"],
  habitacle: ["essuyage", "verrouillage", "voyants"],
  diagnostic: ["diagnostic"],
  poste: ["direction", "pedales", "rapports", "boiteGants"],
  places: ["sieges", "banquette"],
  retenue: [],
  garniture: ["vitres", "plafonnier"],
  bagages: ["banquette"],
};
/** Animations proposées : une sous-rubrique ne garde que celles qui s'y observent. */
export const animsOf = (focus: Focus, zone: Zone | null) => {
  if (!zone || ZONE_AXLE[zone] !== focus) return FOCUS_ANIMS[focus];
  const section = SECTION_OF_ZONE[zone];
  return section ? SECTION_ANIMS[section] : (ZONE_ANIMS[zone] ?? FOCUS_ANIMS[focus]);
};

/** L'onglet montre-t-il les fiches de ce train ? */
export const covers = (focus: Focus, axle: Axle) => focus === "complet" || focus === "simulations" || focus === axle;
export const offers = (focus: Focus, section: Section) => SECTION_AXLES[section].some((axle) => covers(focus, axle));

const without = (hidden: number[], id: number) => hidden.filter((h) => !bodiesOf(id).includes(h));

/** Repère équivalent dans l'onglet voulu, ou rien si la pièce n'y figure pas. */
function seenFrom(id: number, focus: Focus) {
  const marker = markerOf(bodyOf(id), focus);
  return covers(focus, axleOf(marker)) ? marker : null;
}

export const useWorkshop = create<WorkshopState>()((set) => {
  const move = (s: WorkshopState, view: View, part: number | null = null) => ({
    camera: { view, part, tick: s.camera.tick + 1 },
  });

  /** Change de train en écartant ce qui n'a de sens que sur l'autre. */
  const travel = (s: WorkshopState, focus: Focus) => ({
    focus,
    zone: s.zone && ZONE_AXLE[s.zone] === focus ? s.zone : null,
    circuit: focus === "electricite" ? s.circuit : null,
    isolated: null,
    section: s.section && offers(focus, s.section) ? s.section : null,
    ...(s.anim && !FOCUS_ANIMS[focus].includes(s.anim) ? { anim: null, playing: false, held: false, manual: 0 } : {}),
  });

  return {
    ...INITIAL,
    focus: "avant",
    camera: { view: "quart", part: null, tick: 0 },

    setFocus: (focus) => {
      if (focus === "simulations") {
        const st = useWorkshop.getState();
        resetSim(st.scenario, st.driveMode);
        sim.playing = true;
      } else {
        sim.playing = false;
      }
      set((s) => ({
        ...travel(s, focus),
        zone: null,
        circuit: null,
        section: null,
        selected: s.selected !== null ? seenFrom(s.selected, focus) : null,
        // Les faisceaux se lisent à travers une caisse déjà transparente.
        ...(focus === "electricite" || focus === "habitacle" ? { chassis: Math.min(s.chassis, 28) } : {}),
        ...(focus === "simulations" ? { chassis: 42, body: true, anim: null, playing: true, held: false, explode: INITIAL.explode, section: null } : {}),
        ...move(s, focus === "simulations" && s.simView === "conducteur" ? "conducteur" : "quart"),
      }));
    },

    // Choisir une pièce masquée la rend de nouveau visible.
    select: (id) =>
      set((s) => {
        if (id === null) return { selected: null };
        // Une pièce d'une autre sous-rubrique y amène la vue.
        const elsewhere = s.zone !== null && ZONE_AXLE[s.zone] === s.focus && covers(s.focus, axleOf(id)) && !ZONE_BODIES[s.zone].has(bodyOf(id));
        const next = { selected: id, hidden: without(s.hidden, id), ...(elsewhere ? { zone: zoneOf(id), section: null } : {}) };
        // Une pièce de l'autre train amène la vue sur ce train.
        if (!covers(s.focus, axleOf(id))) return { ...travel(s, axleOf(id)), ...next, ...move(s, "quart") };
        // En isolation, la nouvelle pièce remplace la précédente et la caméra la suit.
        if (s.isolated !== null && id !== s.isolated) return { ...next, isolated: id, ...move(s, "piece", id) };
        return elsewhere ? { ...next, ...move(s, "quart") } : next;
      }),
    hover: (hovered) => set({ hovered }),
    toggleHidden: (marker) =>
      set((s) => {
        // Une partie intégrée se masque avec la pièce qui la porte : elle ne s'enlève pas seule.
        const id = FUSED.get(marker) ?? marker;
        const hide = !s.hidden.includes(bodyOf(id));
        return {
          hidden: hide ? [...without(s.hidden, id), ...bodiesOf(id)] : without(s.hidden, id),
          isolated: s.isolated !== null && [id, marker].map(bodyOf).includes(bodyOf(s.isolated)) ? null : s.isolated,
        };
      }),
    isolate: (id) =>
      set((s) => ({
        isolated: id,
        ...(id === null
          ? move(s, "quart")
          : { selected: id, hidden: without(s.hidden, id), ...move(s, "piece", id) }),
      })),
    showAll: () =>
      set((s) => ({ hidden: [], isolated: null, ...(s.isolated === null ? {} : move(s, "quart")) })),

    // L'éclatement et les animations s'excluent : on n'anime que des pièces assemblées.
    setExplode: (value, axle) =>
      set((s) => {
        const target = axle ?? s.focus;
        const explode =
          target === "complet" || target === "simulations"
            ? // La caisse est soudée : en vue complète, elle se soulève d'un bloc sauf demande explicite.
              { ...(Object.fromEntries(AXLES.map((a) => [a, value])) as Record<Axle, number>), structure: value === 0 ? 0 : s.explode.structure }
            : { ...s.explode, [target]: value };
        return value > 0 ? { explode, anim: null, playing: false, held: false, manual: 0 } : { explode };
      }),
    setChassis: (value) => set((s) => (s.focus === "structure" ? { shell: value } : s.focus === "soubassement" ? { under: value } : { chassis: value })),
    setCircuit: (circuit) =>
      set((s) => ({
        ...travel(s, "electricite"),
        circuit,
        zone: null,
        section: null,
        selected: null,
        unwired: circuit ? s.unwired.filter((c) => c !== circuit) : s.unwired,
        ...(s.focus === "electricite" ? {} : move(s, "quart")),
      })),
    toggleCircuit: (circuit) =>
      set((s) => ({
        unwired: s.unwired.includes(circuit) ? s.unwired.filter((c) => c !== circuit) : [...s.unwired, circuit],
        circuit: s.circuit === circuit ? null : s.circuit,
      })),
    toggle: (key) => set((s) => ({ [key]: !s[key] })),
    setHullMode: (mode) => set({ bare: mode === "nue", shell: mode === "transparente" ? 28 : 100, skeleton: false }),
    setSlipping: (slipping) => set({ slipping }),
    setZone: (zone) =>
      set((s) => ({
        ...travel(s, zone ? ZONE_AXLE[zone] : s.focus),
        zone,
        circuit: null,
        section: null,
        selected: s.selected !== null && (zone === null || ZONE_BODIES[zone].has(bodyOf(s.selected))) ? s.selected : null,
        ...move(s, "quart"),
      })),
    // Changer de rapport met la chaîne en marche si elle était arrêtée.
    setGear: (gear) =>
      set((s) =>
        s.anim && ["transmission", "embrayage", "virage", "joints"].includes(s.anim)
          ? { gear, held: false }
          : { gear, anim: "transmission", playing: true, held: false, manual: 0, explode: INITIAL.explode, isolated: null },
      ),
    setSection: (section) =>
      set((s) => {
        if (!section) return { section, isolated: null, ...move(s, "quart") };
        const axle = SECTION_AXLES[section][0];
        const next = travel(s, offers(s.focus, section) ? s.focus : axle);
        return {
          ...next,
          zone: SECTION_ZONE[section] && ZONE_AXLE[SECTION_ZONE[section]] === next.focus ? SECTION_ZONE[section] : null,
          section,
          // Ces coupes suivent un mécanisme en place : elles n'ont de sens que montées.
          ...(section === "amortisseur" || section === "tambour" ? {} : { explode: INITIAL.explode }),
          ...move(s, SECTION_VIEW[section]),
        };
      }),
    setAnim: (anim) =>
      set((s) => {
        if (!anim) return { anim: null, playing: false, held: false, manual: 0 };
        const keepSection = s.section !== null && SECTION_ANIMS[s.section].includes(anim);
        const own = s.focus !== "complet" && s.focus !== "simulations" ? ANIM_VIEW[s.focus][anim] : undefined;
        const view = own ?? "quart";
        const still = keepSection || (!own && STEADY.includes(s.focus) && s.section === null && s.isolated === null);
        return {
          anim,
          playing: true,
          held: false,
          manual: 0,
          explode: INITIAL.explode,
          isolated: null,
          section: keepSection ? s.section : null,
          // Le chemin d'efforts part des roues : les organes et l'intérieur de la caisse doivent se voir.
          ...(s.focus === "structure" ? { bare: false, skeleton: false, shell: Math.min(s.shell, 45) } : {}),
          ...(still ? {} : move(s, view)),
        };
      }),
    setPlaying: (playing) => {
      if (useWorkshop.getState().focus === "simulations") sim.playing = playing;
      set({ playing, held: false });
    },
    setSpeed: (speed) => {
      if (useWorkshop.getState().focus === "simulations") sim.rate = speed;
      set({ speed });
    },
    setManual: (manual) => set({ manual, playing: false, held: false }),
    hold: (manual) => set({ manual, playing: false, held: true }),
    steerTo: (value) =>
      set((s) => ({
        anim: s.anim === "virage" ? "virage" : "direction",
        playing: false,
        held: false,
        manual: Math.min(100, Math.max(-100, value)),
        explode: INITIAL.explode,
        section: s.section && SECTION_ANIMS[s.section].includes("direction") ? s.section : null,
      })),
    pressTo: (value) =>
      set((s) => ({
        anim: "freinage",
        playing: false,
        held: false,
        manual: Math.min(100, Math.max(0, value)),
        explode: INITIAL.explode,
        section: s.section && SECTION_ANIMS[s.section].includes("freinage") ? s.section : null,
      })),
    goTo: (view, part) => set((s) => move(s, view, part ?? null)),
    reset: () => {
      resetSim("A", "demo");
      sim.playing = false;
      setAssist(true);
      set((s) => ({ ...INITIAL, focus: s.focus === "simulations" ? "simulations" : "avant", ...move(s, "quart") }));
    },
    setScenario: (scenario) => {
      resetSim(scenario, useWorkshop.getState().driveMode);
      sim.playing = true;
      set((s) => ({ scenario, playing: true, held: false, manual: 0, ...move(s, s.simView === "conducteur" ? "conducteur" : "quart") }));
    },
    setDriveMode: (driveMode) => {
      const current = useWorkshop.getState().scenario;
      const scenario = driveMode === "interactif" && STATIONARY.includes(current) ? "B" : current;
      resetSim(scenario, driveMode);
      sim.mode = driveMode;
      sim.playing = true;
      if (driveMode === "interactif") setSimInput({ seated: true, belt: true });
      set({ scenario, driveMode, playing: true, cameraOrbit: false });
    },
    beginDrive: () => {
      useWorkshop.getState().setFocus("simulations");
      useWorkshop.getState().setDriveMode("interactif");
      useWorkshop.getState().setSimView("conducteur");
    },
    setCameraOrbit: (cameraOrbit) => set({ cameraOrbit }),
    setAssistClutch: (assistClutch) => {
      setAssist(assistClutch);
      set({ assistClutch });
    },
    setSimView: (simView) =>
      set((s) => {
        const info = scenarioOf(s.scenario);
        const section = simView === "coupe" ? (info.section ?? "moteurLong") : null;
        const chassis = simView === "route" ? 42 : simView === "conducteur" ? 88 : simView === "mecanique" ? 16 : simView === "coupe" ? 12 : 28;
        const body = simView === "route" || simView === "conducteur";
        const explode =
          simView === "eclate"
            ? (Object.fromEntries(AXLES.map((a) => [a, 55])) as Record<Axle, number>)
            : INITIAL.explode;
        const view = simView === "conducteur" ? "conducteur" : simView === "coupe" && info.section === "differentiel" ? "coupeDifferentiel" : simView === "coupe" && info.section === "turbo" ? "coupeTurbo" : simView === "coupe" && info.section === "injecteur" ? "coupeInjecteur" : simView === "coupe" ? "moteurLong" : simView === "mecanique" ? "cote" : "quart";
        return { simView, chassis, body, section, explode, open: simView !== "route", ...move(s, view) };
      }),
    setSound: (sound) => set({ sound }),
    setVolume: (volume) => set({ volume: Math.min(100, Math.max(0, volume)) }),
    seekScenario: (time) => {
      seekSim(time);
      sim.playing = false;
      set({ manual: time, playing: false, held: true });
    },
  };
});

/** Traverse et bras tirés : un seul ensemble soudé, jamais montré en morceaux. */
export const WELDED = [rear(1), rear(2)];

/** Objets de la caisse, dont la chapelle et les paliers communs aux trains roulants. */
const HULL_BODIES = new Set(PARTS.filter((p) => axleOf(p.id) === "structure").flatMap((p) => bodiesOf(p.id)));
/** Longerons, bas de caisse et traverses. */
const SKELETON = [3, 4, 5, 7, 8, 9].map(hull);
/** Côtés de caisse et pavillon : ailleurs, la silhouette de carrosserie en tient lieu. */
const SUPERSTRUCTURE = hull(19);
const ANCHORS = [13, 14, 15, 16, 17].map(hull);
export const isHull = (body: number) => axleOf(body) === "structure";

/** Opacité demandée pour la caisse, de 0 à 1, selon l'onglet. */
export function hullLevel(s: WorkshopState) {
  if (s.focus === "structure") return s.shell / 100;
  if (s.focus === "soubassement") return s.under / 100;
  if (s.focus === "simulations") return (s.simView === "mecanique" || s.simView === "coupe" ? Math.min(s.chassis, 18) : s.chassis) / 100;
  // La direction et le freinage s'observent à travers la caisse : elle s'efface davantage.
  const dim = s.focus !== "avant" && s.focus !== "arriere" && s.focus !== "complet" && s.chassis < 97 ? 0.6 : 1;
  return (s.chassis / 100) * dim;
}

/** Pièces écartées des vues en coupe car elles cachent le mécanisme. */
const SECTION_HIDDEN: Record<Section, number[]> = {
  amortisseur: [18, 28, 29],
  tambour: [rear(23), rear(24)],
  // L'arbre intermédiaire passe devant le pignon quand on regarde dans son axe.
  // Une canalisation de frein passe aussi juste devant la caméra.
  cremaillere: [steer(5), steer(6), steer(7), steer(8), brake(10)],
  // Vue depuis la droite : la jambe de force droite passerait devant le maître-cylindre.
  servo: [5, 6, 7, 8, 9, 10, 18, 19, 20, 28, 29, steer(5), steer(6), steer(7), steer(8), brake(5), brake(32)],
  // Le porte-fusée et le bas de la suspension masqueraient le piston, vu par-dessous.
  etrier: [2, 3, 4, 5, 11, 13, 17, 22, 23, 27, 28, 29, brake(30), STEERING_ARM],
  embrayage: [],
  boite: [],
  differentiel: [],
  joint: [],
  moteurLong: [],
  moteurTrans: [],
  turbo: [],
  pompeHP: [],
  injecteur: [],
};
const ENGINE_INSIDE = partsOf("moteur").flatMap((p) => bodiesOf(p.id));
const TIMING = [1, 2, 3, 4, 5, 6, 7].map(sys);
/** Les coupes de la transmission ne montrent que leur propre mécanisme. */
const SECTION_ONLY: Partial<Record<Section, Set<number>>> = {
  embrayage: new Set([...ZONE_BODIES.embrayage].filter((id) => !CASTINGS.includes(id))),
  boite: new Set([...ZONE_BODIES.boite, drive(17)]),
  differentiel: new Set([...ZONE_BODIES.differentiel, drive(14), drive(15)]),
  joint: new Set([12, ...[37, 40, 41, 42, 43, 44, 45, 46, 47, 48].map(drive)]),
  moteurLong: new Set([...ENGINE_INSIDE.filter((id) => id !== motor(38)), ...TIMING, sys(20), sys(41)]),
  moteurTrans: new Set([...ENGINE_INSIDE.filter((id) => id !== motor(38) && id !== drive(2)), sys(20), sys(37), sys(41), sys(51)]),
  turbo: new Set([28, 29, 30, 31, 32, 33].map(sys)),
  pompeHP: new Set([4, 14, 15].map(sys)),
  injecteur: new Set([sys(20), sys(21), motor(17), motor(12)]),
};

/** Pièces rendues translucides pour laisser voir le frein pendant son animation. */
const DRUM_COVER = [rear(14), rear(23), rear(24)];
const GHOSTS: Partial<Record<Anim, number[]>> = {
  freinage: [28, 29, ...DRUM_COVER],
  abs: [28, 29, ...DRUM_COVER],
  stationnement: DRUM_COVER,
};
/** Carters traversés du regard dans la vue transparente du freinage. */
const BRAKE_COVERS = new Set([25, rear(14), brake(3), brake(31), brake(32)]);
const BRAKE_BODIES = new Set(PARTS.filter((p) => axleOf(p.id) === "freinage").flatMap((p) => bodiesOf(p.id)));

/** Pièce montrée en transparence autour d'une partie isolée dont elle ne se sépare pas. */
const weldedTo = (s: WorkshopState, id: number) =>
  s.isolated !== null &&
  s.isolated !== id &&
  ((WELDED.includes(id) && WELDED.includes(s.isolated)) || FUSED.get(s.isolated) === id);

const DRIVELINE_BODIES = new Set(PARTS.filter((p) => axleOf(p.id) === "transmission").flatMap((p) => bodiesOf(p.id)));
const isDriveline = (id: number) => axleOf(id) === "transmission";

/** Onglets mécaniques et électriques : chacun montre ses pièces et un décor translucide. */
type Deep = "moteur" | "distribution" | "injection" | "air" | "refroidissement" | "echappement" | "soubassement" | "electricite" | "habitacle";
const DEEP: Deep[] = ["moteur", "distribution", "injection", "air", "refroidissement", "echappement", "soubassement", "electricite", "habitacle"];
const isDeep = (focus: Focus): focus is Deep => (DEEP as Focus[]).includes(focus);
/** Objets ajoutés après les trains, la direction, le freinage et la caisse. */
const isLate = (id: number) => isDriveline(id) || isDeep(axleOf(id));
const OWN = Object.fromEntries(DEEP.map((axle) => [axle, new Set(partsOf(axle).flatMap((p) => bodiesOf(p.id)))])) as Record<Deep, Set<number>>;
const CONTEXT: Record<Deep, Set<number>> = {
  moteur: new Set([3, 5, 14, 15, 16].map(drive)),
  distribution: new Set([...CASTINGS, motor(6), motor(19), motor(37)]),
  injection: new Set([...CASTINGS, motor(12)]),
  air: new Set([...CASTINGS, sys(51)]),
  refroidissement: new Set(CASTINGS),
  echappement: new Set([...CASTINGS, ...[28, 30, 33].map(sys)]),
  soubassement: new Set([...CASTINGS, drive(14), drive(15), ...[13, 14, 28, 29, 51].map(sys), ...[3, 8, 9, 31, 32, 37, 38].map(brake)]),
  electricite: new Set([...CASTINGS, drive(14), drive(15), drive(2), 28, 29, rear(23), rear(24), steer(5), steer(8), brake(1), brake(9), brake(37), ...[3, 9, 14, 17, 20, 37, 44, 49].map(sys)]),
  habitacle: new Set([steer(6), steer(7), brake(2), brake(9), drive(11), drive(12), drive(31), sys(49), elec(16), elec(19), elec(29), elec(57), elec(75), elec(76), elec(83)]),
};
/** Trains roulants, direction et freins de roue : visibles autour du soubassement, sauf demande contraire. */
const isGear = (id: number) => ["avant", "arriere", "direction", "freinage"].includes(axleOf(id));
/** Carters rendus translucides pour laisser voir le mécanisme. */
const DEEP_COVERS = new Set([...CASTINGS, motor(36), sys(8), sys(41), elec(6)]);
const CIRCUIT_BODIES = Object.fromEntries(
  Object.entries(CIRCUIT_PARTS).map(([c, list]) => [c, new Set(list.flatMap((n) => bodiesOf(elec(n))))]),
) as Record<Circuit, Set<number>>;
/** EL-25 et EL-87 dessinent eux-mêmes le circuit de communication. */
const LINES = [25, 87].map(elec);
/** Organes du train avant gardés autour de la transmission. */
const AROUND = new Set([1, 2, 4, 5, 6, 11, 13, 21, 22, 23, GAITERS, PINION, STEERING_ARM]);
/** Carters, soufflets et roues traversés du regard. */
const DRIVELINE_COVERS = new Set([28, 29, ...[14, 15, 43, 45].map(drive)]);

export function isShown(s: WorkshopState, id: number) {
  if (s.isolated !== null) return bodiesOf(s.isolated).includes(id) || weldedTo(s, id);
  if (s.hidden.includes(id)) return false;
  if (designates(s.selected, id)) return true;
  if (s.section) {
    const only = SECTION_ONLY[s.section];
    return only ? only.has(id) : !isHull(id) && !isLate(id) && !SECTION_HIDDEN[s.section].includes(id);
  }
  if (isDeep(s.focus)) {
    const { focus } = s;
    if (LINES.includes(id) && s.unwired.includes("communication")) return false;
    if (isHull(id)) return id !== SUPERSTRUCTURE && (!s.zone || focus === "soubassement" || focus === "electricite" || focus === "habitacle") && hullLevel(s) > 0.005;
    if (s.circuit) return CIRCUIT_BODIES[s.circuit].has(id);
    if (s.zone) return ZONE_BODIES[s.zone].has(id);
    if (OWN[focus].has(id) || CONTEXT[focus].has(id)) return true;
    return focus === "soubassement" && s.trains && isGear(id);
  }
  if (s.focus === "transmission") {
    if (s.zone) return ZONE_BODIES[s.zone].has(id);
    if (!isHull(id) && !DRIVELINE_BODIES.has(id) && !AROUND.has(id)) return false;
  } else if (isLate(id) && s.focus !== "complet" && s.focus !== "simulations") return false;
  if (s.focus === "structure") {
    if (s.bare && !HULL_BODIES.has(id)) return false;
    if (s.skeleton && (s.bare || isHull(id)) && !SKELETON.includes(id)) return false;
  } else if (id === SUPERSTRUCTURE) return false;
  return !isHull(id) || hullLevel(s) > 0.005;
}

/** Dans l'onglet Soubassement, chaque réseau prend sa couleur ; les protections gardent leur matière. */
const TINTS = new Map<number, string>(
  (["carburant", "freins", "cables", "echap", "reseau"] as const).flatMap((zone) => [...ZONE_OWN[zone]].map((id) => [id, NETWORKS[zone].color] as const)),
);
export const tintOf = (focus: Focus, id: number) => (focus === "soubassement" ? (TINTS.get(id) ?? null) : null);

/** L'objet fait partie du repère sélectionné ou survolé. */
export const designates = (marker: number | null, body: number) =>
  marker !== null && bodiesOf(marker).includes(body);

/** Mécanismes entièrement enfermés dans un carter opaque tant que le véhicule complet est assemblé. */
const ENCLOSED = new Set([
  ...[2, 3, 4, 6, 9, 10, 11, 12, 13, 14, 19, 21, 22, 23, 24, 25, 26, 29, 30, 32].map(motor),
  ...[17, 18, 19, 20, 21, 22, 23, 33, 34, 35, 36].map(drive),
]);
/** Inutile à dessiner : la pièce est derrière son carter et rien ne permet de la voir. */
export const isEnclosed = (s: WorkshopState, id: number) =>
  (s.focus === "complet" || (s.focus === "simulations" && s.simView === "route")) && ENCLOSED.has(id) && s.isolated === null && !s.section && s.hidden.length === 0 && !designates(s.selected, id);

export function isGhost(s: WorkshopState, id: number) {
  if (weldedTo(s, id)) return true;
  if (designates(s.selected, id) || s.section || s.isolated !== null || isHull(id)) return false;
  if (isDeep(s.focus)) {
    if (s.circuit) return false;
    if (s.zone ? !ZONE_OWN[s.zone].has(id) : !OWN[s.focus].has(id)) return s.zone !== null || s.focus !== "soubassement" || CONTEXT.soubassement.has(id);
    return s.open && DEEP_COVERS.has(id);
  }
  if (s.focus === "simulations") return (s.simView === "mecanique" || s.simView === "coupe" || s.simView === "eclate") && (DRIVELINE_COVERS.has(id) || CASTINGS.includes(id) || DEEP_COVERS.has(id));
  if (s.focus === "transmission") return !DRIVELINE_BODIES.has(id) || (s.open && (DRIVELINE_COVERS.has(id) || CASTINGS.includes(id)));
  if (s.xray && s.focus === "freinage") return BRAKE_COVERS.has(id) || !BRAKE_BODIES.has(id);
  return s.anim !== null && (GHOSTS[s.anim]?.includes(id) ?? false);
}

/** Pièces toujours repérées dans chaque coupe. */
const SECTION_LABELS: Record<Section, number[]> = {
  amortisseur: [5, 6, 7, 8, 9, 10, 19, 20],
  tambour: [...[7, 8, 9, 14, 15, 16, 17, 18, 19, 22].map(rear), ...[23, 26, 28, 41].map(brake)],
  cremaillere: [21, 22, GAITERS, PINION],
  servo: [1, 2, 3, 4, 7, 8, 9].map(brake),
  etrier: [24, 25, 26, ...[16, 17, 18, 19].map(brake)],
  embrayage: [2, 3, 5, 6, 7, 8, 9, 10, 11, 16].map(drive),
  boite: [16, 17, 18, 19, 20, 21, 22, 23].map(drive),
  differentiel: [32, 33, 34, 35, 36, 37, 38, 39].map(drive),
  joint: [12, ...[40, 42, 43, 44, 45, 48].map(drive)],
  moteurLong: [1, 2, 6, 9, 12, 17, 18, 19, 21, 27, 29, 30].map(motor),
  moteurTrans: [...[1, 9, 12, 14, 17, 19, 21, 24, 26, 27].map(motor), sys(20)],
  turbo: [28, 29, 30, 31, 32, 33].map(sys),
  pompeHP: [4, 14, 15].map(sys),
  injecteur: [sys(20), sys(21), motor(12), motor(17)],
};

const CUT_BY = new Map<number, Section>([
  ...SECTION_LABELS.cremaillere.map((b) => [b, "cremaillere"] as const),
  ...SECTION_LABELS.servo.map((b) => [b, "servo"] as const),
  ...SECTION_LABELS.etrier.map((b) => [b, "etrier"] as const),
  ...[23, 26, 28, 41].map((n) => [brake(n), "tambour"] as const),
  [12, "joint"],
  ...PARTS.filter((p) => isDriveline(p.id)).map((p) => [p.id, SECTION_OF_ZONE[zoneOf(p.id) ?? "boite"] ?? "boite"] as const),
  ...PARTS.filter((p) => isDeep(axleOf(p.id)) && axleOf(p.id) !== "habitacle").map((p) => [p.id, "moteurLong"] as const),
  ...[28, 29, 30, 31, 32, 33].map((n) => [sys(n), "turbo"] as const),
  ...[4, 14, 15].map((n) => [sys(n), "pompeHP"] as const),
]);
/** Carters et arbres communs à plusieurs coupes de la transmission. */
const CUT_ALSO = new Map<number, Section[]>([
  [drive(14), ["embrayage", "boite", "differentiel"]],
  [drive(15), ["boite", "differentiel"]],
  [drive(33), ["differentiel"]],
  [drive(43), ["joint", "differentiel"]],
  [drive(2), ["moteurLong"]],
  ...PARTS.filter((p) => axleOf(p.id) === "moteur").map((p): [number, Section[]] => [p.id, ["moteurTrans", "injecteur"]]),
  ...[20, 21, 37, 41, 51].map((n): [number, Section[]] => [sys(n), ["moteurTrans", "injecteur"]]),
]);
/** Coupe qui s'applique à un objet, selon celle qui est affichée. */
export const sectionOf = (body: number, active: Section | null = null): Section =>
  (active && CUT_ALSO.get(body)?.includes(active) ? active : null) ??
  CUT_BY.get(body) ?? (axleOf(body) === "arriere" ? "tambour" : "amortisseur");

export function isLabelled(s: WorkshopState, id: number) {
  const body = bodyOf(id);
  if (!isShown(s, body)) return false;
  if (s.selected === id) return true;
  // Un seul repère par objet : celui de la sélection, sinon celui de l'onglet affiché.
  if (s.selected !== null && bodyOf(s.selected) === body) return false;
  if (markerOf(body, s.focus) !== id) return false;
  if (s.section && SECTION_LABELS[s.section].includes(body)) return true;
  if (s.mounts && s.focus === "structure" && ANCHORS.includes(id)) return true;
  return s.labels && covers(s.focus, axleOf(id)) && !weldedTo(s, id);
}
