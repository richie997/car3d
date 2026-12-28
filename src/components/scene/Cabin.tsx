"use client";

import type { ReactNode } from "react";
import type { Group } from "three";
import { hab } from "@/lib/parts";
import type { P3 } from "./builders";
import { Move, Part, Solid } from "./Part";
import { rig } from "./rig";
import { OnBody } from "./Systems";
import * as C from "./cabinGeometry";

const seatShift = (driver: boolean) => (g: { position: { set: (x: number, y: number, z: number) => void } }) => {
  const y = driver ? rig.cabin.height * 0.35 : 0;
  g.position.set(0, y, rig.cabin.slide * 1.15);
};
const bothSeats = (g: { position: { set: (x: number, y: number, z: number) => void } }) => {
  g.position.set(0, 0, rig.cabin.slide * 1.15);
};

/** Fait pivoter une pièce autour d'un axe, sans la faire tourner autour de l'origine. */
function Pivot({ at, by, children }: { at: P3; by: (group: Group) => void; children: ReactNode }) {
  return (
    <group position={at}>
      <Move by={by}>
        <group position={[-at[0], -at[1], -at[2]]}>{children}</group>
      </Move>
    </group>
  );
}

const FRONT_HINGE: P3 = [0, 2.1, C.SEAT_Z - 1.35];
const REAR_HINGE: P3 = [0, 2.1, C.REAR_SEAT_Z - 1.2];

/** Habitacle cinq places, dans la caisse déjà présente. */
export function Cabin() {
  return (
    <OnBody>
      <Part id={hab(1)} main offset={[0, 1.4, 0.6]} anchor={[0, 5.7, -8.2]}>
        <Solid geo={C.dashBeam} finish="blackSteel" />
      </Part>
      <Part id={hab(2)} main offset={[0, 1.8, 1.2]} anchor={[0, 6.1, -7.6]}>
        <Solid geo={C.dashShell} finish="casing" />
      </Part>
      <Part id={hab(3)} main offset={[0.4, 1.6, 0]} anchor={[C.DRIVER, 7.15, -8.15]}>
        <Solid geo={C.binnacle} finish="plastic" />
      </Part>
      <Part id={hab(11)} main offset={[0.4, -0.4, -1.6]} anchor={[1.25, 3.4, -5.2]}>
        <group position={C.THROTTLE_AT}>
          <Move by={(g) => g.rotation.set(rig.cabin.throttle * 0.38, 0, 0)}>
            <Solid geo={C.throttlePedal.arm} finish="blackSteel" />
            <Solid geo={C.throttlePedal.pad} finish="rubber" />
          </Move>
        </group>
      </Part>
      <Part id={hab(14)} main offset={[0.6, 0.8, -1.2]} anchor={[2.85, 5.5, -4.55]}>
        <Solid geo={C.pedalBox} finish="body" />
      </Part>
      <Part id={hab(18)} main offset={[0, 0.8, -1.4]} anchor={[0, 2.2, -10.2]}>
        <Solid geo={C.consoleBody} finish="casing" />
      </Part>
      <Part id={hab(20)} main offset={[0, 1.2, -1.4]} anchor={[0, 6.25, -8.55]}>
        <Solid geo={C.vents} finish="plastic" />
      </Part>
      <Part id={hab(23)} main offset={[-0.6, -0.4, -1.8]} anchor={[C.PASSENGER, 4.7, -8.4]}>
        <Solid geo={C.glovebox.bin} finish="casing" />
        <group position={C.GLOVE_AT}>
          <Move by={(g) => g.rotation.set(-rig.cabin.glove * 1.15, 0, 0)}>
            <Solid geo={C.glovebox.lid} finish="plastic" position={[0, 0.5, 0]} />
            <Solid geo={C.glovebox.hinge} finish="zinc" />
          </Move>
        </group>
      </Part>
      <Part id={hab(24)} main offset={[0, 0.6, -1.2]} anchor={[0, 1.6, -11.2]}>
        <Solid geo={C.cubbies} finish="plastic" />
      </Part>

      <Part id={hab(26)} main offset={[1.2, 0.4, 0]} anchor={[C.DRIVER, 2.4, C.SEAT_Z]}>
        <Move by={seatShift(true)}>
          <Solid geo={C.driverFrame} finish="blackSteel" />
        </Move>
      </Part>
      <Part id={hab(27)} main offset={[-1.2, 0.4, 0]} anchor={[C.PASSENGER, 2.4, C.SEAT_Z]}>
        <Move by={seatShift(false)}>
          <Solid geo={C.passengerFrame} finish="blackSteel" />
        </Move>
      </Part>
      <Part id={hab(28)} main offset={[0, -0.4, 0]} anchor={[0, 0.85, C.SEAT_Z]}>
        <Solid geo={C.seatRails} finish="zinc" />
      </Part>
      <Part id={hab(29)} main offset={[0, 0.4, 0.8]} anchor={[C.DRIVER, 1.25, C.SEAT_Z + 1.45]}>
        <Move by={seatShift(true)}>
          <Solid geo={C.slideLevers} finish="plastic" />
        </Move>
      </Part>
      <Part id={hab(30)} main offset={[1.4, 0.4, 0]} anchor={[C.DRIVER + 1.45, 2.45, C.SEAT_Z - 0.4]}>
        <Move by={seatShift(true)}>
          <Solid geo={C.reclineLevers} finish="plastic" />
        </Move>
      </Part>
      <Part id={hab(31)} main offset={[1.5, 0.3, 0]} anchor={[C.DRIVER + 1.5, 1.95, C.SEAT_Z]}>
        <Move by={seatShift(true)}>
          <Solid geo={C.heightLever} finish="plastic" />
        </Move>
      </Part>
      <Part id={hab(32)} main offset={[0, 0.6, 0.4]} anchor={[0, 2.05, C.SEAT_Z]}>
        <Move by={bothSeats}>
          <Solid geo={C.frontCushions} finish="lining" />
        </Move>
      </Part>
      <Part id={hab(33)} main offset={[0, 1.2, -0.6]} anchor={[0, 4.1, C.SEAT_Z - 1.35]}>
        <Move by={bothSeats}>
          <Pivot at={FRONT_HINGE} by={(g) => g.rotation.set(-rig.cabin.recline * 0.35, 0, 0)}>
            <Solid geo={C.frontBacks} finish="lining" />
          </Pivot>
        </Move>
      </Part>
      <Part id={hab(34)} main offset={[0, 0.8, 0]} anchor={[0, 3.2, C.SEAT_Z]}>
        <Move by={bothSeats}>
          <Solid geo={C.seatCovers} finish="grip" />
          <Pivot at={FRONT_HINGE} by={(g) => g.rotation.set(-rig.cabin.recline * 0.35, 0, 0)}>
            <Solid geo={C.backCovers} finish="grip" />
          </Pivot>
        </Move>
      </Part>
      <Part id={hab(35)} main offset={[0, 1.4, -0.4]} anchor={[0, 6.5, C.SEAT_Z - 1.45]}>
        <Move by={bothSeats}>
          <Pivot at={FRONT_HINGE} by={(g) => g.rotation.set(-rig.cabin.recline * 0.35, 0, 0)}>
            <Solid geo={C.frontHeadrests} finish="lining" />
          </Pivot>
        </Move>
      </Part>
      <Part id={hab(36)} main offset={[0, 0.5, -0.6]} anchor={[0, 2.05, C.REAR_SEAT_Z]}>
        <Solid geo={C.rearBench} finish="lining" />
      </Part>
      <Part id={hab(37)} main offset={[0, 1.1, -0.8]} anchor={[0, 4.1, C.REAR_SEAT_Z - 1.2]}>
        <Pivot at={REAR_HINGE} by={(g) => g.rotation.set(rig.cabin.fold * 1.25, 0, 0)}>
          <Solid geo={C.rearBacks} finish="lining" />
        </Pivot>
      </Part>
      <Part id={hab(38)} main offset={[0, 1.2, -0.4]} anchor={[0, 5.5, C.REAR_SEAT_Z - 1.15]}>
        <Solid geo={C.rearLocks} finish="zinc" />
      </Part>
      <Part id={hab(39)} main offset={[0, 1.3, -0.4]} anchor={[0, 6.3, C.REAR_SEAT_Z - 1.25]}>
        <Pivot at={REAR_HINGE} by={(g) => g.rotation.set(rig.cabin.fold * 1.25, 0, 0)}>
          <Solid geo={C.rearHeadrests} finish="lining" />
        </Pivot>
      </Part>
      <Part id={hab(40)} main offset={[0, -0.5, 0]} anchor={[0, 0.7, C.SEAT_Z]}>
        <Solid geo={C.seatMounts} finish="steel" />
      </Part>
      <Part id={hab(41)} main offset={[0, 0.5, -0.4]} anchor={[2.85, 2.15, C.REAR_SEAT_Z - 1]}>
        <Solid geo={C.isofix} finish="steel" />
      </Part>

      <Part id={hab(42)} main offset={[1.4, 0.8, 0]} anchor={[6.2, 4.2, -14.2]}>
        <Solid geo={C.frontBelts} finish="loom" />
      </Part>
      <Part id={hab(43)} main offset={[1.3, 0.4, 0]} anchor={[6.7, 1.7, -15.4]}>
        <Solid geo={C.retractors} finish="casing" />
      </Part>
      <Part id={hab(44)} main offset={[0, 0.5, 0.4]} anchor={[1.55, 2.05, -13.2]}>
        <Solid geo={C.buckles} finish="lampRed" />
      </Part>
      <Part id={hab(45)} main offset={[1.2, 0.8, 0]} anchor={[6.55, 6.5, -14.6]}>
        <Solid geo={C.beltAnchors} finish="zinc" />
      </Part>
      <Part id={hab(46)} main offset={[1.2, 0.7, -0.4]} anchor={[5.8, 4, -20.8]}>
        <Solid geo={C.rearBelts} finish="loom" />
      </Part>

      <Part id={hab(52)} main offset={[1.6, 0.4, 0]} anchor={[7.15, 3.7, -9.1]}>
        <Solid geo={C.frontDoorCards} finish="casing" />
      </Part>
      <Part id={hab(53)} main offset={[1.6, 0.4, 0]} anchor={[7.15, 3.7, -17.6]}>
        <Solid geo={C.rearDoorCards} finish="casing" />
      </Part>
      <Part id={hab(54)} main offset={[1.4, 0.5, 0]} anchor={[6.95, 4.65, -8.2]}>
        <Solid geo={C.doorHandles} finish="plastic" />
      </Part>
      <Part id={hab(55)} main offset={[1.4, 0.2, 0]} anchor={[6.85, 2.7, -9.2]}>
        <Solid geo={C.doorPockets} finish="plastic" />
      </Part>
      <Part id={hab(56)} main offset={[1.5, 0.6, 0]} anchor={[6.95, 4.25, -8.6]}>
        <Solid geo={C.windowSwitches} finish="ecu" />
        <Move by={(g) => g.position.setY(-rig.cabin.glass * 1.7)}>
          <Solid geo={C.windowGlass.front} finish="lens" />
          <Solid geo={C.windowGlass.rear} finish="lens" />
        </Move>
      </Part>
      <Part id={hab(57)} main offset={[1.4, 0.5, 0.4]} anchor={[6.92, 4.65, -7.5]}>
        <Solid geo={C.lockButtons} finish="plastic" />
      </Part>
      <Part id={hab(58)} main offset={[1.3, 0.8, 0]} anchor={[6.55, 7.2, -14.35]}>
        <Solid geo={C.pillars} finish="plastic" />
      </Part>
      <Part id={hab(59)} main offset={[1.3, -0.2, 0]} anchor={[6.85, 1, -13.2]}>
        <Solid geo={C.sills} finish="plastic" />
      </Part>
      <Part id={hab(60)} main offset={[0, -0.4, 0]} anchor={[0, 0.6, -13.4]}>
        <Solid geo={C.carpet} finish="lining" />
      </Part>
      <Part id={hab(61)} main offset={[0, -0.6, 0]} anchor={[0, 0.45, -13.4]}>
        <Solid geo={C.insulation} finish="foam" />
      </Part>
      <Part id={hab(62)} main offset={[0, 1.4, 0]} anchor={[0, 11.15, -14.2]}>
        <Solid geo={C.headliner} finish="lining" />
      </Part>
      <Part id={hab(63)} main offset={[0, 1.2, 0.6]} anchor={[0, 10.65, -6.35]}>
        <Solid geo={C.sunVisors} finish="plastic" />
      </Part>
      <Part id={hab(64)} main offset={[0, 1.2, 0.4]} anchor={[0, 10.5, -6.15]}>
        <Solid geo={C.interiorMirror} finish="chrome" />
      </Part>
      <Part id={hab(65)} main offset={[1.2, 1.1, 0]} anchor={[5.7, 10.65, -10.2]}>
        <Solid geo={C.grabHandles} finish="plastic" />
      </Part>

      <Part id={hab(68)} main offset={[0, 0.4, -1.2]} anchor={[0, 1.25, -26.4]}>
        <Solid geo={C.bootFloor} finish="lining" />
      </Part>
      <Part id={hab(69)} main offset={[1.3, 0.4, -0.8]} anchor={[6.35, 2.6, -26.3]}>
        <Solid geo={C.bootSides} finish="casing" />
      </Part>
      <Part id={hab(70)} main offset={[0, 1.1, -0.6]} anchor={[0, 5.7, -23.5]}>
        <Solid geo={C.parcelShelf} finish="lining" />
      </Part>
      <Part id={hab(71)} main offset={[0, -0.4, -1]} anchor={[0, 0.6, -26.5]}>
        <Solid geo={C.spareWell} finish="body" />
      </Part>
      <Part id={hab(72)} main offset={[0, 0.3, -1.2]} anchor={[0, 0.85, -26.5]}>
        <Solid geo={C.spareWheel} finish="tyre" />
      </Part>
      <Part id={hab(73)} main offset={[0.8, 0.3, -1]} anchor={[2.4, 0.7, -27.6]}>
        <Solid geo={C.jackKit} finish="zinc" />
      </Part>
      <Part id={hab(74)} main offset={[0.8, 0.5, -1]} anchor={[5.6, 3.7, -25.2]}>
        <Solid geo={C.bootLamp} finish="lampWhite" />
      </Part>
      <Part id={hab(75)} main offset={[0, 0.6, -1.4]} anchor={[0, 4.7, -29.3]}>
        <Solid geo={C.tailgateTrim} finish="casing" />
      </Part>
    </OnBody>
  );
}
