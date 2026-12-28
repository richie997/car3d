import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import {
  createPose,
  LIMITS,
  LINK_LENGTH,
  PT,
  solveSide,
  STRUT_AXIS,
  TIE_LENGTH,
} from "../src/lib/kinematics.ts";
import {
  absAt,
  BPT,
  createAbs,
  createHose,
  createPedal,
  HOSE,
  hoseLength,
  ROD_LENGTH,
  solveFrontHose,
  solvePedal,
  solveRearHose,
  WHEELS,
} from "../src/lib/brakes.ts";
import {
  AXES,
  cornerSplit,
  createClutch,
  createShaft,
  FINAL,
  FORK,
  FORWARD,
  GEARS,
  HALF,
  HALF_LENGTH,
  LINE,
  meshAngle,
  PER_TOOTH,
  ratioOf,
  REVERSE,
  sleevesOf,
  solveClutch,
  solveShaft,
  TEETH,
} from "../src/lib/driveline.ts";
import { accessoryLoop, BELT, beltLoop, CAM, chainLoop, CRANK, CYLINDERS, geared, LAG, liftOf, phaseOf, slider, strokeOf } from "../src/lib/engine.ts";
import { AXLES, axleOf, bodiesOf, bodyOf, brake, code, drive, elec, FUSED, GAITERS, hab, hull, markerOf, motor, PARTS, partsOf, piecesOf, PINION, rear, searchParts, steer, STEERING_ARM, sys, twinOf, twinsOf, wholeOf } from "../src/lib/parts.ts";
import { CIRCUIT_KEYS, CIRCUIT_PARTS, LIGHT_STEPS, lightStep, START_STEPS, startAt, startStep, TELLTALE_STEPS, telltaleStep, UNITS, WIRES } from "../src/lib/wiring.ts";
import { LOAD_PATHS, MOUNTS, stepAt } from "../src/lib/structure.ts";
import { createRearPose, HUMP, humpLift, onArm, REAR_LIMITS, RPT, solveRear } from "../src/lib/rear.ts";
import {
  COLUMN_AXIS,
  createSteering,
  PINION_AXIS,
  PINION_RADIUS,
  SHAFT_AXIS,
  solveSteering,
  WHEEL_LOCK,
} from "../src/lib/steering.ts";
import { DIAG_CASES, dashOf, demoInput, resetSim, SCENARIOS, seekSim, setSimInput, sim, STATIONARY, stepSim } from "../src/lib/driveSim.ts";
import { animsOf, type Focus, FOCUS_ANIMS, hullLevel, isGhost, isHull, isLabelled, isShown, offers, type Section, SECTION_AXLES, useWorkshop, WELDED, ZONE_AXLE, ZONE_GROUP, ZONES, zonesOf } from "../src/lib/store.ts";

const near = (a: number, b: number, msg: string, eps = 1e-6) =>
  assert.ok(Math.abs(a - b) < eps, `${msg}: ${a} != ${b}`);

test("au repos, le modèle est dans sa position d'origine", () => {
  const p = solveSide(0, 0, createPose());
  for (const value of [p.armAngle, p.compression, p.steerAngle, p.barAngle]) near(value, 0, "repos");
});

test("les liaisons restent fermées sur toute la course", () => {
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      const travel = i > 0 ? (i / 10) * LIMITS.bump : (i / 10) * LIMITS.droop;
      const p = solveSide(travel, (j / 10) * LIMITS.rack, createPose());
      const at = `débattement ${travel}, crémaillère ${j / 10}`;

      near(p.steer.distanceTo(p.rackEnd), TIE_LENGTH, `biellette de direction, ${at}`);
      near(p.barEnd.distanceTo(p.linkFoot), LINK_LENGTH, `liaison de barre, ${at}`);
      near(p.ball.distanceTo(PT.armPivot), PT.ball.distanceTo(PT.armPivot), `triangle, ${at}`);

      // L'axe d'amortisseur porté par le porte-fusée passe par l'appui supérieur.
      const clamp = PT.clamp.clone().sub(PT.ball).applyQuaternion(p.knuckle).add(p.ball);
      const axis = STRUT_AXIS.clone().applyQuaternion(p.knuckle);
      const miss = new Vector3().subVectors(PT.top, clamp).cross(axis).length();
      near(miss, 0, `axe d'amortisseur, ${at}`);
      near(clamp.distanceTo(PT.top), PT.clamp.distanceTo(PT.top) - p.compression, `course, ${at}`);
    }
  }
});

test("les sens de mouvement sont cohérents", () => {
  const up = solveSide(LIMITS.bump, 0, createPose());
  const down = solveSide(-LIMITS.droop, 0, createPose());
  assert.ok(up.compression > 0.7 && down.compression < -0.5);
  assert.ok(Math.sign(up.barAngle) === -Math.sign(down.barAngle));

  // Côté droit résolu en miroir : la crémaillère y agit en sens inverse.
  const left = solveSide(0, LIMITS.rack, createPose());
  const right = solveSide(0, -LIMITS.rack, createPose());
  const deg = (r: number) => (r * 180) / Math.PI;
  console.log("braquage du modèle :", deg(left.steerAngle).toFixed(1), deg(right.steerAngle).toFixed(1));
  console.log("compression :", up.compression.toFixed(3), down.compression.toFixed(3));
  assert.ok(Math.sign(left.steerAngle) === -Math.sign(right.steerAngle));
  assert.ok(Math.abs(deg(left.steerAngle)) > 20 && Math.abs(deg(left.steerAngle)) < 40);
});

test("l'essieu arrière garde ses liaisons sur toute la course", () => {
  const rest = solveRear(0, createRearPose());
  near(rest.angle, 0, "repos arrière");
  near(rest.damperLength, RPT.damperTop.distanceTo(RPT.damperLow), "amortisseur au repos");
  for (let i = -20; i <= 20; i++) {
    const travel = (i / 20) * (i > 0 ? REAR_LIMITS.bump : REAR_LIMITS.droop);
    const p = solveRear(travel, createRearPose());
    const wheel = onArm(RPT.wheel, p.angle, new Vector3());
    near(wheel.y, RPT.wheel.y + travel, `hauteur de roue, ${travel}`);
    near(wheel.distanceTo(RPT.pivot), RPT.wheel.distanceTo(RPT.pivot), `bras, ${travel}`);
    // L'axe de l'amortisseur relie toujours ses deux fixations.
    const top = new Vector3(0, p.damperLength, 0).applyQuaternion(p.damper).add(p.damperLow);
    near(top.distanceTo(RPT.damperTop), 0, `amortisseur, ${travel}`);
    // Dans le modèle, la tige (2,42) reste engagée dans le corps (de 0,17 à 1,95).
    const tip = p.damperLength - 2.42;
    assert.ok(tip > 0.05 && tip < 1.95, `tige à ${tip} pour ${travel}`);
    assert.ok(p.spring > 0.9, `ressort trop comprimé : ${p.spring}`);
    assert.equal(Math.sign(p.angle), Math.sign(i));
  }
});

test("la bosse soulève la roue puis la repose", () => {
  assert.equal(humpLift(HUMP.reach), 0);
  assert.equal(humpLift(-HUMP.reach), 0);
  near(humpLift(0), HUMP.height, "sommet", 1e-3);
  assert.ok(humpLift(0) <= REAR_LIMITS.bump);
});

test("les 463 fiches sont complètes et leurs liaisons valides", () => {
  assert.deepEqual(PARTS.map((p) => p.id), Array.from({ length: 463 }, (_, i) => i + 1));
  assert.equal(partsOf("avant").length, 29);
  assert.equal(partsOf("arriere").length, 24);
  const codes = PARTS.map((p) => code(p.id));
  assert.equal(partsOf("direction").length, 10);
  assert.equal(partsOf("freinage").length, 41);
  assert.equal(partsOf("structure").length, 19);
  assert.equal(partsOf("transmission").length, 51);
  assert.deepEqual((["moteur", "distribution", "injection", "air", "refroidissement", "echappement", "soubassement", "electricite", "habitacle"] as const).map((a) => partsOf(a).length), [38, 8, 17, 14, 11, 8, 30, 88, 75]);
  assert.equal(new Set(codes).size, 463);
  assert.deepEqual([codes[388], codes[462]], ["HA-01", "HA-75"]);
  assert.deepEqual([63, 103, 104, 122, 123, 173].map((i) => codes[i]), ["FR-01", "FR-41", "CA-01", "CA-19", "TR-01", "TR-51"]);
  for (const p of partsOf("structure")) assert.ok(p.joint, `mode d'assemblage de ${code(p.id)}`);
  assert.deepEqual([codes[0], codes[28], codes[29], codes[52], codes[53], codes[62]], ["AV-01", "AV-29", "AR-01", "AR-24", "DIR-01", "DIR-10"]);
  for (const p of PARTS) {
    for (const key of ["name", "role", "position", "principle", "material"] as const) {
      assert.ok(p[key].length > 3, `fiche ${code(p.id)}: ${key}`);
    }
    assert.ok(p.links.length > 0, `fiche ${code(p.id)}: liaisons`);
    for (const l of p.links) {
      assert.ok(l.id !== p.id && PARTS[l.id - 1], `fiche ${code(p.id)} -> ${l.id}`);
      // Direction, freinage et caisse renvoient aussi aux pièces des trains qui les portent.
      const across = axleOf(p.id) !== "avant" && axleOf(p.id) !== "arriere";
      assert.ok(across || axleOf(l.id) === axleOf(p.id), `fiche ${code(p.id)} -> ${code(l.id)}`);
    }
  }
});

test("la recherche ignore les accents et accepte les repères", () => {
  assert.deepEqual(searchParts("etrier").map((p) => code(p.id)), ["AV-25", "FR-15", "FR-16", "FR-17"]);
  assert.deepEqual(searchParts("cremaillere direction").map((p) => code(p.id)).slice(0, 2), ["AV-21", "DIR-01"]);
  assert.deepEqual(searchParts("07").map((p) => code(p.id)), ["AV-07", "AR-07", "DIR-07", "FR-07", "CA-07", "TR-07", "MO-07", "DI-07", "SB-07", "EL-07", "HA-07"]);
  assert.deepEqual(searchParts("ar-16").map((p) => p.id), [rear(16)]);
  assert.deepEqual(searchParts("AR16").map((p) => p.id), [rear(16)]);
  assert.ok(searchParts("machoire").some((p) => p.id === rear(16)));
  assert.equal(searchParts("zzz").length, 0);
});

const FLAT = Object.fromEntries(AXLES.map((a) => [a, 0]));
/** Vue complète : tout s'écarte, sauf la caisse. */
const spread = (value: number) => ({ ...Object.fromEntries(AXLES.map((a) => [a, value])), structure: 0 });

test("chaque train s'éclate séparément et la vue complète agit sur les deux", () => {
  const s = useWorkshop.getState;
  s().setExplode(60);
  assert.deepEqual(s().explode, { ...FLAT, avant: 60 });
  s().setFocus("arriere");
  s().setExplode(100);
  assert.deepEqual(s().explode, { ...FLAT, avant: 60, arriere: 100 });
  s().setFocus("complet");
  s().setExplode(30);
  assert.deepEqual(s().explode, spread(30));
  s().setExplode(0, "avant");
  assert.deepEqual(s().explode, { ...spread(30), avant: 0 });
  s().setAnim("suspension");
  assert.deepEqual(s().explode, FLAT);
  s().reset();
});

test("changer de train écarte ce qui n'a de sens que sur l'autre", () => {
  const s = useWorkshop.getState;
  s().setFocus("avant");
  s().setAnim("direction");
  s().select(rear(5));
  assert.equal(s().focus, "arriere");
  assert.equal(s().anim, null);
  assert.equal(s().selected, rear(5));
  s().setSection("tambour");
  s().setAnim("freinage");
  assert.equal(s().section, "tambour");
  assert.ok(!isGhost(s(), rear(14)), "le tambour coupé reste opaque");
  s().setFocus("avant");
  assert.equal(s().section, null);
  assert.equal(s().selected, null);
  for (const focus of ["avant", "arriere", "complet"] as const) assert.ok(FOCUS_ANIMS[focus].includes("suspension"));
  s().reset();
});

test("la traverse et les bras soudés restent montrés ensemble", () => {
  const s = useWorkshop.getState;
  s().setFocus("arriere");
  s().isolate(WELDED[0]);
  assert.ok(isShown(s(), WELDED[1]) && isGhost(s(), WELDED[1]));
  assert.ok(!isShown(s(), rear(5)));
  s().showAll();
  s().toggle("labels");
  assert.equal(PARTS.filter((p) => isLabelled(s(), p.id)).length, 24);
  s().setFocus("complet");
  assert.equal(PARTS.filter((p) => isLabelled(s(), p.id)).length, 392, "un seul repère par objet");
  s().reset();
});

test("la chaîne de direction transmet le volant jusqu'à la crémaillère", () => {
  const pin = new Vector3();
  const other = new Vector3();
  let gap = 0;
  for (let i = -40; i <= 40; i++) {
    const p = solveSteering(i / 40, createSteering());
    near(p.angle, (-i / 40) * WHEEL_LOCK, "angle du volant");
    near(p.rack, -p.pinion * PINION_RADIUS, "pignon et barre sans glissement");
    gap = Math.max(gap, Math.abs(p.pinion - p.angle));
    assert.ok(Math.abs(p.rack) <= LIMITS.rack * 1.06, `course ${p.rack}`);
    // Chaque croisillon relie deux axes perpendiculaires, eux-mêmes perpendiculaires à leur arbre.
    for (const [a, axisA, b, axisB] of [
      [p.column, COLUMN_AXIS, p.shaft, SHAFT_AXIS],
      [p.shaftLow, SHAFT_AXIS, p.pinionFork, PINION_AXIS],
    ] as const) {
      pin.set(1, 0, 0).applyQuaternion(a);
      other.set(1, 0, 0).applyQuaternion(b);
      near(pin.dot(other), 0, "croisillon");
      near(pin.dot(axisA), 0, "fourche menante");
      near(other.dot(axisB), 0, "fourche menée");
    }
  }
  console.log("écart maximal volant / pignon :", ((gap * 180) / Math.PI).toFixed(1), "°");
  near(solveSteering(0, createSteering()).rack, 0, "roues droites");
  assert.ok(gap < 0.35, `écart dû aux cardans : ${gap}`);
});

test("la roue intérieure au virage braque davantage, des deux côtés", () => {
  for (const value of [-1, -0.5, 0.5, 1]) {
    const { rack } = solveSteering(value, createSteering());
    // Le côté droit est résolu en miroir : la même barre y agit en sens inverse.
    const left = Math.abs(solveSide(0, rack, createPose()).steerAngle);
    const right = Math.abs(solveSide(0, -rack, createPose()).steerAngle);
    const [inner, outer] = value > 0 ? [right, left] : [left, right];
    console.log(`volant ${value} : intérieure ${((inner * 180) / Math.PI).toFixed(1)}°, extérieure ${((outer * 180) / Math.PI).toFixed(1)}°`);
    assert.ok(inner > outer, `volant ${value}`);
  }
  assert.ok(solveSteering(1, createSteering()).rack > 0, "vers la droite, la barre va à gauche du véhicule");
});

test("les pièces communes désignent les mêmes objets, sans doublon", () => {
  assert.deepEqual([1, 2, 3].map((n) => bodyOf(steer(n))), [21, 22, 23]);
  assert.deepEqual([4, 5, 6, 7, 8, 9, 10].map((n) => bodyOf(steer(n))), [4, 5, 6, 7, 8, 9, 10].map(steer));
  assert.equal(new Set(PARTS.map((p) => bodyOf(p.id))).size, 393);
  assert.deepEqual(bodiesOf(21), [21, GAITERS, PINION]);
  assert.deepEqual(bodiesOf(11), [11, STEERING_ARM]);
  assert.equal(twinOf(22), steer(2));
  assert.equal(twinOf(steer(2)), 22);
  assert.equal(markerOf(22, "direction"), steer(2));
  assert.equal(markerOf(22, "avant"), 22);
  assert.equal(markerOf(GAITERS, "avant"), 21);

  const s = useWorkshop.getState;
  s().setFocus("direction");
  s().toggle("labels");
  assert.deepEqual(PARTS.filter((p) => isLabelled(s(), p.id)).map((p) => code(p.id)), partsOf("direction").map((p) => code(p.id)));
  // Masquer sous un repère masque sous l'autre ; la sélection suit le changement d'onglet.
  s().toggleHidden(steer(2));
  s().setFocus("avant");
  assert.ok(!isShown(s(), 22));
  s().select(22);
  assert.ok(isShown(s(), 22));
  s().setFocus("direction");
  assert.equal(s().selected, steer(2));
  s().reset();
});

test("le volant commande la direction et la coupe reste assemblée", () => {
  const s = useWorkshop.getState;
  s().setFocus("direction");
  s().setExplode(80);
  s().steerTo(140);
  assert.deepEqual([s().anim, s().playing, s().manual, s().explode.direction], ["direction", false, 100, 0]);
  s().setExplode(50);
  assert.equal(s().anim, null);
  s().setSection("cremaillere");
  assert.equal(s().explode.direction, 0);
  s().steerTo(-40);
  assert.equal(s().section, "cremaillere");
  s().setFocus("arriere");
  assert.deepEqual([s().section, s().anim], [null, null]);
  s().reset();
});

test("la commande de frein garde sa tige rigide et avance avec la pédale", () => {
  let before = -1;
  for (let i = 0; i <= 20; i++) {
    const p = solvePedal(i / 20, createPedal());
    const tip = BPT.rodTip.clone();
    tip.z += p.travel;
    near(p.clevis.distanceTo(tip), ROD_LENGTH, `tige, appui ${i / 20}`);
    near(p.clevis.distanceTo(BPT.pedalPivot), BPT.clevis.distanceTo(BPT.pedalPivot), `pédale, appui ${i / 20}`);
    assert.ok(p.travel > before, "l'appui fait toujours avancer le piston");
    before = p.travel;
  }
  near(solvePedal(0, createPedal()).travel, 0, "pédale relâchée");
});

test("les flexibles gardent leur longueur sur toute la course", () => {
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      const pose = solveSide((i / 4) * (i > 0 ? LIMITS.bump : LIMITS.droop), (j / 4) * LIMITS.rack, createPose());
      const h = solveFrontHose(pose, createHose());
      near(hoseLength(h), HOSE.front.length, `flexible avant ${i}/${j}`, 1e-3);
    }
    const h = solveRearHose(solveRear((i / 4) * (i > 0 ? REAR_LIMITS.bump : REAR_LIMITS.droop), createRearPose()), createHose());
    near(hoseLength(h), HOSE.rear.length, `flexible arrière ${i}`, 1e-3);
  }
});

test("l'ABS maintient, réduit puis réapplique la pression de la seule roue qui se bloque", () => {
  for (const slipping of WHEELS) {
    const seen: string[] = [];
    let last = 0;
    for (let i = 0; i <= 2000; i++) {
      const s = absAt(i / 2000, slipping, createAbs());
      if (seen.at(-1) !== s.phase) seen.push(s.phase);
      const p = s.pressure[slipping];
      assert.ok(p >= 0 && p <= 1 && Math.abs(p - last) < 0.06, `pression continue à ${i / 2000}`);
      if (s.phase === "reduction") {
        assert.ok(p <= last + 1e-9 && s.inletClosed && s.outletOpen, "réduction");
        for (const w of WHEELS) if (w !== slipping) assert.ok(s.pressure[w] >= p && s.speed[w] > s.speed[slipping], `roue ${w}`);
      }
      if (s.phase === "maintien") assert.ok(s.inletClosed && !s.outletOpen, "maintien");
      if (s.phase === "reapplication") assert.ok(!s.inletClosed && !s.outletOpen && p >= last - 1e-9, "réapplication");
      for (const w of WHEELS) assert.ok(s.speed[w] <= s.vehicle + 1e-9 && (s.vehicle < 0.02 || s.speed[w] > 0), "aucune roue bloquée");
      last = p;
    }
    assert.deepEqual(seen.slice(2, 6), ["maintien", "reduction", "maintien", "reapplication"]);
  }
});

test("les pièces de frein déjà modélisées sont réutilisées", () => {
  const pairs: [number, number[]][] = [
    [13, [24]], [14, [26]], [15, [25]], [20, [rear(14)]], [21, [rear(15)]], [22, [rear(16)]],
    [24, [rear(17)]], [25, [rear(18)]], [27, [rear(19)]], [29, [27, rear(21)]], [39, [rear(20)]],
  ];
  for (const [n, bodies] of pairs) assert.deepEqual(bodiesOf(brake(n)), bodies, code(brake(n)));
  assert.deepEqual(bodiesOf(brake(30)), [brake(30), rear(22)]);
  assert.deepEqual(piecesOf(25), [16, 17, 18, 19].map(brake));
  assert.equal(wholeOf(brake(23)), rear(16));
  assert.deepEqual(twinsOf(brake(29)), [27, rear(21)]);
  // Sous-pièces : le train d'origine les désigne toujours par son propre repère.
  assert.equal(markerOf(brake(17), "avant"), 25);
  assert.equal(markerOf(brake(37), "arriere"), rear(20));
  assert.equal(markerOf(brake(17), "freinage"), brake(17));
  assert.equal(markerOf(18, "structure"), hull(13));
});

test("l'onglet Freinage montre ses 41 repères, sa transparence et ses coupes", () => {
  const s = useWorkshop.getState;
  s().setFocus("freinage");
  s().toggle("labels");
  assert.deepEqual(PARTS.filter((p) => isLabelled(s(), p.id)).map((p) => p.id), partsOf("freinage").map((p) => p.id));
  assert.ok(!isGhost(s(), brake(3)));
  s().toggle("xray");
  assert.ok(isGhost(s(), brake(3)) && isGhost(s(), 28), "carters et organes voisins translucides");
  assert.ok(!isGhost(s(), brake(4)) && !isGhost(s(), brake(17)), "mécanisme opaque");
  s().toggle("xray");
  for (const section of ["servo", "etrier", "tambour"] as const) {
    assert.ok(offers("freinage", section));
    s().setExplode(70);
    s().setSection(section);
    assert.equal(s().focus, "freinage");
    s().pressTo(60);
    assert.deepEqual([s().section, s().anim, s().playing, s().manual], [section, "freinage", false, 60]);
  }
  s().setAnim("stationnement");
  assert.equal(s().section, "tambour", "le frein à main reste lisible dans la coupe du tambour");
  s().setSlipping("rr");
  s().setAnim("abs");
  assert.deepEqual([s().anim, s().slipping], ["abs", "rr"]);
  s().reset();
});

test("l'onglet Structure règle la caisse sans toucher aux autres onglets", () => {
  const s = useWorkshop.getState;
  s().setFocus("structure");
  const shown = () => PARTS.filter((p) => bodyOf(p.id) === p.id && isShown(s(), p.id)).map((p) => p.id);
  assert.ok(shown().every((id) => isHull(id) || [18, rear(11)].includes(id)), "caisse nue : aucun organe");
  assert.ok(partsOf("structure").every((p) => isShown(s(), bodyOf(p.id))));
  s().toggle("skeleton");
  assert.deepEqual(shown(), [3, 4, 5, 7, 8, 9].map(hull), "longerons, bas de caisse et traverses");
  s().setHullMode("assemblee");
  assert.ok(isShown(s(), 28) && isShown(s(), rear(1)) && isShown(s(), hull(1)));
  assert.equal(hullLevel(s()), 1);
  s().setHullMode("transparente");
  assert.ok(hullLevel(s()) < 0.5 && isShown(s(), 28));
  s().toggle("mounts");
  assert.deepEqual(PARTS.filter((p) => isLabelled(s(), p.id)).map((p) => p.id), [13, 14, 15, 16, 17].map(hull));
  // L'opacité de cet onglet est distincte de celle du châssis ailleurs.
  const chassis = s().chassis;
  s().setChassis(64);
  assert.deepEqual([s().shell, s().chassis], [64, chassis]);
  s().setFocus("avant");
  assert.ok(!isShown(s(), hull(19)) && isShown(s(), hull(3)));
  s().reset();
});

test("les chemins d'efforts relient les roues à la caisse, sans barre entre les essieux", () => {
  assert.deepEqual(new Set(MOUNTS.map((m) => m.train)), new Set(["avant", "arriere"]));
  for (const path of LOAD_PATHS) {
    assert.equal(stepAt(path, 0), "roue");
    assert.equal(stepAt(path, 1), path.steps.at(-1));
    // Chaque chemin part d'une roue et finit dans la caisse, jamais sur l'autre essieu.
    const [from, to] = [path.points[0], path.points.at(-1)!];
    assert.ok(from[1] < -2.5 && to[1] > -1, path.name);
    const other = from[2] > -12 ? -20 : -4;
    assert.ok(from[2] > -12 ? to[2] > other : to[2] < other, path.name);
  }
  const s = useWorkshop.getState;
  s().setFocus("structure");
  s().setAnim("efforts");
  assert.ok(!s().bare && s().shell < 97, "les roues et l'intérieur de la caisse se voient");
  s().reset();
});

/* ---------- Transmission ---------- */

test("de la pédale au disque, le débrayage est continu et dans le bon sens", () => {
  let before = solveClutch(0, createClutch());
  near(before.bearing, 0, "butée au repos");
  near(before.lift, 0, "plateau au repos");
  assert.equal(before.coupling, 1);
  for (let i = 1; i <= 40; i++) {
    const c = solveClutch(i / 40, createClutch());
    // Le câble tire ce que la fourchette avale : aucun allongement.
    near(FORK.end * Math.sin(c.fork), c.cable, "câble et fourchette");
    near(FORK.pivot * Math.sin(c.fork), c.bearing, "fourchette et butée");
    assert.ok(c.pedal < before.pedal && c.fork > before.fork && c.bearing > before.bearing, "la commande avance");
    assert.ok(c.lift > before.lift && c.disc > before.disc && c.disc < c.lift, "le plateau recule plus que le disque");
    assert.ok(c.coupling <= before.coupling, "le couple transmissible ne remonte pas");
    before = c;
  }
  assert.equal(before.coupling, 0);
});

test("les engrenages sont en prise et les rapports ont le bon sens", () => {
  const gap = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const n of FORWARD) near((TEETH[n][0] + TEETH[n][1]) * PER_TOOTH, gap(AXES.input, AXES.output), `entraxe de ${n}`, 1e-9);
  near((FINAL.pinion + FINAL.crown) * PER_TOOTH, gap(AXES.output, AXES.diff), "entraxe du couple final", 1e-9);
  near((REVERSE.input + REVERSE.idler) * PER_TOOTH, gap(AXES.input, AXES.idler), "entraxe de marche arrière", 1e-9);
  near((REVERSE.output + REVERSE.idler) * PER_TOOTH, gap(AXES.idler, AXES.output), "second entraxe de marche arrière", 1e-9);
  assert.equal(ratioOf(0), 0);
  assert.ok(ratioOf(-1) < 0, "la marche arrière inverse le sens");
  for (const n of FORWARD.slice(1)) assert.ok(ratioOf(n) > ratioOf((n - 1) as 1), "chaque rapport fait tourner les roues plus vite");
  // Une dent menante trouve toujours un creux en face, quel que soit l'angle.
  for (let i = 0; i < 50; i++) {
    const angle = i * 0.37;
    const driven = meshAngle(angle, 11, 32, LINE.inputToOutput);
    const tooth = ((LINE.inputToOutput - angle) * 11) / (2 * Math.PI);
    const space = ((LINE.inputToOutput + Math.PI - driven) * 32) / (2 * Math.PI) - 0.5;
    const phase = tooth + space;
    near(phase - Math.round(phase), 0, "engrènement", 1e-6);
  }
  for (const gear of GEARS) assert.equal(Object.values(sleevesOf(gear)).filter((v) => v !== 0).length, gear === 0 ? 0 : 1, "un seul baladeur engagé");
});

test("les demi-arbres gardent leur longueur et le tripode reste dans la tulipe", () => {
  let [min, max, angle] = [Infinity, -Infinity, 0];
  for (let i = -10; i <= 10; i++) {
    for (let j = -10; j <= 10; j++) {
      const pose = solveSide((i / 10) * (i > 0 ? LIMITS.bump : LIMITS.droop), (j / 10) * LIMITS.rack, createPose());
      const s = solveShaft(pose, createShaft());
      near(s.outer.distanceTo(s.inner), HALF_LENGTH, "longueur du demi-arbre");
      near(s.inner.y, HALF.inner.y, "tripode dans l'axe");
      const along = new Vector3(1, 0, 0).applyQuaternion(s.shaft);
      near(along.dot(s.outer.clone().sub(s.inner).normalize()), 1, "orientation de l'arbre");
      min = Math.min(min, s.inner.x);
      max = Math.max(max, s.inner.x);
      angle = Math.max(angle, s.outerAngle);
    }
  }
  console.log("coulissement du tripode :", (min - HALF.inner.x).toFixed(3), (max - HALF.inner.x).toFixed(3), "angle extérieur max", ((angle * 180) / Math.PI).toFixed(1));
  // Pistes de la tulipe : de 2,41 à 3,04, galets de rayon 0,09.
  assert.ok(min - 0.09 > 2.41 && max + 0.09 < 3.04, `tripode de ${min} à ${max}`);
});

test("en virage, la roue extérieure tourne plus vite et la moyenne est conservée", () => {
  assert.equal(cornerSplit(0, 0, 24.7), 0);
  // Barre vers la gauche du véhicule : virage à droite, la roue gauche est à l'extérieur.
  const right = cornerSplit(0.45, 1, 24.7);
  assert.ok(right > 0 && right < 0.5);
  near(cornerSplit(0.45, -1, 24.7), -right, "virage à gauche");
});

test("les parties intégrées suivent la pièce qui les porte", () => {
  const s = useWorkshop.getState;
  assert.deepEqual([...FUSED], [[steer(10), 11], [drive(4), drive(3)], [drive(32), drive(17)], [drive(41), drive(40)], [motor(5), motor(6)], [motor(7), motor(6)], [motor(8), motor(6)], [motor(20), motor(19)]]);
  for (const [part, host] of FUSED) {
    assert.equal(PARTS[part - 1].joint, "intégré", code(part));
    s().setFocus(axleOf(part));
    s().isolate(part);
    assert.ok(isShown(s(), part) && isShown(s(), host) && isGhost(s(), host), `${code(part)} isolé avec son support`);
    s().showAll();
    s().toggleHidden(part);
    assert.ok(!isShown(s(), part) || s().selected === part, code(part));
    assert.ok(s().hidden.includes(host), "le support est masqué aussi");
    s().showAll();
  }
  s().reset();
});

test("l'onglet Transmission montre ses 51 repères, ses sous-rubriques et ses coupes", () => {
  const s = useWorkshop.getState;
  s().setFocus("transmission");
  s().toggle("labels");
  assert.deepEqual(PARTS.filter((p) => isLabelled(s(), p.id)).map((p) => p.id), partsOf("transmission").map((p) => p.id));
  assert.ok(isGhost(s(), drive(15)) && !isGhost(s(), drive(17)), "carter translucide, arbre opaque");
  s().toggle("open");
  assert.ok(!isGhost(s(), drive(15)));
  assert.ok(isShown(s(), 12) && !isGhost(s(), 12), "le moyeu existant termine la chaîne");
  assert.ok(!isShown(s(), rear(1)), "aucun organe arrière");
  for (const zone of ZONES) {
    s().setZone(zone);
    for (const p of partsOf("transmission").filter((q) => q.group === ZONE_GROUP[zone])) assert.ok(bodiesOf(p.id).every((b) => isShown(s(), b)), code(p.id));
    assert.ok(animsOf("transmission", zone).every((a) => FOCUS_ANIMS.transmission.includes(a)));
  }
  s().select(drive(33));
  assert.equal(s().zone, "differentiel", "la sélection amène sa sous-rubrique");
  for (const [section, zone] of [["embrayage", "embrayage"], ["boite", "boite"], ["differentiel", "differentiel"], ["joint", "arbres"]] as const) {
    s().setSection(section);
    assert.deepEqual([s().focus, s().zone, s().section], ["transmission", zone, section]);
    s().setAnim(animsOf("transmission", zone)[0]);
    assert.equal(s().section, section, "la coupe reste ouverte pendant l'animation");
  }
  s().setFocus("avant");
  assert.equal(s().zone, null);
  assert.ok(!isShown(s(), drive(15)), "les autres onglets gardent leur contenu");
  s().setGear(3);
  assert.deepEqual([s().anim, s().gear], ["transmission", 3]);
  s().reset();
});

test("la transmission reste celle d'une traction à embrayage à câble", () => {
  assert.deepEqual([bodiesOf(drive(50)), bodiesOf(drive(51))], [[12], [28, 29]], "moyeux et roues existants réutilisés");
  for (const p of partsOf("transmission")) {
    assert.ok(!/maître-cylindre|récepteur|réservoir|pont arrière|longitudinal/i.test(p.name), p.name);
  }
});

/* ---------- Moteur K9K et circuits ---------- */

test("bielles, pistons et soupapes restent accordés sur 720°", () => {
  for (let i = 0; i <= 1440; i++) {
    const crank = (i / 1440) * 4 * Math.PI;
    CYLINDERS.forEach((_, c) => {
      const s = slider(crank, c);
      near(Math.hypot(s.pin - s.y, s.z), CRANK.rod, "bielle de longueur constante");
      assert.ok(s.pin + CRANK.crown <= CRANK.deck + 1e-9, "le piston reste sous le plan de joint");
      const [inlet, exhaust] = [liftOf(crank, c, "inlet"), liftOf(crank, c, "exhaust")];
      assert.ok(Math.max(inlet, exhaust) <= CAM.lift + 1e-9);
      // Soupapes fermées près du point mort haut de combustion.
      if (Math.abs(phaseOf(crank, c) - 2 * Math.PI) < 1) assert.ok(inlet < 1e-9 && exhaust < 1e-9, "chambre étanche à la combustion");
    });
    assert.equal(new Set(CYLINDERS.map((_, c) => strokeOf(crank + 1e-6, c))).size, 4, "un temps différent par cylindre");
  }
  assert.deepEqual([0, 1, 2, 3].sort((a, b) => LAG[a] - LAG[b]).map((c) => c + 1), [1, 3, 4, 2], "ordre d'allumage");
  near(geared(4 * Math.PI, BELT.crank, BELT.cam), 2 * Math.PI, "arbre à cames à mi-vitesse");
});

test("les courroies et la chaîne sont fermées, sans boucle parasite", () => {
  for (const [name, loop] of [["distribution", beltLoop], ["accessoires", accessoryLoop], ["pompe à huile", chainLoop]] as const) {
    const n = 2000;
    let turned = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [loop.at((i / n) * loop.length), loop.at(((i + 1) / n) * loop.length)];
      assert.ok(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) <= loop.length / n + 1e-6, `${name} continue`);
      const bend = Math.atan2(a.t[0] * b.t[1] - a.t[1] * b.t[0], a.t[0] * b.t[0] + a.t[1] * b.t[1]);
      turned += bend;
    }
    near(Math.abs(turned), 2 * Math.PI, `${name} : un seul tour sur elle-même`, 1e-3);
  }
});

test("chaque nouvel onglet montre ses repères, ses sous-rubriques et ses coupes", () => {
  const s = useWorkshop.getState;
  for (const focus of AXLES.slice(6)) {
    s().reset();
    s().setFocus(focus);
    for (const p of partsOf(focus)) {
      s().select(p.id);
      assert.equal(s().focus, focus, code(p.id));
      assert.ok(bodiesOf(p.id).every((b) => isShown(s(), b)), `${code(p.id)} visible`);
      s().isolate(p.id);
      assert.ok(bodiesOf(p.id).every((b) => isShown(s(), b)), `${code(p.id)} isolé`);
      s().showAll();
    }
    for (const zone of zonesOf(focus)) {
      assert.equal(ZONE_AXLE[zone], focus);
      s().setZone(zone);
      const group = partsOf(focus).filter((p) => p.group === ZONE_GROUP[zone]);
      assert.ok(group.length > 0, zone);
      for (const p of group) assert.ok(bodiesOf(p.id).every((b) => isShown(s(), b)), `${code(p.id)} dans ${zone}`);
      assert.ok(animsOf(focus, zone).every((a) => FOCUS_ANIMS[focus].includes(a)));
    }
  }
  for (const section of ["moteurLong", "moteurTrans", "turbo", "pompeHP", "injecteur"] as Section[]) {
    s().reset();
    s().setSection(section);
    assert.equal(s().section, section);
    assert.ok(offers(s().focus, section) && SECTION_AXLES[section], section);
  }
  s().reset();
});

test("l'habitacle réutilise les objets déjà présents", () => {
  assert.deepEqual(bodiesOf(hab(6)), [steer(8)]);
  assert.deepEqual(bodiesOf(hab(7)), [steer(5)]);
  assert.deepEqual(bodiesOf(hab(12)), [brake(1)]);
  assert.deepEqual(bodiesOf(hab(13)), [drive(13)]);
  assert.deepEqual(bodiesOf(hab(15)), [drive(30)]);
  assert.deepEqual(bodiesOf(hab(16)), [drive(30)]);
  assert.deepEqual(bodiesOf(hab(4)), [elec(70)]);
  assert.deepEqual(bodiesOf(hab(48)), [elec(54)]);
  assert.deepEqual(bodiesOf(hab(49)), [elec(54)]);
  assert.equal(markerOf(steer(8), "habitacle"), hab(6));
  assert.equal(markerOf(steer(8), "direction"), steer(8));
  const s = useWorkshop.getState;
  s().setFocus("habitacle");
  assert.ok(s().chassis <= 28);
  s().select(hab(11));
  assert.ok(isShown(s(), hab(11)));
  s().isolate(hab(32));
  assert.ok(isShown(s(), hab(32)));
  s().reset();
});

test("les organes communs aux circuits ne sont pas dédoublés", () => {
  for (const [a, b] of [[sys(40), sys(7)], [elec(38), sys(15)], [elec(30), sys(18)], [elec(26), sys(23)], [elec(35), sys(48)], [elec(52), steer(7)]] as const) {
    assert.deepEqual(bodiesOf(a), bodiesOf(b), `${code(a)} et ${code(b)}`);
  }
  assert.deepEqual(bodiesOf(elec(45)), [31, 32].map(brake), "bloc et calculateur ABS existants");
  assert.ok(bodiesOf(elec(43)).includes(sys(47)), "motoventilateur existant");
  assert.ok(bodiesOf(sys(25)).includes(elec(42)), "un seul jeu de bougies");
  assert.ok(bodiesOf(elec(46)).includes(27), "capteurs ABS existants");
  for (const p of PARTS.slice(174)) assert.ok(!/adblue|filtre à particules|arbre longitudinal|pont (moteur|arrière)/i.test(p.name), p.name);
});

test("le soubassement règle le plancher et les trains à part", () => {
  const s = useWorkshop.getState;
  s().setFocus("soubassement");
  assert.ok(isShown(s(), rear(1)));
  s().toggle("trains");
  assert.ok(!isShown(s(), 28) && !isShown(s(), rear(1)), "trains masqués");
  for (const p of partsOf("soubassement")) assert.ok(bodiesOf(p.id).every((b) => isShown(s(), b)), `${code(p.id)} reste visible`);
  const { chassis, shell } = s();
  s().setChassis(12);
  assert.deepEqual([s().under, s().chassis, s().shell], [12, chassis, shell]);
  assert.equal(hullLevel(s()), 0.12);
  s().reset();
});

test("chaque circuit électrique s'isole et se masque", () => {
  const s = useWorkshop.getState;
  s().setFocus("electricite");
  for (const c of CIRCUIT_KEYS) {
    assert.ok(WIRES.some((w) => w.circuit === c), c);
    s().setCircuit(c);
    for (const n of CIRCUIT_PARTS[c]) assert.ok(bodiesOf(elec(n)).some((b) => isShown(s(), b)), `${code(elec(n))} dans ${c}`);
    const outsider = partsOf("electricite").find((p) => !CIRCUIT_PARTS[c].includes(p.id - elec(0)));
    assert.ok(outsider && !isShown(s(), bodyOf(outsider.id)), `un organe hors du circuit ${c} s'efface`);
    s().toggleCircuit(c);
    assert.deepEqual([s().circuit, s().unwired.includes(c)], [null, true]);
    s().toggleCircuit(c);
    assert.ok(!s().unwired.includes(c));
  }
  for (const w of WIRES) for (const p of w.points) assert.ok(p.every(Number.isFinite), `${w.from} vers ${w.to}`);
  s().setCircuit("masse");
  s().setFocus("moteur");
  assert.equal(s().circuit, null);
  s().setChassis(80);
  s().setFocus("electricite");
  assert.ok(s().chassis <= 28 && hullLevel(s()) < 0.3, "la caisse s'efface pour laisser voir les faisceaux");
  s().reset();
});

test("le démarrage suit clé, autorisation, démarreur, moteur puis recharge", () => {
  const first = (test: (v: ReturnType<typeof startAt>) => boolean) => Array.from({ length: 1001 }, (_, i) => i / 1000).find((v) => test(startAt(v)))!;
  const order = [first((v) => v.contact), first((v) => v.reading), first((v) => v.allowed), first((v) => v.cranking), first((v) => v.running), first((v) => v.charging > 0)];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  let crank = 0;
  for (let i = 0; i <= 1000; i++) {
    const v = startAt(i / 1000);
    assert.ok(v.crank >= crank - 1e-9, "le moteur ne tourne jamais à l'envers");
    crank = v.crank;
    assert.ok(startStep(i / 1000) >= 0);
  }
  near(startAt(1).charge, 1, "batterie rechargée");
  assert.ok(startAt(0.6).charge < 0.75);
  assert.equal(startStep(1), START_STEPS.length - 1);
  assert.deepEqual([lightStep(1), telltaleStep(1)], [LIGHT_STEPS.at(-1), TELLTALE_STEPS.at(-1)]);
});

test("les défauts de la valise sont déclarés fictifs", () => {
  for (const u of UNITS) for (const f of u.faults) assert.ok(f.code.startsWith("FICTIF-") && PARTS[elec(f.part) - 1], f.code);
  const all: Focus[] = [...AXLES, "complet", "simulations"];
  assert.ok(all.every((f) => FOCUS_ANIMS[f]));
});

test("les vingt-huit scénarios partagent le même moteur pédagogique", () => {
  assert.equal(SCENARIOS.length, 28);
  assert.deepEqual(SCENARIOS.map((s) => s.id), ["A", "B", "C", "D", "E", "F", "G", "H", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28"]);
  for (const info of SCENARIOS) {
    resetSim(info.id, "demo");
    sim.playing = true;
    for (let t = 0; t < 2; t += 1 / 30) stepSim(1 / 30);
    assert.ok(sim.phase.length > 0, info.id);
    assert.ok(Number.isFinite(sim.rpm) && Number.isFinite(sim.speed), info.id);
  }
});

test("le démarrage laisse les roues immobiles et la montée des rapports suit la boîte", () => {
  resetSim("A", "demo");
  sim.playing = true;
  seekSim(30);
  assert.equal(sim.speed, 0);
  assert.equal(sim.gear, 0);
  assert.ok(sim.running);
  resetSim("B", "demo");
  sim.playing = true;
  seekSim(16);
  assert.equal(sim.gear, 1);
  seekSim(26);
  assert.equal(sim.gear, 2);
  seekSim(50);
  assert.equal(sim.gear, 5);
});

test("la marche arrière, la côte, la charge et l'ABS restent pédagogiques", () => {
  resetSim("H", "demo");
  sim.playing = true;
  seekSim(28);
  assert.equal(sim.gear, -1);
  resetSim("D", "demo");
  sim.playing = true;
  seekSim(30);
  assert.ok(sim.slope !== 0 || sim.load > 0.4);
  resetSim("24", "demo");
  sim.playing = true;
  seekSim(20);
  assert.equal(sim.payload, 1);
  resetSim("G", "demo");
  sim.playing = true;
  seekSim(32);
  assert.equal(sim.abs, true);
  resetSim("21", "demo");
  assert.equal(sim.grip, 0.42);
  assert.ok(!("asr" in sim) && !("esp" in sim));
});

test("les scénarios d'atelier restent à l'arrêt et le diagnostic est fictif", () => {
  for (const id of STATIONARY) {
    resetSim(id, "demo");
    sim.playing = true;
    seekSim(Math.min(12, SCENARIOS.find((s) => s.id === id)!.duration - 1));
    assert.equal(sim.speed, 0, id);
  }
  resetSim("10", "demo");
  sim.playing = true;
  seekSim(8);
  assert.ok(sim.running);
  assert.ok(sim.degrees >= 0 && sim.degrees < 720);
  resetSim("28", "demo");
  sim.playing = true;
  seekSim(4);
  assert.equal(sim.fault, "batterie");
  assert.ok(DIAG_CASES.every((c) => c.code.startsWith("FICTIF-S28-")));
  const dash = dashOf();
  assert.equal(typeof dash.kmh, "number");
  const demo = demoInput("09", 6);
  assert.equal(demo.input.key, 1);
  const s = useWorkshop.getState;
  s().setFocus("simulations");
  assert.equal(s().focus, "simulations");
  assert.ok(isShown(s(), motor(12)));
  s().reset();
});

test("la conduite interactive avance à la demande, sans s'arrêter à la durée du scénario", () => {
  resetSim("B", "interactif");
  sim.playing = true;
  sim.assist = true;
  setSimInput({ seated: true, belt: true, key: 2 });
  for (let i = 0; i < 90; i++) stepSim(1 / 30);
  assert.ok(sim.running, "le démarreur lance le moteur");
  setSimInput({ key: 1, gear: 1, throttle: 0.75, brake: 0, clutch: 0 });
  for (let i = 0; i < 120; i++) stepSim(1 / 30);
  assert.ok(sim.speed > 0.15, `la voiture avance: ${sim.speed}`);
  const duration = SCENARIOS.find((s) => s.id === "B")!.duration;
  while (sim.time <= duration + 0.05) stepSim(1 / 30);
  assert.equal(sim.playing, true);
  setSimInput({ steer: 0.6, throttle: 0.4 });
  const yaw = sim.yaw;
  for (let i = 0; i < 45; i++) stepSim(1 / 30);
  assert.ok(sim.yaw !== yaw, "le volant change la trajectoire");
  resetSim("A", "interactif");
  sim.playing = true;
  sim.running = true;
  sim.contact = true;
  sim.key = 1;
  sim.rpm = 820;
  sim.assist = true;
  setSimInput({ key: 1, gear: 1, throttle: 0.7, clutch: 0, seated: true, belt: true });
  for (let i = 0; i < 90; i++) stepSim(1 / 30);
  assert.ok(sim.speed > 0.1, "en conduite libre, le scénario d'atelier n'immobilise plus les roues");
});
