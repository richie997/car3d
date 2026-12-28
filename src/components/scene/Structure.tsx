"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useContext, useEffect, useMemo, useRef } from "react";
import { type BufferGeometry, CatmullRomCurve3, DoubleSide, type Group, type Mesh, TubeGeometry, Vector3 } from "three";
import { hull, partById } from "@/lib/parts";
import { hullLevel, useWorkshop } from "@/lib/store";
import { LOAD_PATHS, type LoadPath, MOUNTS } from "@/lib/structure";
import { STRUCTURE_COLORS } from "@/lib/structureParts";
import type { P3 } from "./builders";
import { Part, PartContext, SideContext } from "./Part";
import { chassisLift, gearDrop, rig } from "./rig";
import { hullGeometry } from "./structureGeometry";

const { centre, half, roof } = hullGeometry;
const none = () => null;

/** Tôlerie d'une zone : couleur de sa famille dans l'onglet Structure, gris discret ailleurs. */
function Sheet({ geo, id }: { geo: BufferGeometry; id: number }) {
  const { glow } = useContext(PartContext);
  const structure = useWorkshop((s) => s.focus === "structure");
  const isolated = useWorkshop((s) => s.isolated !== null);
  const level = useWorkshop(hullLevel);
  const skinned = useWorkshop((s) => s.body);
  const solid = level > 0.97 || isolated;
  // Ailleurs, la caisse translucide laisse le pointeur atteindre les organes.
  const pickable = structure || isolated || (solid && !skinned);
  return (
    <mesh geometry={geo} raycast={pickable ? undefined : none} castShadow={solid && structure} receiveShadow={solid} renderOrder={1}>
      <meshStandardMaterial
        key={solid ? "s" : "t"}
        color={structure ? STRUCTURE_COLORS[partById(id).group] : "#8a9dab"}
        metalness={0.2}
        roughness={0.6}
        side={DoubleSide}
        transparent={!solid}
        opacity={solid ? 1 : Math.max(level * 0.85, glow * 0.9)}
        depthWrite={solid}
        emissive="#f04e0a"
        emissiveIntensity={glow}
      />
    </mesh>
  );
}

function Zone({ n, geo, offset, anchor, main = true }: { n: number; geo: BufferGeometry; offset: P3; anchor: P3; main?: boolean }) {
  return (
    <Part id={hull(n)} main={main} offset={offset} anchor={anchor}>
      <Sheet geo={geo} id={hull(n)} />
    </Part>
  );
}

/** Abaisse les trains roulants dans l'éclaté de structure ; la caisse reste en place. */
export function Drop({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => group.current?.position.setY(gearDrop()));
  return <group ref={group}>{children}</group>;
}

const TRAIN_COLORS = { avant: "#f04e0a", arriere: "#2f6fe0" } as const;

/** Points de liaison visibles à travers la tôle. */
function Mounts() {
  const shown = useWorkshop((s) => s.mounts && s.focus === "structure" && s.isolated === null && !s.section);
  if (!shown) return null;
  return [1, -1].flatMap((side) =>
    MOUNTS.map((m) => (
      <mesh key={`${side}${m.name}`} position={[side * m.at[0], m.at[1], m.at[2]]} raycast={none} renderOrder={10}>
        <sphereGeometry args={[0.27, 20, 14]} />
        <meshBasicMaterial color={TRAIN_COLORS[m.train]} transparent opacity={0.9} depthTest={false} />
      </mesh>
    )),
  );
}

const SEGMENTS = 220;
const RADIAL = 10;

/** Un chemin d'efforts qui progresse de la roue vers la caisse. */
function Path({ path }: { path: LoadPath }) {
  const [tube, curve] = useMemo(() => {
    const line = new CatmullRomCurve3(path.points.map((p) => new Vector3(...p)), false, "catmullrom", 0.3);
    return [new TubeGeometry(line, SEGMENTS, 0.12, RADIAL), line];
  }, [path]);
  useEffect(() => () => tube.dispose(), [tube]);
  const left = useRef<Mesh>(null);
  const right = useRef<Mesh>(null);
  const heads = useRef<Group>(null);

  useFrame(() => {
    const value = Math.min(1, Math.max(0, rig.value));
    const count = Math.round(value * SEGMENTS) * RADIAL * 6;
    left.current?.geometry.setDrawRange(0, count);
    right.current?.geometry.setDrawRange(0, count);
    const at = curve.getPointAt(value);
    heads.current?.children.forEach((head, i) => head.position.set(i ? -at.x : at.x, at.y, at.z));
  });

  const paint = <meshBasicMaterial color={path.color} transparent opacity={0.92} depthTest={false} side={DoubleSide} />;
  return (
    <>
      <mesh ref={left} geometry={tube} raycast={none} renderOrder={11} frustumCulled={false}>
        {paint}
      </mesh>
      <mesh ref={right} geometry={tube} scale={[-1, 1, 1]} raycast={none} renderOrder={11} frustumCulled={false}>
        {paint}
      </mesh>
      <group ref={heads}>
        {[0, 1].map((i) => (
          <mesh key={i} raycast={none} renderOrder={12}>
            <sphereGeometry args={[0.26, 18, 12]} />
            {paint}
          </mesh>
        ))}
      </group>
    </>
  );
}

/**
 * Caisse autoporteuse découpée en zones sélectionnables.
 * Les écarts de l'éclaté restent faibles : ces éléments sont soudés entre eux.
 */
export function Structure() {
  const group = useRef<Group>(null);
  useFrame(() => group.current?.position.setY(chassisLift()));
  const efforts = useWorkshop((s) => s.anim === "efforts");
  return (
    <group ref={group}>
      <Zone n={1} geo={centre.floor} offset={[0, -1.3, 0]} anchor={[5.2, -0.6, -8.5]} />
      <Zone n={2} geo={centre.rearFloor} offset={[0, 1.4, 0]} anchor={[1.5, 2.45, -25]} />
      <Zone n={6} geo={centre.tunnel} offset={[0, 1.6, 0]} anchor={[0, 0.75, -8.5]} />
      <Zone n={7} geo={centre.frontCross} offset={[0, 0, 1.8]} anchor={[0, 1.75, 6.8]} />
      <Zone n={8} geo={centre.midCross} offset={[0, -2.3, 0]} anchor={[2.4, -0.9, -11.5]} />
      <Zone n={9} geo={centre.rearCross} offset={[0, -1.1, 0]} anchor={[0, 2.05, -21.9]} />
      <Zone n={10} geo={centre.bulkhead} offset={[0, 1.7, 0]} anchor={[-1.5, 4.2, -3]} />
      <Zone n={19} geo={roof} offset={[0, 4.2, 0]} anchor={[0, 11.4, -14.5]} />
      {(["left", "right"] as const).map((side) => (
        <SideContext.Provider key={side} value={side}>
          <group scale={side === "left" ? 1 : [-1, 1, 1]}>
            <Zone n={3} geo={half.frontRail} offset={[0, -0.9, 0.9]} anchor={[4.35, 1.75, 4]} />
            <Zone n={4} geo={half.rearRail} offset={[0, -0.9, -0.9]} anchor={[4.5, 2, -27.6]} />
            <Zone n={5} geo={half.sill} offset={[1.7, -0.5, 0]} anchor={[7.85, -0.5, -11]} />
            <Zone n={11} geo={half.frontHouse} offset={[1.2, 1.2, 0.4]} anchor={[6.4, 2.6, 2.1]} />
            <Zone n={12} geo={half.rearHouse} offset={[1.2, 1.2, 0]} anchor={[6.8, 3.7, -24.4]} />
            <Zone n={14} geo={half.damperMount} offset={[-0.7, 1.2, 0]} anchor={[4.5, 3.9, -26.4]} />
            <Zone n={15} geo={half.cradleMount} offset={[0, -2.1, 0.9]} anchor={[4.4, 1.1, 0.95]} />
            <Zone n={16} geo={half.axleMount} offset={[0, -1.9, -0.9]} anchor={[5.5, 1.98, -20.6]} />
            <Zone n={17} geo={half.springMount} offset={[0, -1.9, -0.9]} anchor={[4.95, 1.75, -23.9]} />
            <Zone n={18} geo={half.reinforcement} offset={[0.9, -1.6, 0]} anchor={[5.8, -0.85, -5]} />
            <Zone n={19} geo={half.side} offset={[2.6, 3.4, 0]} anchor={[7.6, 6, -14.35]} main={false} />
          </group>
        </SideContext.Provider>
      ))}
      <Mounts />
      {efforts && LOAD_PATHS.map((path) => <Path key={path.name} path={path} />)}
    </group>
  );
}
