"use client";

import { Environment, Grid, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BackSide, type Group, Object3D } from "three";
import { REAR_Z } from "@/lib/rear";
import { sim } from "@/lib/driveSim";
import { type Focus, useWorkshop } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Cabin } from "./Cabin";
import { Brakes } from "./Brakes";
import { Center } from "./Center";
import { Chassis } from "./Chassis";
import { Corner } from "./Corner";
import { Driveline, DrivelineControls } from "./Driveline";
import { Electric } from "./Electric";
import { Engine, EngineMounts } from "./Engine";
import { Flows } from "./Flows";
import { Pins, PinTracker } from "./Pins";
import { RearAxle } from "./RearAxle";
import { Road } from "./Road";
import { gearDrop, partObjects, rig, stepRig } from "./rig";
import { SimSound } from "./SimSound";
import { Steering } from "./Steering";
import { Drop, Structure } from "./Structure";
import { BodySystems, EngineSystems } from "./Systems";
import { Underbody } from "./Underbody";
import { Wiring } from "./Wiring";

/** Placé en premier dans l'arbre : la pose est calculée avant que les pièces ne la lisent. */
function Driver() {
  useFrame((_, delta) => stepRig(useWorkshop.getState(), delta));
  return null;
}

/** Accès au modèle pour les vérifications automatisées, en développement seulement. */
function DevProbe() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    Object.assign(window, { __clio: { store: useWorkshop, rig, partObjects, three: get, sim } });
  }, [get]);
  return null;
}

function Ground() {
  const ref = useRef<Group>(null);
  useFrame(() => ref.current?.position.setY(-2.93 - Math.max(rig.explode.avant, rig.explode.arriere) * 5.4 + gearDrop()));
  const visible = useWorkshop((s) => s.isolated === null && s.section === null && s.focus !== "simulations");
  return (
    <group ref={ref} position-z={REAR_Z / 2} visible={visible}>
      <Grid
        args={[150, 150]}
        side={BackSide}
        cellSize={2}
        sectionSize={10}
        cellThickness={0.6}
        sectionThickness={1}
        cellColor="#a3b0ba"
        sectionColor="#7f909d"
        fadeDistance={120}
        fadeStrength={1.6}
      />
    </group>
  );
}

const LIGHT_Z: Record<Focus, number> = {
  avant: 0, arriere: REAR_Z, direction: -5, freinage: REAR_Z / 2, structure: REAR_Z / 2, transmission: 0, moteur: 0, distribution: 0, injection: REAR_Z / 2, air: 0,
  refroidissement: 0, echappement: REAR_Z / 2, soubassement: REAR_Z / 2,   electricite: REAR_Z / 2, habitacle: REAR_Z / 2, complet: REAR_Z / 2, simulations: REAR_Z / 2,
};

/** Lumière principale : son ombre couvre l'ensemble affiché. */
function KeyLight() {
  const focus = useWorkshop((s) => s.focus);
  const target = useMemo(() => new Object3D(), []);
  const half = LIGHT_Z[focus] === REAR_Z / 2 ? 26 : 18;
  return (
    <group position-z={LIGHT_Z[focus]}>
      <primitive object={target} />
      <directionalLight
        key={half}
        target={target}
        position={[14, 22, 16]}
        intensity={2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-half, half, half, -half, 1, 80]} />
      </directionalLight>
    </group>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <KeyLight />
      {/* Éclairage par-dessous : le train est surtout observé depuis la fosse. */}
      <directionalLight position={[-8, -16, 10]} intensity={1.7} />
      <directionalLight position={[-14, 6, -12]} intensity={0.8} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#8c979f"]} />
        <Lightformer form="rect" intensity={3} position={[0, 12, 4]} rotation-x={Math.PI / 2} scale={[22, 8, 1]} />
        <Lightformer form="rect" intensity={2} position={[14, 2, 6]} rotation-y={-Math.PI / 2} scale={[14, 7, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-14, 2, 2]} rotation-y={Math.PI / 2} scale={[14, 7, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[0, -12, 2]} rotation-x={-Math.PI / 2} scale={[16, 8, 1]} />
      </Environment>
    </>
  );
}

export default function Scene() {
  return (
    <>
      <Canvas
        dpr={[1, 2]}
        shadows="percentage"
        camera={{ position: [19, 9, 27], fov: 32, near: 0.3, far: 400 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        onPointerMissed={(e) => {
          if (e.type === "click") useWorkshop.getState().select(null);
        }}
      >
        <Driver />
        <DevProbe />
        <SimSound />
        <Lights />
        <Ground />
        <Road />
        <Drop>
          <Center />
          <Corner side="left" />
          <Corner side="right" />
          <RearAxle />
          <Driveline />
          <Engine />
          <EngineMounts />
          <EngineSystems />
        </Drop>
        <BodySystems />
        <Underbody />
        <Electric />
        <Cabin />
        <Wiring />
        <Flows />
        <DrivelineControls />
        <Steering />
        <Brakes />
        <Structure />
        <Chassis />
        <CameraRig />
        <PinTracker />
      </Canvas>
      <Pins />
    </>
  );
}
