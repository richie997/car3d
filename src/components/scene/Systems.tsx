"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import type { Group } from "three";
import { BELT, beltLoop, BELT_X, CYLINDERS, EPT, geared, onInjector, type Pulley, thermostatAt, wastegateAt } from "@/lib/engine";
import { sys } from "@/lib/parts";
import { useWorkshop } from "@/lib/store";
import type { P3 } from "./builders";
import { Rot } from "./Driveline";
import { Beads, beltTravel, InEngine, injecting } from "./Engine";
import { Move, Part, Solid } from "./Part";
import { chassisLift, rig } from "./rig";
import * as Y from "./systemGeometry";

const crank = () => rig.drive.engine;
const on = (p: Pulley): P3 => [0, p.at[1], p.at[0]];
const turn = (p: Pulley) => () => geared(crank(), BELT.crank, p);
const TOOTH: P3 = [0.125, 0.045, 0.045];

function Timing() {
  return (
    <>
      <Part id={sys(1)} main offset={[-1.9, 0, 0]} anchor={[BELT_X, 2.1, 0.95]}>
        <Solid geo={Y.belt} finish="rubber" clip />
        <Beads loop={beltLoop} x={BELT_X} count={72} size={TOOTH} color="#33373a" mark={12} travel={beltTravel} />
      </Part>
      <Part id={sys(2)} main offset={[-0.9, 0, 0]} anchor={[BELT_X, 0.19, 0]}>
        <Rot by={crank}><Solid geo={Y.crankSprocket} finish="gear" clip /></Rot>
      </Part>
      <group position={on(BELT.cam)}>
        <Part id={sys(3)} main offset={[-0.9, 0, 0]} anchor={[BELT_X, 0.3, 0.2]}>
          <Rot by={turn(BELT.cam)}><Solid geo={Y.camWheel} finish="gear" clip /></Rot>
        </Part>
      </group>
      <group position={on(BELT.pump)}>
        <Part id={sys(4)} main offset={[-0.9, 0, 0]} also={{ injection: [-1.7, 0.2, 2] }} anchor={[BELT_X, 0.2, 0.2]}>
          <Rot by={turn(BELT.pump)}><Solid geo={Y.pumpWheel} finish="gear" clip /></Rot>
        </Part>
      </group>
      <group position={on(BELT.tensioner)}>
        <Part id={sys(5)} main offset={[-1.2, 0.1, -0.9]} anchor={[BELT_X, 0.1, -0.12]}>
          <Rot by={turn(BELT.tensioner)}><Solid geo={Y.tensioner.wheel} finish="steel" /></Rot>
          <Solid geo={Y.tensioner.core} finish="zinc" />
          <Solid geo={Y.tensioner.arm} finish="blackSteel" />
        </Part>
      </group>
      <group position={on(BELT.idler)}>
        <Part id={sys(6)} main offset={[-1.2, -0.3, -0.9]} anchor={[BELT_X, 0, -0.12]}>
          <Rot by={turn(BELT.idler)}><Solid geo={Y.idler.wheel} finish="steel" /></Rot>
          <Solid geo={Y.idler.core} finish="zinc" />
        </Part>
      </group>
      <group position={on(BELT.water)}>
        <Part id={sys(7)} main offset={[-0.7, 0, -1.5]} also={{ refroidissement: [-1.4, 0.4, -0.8] }} anchor={[BELT_X, 0, -0.22]}>
          <Rot by={turn(BELT.water)}>
            <Solid geo={Y.waterPump.pulley} finish="gear" />
            <Solid geo={Y.waterPump.rotor} finish="brass" />
          </Rot>
          <Solid geo={Y.waterPump.body} finish="aluminium" />
        </Part>
      </group>
      <Part id={sys(8)} main offset={[-3.4, 0, 0]} anchor={[-3.41, 1.6, 0.5]}>
        <Solid geo={Y.timingCover} finish="casing" clip />
      </Part>
    </>
  );
}

const spraying = () => {
  const { anim } = useWorkshop.getState();
  return anim === "injection" || anim === "cycle" || anim === "distribution";
};

function Injector({ i }: { i: number }) {
  const main = i === 0;
  const x = CYLINDERS[i];
  const lift = () => (spraying() ? injecting(i) : 0);
  return (
    <group position={onInjector(x, 0)} rotation-x={EPT.lean}>
      <Part id={sys(20)} main={main} offset={[0, 2.4, 0]} anchor={[0, 1.45, 0.08]}>
        <Solid geo={Y.injector.body} finish="steel" clip />
        <Solid geo={Y.injector.coil} finish="copper" clip />
        <Solid geo={Y.injector.fuel} finish="gazole" clip />
        <Move by={(g) => g.position.setY(lift() * 0.03)}><Solid geo={Y.injector.needle} finish="crown" clip /></Move>
        <Move
          by={(g) => {
            const k = lift();
            g.visible = k > 0.03;
            g.scale.setScalar(0.4 + 0.9 * k);
          }}
        >
          <mesh geometry={Y.spray} raycast={() => null} renderOrder={6}>
            <meshBasicMaterial color="#f2cf3c" transparent opacity={0.75} depthWrite={false} />
          </mesh>
        </Move>
      </Part>
      <Part id={sys(21)} main={main} offset={[0, 1.5, 0]} anchor={[0, 1.09, -0.2]}>
        <Solid geo={Y.injectorSeal} finish="copper" clip />
      </Part>
    </group>
  );
}

const pumpTurn = turn(BELT.pump);
const lobe = () => Y.camRing(4 * Math.PI - pumpTurn());

function Injection() {
  return (
    <>
      <group position={[0, EPT.pump[1], EPT.pump[2]]}>
        <Part id={sys(14)} main offset={[-0.6, 0.2, 2]} anchor={[-2.6, 0.2, 0.3]}>
          <Solid geo={Y.hpPump.body} finish="aluminium" clip />
          <Solid geo={Y.hpPump.head} finish="steel" clip />
          <Solid geo={Y.hpPump.duct} finish="gazole" clip />
          <Rot by={pumpTurn}>
            <Solid geo={Y.hpPump.shaft} finish="blackSteel" clip />
            <Solid geo={Y.hpPump.ring} finish="crown" clip />
            <Solid geo={Y.hpPump.vane} finish="bronze" clip />
          </Rot>
          {[0, Math.PI].map((a) => (
            <group key={a} position-x={Y.PISTON_X} rotation-x={a}>
              <Move by={(g) => g.position.setY(lobe())}>
                <Solid geo={Y.hpPump.plunger} finish="chrome" clip />
                <Solid geo={Y.hpPump.shoe} finish="brass" clip />
              </Move>
            </group>
          ))}
        </Part>
        <Part id={sys(15)} main offset={[-0.6, 1.3, 2]} also={{ electricite: [-0.6, 0.9, 1.6] }} anchor={[-2.5, 0.75, 0]}>
          <Solid geo={Y.actuator.body} finish="casing" clip />
          <Solid geo={Y.actuator.coil} finish="copper" clip />
          <Solid geo={Y.actuator.valve} finish="chrome" clip />
        </Part>
      </group>
      <Part id={sys(16)} main offset={[-0.7, 0.9, 1.9]} anchor={[-2.4, 2, 1.65]}>
        <Solid geo={Y.hpLine} finish="zinc" />
      </Part>
      <Part id={sys(17)} main offset={[0, 1, 1.5]} anchor={[-1.6, 2.95, 1.22]}>
        <Solid geo={Y.rail} finish="steel" />
      </Part>
      <Part id={sys(18)} main offset={[0.7, 1, 1.5]} also={{ electricite: [0.6, 0.9, 1.2] }} anchor={[-0.15, 3, 1.15]}>
        <Solid geo={Y.railSensor} finish="brass" />
      </Part>
      <Part id={sys(19)} main offset={[0, 1.7, 1.1]} anchor={[-1.22, 3.4, 1.06]}>
        <Solid geo={Y.injectorLines} finish="zinc" />
      </Part>
      {CYLINDERS.map((x, i) => <Injector key={x} i={i} />)}
    </>
  );
}

const gate = () => (useWorkshop.getState().anim === "air" ? wastegateAt(rig.value) : 0);

function Air() {
  return (
    <>
      <group position={EPT.turbo}>
        <Part id={sys(28)} main offset={[-1.6, 0.4, -1.8]} anchor={[-0.6, 0.35, 0]}>
          <Solid geo={Y.compressor.shell} finish="aluminium" clip />
          <Rot by={() => rig.turbo}><Solid geo={Y.compressor.wheel} finish="chrome" clip /></Rot>
        </Part>
        <Part id={sys(29)} main offset={[1.6, 0.4, -1.8]} also={{ echappement: [0.6, 0.3, -1.2] }} anchor={[0.5, 0.35, 0]}>
          <Solid geo={Y.turbine.shell} finish="castIron" clip />
          <Rot by={() => rig.turbo}><Solid geo={Y.turbine.wheel} finish="crown" clip /></Rot>
        </Part>
        <Part id={sys(30)} main offset={[0, 0.4, -1.8]} also={{ echappement: [-0.5, 0.3, -1.2] }} anchor={[0, 0.24, 0]}>
          <Rot by={() => rig.turbo}><Solid geo={Y.turboShaft.shaft} finish="steel" clip /></Rot>
          <Solid geo={Y.turboShaft.bearings} finish="bronze" clip />
          <Solid geo={Y.turboShaft.housing} finish="castIron" clip />
        </Part>
        <Part id={sys(33)} main offset={[0, 0.4, -2.9]} also={{ echappement: [0, 0.3, -2] }} anchor={[-0.28, 0.2, -0.5]}>
          <Solid geo={Y.wastegate.can} finish="zinc" />
          <Move by={(g) => g.position.setX(gate() * 0.07)}>
            <Solid geo={Y.wastegate.rod} finish="steel" />
            <Solid geo={Y.wastegate.flap} finish="crown" />
          </Move>
        </Part>
      </group>
      <Part id={sys(31)} main offset={[0, 1.6, -1.6]} anchor={[-1.85, 1.8, -1]}>
        <Solid geo={Y.turboOil.feed} finish="huile" clip />
      </Part>
      <Part id={sys(32)} main offset={[0, -1, -1.6]} anchor={[-1.56, 0.6, -1.2]}>
        <Solid geo={Y.turboOil.back} finish="huile" clip />
      </Part>
      <Part id={sys(37)} main offset={[0, 0.6, 1.4]} anchor={[-1.6, 2.15, 1.15]}>
        <Solid geo={Y.intakeManifold} finish="air" clip />
      </Part>
      <Part id={sys(38)} main offset={[1, 0.8, 0.9]} anchor={[0.3, 2.5, 1.35]}>
        <Solid geo={Y.egr} finish="gaz" />
      </Part>
      <Part id={sys(51)} main offset={[0, 0.9, -1.1]} also={{ air: [0, 0.2, -0.6] }} anchor={[-1.9, 2.5, -1.05]}>
        <Solid geo={Y.exhaustManifold} finish="gaz" clip />
      </Part>
    </>
  );
}

function CoolingOnEngine() {
  return (
    <>
      <Part id={sys(41)} main offset={[0, 3.8, 0]} anchor={[-1.6, 1.8, 0.5]}>
        <Solid geo={Y.waterJacket} finish="water" clip />
      </Part>
      <group position={EPT.thermostat}>
        <Part id={sys(42)} main offset={[1.7, 0.5, 0]} anchor={[0.12, 0, 0.15]}>
          <Move by={(g) => g.position.setX(useWorkshop.getState().anim === "refroidissement" ? thermostatAt(rig.value) * 0.05 : 0)}>
            <Solid geo={Y.thermostat} finish="brass" />
          </Move>
        </Part>
        <Part id={sys(43)} main offset={[0.8, 0.5, 0]} anchor={[0.2, 0.1, 0.2]}>
          <Solid geo={Y.thermostatBox} finish="eau" />
        </Part>
        <Part id={sys(48)} main offset={[0.8, 1.3, 0.3]} also={{ electricite: [0.6, 0.9, 0.2] }} anchor={[0.17, 0.4, 0.1]}>
          <Solid geo={Y.waterSensor} finish="brass" />
        </Part>
      </group>
    </>
  );
}

/** Organes vissés sur le moteur : ils descendent avec lui dans l'éclaté de structure. */
export function EngineSystems() {
  return (
    <InEngine>
      <Timing />
      <Injection />
      <Air />
      <CoolingOnEngine />
    </InEngine>
  );
}

/** Éclaté du soubassement : chaque réseau descend d'une hauteur différente. */
const below = (y: number, z = 0) => ({ soubassement: [0, y, z] as P3 });

/** Groupe solidaire de la caisse : il se lève avec elle. */
export function OnBody({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => group.current?.position.setY(chassisLift()));
  return <group ref={group}>{children}</group>;
}

export function BodySystems() {
  return (
    <OnBody>
      <Part id={sys(9)} main offset={[0, -1.9, 0]} also={below(-1.6)} anchor={[1.6, 0.9, -19]}>
        <Solid geo={Y.tank} finish="tank" />
      </Part>
      <Part id={sys(10)} main offset={[0, -0.25, 0]} also={{ ...below(-0.3), electricite: [0, 0.8, 0] }} anchor={[-0.9, 1.9, -19.8]}>
        <Solid geo={Y.gauge} finish="gazole" />
      </Part>
      <Part id={sys(11)} main offset={[-0.9, -0.8, 0]} also={below(-0.8)} anchor={[-2.3, -0.86, -9]}>
        <Solid geo={Y.supplyLine} finish="gazole" />
      </Part>
      <Part id={sys(12)} main offset={[-1.3, 0.6, 0]} anchor={[-3.62, 5.1, -0.15]}>
        <Solid geo={Y.primer} finish="rubber" />
      </Part>
      <Part id={sys(13)} main offset={[-1, 0.9, 0.9]} anchor={[-2.9, 3.7, 3.9]}>
        <Solid geo={Y.fuelFilter.body} finish="casing" />
        <Solid geo={Y.fuelFilter.ends} finish="gazole" />
      </Part>
      <Part id={sys(22)} main offset={[0, 2.4, 0.4]} anchor={[-1.2, 4.9, 1.2]}>
        <Solid geo={Y.returnHose} finish="gazole" />
      </Part>
      <Part id={sys(23)} main offset={[1.4, 0.8, 0]} also={{ electricite: [1.2, 0.8, 0] }} anchor={[4.2, 3.9, 1.2]}>
        <Solid geo={Y.ecu.box} finish="ecu" />
        <Solid geo={Y.ecu.plug} finish="plastic" />
      </Part>

      <Part id={sys(26)} main offset={[0.9, 1.8, 0.9]} anchor={[2.3, 4.9, 2.6]}>
        <Solid geo={Y.airBox.lower} finish="air" />
        <Solid geo={Y.airBox.lid} finish="casing" />
        <Solid geo={Y.airBox.paper} finish="foam" />
      </Part>
      <Part id={sys(27)} main offset={[0, 2.2, -0.4]} anchor={[-1.6, 5.4, 0]}>
        <Solid geo={Y.intakeDuct} finish="air" />
        <Solid geo={Y.ductCollars} finish="zinc" />
      </Part>
      <Part id={sys(34)} main offset={[-0.4, -0.7, 1]} anchor={[2.95, 1.5, 4.5]}>
        <Solid geo={Y.chargePipes} finish="air" />
        <Solid geo={Y.chargeCollars} finish="zinc" />
      </Part>
      <Part id={sys(35)} main offset={[0, -0.4, 2]} anchor={[-0.2, 0.6, 5.6]}>
        <Solid geo={Y.intercooler} finish="aluminium" />
      </Part>
      <Part id={sys(39)} main offset={[0, 1.4, 0]} anchor={[-0.66, 4.95, 0.55]}>
        <Solid geo={Y.breather} finish="hose" />
      </Part>

      <Part id={sys(44)} main offset={[0, 0, 2.6]} anchor={[-1.8, 3, 5]}>
        <Solid geo={Y.radiator.core} finish="aluminium" />
        <Solid geo={Y.radiator.tanks} finish="casing" />
      </Part>
      <Part id={sys(45)} main offset={[0, -0.3, 1]} anchor={[1.35, 3.76, 3.7]}>
        <Solid geo={Y.hoses} finish="eau" />
        <Solid geo={Y.hoseCollars} finish="zinc" />
      </Part>
      <Part id={sys(46)} main offset={[-1.1, 1.2, 0]} anchor={[-5.2, 4.4, 3]}>
        <Solid geo={Y.expansion.tank} finish="reservoir" />
        <Solid geo={Y.expansion.liquid} finish="eau" />
        <Solid geo={Y.expansion.cap} finish="plastic" />
      </Part>
      <Part id={sys(47)} main offset={[0, 0, 1.3]} also={{ electricite: [0, 0, 1] }} anchor={[-0.4, 3.2, 4.6]}>
        <Solid geo={Y.fan.shroud} finish="casing" />
        <Solid geo={Y.fan.motor} finish="zinc" />
        <group position={Y.FAN}>
          <Move by={(g) => g.rotation.set(0, 0, rig.fan)}><Solid geo={Y.fan.blades} finish="plastic" /></Move>
        </group>
      </Part>
      <Part id={sys(49)} main offset={[0, 1, -1]} anchor={[-0.6, 4.1, -4.9]}>
        <Solid geo={Y.heater} finish="aluminium" />
      </Part>
      <Part id={sys(50)} main offset={[0, 1.4, 0]} anchor={[0.7, 4.75, -1]}>
        <Solid geo={Y.smallHoses} finish="eau" />
        <Solid geo={Y.smallCollars} finish="zinc" />
      </Part>

      <Part id={sys(54)} main offset={[0, -0.3, -1.9]} also={below(-0.9)} anchor={[-0.42, 1.3, -0.6]}>
        <Solid geo={Y.catalyst.shell} finish="gaz" />
        <Solid geo={Y.catalyst.brick} finish="foam" />
      </Part>
      <Part id={sys(55)} main offset={[0, -1.1, 0]} also={below(-1.1)} anchor={[0, -0.4, -9.5]}>
        <Solid geo={Y.midPipe} finish="gaz" />
      </Part>
      <Part id={sys(56)} main offset={[0, -1.1, -1.1]} also={below(-1.1, -1.1)} anchor={[-2.3, 0, -26.4]}>
        <Solid geo={Y.silencer} finish="gaz" />
      </Part>
      <Part id={sys(57)} main offset={[0, -0.5, 0]} also={below(-0.5)} anchor={[0.42, 0.1, -13.2]}>
        <Solid geo={Y.hangerRubber} finish="rubber" />
        <Solid geo={Y.hangerSteel} finish="zinc" />
      </Part>
      <Part id={sys(58)} main offset={[0, -1.1, -2.2]} also={below(-1.1, -2.2)} anchor={[-3.4, -1, -30.4]}>
        <Solid geo={Y.tail} finish="gaz" />
      </Part>
    </OnBody>
  );
}
