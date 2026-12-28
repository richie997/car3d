"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import { AdditiveBlending, ConeGeometry, type Mesh, type MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { ACCESSORY, geared, type Pulley } from "@/lib/engine";
import { elec } from "@/lib/parts";
import { COLUMN_AXIS, frame, SPT } from "@/lib/steering";
import { HIGH_RPM, KMH, sim } from "@/lib/driveSim";
import { useWorkshop } from "@/lib/store";
import { type Lamp, lockAt, SPOT, TELLTALES } from "@/lib/wiring";
import type { P3 } from "./builders";
import { Rot } from "./Driveline";
import * as L from "./electricGeometry";
import { InEngine } from "./Engine";
import { type Live, Move, Part, Solid } from "./Part";
import { rig } from "./rig";
import { Drop } from "./Structure";
import { OnBody } from "./Systems";

const crank = () => rig.drive.engine;
const turn = (p: Pick<Pulley, "r" | "side">) => () => geared(crank(), ACCESSORY.crank, p as Pulley);
const COLUMN = frame(new Vector3(1, 0, 0), COLUMN_AXIS, new Quaternion());
const WHEEL = SPT.wheel.toArray();
/** Le contacteur est incliné vers le conducteur. */
const LOCK_TILT = 0.287;

const AMBER = "#ffa31a";
const lamp = (name: Lamp, color: string): Live => ({ color, get: () => rig.lamps[name] ?? 0 });
const LIVE = {
  low: lamp("croisement", "#fff6cf"),
  high: lamp("route", "#fff6cf"),
  side: lamp("position", "#fff3b8"),
  left: lamp("gauche", AMBER),
  right: lamp("droite", AMBER),
  tail: lamp("position", "#e2261c"),
  stop: lamp("stop", "#ff3b2b"),
  reverse: lamp("recul", "#ffffff"),
  fog: lamp("brouillard", "#fff0a8"),
  fogRear: lamp("brouillard", "#ff2d20"),
  plate: lamp("plaque", "#fff6cf"),
  dome: lamp("plafonnier", "#fff0b0"),
  hazard: { color: "#ff3b2b", get: () => Math.min(rig.lamps.gauche ?? 0, rig.lamps.droite ?? 0) },
  glow: { color: "#ff6a1f", get: () => rig.glow },
  charge: { color: "#f7c62f", get: () => (useWorkshop.getState().anim === "demarrage" ? rig.start.charging : 0) },
  coil: { color: "#ff8a1f", get: () => (useWorkshop.getState().anim === "demarrage" ? rig.start.engaged : 0) },
  reading: { color: "#2fb4ff", get: () => (useWorkshop.getState().anim === "demarrage" && rig.start.reading ? 1 : 0) },
  remote: { color: "#ff5a1f", get: () => (useWorkshop.getState().anim === "verrouillage" && lockAt(rig.value).key ? 1 : 0) },
  screen: { color: "#39c7ff", get: () => (useWorkshop.getState().tool || useWorkshop.getState().anim === "diagnostic" ? 1 : 0.35) },
  clock: { color: "#ffb24a", get: () => 0.8 },
} satisfies Record<string, Live>;
const DASH_COLORS = ["#ff2d20", "#ff2d20", "#ffab1f", "#ffab1f", "#ff2d20", "#ffab1f", "#ff2d20", "#ff2d20"];
const DASH_LIVE = TELLTALES.map((t, i): Live => ({ color: DASH_COLORS[i], get: () => rig.dash[t] ?? 0 }));

const PITCH = (2 * Math.PI) / L.PINION_TEETH;
/** Le pignon tourne avec la couronne tant qu'il y est engagé, puis garde sa position. */
const pinionAngle = () => L.STARTER_LINE + Math.PI - PITCH / 2 + ((L.STARTER_LINE - crank()) * 72) / L.PINION_TEETH;

/** Charge et démarrage, puis capteurs et actionneurs vissés sur le moteur. */
function OnEngine() {
  const last = useRef(0);
  const spin = () => {
    if (rig.start.engaged > 0.02) last.current = pinionAngle();
    return last.current;
  };
  return (
    <InEngine>
      <group position={L.ALTERNATOR}>
        <Part id={elec(6)} main offset={[0, 0.3, 1.7]} anchor={[-2.6, 0.48, 0]}>
          <Solid geo={L.alternator.housing} finish="aluminium" />
        </Part>
        <Part id={elec(8)} main offset={[0.9, 0.5, 2.8]} anchor={[-2.82, 0.4, 0]}>
          <Solid geo={L.alternator.stator} finish="steel" />
          <Solid geo={L.alternator.windings} finish="copper" live={LIVE.charge} />
          <Rot by={turn(ACCESSORY.alternator)}><Solid geo={L.alternator.rotor} finish="castIron" /></Rot>
        </Part>
        <Part id={elec(9)} main offset={[1.6, 0.4, 1.8]} anchor={[-2.45, 0.28, 0]}>
          <Solid geo={L.alternator.diodes} finish="zinc" />
        </Part>
        <Part id={elec(10)} main offset={[2.2, 0.1, 1.8]} anchor={[-2.2, -0.12, 0.24]}>
          <Solid geo={L.alternator.regulator} finish="casing" />
        </Part>
      </group>
      <Part id={elec(7)} main offset={[-1.4, 0, 0]} anchor={[-3.52, 0.32, 1.7]}>
        <Solid geo={L.accessoryBelt} finish="rubber" />
        <group position={L.ALTERNATOR}>
          <Rot by={turn(ACCESSORY.alternator)}><Solid geo={L.alternatorPulley} finish="gear" /></Rot>
        </group>
        <group position={[0, ACCESSORY.roller.at[1], ACCESSORY.roller.at[0]]}>
          <Rot by={turn(ACCESSORY.roller)}><Solid geo={L.accessoryRoller} finish="steel" /></Rot>
          <Solid geo={L.accessoryArm} finish="blackSteel" />
        </group>
      </Part>
      <group position={L.STARTER}>
        <Part id={elec(11)} main offset={[-0.7, -0.6, 1.9]} anchor={[-0.8, -0.1, 0.36]}>
          <Solid geo={L.starter.body} finish="blackSteel" />
          <Solid geo={L.starter.shaft} finish="chrome" />
        </Part>
        <Part id={elec(12)} main offset={[-0.7, 0.4, 2.3]} anchor={[-0.7, 0.55, 0.5]}>
          <Solid geo={L.starter.solenoid} finish="zinc" live={LIVE.coil} />
        </Part>
        <Part id={elec(13)} main offset={[0.5, -0.6, 1.9]} anchor={[-0.03, 0.2, 0.1]}>
          <Move by={(g) => { g.position.setX(rig.start.engaged * 0.16); g.rotation.set(spin(), 0, 0); }}>
            <Solid geo={L.starter.pinion} finish="gear" />
          </Move>
        </Part>
      </group>

      <Part id={elec(27)} main offset={[0.3, 1.2, 0]} anchor={[0.07, 1.66, 0.33]}>
        <Solid geo={L.crankSensor.metal} finish="zinc" />
        <Solid geo={L.crankSensor.plug} finish="casing" />
      </Part>
      <Part id={elec(28)} main offset={[-0.3, 0.9, 0.3]} anchor={[-2.96, 3.68, 0.44]}>
        <Solid geo={L.camSensor.metal} finish="zinc" />
        <Solid geo={L.camSensor.plug} finish="casing" />
      </Part>
      <Part id={elec(31)} main offset={[0, 0.7, 1]} anchor={[-2.65, 1.5, 1.74]}>
        <Solid geo={L.fuelTemp.metal} finish="brass" />
        <Solid geo={L.fuelTemp.plug} finish="casing" />
      </Part>
      <Part id={elec(32)} main offset={[0, 0.7, 0.8]} anchor={[-2.2, 2.28, 1.45]}>
        <Solid geo={L.boost.metal} finish="zinc" />
        <Solid geo={L.boost.plug} finish="casing" />
      </Part>
      <Part id={elec(36)} main offset={[0, 0, 0.9]} anchor={[-1.2, 0.5, 1]}>
        <Solid geo={L.oilPressure.metal} finish="brass" />
        <Solid geo={L.oilPressure.plug} finish="casing" />
      </Part>
      <Part id={elec(37)} main offset={[0, 1.2, 0.4]} anchor={[-1.58, 3.86, 1.02]}>
        <Solid geo={L.injectorPlugs} finish="casing" />
      </Part>
      <Part id={elec(39)} main offset={[0.4, 1, 0.3]} anchor={[0.3, 2.95, 1.25]}>
        <Solid geo={L.egrMotor} finish="casing" />
      </Part>
      <Part id={elec(42)} main offset={[0, 0.9, 1.1]} anchor={[-0.28, 2.95, 0.8]}>
        <Solid geo={L.glowPlugs.body} finish="steel" />
        <Solid geo={L.glowPlugs.tips} finish="blackSteel" live={LIVE.glow} />
        <Solid geo={L.glowPlugs.bar} finish="copper" />
      </Part>
      <group position={L.COMPRESSOR}>
        <Part id={elec(84)} main offset={[-0.3, -1.4, 1.2]} anchor={[-2.8, -0.36, 0.1]}>
          <Solid geo={L.compressor.body} finish="aluminium" />
          <Solid geo={L.compressor.coil} finish="copper" />
          <Rot by={turn({ r: 0.345, side: -1 })}><Solid geo={L.compressor.pulley} finish="gear" /></Rot>
        </Part>
      </group>
    </InEngine>
  );
}

function Bay() {
  return (
    <>
      <Part id={elec(1)} main offset={[0.6, 2, 0.9]} anchor={[4.35, 4.3, 4.6]}>
        <Solid geo={L.battery.case} finish="casing" />
        <Solid geo={L.battery.lid} finish="blackSteel" />
      </Part>
      <Part id={elec(2)} main offset={[0.6, -0.5, 0.9]} anchor={[4.35, 2.4, 5.1]}>
        <Solid geo={L.tray} finish="plastic" />
      </Part>
      <Part id={elec(3)} main offset={[0.6, 3, 0.9]} anchor={[5.1, 4.45, 3.75]}>
        <Solid geo={L.terminals.plus} finish="plus" />
        <Solid geo={L.terminals.minus} finish="minus" />
      </Part>
      <Part id={elec(4)} main offset={[0, 1.4, 0.4]} anchor={[2, 3.3, 2.95]}>
        <Solid geo={L.powerCables} finish="plus" />
      </Part>
      <Part id={elec(5)} main offset={[0, 0.9, -0.3]} anchor={[3.7, 2.8, 2.9]}>
        <Solid geo={L.groundCables} finish="minus" />
      </Part>
      <Part id={elec(15)} main offset={[1.7, 0.6, 0]} anchor={[6.4, 4.4, 3.75]}>
        <Solid geo={L.engineBox.tray} finish="casing" />
        <Solid geo={L.engineBox.lid} finish="lens" />
      </Part>
      <Part id={elec(17)} main offset={[1.7, 1.7, 0]} anchor={[5.9, 3.9, 3.4]}>
        <Solid geo={L.fuses.maxi} finish="foam" />
        <Solid geo={L.fuses.small} finish="lampRed" />
      </Part>
      <Part id={elec(18)} main offset={[1.7, 1.3, 0.8]} anchor={[5.9, 3.95, 4.1]}>
        <Solid geo={L.relays} finish="ecu" />
      </Part>
      <Part id={elec(43)} main offset={[2.4, 1.3, 0.8]} anchor={[6.08, 3.95, 4.32]}>
        <Solid geo={L.fanRelay} finish="sleeve" />
      </Part>
      <Part id={elec(33)} main offset={[0, 0.9, 0.3]} anchor={[1.35, 3.6, 3.38]}>
        <Solid geo={L.airTemp.metal} finish="brass" />
        <Solid geo={L.airTemp.plug} finish="casing" />
      </Part>
      <Part id={elec(34)} main offset={[0, 1.3, 0]} anchor={[0.85, 4.8, 2.3]}>
        <Solid geo={L.airMeter.tube} finish="casing" />
        <Solid geo={L.airMeter.box} finish="ecu" />
      </Part>
      <Part id={elec(40)} main offset={[-1, 0.9, -0.4]} anchor={[-3.85, 4.15, -1.6]}>
        <Solid geo={L.boostValve.body} finish="casing" />
        <Solid geo={L.boostValve.hose} finish="hose" />
      </Part>
      <Part id={elec(41)} main offset={[1.4, 1, 0]} anchor={[5.7, 5.05, 1.7]}>
        <Solid geo={L.glowBox} finish="ecu" />
      </Part>
      <Part id={elec(51)} main offset={[0, 1.1, 0]} anchor={[2.4, 5.6, -0.35]}>
        <Solid geo={L.fluidSensor} finish="casing" />
      </Part>
      <Part id={elec(74)} main offset={[-1.3, 0, 0.8]} anchor={[-5.6, 2.3, 4.9]}>
        <Solid geo={L.washer.tank} finish="reservoir" />
        <Solid geo={L.washer.pump} finish="casing" />
      </Part>
      <Part id={elec(85)} main offset={[0.3, 0, 1.5]} anchor={[2.42, 1.9, 5.8]}>
        <Solid geo={L.coolantLine.pipe} finish="aluminium" />
        <Solid geo={L.coolantLine.sensor} finish="casing" />
      </Part>
      <Part id={elec(68)} main offset={[0, -0.4, 1.7]} anchor={[-2.3, 1.3, 5.9]}>
        <Solid geo={L.horn} finish="blackSteel" />
      </Part>
    </>
  );
}

const cone = new ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2);
/** Faisceau lumineux figuré par un cône : ni portée ni réglage réels. */
function Beam({ at, name }: { at: P3; name: "croisement" | "route" | "brouillard" }) {
  const ref = useRef<Mesh>(null);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const k = rig.lamps[name] ?? 0;
    mesh.visible = k > 0.02;
    (mesh.material as MeshBasicMaterial).opacity = k * 0.28;
  });
  const [r, l] = name === "route" ? [2.4, 17] : name === "croisement" ? [2, 11] : [2.2, 6];
  return (
    <mesh ref={ref} geometry={cone} position={at} scale={[r, r * 0.55, l]} rotation-x={name === "route" ? 0 : 0.1} raycast={() => null} visible={false} renderOrder={7}>
      <meshBasicMaterial color="#fff0b0" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
    </mesh>
  );
}

function Lights() {
  const beams = useWorkshop((s) => ((s.focus === "electricite" || s.focus === "complet") && s.isolated === null && s.anim === "eclairage") || (s.focus === "simulations" && s.scenario === "25"));
  return (
    <>
      <Part id={elec(60)} main offset={[0, 0.3, 2.6]} anchor={[5.6, 3.4, 6.2]}>
        <Solid geo={L.headlights.shell} finish="casing" />
        <Solid geo={L.headlights.low} finish="chrome" live={LIVE.low} />
        <Solid geo={L.headlights.high} finish="chrome" live={LIVE.high} />
        <Solid geo={L.headlights.side} finish="lampWhite" live={LIVE.side} />
        <Solid geo={L.headlights.lens} finish="lens" />
      </Part>
      {beams && L.BEAMS.map((b, i) => <Beam key={i} at={b.at} name={b.lamp} />)}
      <Part id={elec(61)} main offset={[0, 0.9, 0]} anchor={[7.05, 3.4, 5.35]}>
        <Solid geo={L.indicators.left} finish="lampAmber" live={LIVE.left} />
        <Solid geo={L.indicators.right} finish="lampAmber" live={LIVE.right} />
      </Part>
      <Part id={elec(63)} main offset={[0, 0, -2]} anchor={[6.6, 4.9, -29.8]}>
        <Solid geo={L.rearLamps.back} finish="casing" />
        <Solid geo={L.rearLamps.side} finish="lampRed" live={LIVE.tail} />
        <Solid geo={L.rearLamps.stop} finish="lampRed" live={LIVE.stop} />
      </Part>
      <Part id={elec(64)} main offset={[0, -0.4, -2.8]} anchor={[6.6, 2.58, -29.8]}>
        <Solid geo={L.reverse.lamp} finish="lampWhite" live={LIVE.reverse} />
      </Part>
      <Part id={elec(65)} main offset={[0, -0.7, 1.7]} anchor={[5.2, 0.2, 6.6]}>
        <Solid geo={L.fogs.shell} finish="casing" />
        <Solid geo={L.fogs.lens} finish="lampWhite" live={LIVE.fog} />
      </Part>
      <Part id={elec(65)} offset={[0, -0.8, -2.8]} anchor={[6.6, 2.16, -29.8]}>
        <Solid geo={L.fogs.rear} finish="lampRed" live={LIVE.fogRear} />
      </Part>
      <Part id={elec(66)} main offset={[0, 0, -2]} anchor={[0, 4, -30.4]}>
        <Solid geo={L.plateLight.body} finish="casing" />
        <Solid geo={L.plateLight.lens} finish="lampWhite" live={LIVE.plate} />
      </Part>
      <Part id={elec(67)} main offset={[0, 0.3, 1]} anchor={[5.6, 2.9, 5.1]}>
        <Solid geo={L.levellers} finish="sleeve" />
      </Part>
      <Part id={elec(69)} main offset={[0, 1.4, 0]} anchor={[0, 10.98, -11]}>
        <Solid geo={L.dome.base} finish="ecu" />
        <Solid geo={L.dome.lens} finish="lampWhite" live={LIVE.dome} />
      </Part>
    </>
  );
}

function Looms() {
  return (
    <>
      <Part id={elec(20)} main offset={[0, 2.6, 0]} anchor={[0.4, 5.05, 1.9]}>
        <Solid geo={L.looms.engine} finish="loom" />
      </Part>
      <Part id={elec(21)} main offset={[0, 2.6, -0.6]} anchor={[-2, 5.5, -6.4]}>
        <Solid geo={L.looms.dash} finish="loom" />
      </Part>
      <Part id={elec(22)} main offset={[0, 2, 0]} anchor={[6.75, 0.3, -10]}>
        <Solid geo={L.looms.cabin} finish="loom" />
      </Part>
      <Part id={elec(23)} main offset={[0, 3.2, 0]} anchor={[5.6, 4.8, 3]}>
        <Solid geo={L.joints.blocks} finish="ecu" />
        <Solid geo={L.joints.lugs} finish="brass" />
      </Part>
      <Part id={elec(24)} main offset={[0, 3.8, 0]} anchor={[4.9, 5.2, -3]}>
        <Solid geo={L.passages} finish="rubber" />
      </Part>
      <Part id={elec(25)} main offset={[0, 3.2, 0.8]} anchor={[2.9, 5.3, 1.1]}>
        <Solid geo={L.network} finish="comm" />
      </Part>
      <Part id={elec(87)} main offset={[0, 1.2, -1.4]} anchor={[0.5, 4, -7]}>
        <Solid geo={L.diagnosis} finish="comm" />
      </Part>
    </>
  );
}

const OnColumn = ({ children }: { children: ReactNode }) => (
  <group position={WHEEL} quaternion={COLUMN}>
    {children}
  </group>
);

function Safety() {
  return (
    <>
      <Part id={elec(49)} main offset={[0, 1.2, 0]} anchor={[2.4, 5.1, -4]}>
        <Solid geo={L.brakeSwitch} finish="ecu" />
      </Part>
      <Part id={elec(50)} main offset={[0.7, 0.5, 0]} anchor={[0.45, 1.1, -13.8]}>
        <Solid geo={L.parkSwitch} finish="casing" />
      </Part>
      <Part id={elec(53)} main offset={[0, 1.4, 0]} anchor={[0, 1.16, -6.4]}>
        <Solid geo={L.airbagUnit} finish="ecu" />
      </Part>
      <Part id={elec(54)} main offset={[0, 1.6, -2.2]} anchor={[-3.6, 6.36, -6.7]}>
        <Solid geo={L.airbags.passenger} finish="lens" />
        <Solid geo={L.airbags.bag} finish="bag" />
        <group position={WHEEL}>
          <Move by={(g) => g.quaternion.copy(rig.steering.column)}><Solid geo={L.airbags.driver} finish="casing" /></Move>
        </group>
      </Part>
      <Part id={elec(55)} main offset={[0, 0.9, 0]} anchor={[4.95, 5, -16.2]}>
        <Solid geo={L.sideAirbags.bag} finish="bag" />
        <Solid geo={L.sideAirbags.sensor} finish="ecu" />
      </Part>
      <Part id={elec(56)} main offset={[0, 1.2, 0.8]} anchor={[1.75, 2.1, -15.1]}>
        <Solid geo={L.pretensioners.tube} finish="steel" />
        <Solid geo={L.pretensioners.buckle} finish="lampRed" />
      </Part>
      <Part id={elec(57)} main offset={[0.5, 2.6, -1]} anchor={[3.4, 6, -10.5]}>
        <OnColumn>
          <Solid geo={L.clockSpring.case} finish="ecu" />
          <Solid geo={L.clockSpring.tape} finish="foam" />
        </OnColumn>
      </Part>
      <Part id={elec(59)} main offset={[2.2, 0.8, -0.6]} anchor={[4.7, 5.75, -10.4]}>
        <OnColumn><Solid geo={L.stalks.light} finish="plastic" /></OnColumn>
      </Part>
    </>
  );
}

const Lock = ({ children }: { children: ReactNode }) => (
  <group position={SPOT[14]} rotation-x={LOCK_TILT}>
    {children}
  </group>
);

function Cabin() {
  return (
    <>
      <Part id={elec(14)} main offset={[-0.9, 1.2, 0]} anchor={[2.65, 5.25, -9.2]}>
        <Lock><Solid geo={L.ignition.body} finish="zinc" /></Lock>
      </Part>
      <Part id={elec(58)} main offset={[-0.9, 1.2, -0.7]} anchor={[2.55, 5.3, -9.55]}>
        <Lock><Solid geo={L.ignition.ring} finish="sleeve" live={LIVE.reading} /></Lock>
      </Part>
      <Part id={elec(77)} main offset={[-0.9, 1.2, -1.8]} anchor={[2.75, 5.45, -10.2]}>
        <Lock>
          <Move by={(g) => g.rotation.set(0, 0, rig.start.key * 0.65)}>
            <Solid geo={L.ignition.key.blade} finish="chrome" />
            <Solid geo={L.ignition.key.head} finish="plastic" />
            <Solid geo={L.ignition.key.button} finish="ecu" live={LIVE.remote} />
          </Move>
        </Lock>
      </Part>
      <Part id={elec(16)} main offset={[1.5, 0.9, 0]} anchor={[6.75, 5.6, -7.7]}>
        <Solid geo={L.cabinBox} finish="casing" />
      </Part>
      <Part id={elec(19)} main offset={[1.2, -0.7, 0.4]} anchor={[5.9, 4.3, -6.1]}>
        <Solid geo={L.uch.box} finish="ecu" />
        <Solid geo={L.uch.plugs} finish="casing" />
      </Part>
      <Part id={elec(29)} main offset={[-0.6, 0.5, 0]} anchor={[1.25, 4.6, -4.6]}>
        <Solid geo={L.pedalSensor.box} finish="ecu" />
        <group position={[1.25, 4.3, -4.7]}><Solid geo={L.pedalSensor.arm} finish="blackSteel" /></group>
      </Part>
      <Part id={elec(62)} main offset={[0, 1.8, -1.6]} anchor={[0.75, 6.12, -8.95]}>
        <group position={SPOT[62]}><Solid geo={L.hazardButton} finish="lampRed" live={LIVE.hazard} /></group>
      </Part>
      <Part id={elec(70)} main offset={[0, 1.7, -0.7]} anchor={[3.4, 6.9, -8.6]}>
        <Solid geo={L.cluster.case} finish="casing" />
        <Solid geo={L.cluster.face} finish="screen" />
        <Solid geo={L.cluster.ticks} finish="reservoir" />
        {L.DIALS.map(([x, y], i) => (
          <group key={x} position={[x, y, -8.7]}>
            {/* Compte-tours à gauche, vitesse à droite : positions relatives, sans graduation chiffrée. */}
            <Move by={(g) => {
              const simOn = useWorkshop.getState().focus === "simulations";
              const startOn = useWorkshop.getState().anim === "demarrage";
              const needle = i === 0
                ? (simOn ? Math.min(1.3, (sim.rpm / HIGH_RPM) * 1.3) : 1.3 * rig.start.speed * (startOn ? 1 : 0))
                : (simOn ? Math.min(1.3, (Math.abs(sim.speed) * KMH) / 140) : 0);
              g.rotation.set(0, 0, -2.2 + needle);
            }}>
              <Solid geo={L.cluster.needle} finish="lampRed" />
            </Move>
          </group>
        ))}
        {TELLTALES.map((t, i) => <Solid key={t} geo={L.telltale} finish="screen" position={L.telltaleAt(i)} live={DASH_LIVE[i]} />)}
      </Part>
      <Part id={elec(71)} main offset={[-0.4, 1.7, -0.7]} anchor={[0, 6.95, -7.4]}>
        <Solid geo={L.display.case} finish="casing" />
        <Solid geo={L.display.glass} finish="screen" />
        <Solid geo={L.display.marks} finish="casing" live={LIVE.clock} />
      </Part>
      <Part id={elec(80)} main offset={[0, 0.4, -2.4]} anchor={[0, 5.62, -8.7]}>
        <Solid geo={L.radio.unit} finish="blackSteel" />
        <Solid geo={L.radio.front} finish="ecu" />
      </Part>
      <Part id={elec(80)} offset={[0, 0.8, 0]} anchor={[0, 11.4, -22.9]}>
        <Solid geo={L.radio.speakers} finish="casing" />
        <Solid geo={L.radio.antenna} finish="plastic" />
      </Part>
      <Part id={elec(81)} main offset={[0, -0.9, -1.8]} anchor={[0, 3.95, -8.4]}>
        <Solid geo={L.socket} finish="zinc" />
      </Part>
      <Part id={elec(82)} main offset={[0, -0.2, -2]} anchor={[0, 4.82, -8.5]}>
        <Solid geo={L.heating.panel} finish="casing" />
        <Solid geo={L.heating.knobs} finish="ecu" />
      </Part>
      <Part id={elec(83)} main offset={[-1.6, -0.4, 0]} anchor={[-2.6, 4.55, -5.2]}>
        <Solid geo={L.blower.case} finish="lens" />
        <group position={[-2.6, 3.76, -5.2]}><Solid geo={L.blower.wheel} finish="ecu" /></group>
      </Part>
      <Part id={elec(86)} main offset={[1.2, -0.6, -1.4]} anchor={[1.35, 3.5, -8]}>
        <Solid geo={L.socket16.shell} finish="casing" />
        <Solid geo={L.socket16.pins} finish="brass" />
      </Part>
      <Part id={elec(88)} main offset={[0, 1.2, -1.2]} anchor={[-3.4, 2.85, -13.4]}>
        <Solid geo={L.tablet.shell} finish="casing" />
        <Solid geo={L.tablet.screen} finish="screen" />
        <Solid geo={L.tablet.rows} finish="screen" live={LIVE.screen} />
      </Part>
    </>
  );
}

function Openings() {
  return (
    <>
      <Part id={elec(72)} main offset={[0, 1.7, 0.7]} anchor={[4.6, 7.3, -2.9]}>
        <Solid geo={L.wiperMotor} finish="zinc" />
        {[4.6, -0.1].map((x) => (
          <group key={x} position={[x, 7.15, -2.9]} rotation-x={-0.938}>
            <Move by={(g) => g.rotation.set(0, 0, -rig.wipe * 1.6)}>
              <Solid geo={L.wiper.arm} finish="blackSteel" />
              <Solid geo={L.wiper.blade} finish="rubber" />
            </Move>
          </group>
        ))}
        <OnColumn><Solid geo={L.stalks.wiper} finish="plastic" /></OnColumn>
      </Part>
      <Part id={elec(73)} main offset={[0, 0.7, -1.7]} anchor={[0, 7.2, -28.2]}>
        <Solid geo={L.rearWiperMotor} finish="zinc" />
        <group position={[0, 7.05, -28.05]} rotation={[0.764, Math.PI, 0]}>
          <Move by={(g) => g.rotation.set(0, 0, -rig.wipe * 1.7)}>
            <Solid geo={L.rearWiper.arm} finish="blackSteel" />
            <Solid geo={L.rearWiper.blade} finish="rubber" />
          </Move>
        </group>
      </Part>
      <Part id={elec(75)} main offset={[0, 0.8, 0]} anchor={[7.45, 3.2, -8.5]}>
        <Solid geo={L.windowLifts.rail} finish="zinc" />
        <Solid geo={L.windowLifts.motor} finish="casing" />
      </Part>
      <Part id={elec(76)} main offset={[0, 1.6, 0]} anchor={[7.45, 4.8, -13.3]}>
        <Solid geo={L.locks.case} finish="zinc" />
        <Move by={(g) => g.position.setY(-0.36 * rig.lock)}><Solid geo={L.locks.pin} finish="lampRed" /></Move>
      </Part>
      <Part id={elec(78)} main offset={[0, 1, 0]} anchor={[8.6, 7.4, -4.9]}>
        <Solid geo={L.mirrors.shell} finish="casing" />
        <Solid geo={L.mirrors.glass} finish="chrome" />
      </Part>
      <Part id={elec(79)} main offset={[0, 0.9, -0.9]} anchor={[2.2, 8.6, -26.4]}>
        <Solid geo={L.heatedGlass} finish="copper" />
      </Part>
    </>
  );
}

/** Sièges et console en transparence : ils situent les airbags et les commandes, sans être des repères. */
function Seats() {
  const shown = useWorkshop((s) => s.focus === "electricite" && s.isolated === null && (s.zone === null || s.zone === "securite" || s.zone === "habitacle" || s.zone === "diagnostic") && s.chassis > 0);
  if (!shown) return null;
  return (
    <mesh geometry={L.cabin} raycast={() => null} renderOrder={1}>
      <meshStandardMaterial color="#8a9dab" roughness={0.8} transparent opacity={0.13} depthWrite={false} />
    </mesh>
  );
}

export function Electric() {
  return (
    <>
      <Drop>
        <OnEngine />
        <Part id={elec(64)} offset={[0.6, 1.2, 0.4]} anchor={[3.1, 2.05, 2]}><Solid geo={L.reverse.contact} finish="brass" /></Part>
      </Drop>
      <OnBody>
        <Bay />
        <Lights />
        <Looms />
        <Safety />
        <Cabin />
        <Openings />
        <Seats />
      </OnBody>
    </>
  );
}
