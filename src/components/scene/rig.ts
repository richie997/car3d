import { MathUtils, Object3D, Plane } from "three";
import {
  absAt,
  caliperPlane,
  createAbs,
  createHose,
  createPedal,
  servoPlane,
  solveFrontHose,
  solvePedal,
  solveRearHose,
  type Wheel,
  WHEELS,
} from "@/lib/brakes";
import { createPose, LIMITS, solveSide, strutPlane } from "@/lib/kinematics";
import { createRearPose, drumPlane, HUMP, humpLift, REAR_LIMITS, REAR_Z, solveRear, TYRE_RADIUS } from "@/lib/rear";
import { createSteering, rackPlane, solveSteering } from "@/lib/steering";
import {
  boxPlane,
  clutchPlane,
  cornerSplit,
  createDrive,
  createShaft,
  diffPlane,
  FINAL,
  gateOf,
  jointPlane,
  LINE,
  meshAngle,
  ratioOf,
  REVERSE,
  sequenceAt,
  sleevesOf,
  solveClutch,
  solveShaft,
} from "@/lib/driveline";
import { crossPlane, injectorPlane, lengthPlane, pumpPlane, turboPlane } from "@/lib/engine";
import { DROP } from "@/lib/structure";
import { type Lamp, lightStep, lockAt, startAt, type Telltale, telltaleStep } from "@/lib/wiring";
import { type Axle, AXLES } from "@/lib/parts";
import { HIGH_RPM, resetSim, sim, stepSim } from "@/lib/driveSim";
import type { Anim, WorkshopState } from "@/lib/store";

/**
 * État instantané du mécanisme, modifié à chaque image hors de React.
 * Les composants 3D et l'afficheur le lisent ; seul `stepRig` l'écrit.
 */
export const rig = {
  explode: Object.fromEntries(AXLES.map((axle) => [axle, 0])) as Record<Axle, number>,
  left: createPose(),
  right: createPose(),
  rearLeft: createRearPose(),
  rearRight: createRearPose(),
  steering: createSteering(),
  /** Plans de coupe ; celui de la crémaillère est fixe et commun aux deux côtés. */
  planes: {
    amortisseur: { left: new Plane(), right: new Plane() },
    tambour: { left: new Plane(), right: new Plane() },
    cremaillere: { left: rackPlane(), right: rackPlane() },
    servo: { left: servoPlane(), right: servoPlane() },
    etrier: { left: new Plane(), right: new Plane() },
    embrayage: { left: clutchPlane(), right: clutchPlane() },
    boite: { left: boxPlane(), right: boxPlane() },
    differentiel: { left: diffPlane(), right: diffPlane() },
    joint: { left: new Plane(), right: new Plane() },
    moteurLong: { left: lengthPlane(), right: lengthPlane() },
    moteurTrans: { left: crossPlane(), right: crossPlane() },
    turbo: { left: turboPlane(), right: turboPlane() },
    pompeHP: { left: pumpPlane(), right: pumpPlane() },
    injecteur: { left: injectorPlane(), right: injectorPlane() },
  },
  /** Rotation du turbo et du ventilateur, puis état du démarrage. */
  turbo: 0,
  fan: 0,
  start: startAt(0),
  /** Lampes et voyants, de 0 à 1 ; angle d'essuyage ; verrouillage ; chauffe des bougies. */
  lamps: {} as Partial<Record<Lamp, number>>,
  dash: {} as Partial<Record<Telltale, number>>,
  wipe: 0,
  lock: 0,
  /** Habitacle : réglages, ouvrants et pédale d'accélérateur, de 0 à 1. */
  cabin: { slide: 0, recline: 0, height: 0, fold: 0, glove: 0, glass: 0, throttle: 0 },
  glow: 0,
  /** Embrayage, boîte et différentiel, puis demi-arbres. */
  drive: createDrive(),
  shaftL: createShaft(),
  shaftR: createShaft(),
  pedal: createPedal(),
  hoses: { fl: createHose(), fr: createHose(), rl: createHose(), rr: createHose() },
  travelL: 0,
  travelR: 0,
  rearL: 0,
  rearR: 0,
  /** Position longitudinale de la bosse par rapport à l'essieu arrière. */
  hump: HUMP.reach as number,
  /** Braquage demandé au volant, de -1 à 1, puis course de crémaillère qui en résulte. */
  steer: 0,
  rack: 0,
  brake: 0,
  /** Pression relative dans le frein de chaque roue ; elle ne diffère de `brake` que sous l'ABS. */
  line: { fl: 0, fr: 0, rl: 0, rr: 0 } as Record<Wheel, number>,
  wheelSpeed: { fl: 0, fr: 0, rl: 0, rr: 0 } as Record<Wheel, number>,
  spins: { fl: 0, fr: 0, rl: 0, rr: 0 } as Record<Wheel, number>,
  abs: createAbs(),
  /** Régulation en cours, puis rotation du moteur de pompe. */
  regulating: false,
  pumpSpin: 0,
  /** Serrage du frein de stationnement, de 0 à 1. */
  park: 0,
  heat: 0,
  /** Vitesse de roue relative, de 0 à 1. */
  speed: 0,
  /** Position de l'animation en cours, de -1 à 1. */
  value: 0,
  phase: 0,
  mode: null as Anim | null,
};

/** Objet 3D principal de chaque repère, pour cadrer la caméra. */
export const partObjects = new Map<number, Object3D>();

const PERIOD: Record<Anim, number> = {
  suspension: 4,
  direction: 6,
  bosse: 5,
  roulis: 5,
  freinage: 8,
  abs: 14,
  stationnement: 6,
  efforts: 7,
  transmission: 10,
  embrayage: 9,
  rapports: 38,
  virage: 12,
  joints: 8,
  cycle: 18,
  distribution: 14,
  huile: 14,
  injection: 14,
  air: 12,
  refroidissement: 12,
  echappement: 12,
  demarrage: 22,
  eclairage: 24,
  essuyage: 2.6,
  verrouillage: 9,
  voyants: 16,
  diagnostic: 8,
  sieges: 6,
  banquette: 5,
  pedales: 5,
  boiteGants: 4,
  vitres: 5,
  plafonnier: 4,
};

/** Cycles moteur complets, de deux tours chacun, pendant une période : l'angle se referme sans saut. */
const CYCLES: Partial<Record<Anim, number>> = { cycle: 2, distribution: 2, huile: 2, injection: 2, air: 3, refroidissement: 3, echappement: 3, voyants: 0 };
/** Parcours continus de 0 à 1. */
const STREAMS: Anim[] = [...(Object.keys(CYCLES) as Anim[]), "demarrage", "eclairage", "essuyage", "verrouillage", "diagnostic"];

/** Cycle de freinage : roulage, pression, arrêt, relâchement. */
function brakeCycle(t: number) {
  if (t < 0.3) return 0;
  if (t < 0.42) return (t - 0.3) / 0.12;
  if (t < 0.8) return 1;
  if (t < 0.88) return 1 - (t - 0.8) / 0.08;
  return 0;
}

/** Cycle du levier : repos, serrage, maintien, desserrage. */
function parkCycle(t: number) {
  if (t < 0.12) return 0;
  if (t < 0.35) return (t - 0.12) / 0.23;
  if (t < 0.7) return 1;
  if (t < 0.88) return 1 - (t - 0.7) / 0.18;
  return 0;
}

/** Pédale d'embrayage : relâchée, enfoncée, maintenue, relâchée progressivement. */
function clutchCycle(t: number) {
  if (t < 0.2) return 0;
  if (t < 0.34) return (t - 0.2) / 0.14;
  if (t < 0.64) return 1;
  if (t < 0.86) return 1 - (t - 0.64) / 0.22;
  return 0;
}

function valueAt(anim: Anim, phase: number) {
  if (anim === "embrayage") return clutchCycle(phase);
  if (anim === "rapports") return phase;
  if (anim === "transmission") return 0.7;
  if (anim === "freinage") return brakeCycle(phase);
  if (anim === "stationnement") return parkCycle(phase);
  // La bosse défile à vitesse constante, de l'avant vers l'arrière.
  if (anim === "bosse") return phase * 2 - 1;
  if (anim === "abs" || STREAMS.includes(anim)) return phase;
  if (anim === "sieges" || anim === "banquette" || anim === "pedales" || anim === "boiteGants" || anim === "vitres" || anim === "plafonnier") return (1 - Math.cos(phase * Math.PI * 2)) / 2;
  // Le tracé s'arrête un instant une fois arrivé dans la caisse.
  if (anim === "efforts") return Math.min(1, phase * 1.3);
  return Math.sin(phase * Math.PI * 2);
}

export const oneWay = (anim: Anim) =>
  STREAMS.includes(anim) || ["freinage", "stationnement", "abs", "efforts", "transmission", "embrayage", "rapports", "sieges", "banquette", "pedales", "boiteGants", "vitres", "plafonnier"].includes(anim);

/** Animations où le moteur tourne. */
export const DRIVES: Anim[] = ["transmission", "embrayage", "rapports", "virage", "joints"];
const STEERS: Anim[] = ["direction", "virage", "joints"];
/** Vitesse visuelle du moteur, en radians par seconde. */
export const ENGINE = 9;

/**
 * Moteur, embrayage, boîte et différentiel. Les vitesses sont relatives et lisibles, sans loi moteur.
 * Un changement de rapport passe toujours par l'embrayage, et attend que la voiture ralentisse s'il le faut.
 */
function stepDrive(s: WorkshopState, val: number, dt: number) {
  const { damp } = MathUtils;
  const d = rig.drive;
  const w = d.omega;
  const on = s.anim !== null && DRIVES.includes(s.anim);
  const time = on && s.held ? 0 : dt * s.speed;

  const wanted = !on ? 0 : s.anim === "rapports" ? sequenceAt(val) : s.gear;
  let press = s.anim === "embrayage" ? val : 0;
  if (!on) d.gear = 0;
  else if (wanted !== d.gear) {
    press = 1;
    const ratio = ratioOf(wanted);
    const input = ratio === 0 ? 0 : w.crown / ratio;
    if (input < -0.6 || input > 14) w.crown = damp(w.crown, 0, 2.5, time);
    else if (d.press > 0.92) d.gear = wanted;
  } else if (Math.abs(d.gate.z - gateOf(d.gear).z) > 0.08) press = 1;
  d.press = damp(d.press, press, s.anim === "embrayage" && press === val ? 16 : 8, on ? time : dt);
  if (d.press < 1e-4) d.press = 0;
  solveClutch(d.press, d.clutch);

  const gate = gateOf(d.gear);
  const slots = sleevesOf(d.gear);
  const slide = on ? time : dt;
  d.gate.x = damp(d.gate.x, gate.x, 10, slide);
  d.gate.z = damp(d.gate.z, gate.z, 8, slide);
  for (const key of ["low", "mid", "high", "reverse"] as const) d.sleeves[key] = damp(d.sleeves[key], slots[key], 8, slide);

  const throttle = !on ? 0 : s.anim === "transmission" ? 0.15 + 0.85 * val : 0.6;
  w.engine = damp(w.engine, throttle * ENGINE, 4, on ? time : dt);
  const grip = d.clutch.coupling;
  const ratio = ratioOf(d.gear);
  if (ratio !== 0) {
    w.crown = grip > 0.02 ? damp(w.crown, w.engine * ratio, 3 * grip, time) : damp(w.crown, 0, 0.3, time);
    // Le synchroniseur amène l'arbre primaire à la vitesse imposée par les roues.
    const synced = w.crown / ratio;
    w.input = Math.abs(w.input - synced) < 0.05 ? synced : damp(w.input, synced, 12, time);
  } else {
    w.crown = damp(w.crown, 0, 0.5, on ? time : dt * 10);
    w.input = grip > 0.02 && on ? damp(w.input, w.engine, 6 * grip, time) : damp(w.input, 0, on ? 1.2 : 6, on ? time : dt);
  }
  d.windup = damp(d.windup, on ? grip * throttle * 0.1 : 0, 6, slide);

  const steer = (Math.abs(rig.left.steerAngle) + Math.abs(rig.right.steerAngle)) / 2;
  d.split = on ? cornerSplit(steer, rig.rack, -REAR_Z) : 0;
  d.engine += w.engine * time;
  d.input += w.input * time;
  if (on) {
    for (const wheel of WHEELS) rig.spins[wheel] += w.crown * (1 + (wheel.endsWith("l") ? d.split : -d.split)) * time;
  }
}

/** Angle demandé au vilebrequin par une animation du moteur ou du démarrage. */
const crankAt = (anim: Anim, v: number) => (anim === "demarrage" ? startAt(v).crank : (CYCLES[anim] ?? 0) * 4 * Math.PI * v);

/** Moteur seul, boîte au point mort : l'arbre primaire suit, les roues ne tournent pas. */
function stepEngine(s: WorkshopState, val: number, dt: number) {
  const { damp, euclideanModulo } = MathUtils;
  const d = rig.drive;
  if (s.anim && (CYCLES[s.anim] || s.anim === "demarrage")) {
    const round = 4 * Math.PI;
    // Plus court chemin sur un cycle de 720° : le curseur peut revenir en arrière sans tour superflu.
    const gap = euclideanModulo(crankAt(s.anim, val) - d.engine + round / 2, round) - round / 2;
    const step = gap * (1 - Math.exp(-14 * dt));
    d.engine += step;
    d.input += step;
  }
  const blows = s.anim && ["cycle", "air", "echappement"].includes(s.anim);
  rig.turbo = blows ? val * Math.PI * 2 * 30 : rig.turbo;
  rig.fan = s.anim === "refroidissement" ? val * Math.PI * 2 * 18 : rig.fan;

  const start = startAt(s.anim === "demarrage" ? val : 0);
  Object.assign(rig.start, start);
  const heating = s.anim === "demarrage" ? (val > 0.06 && val < 0.62 ? 1 : 0) : s.anim === "voyants" && telltaleStep(val).on.includes("préchauffage") ? 1 : 0;
  rig.glow = damp(rig.glow, heating, 2.5, dt);

  const light = s.anim === "eclairage" ? lightStep(val) : null;
  const lock = lockAt(s.anim === "verrouillage" ? val : 0);
  const beat = !light?.blink || Math.sin(val * Math.PI * 2 * 60) > -0.1;
  for (const lamp of ["position", "croisement", "route", "gauche", "droite", "stop", "recul", "brouillard", "plaque", "plafonnier"] as const) {
    let lit = light?.lamps.includes(lamp) && beat ? 1 : 0;
    if (s.anim === "verrouillage" && (lamp === "gauche" || lamp === "droite") && lock.blink) lit = 1;
    if (lamp === "stop" && rig.brake > 0.05) lit = 1;
    if (lamp === "recul" && d.gear === -1) lit = 1;
    rig.lamps[lamp] = damp(rig.lamps[lamp] ?? 0, lit, 22, dt);
  }
  const step = s.anim === "voyants" ? telltaleStep(val) : null;
  for (const t of ["huile", "charge", "injection", "préchauffage", "frein", "ABS", "airbag", "température"] as const) {
    let on = step?.on.includes(t) ?? false;
    if (s.anim === "demarrage" && start.contact) on = val < 0.12 || t === "frein" || (!start.running && (t === "huile" || t === "charge" || t === "préchauffage"));
    if (t === "frein" && s.anim === "stationnement" && rig.park > 0.1) on = true;
    rig.dash[t] = damp(rig.dash[t] ?? 0, on ? 1 : 0, 18, dt);
  }
  rig.wipe = damp(rig.wipe, s.anim === "essuyage" ? (1 - Math.cos(val * Math.PI * 2)) / 2 : 0, 20, dt);
  rig.lock = damp(rig.lock, lock.locked, 14, dt);
}

/** Le différentiel relie les deux roues : le boîtier tourne à la moyenne des planétaires. */
function linkDrive() {
  const d = rig.drive;
  d.sideL = rig.spins.fl + rig.shaftL.twist;
  d.sideR = rig.spins.fr + rig.shaftR.twist;
  d.crown = (d.sideL + d.sideR) / 2;
  d.output = meshAngle(d.crown, FINAL.crown, FINAL.pinion, LINE.crownToOutput);
  if (d.gear === -1) d.idler = meshAngle(d.input, REVERSE.input, REVERSE.idler, LINE.inputToIdler);
}

/** Applique l'état unique de simulation aux pièces, compteurs et commandes déjà présents. */
function applySim(s: WorkshopState, dt: number) {
  const { damp } = MathUtils;
  sim.playing = s.playing;
  sim.rate = s.speed;
  sim.mode = s.driveMode;
  if (sim.scenario !== s.scenario) resetSim(s.scenario, s.driveMode);
  stepSim(dt);
  rig.travelL = damp(rig.travelL, sim.travel.fl, 14, dt);
  rig.travelR = damp(rig.travelR, sim.travel.fr, 14, dt);
  rig.rearL = damp(rig.rearL, sim.travel.rl, 14, dt);
  rig.rearR = damp(rig.rearR, sim.travel.rr, 14, dt);
  rig.steer = damp(rig.steer, sim.steer, 14, dt);
  rig.rack = solveSteering(rig.steer, rig.steering).rack;
  rig.park = damp(rig.park, sim.park, 14, dt);
  rig.brake = damp(rig.brake, sim.brake, 16, dt);
  rig.speed = Math.min(1, Math.abs(sim.speed) / 2.2);
  for (const w of WHEELS) {
    rig.line[w] = rig.brake;
    rig.wheelSpeed[w] = sim.wheelSpin[w] / 7;
    rig.spins[w] += sim.wheelSpin[w] * dt * (sim.gear === -1 ? -1 : 1);
  }
  const d = rig.drive;
  d.press = damp(d.press, sim.clutch, 12, dt);
  solveClutch(d.press, d.clutch);
  d.gear = sim.gear;
  const gate = gateOf(d.gear);
  const slots = sleevesOf(d.gear);
  d.gate.x = damp(d.gate.x, gate.x, 10, dt);
  d.gate.z = damp(d.gate.z, gate.z, 8, dt);
  for (const key of ["low", "mid", "high", "reverse"] as const) d.sleeves[key] = damp(d.sleeves[key], slots[key], 8, dt);
  d.engine = sim.crank;
  d.omega.engine = (sim.rpm / 60) * Math.PI * 2;
  if (sim.clutch < 0.82) d.input = sim.crank;
  d.omega.input = d.omega.engine * (1 - sim.clutch);
  d.split = cornerSplit((Math.abs(rig.left.steerAngle) + Math.abs(rig.right.steerAngle)) / 2, rig.rack, -REAR_Z);
  rig.turbo += sim.turbo * 28 * dt * s.speed;
  rig.fan += sim.fan * 16 * dt * s.speed;
  rig.glow = damp(rig.glow, sim.glow, 4, dt);
  rig.wipe = damp(rig.wipe, sim.wipe, 18, dt);
  rig.cabin.throttle = damp(rig.cabin.throttle, sim.throttle, 14, dt);
  rig.cabin.slide = damp(rig.cabin.slide, sim.seated ? 0.12 : 0, 8, dt);
  Object.assign(rig.start, {
    key: sim.key,
    contact: sim.contact,
    reading: sim.contact && !sim.running && sim.time < 6,
    allowed: sim.contact,
    engaged: sim.starter ? 1 : 0,
    cranking: sim.starter,
    running: sim.running,
    charging: sim.charging ? 1 : 0,
    charge: sim.fault === "batterie" ? 0.42 : sim.charging ? 0.92 : 0.78,
    speed: Math.min(1, sim.rpm / HIGH_RPM),
    crank: sim.crank,
  });
  for (const lamp of ["position", "croisement", "route", "gauche", "droite", "stop", "recul", "brouillard", "plaque", "plafonnier"] as Lamp[]) {
    let lit = 0;
    if (lamp === "plaque") lit = sim.lamps.position;
    else if (lamp === "plafonnier") lit = sim.seated && !sim.running ? 0.35 : 0;
    else lit = sim.lamps[lamp] ?? 0;
    if (lamp === "stop" && sim.brake > 0.08) lit = 1;
    if (lamp === "recul" && sim.gear === -1) lit = 1;
    rig.lamps[lamp] = damp(rig.lamps[lamp] ?? 0, lit, 22, dt);
  }
  for (const t of ["huile", "charge", "injection", "préchauffage", "frein", "ABS", "airbag", "température"] as Telltale[]) {
    let on = false;
    if (sim.contact && !sim.running) on = t === "huile" || t === "charge" || t === "préchauffage" || t === "frein";
    if (sim.glow > 0.2 && t === "préchauffage") on = true;
    if (sim.park > 0.1 && t === "frein") on = true;
    if (sim.absOn && t === "ABS") on = true;
    if (sim.fault === "batterie" && t === "charge") on = true;
    if (sim.fault === "injection" && t === "injection") on = true;
    if (sim.fault === "temperature" && t === "température") on = true;
    if (sim.fault === "abs" && t === "ABS") on = true;
    if (sim.temp > 0.88 && t === "température") on = true;
    rig.dash[t] = damp(rig.dash[t] ?? 0, on ? 1 : 0, 18, dt);
  }
  rig.value = sim.duration > 0 ? sim.time / sim.duration : 0;
  rig.regulating = sim.absOn;
  solvePedal(Math.max(0, rig.brake), rig.pedal);
  rig.heat = damp(rig.heat, Math.min(1, rig.brake * rig.speed * 1.4), 1.2, dt);
}

export function stepRig(s: WorkshopState, delta: number) {
  const dt = Math.min(delta, 0.05);
  const { damp } = MathUtils;

  if (s.focus === "simulations") {
    applySim(s, dt);
  } else if (s.anim !== rig.mode) {
    rig.mode = s.anim;
    rig.phase = 0;
    rig.value = s.anim === "bosse" ? -1 : 0;
    if (s.anim === "freinage") rig.speed = 1;
  }

  const before = rig.value;
  if (s.focus !== "simulations" && s.anim) {
    if (s.playing) {
      rig.phase = (rig.phase + (dt * s.speed) / PERIOD[s.anim]) % 1;
      rig.value = valueAt(s.anim, rig.phase);
    } else {
      rig.value = oneWay(s.anim) ? Math.max(0, s.manual / 100) : s.manual / 100;
    }
  }

  if (s.focus !== "simulations") {
  const val = rig.value;
  const bounce = s.anim === "suspension" || s.anim === "joints" ? val : 0;
  const sway = s.anim === "roulis" ? val : 0;
  const front = bounce * (bounce > 0 ? LIMITS.bump : LIMITS.droop);
  const back = bounce * (bounce > 0 ? REAR_LIMITS.bump : REAR_LIMITS.droop);
  rig.travelL = damp(rig.travelL, front + sway * LIMITS.roll, 14, dt);
  rig.travelR = damp(rig.travelR, front - sway * LIMITS.roll, 14, dt);
  rig.rearR = damp(rig.rearR, back - sway * REAR_LIMITS.roll, 14, dt);
  if (s.anim === "bosse") {
    // Le pneu suit le profil sans retard, sinon il traverserait la bosse.
    rig.hump = -val * HUMP.reach;
    rig.rearL = humpLift(rig.hump);
    const rolled = val - before;
    if (Math.abs(rolled) < 0.5) for (const w of WHEELS) rig.spins[w] += (rolled * HUMP.reach) / TYRE_RADIUS;
  } else {
    rig.rearL = damp(rig.rearL, back + sway * REAR_LIMITS.roll, 14, dt);
  }
  // Le volant commande ; la crémaillère se déduit de la rotation transmise par les cardans.
  rig.steer = damp(rig.steer, s.anim && STEERS.includes(s.anim) ? val : 0, 14, dt);
  rig.rack = solveSteering(rig.steer, rig.steering).rack;
  rig.park = damp(rig.park, s.anim === "stationnement" ? val : 0, 14, dt);

  const braking = s.anim === "freinage";
  rig.regulating = s.anim === "abs";
  if (rig.regulating) absAt(val, s.slipping, rig.abs);
  rig.brake = damp(rig.brake, braking ? val : rig.regulating ? rig.abs.pedal : s.anim === "pedales" ? val : 0, 16, dt);
  if (rig.regulating) {
    rig.speed = rig.abs.vehicle;
  } else if (braking) {
    // La roue ralentit selon la pression, puis repart quand les plaquettes s'écartent.
    if (rig.brake > 0.05) rig.speed = Math.max(0, rig.speed - rig.brake * 0.42 * dt * s.speed);
    else if (s.playing || s.manual <= 5) rig.speed = Math.min(1, rig.speed + 1.1 * dt * s.speed);
  } else {
    rig.speed = damp(rig.speed, 0, 5, dt);
  }
  for (const w of WHEELS) {
    rig.line[w] = rig.regulating ? damp(rig.line[w], rig.abs.pressure[w], 30, dt) : rig.brake;
    rig.wheelSpeed[w] = rig.regulating ? rig.abs.speed[w] : rig.speed;
    // En pause, l'instant choisi du cycle ABS reste figé.
    const turning = rig.regulating && !s.playing ? 0 : rig.wheelSpeed[w];
    // Pas de retour à zéro : le différentiel fait la moyenne des deux angles avant.
    rig.spins[w] += turning * 7 * dt * s.speed;
  }
  if (rig.regulating && rig.abs.pump && s.playing) rig.pumpSpin = (rig.pumpSpin + 14 * dt * s.speed) % (Math.PI * 2);
  stepDrive(s, val, dt);
  if (s.anim === "pedales") {
    rig.drive.press = val;
    solveClutch(val, rig.drive.clutch);
  }
  stepEngine(s, val, dt);
  const cabinOn = (name: Anim) => (s.anim === name ? val : 0);
  rig.cabin.slide = damp(rig.cabin.slide, cabinOn("sieges"), 10, dt);
  rig.cabin.recline = damp(rig.cabin.recline, cabinOn("sieges"), 10, dt);
  rig.cabin.height = damp(rig.cabin.height, cabinOn("sieges"), 10, dt);
  rig.cabin.fold = damp(rig.cabin.fold, cabinOn("banquette"), 10, dt);
  rig.cabin.glove = damp(rig.cabin.glove, cabinOn("boiteGants"), 12, dt);
  rig.cabin.glass = damp(rig.cabin.glass, cabinOn("vitres"), 10, dt);
  rig.cabin.throttle = damp(rig.cabin.throttle, cabinOn("pedales"), 14, dt);
  if (s.anim === "plafonnier") rig.lamps.plafonnier = damp(rig.lamps.plafonnier ?? 0, val, 16, dt);
  // Le liquide renvoyé par la pompe se sent sous le pied : légère pulsation de la pédale.
  const pulse = rig.regulating && rig.abs.pump ? 0.03 * Math.sin(rig.pumpSpin * 2) : 0;
  solvePedal(Math.max(0, rig.brake + pulse), rig.pedal);
  const heating = rig.brake * rig.speed;
  rig.heat = damp(rig.heat, Math.min(1, heating * 1.4), heating > rig.heat ? 1.6 : 0.6, dt);
  }

  for (const axle of AXLES) {
    const goal = s.explode[axle] / 100;
    const next = damp(rig.explode[axle], goal, 5, dt);
    rig.explode[axle] = Math.abs(next - goal) < 5e-4 ? goal : next;
  }

  // Le côté droit est résolu en miroir : la crémaillère y agit en sens inverse.
  solveSide(rig.travelL, rig.rack, rig.left);
  solveSide(rig.travelR, -rig.rack, rig.right);
  strutPlane(rig.left, 1, rig.planes.amortisseur.left);
  strutPlane(rig.right, -1, rig.planes.amortisseur.right);
  solveShaft(rig.left, rig.shaftL);
  solveShaft(rig.right, rig.shaftR);
  jointPlane(rig.shaftL, 1, rig.planes.joint.left);
  jointPlane(rig.shaftR, -1, rig.planes.joint.right);
  linkDrive();
  solveRear(rig.rearL, rig.rearLeft);
  solveRear(rig.rearR, rig.rearRight);
  drumPlane(rig.rearLeft, rig.planes.tambour.left);
  drumPlane(rig.rearRight, rig.planes.tambour.right);
  caliperPlane(rig.left, 1, rig.planes.etrier.left);
  caliperPlane(rig.right, -1, rig.planes.etrier.right);
  solveFrontHose(rig.left, rig.hoses.fl);
  solveFrontHose(rig.right, rig.hoses.fr);
  solveRearHose(rig.rearLeft, rig.hoses.rl);
  solveRearHose(rig.rearRight, rig.hoses.rr);
}

/** Éclatement le plus avancé : règle le lever de caisse et le sol. */
export const maxExplode = () => Math.max(...Object.values(rig.explode));

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Descente des trains roulants sous la caisse, dans l'éclaté de structure. */
export const gearDrop = () => -DROP * smooth(rig.explode.structure);

/** Lever de la caisse quand un train est éclaté ; la direction s'éclate dans l'habitacle, sans la soulever. */
export function chassisLift() {
  const t = Math.min(1, Math.max(0, (Math.max(rig.explode.avant, rig.explode.arriere) - 0.25) / 0.7));
  return 9.2 * smooth(t);
}
