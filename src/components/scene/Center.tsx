"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { Quaternion, Vector3 } from "three";
import { PT } from "@/lib/kinematics";
import { PINION } from "@/lib/parts";
import { frame, PINION_AXIS, SPT } from "@/lib/steering";
import * as G from "./geometry";
import { Part, Solid } from "./Part";
import { rig } from "./rig";
import * as S from "./steeringGeometry";

const R = PT.rackEnd;
const PINION_QUAT = frame(new Vector3(1, 0, 0), PINION_AXIS, new Quaternion());

/** Éléments uniques, centrés sur l'axe du véhicule. */
export function Center() {
  const bar = useMemo(() => G.makeBar(), []);
  useEffect(() => () => bar.dispose(), [bar]);
  const rackBar = useRef<Group>(null);
  const pinion = useRef<Group>(null);

  useFrame(() => {
    bar.twist(rig.left.barAngle, rig.right.barAngle);
    rackBar.current?.position.setX(rig.rack);
    pinion.current?.rotation.set(0, rig.steering.pinion, 0);
  });

  return (
    <>
      <Part id={1} main offset={[0, -4.6, 0]} span={[0.1, 0.9]} anchor={[0, -0.6, 0.95]}>
        <Solid geo={G.cradle} finish="blackSteel" />
        <Solid geo={G.cradleBolts} finish="zinc" />
      </Part>

      {/* Aussi présentée sous DIR-01 : c'est le même objet. */}
      <Part
        id={21}
        main
        offset={[0, 0.4, -3.2]}
        also={{ direction: [0, 0.5, -2.4] }}
        span={[0.2, 0.85]}
        anchor={[-0.6, 0.35, -1.3]}
      >
        <group position={[0, R.y, R.z]}>
          <Solid geo={S.housing} finish="aluminium" clip />
          <group ref={rackBar}>
            <Solid geo={S.rackBar} finish="rack" clip />
          </group>
        </group>
        <group position={SPT.pinion.toArray()} quaternion={PINION_QUAT}>
          <Solid geo={S.pinionCase} finish="aluminium" clip />
        </group>
      </Part>
      {/* DIR-09 : compris dans AV-21, il ne sort du boîtier que dans l'éclaté de la direction. */}
      <Part
        id={PINION}
        main
        channel="avant"
        offset={[0, 0.4, -3.2]}
        also={{ direction: [0, 1.4, -3.3] }}
        span={[0.2, 0.85]}
        anchor={SPT.pinion.toArray()}
      >
        <group position={SPT.pinion.toArray()} quaternion={PINION_QUAT}>
          <group ref={pinion}>
            <Solid geo={S.pinion} finish="pinion" clip />
          </group>
        </group>
      </Part>

      <Part id={14} main offset={[0, -1.9, -3]} span={[0.15, 0.85]} anchor={[0.6, -0.34, -2.2]}>
        <Solid geo={bar} finish="steel" vertexColors />
      </Part>

      {([1, -1] as const).map((s) => (
        <group key={s}>
          <Part
            id={16}
            main={s === 1}
            offset={[0, -1.9, -4.1]}
            span={[0.1, 0.85]}
            anchor={[s * G.BUSH_X + 0.22, -0.45, -2.2]}
          >
            <Solid geo={G.barBush} finish="rubber" position={[s * G.BUSH_X, 0, 0]} />
          </Part>
          <Part
            id={15}
            main={s === 1}
            offset={[0, -1.9, -5.2]}
            span={[0.1, 0.85]}
            anchor={[s * G.BUSH_X, -0.18, -2.2]}
          >
            <Solid geo={G.barClamp} finish="zinc" position={[s * G.BUSH_X, 0, 0]} />
            <Solid geo={G.barClampBolts} finish="steel" position={[s * G.BUSH_X, 0, 0]} />
          </Part>
        </group>
      ))}
    </>
  );
}
