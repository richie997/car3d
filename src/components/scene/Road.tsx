"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type Group, type Mesh } from "three";
import { roadHeight, sim, surfaceOf } from "@/lib/driveSim";
import { useWorkshop } from "@/lib/store";

const COLS = 36;
const ROWS = 48;
const WIDTH = 28;
const LENGTH = 72;

const COLORS: Record<string, [number, number, number]> = {
  asphalte: [0.28, 0.3, 0.32],
  ville: [0.34, 0.34, 0.33],
  montagne: [0.32, 0.34, 0.3],
  irregulier: [0.38, 0.34, 0.28],
  piste: [0.3, 0.32, 0.3],
  parking: [0.36, 0.37, 0.38],
  mouille: [0.18, 0.24, 0.3],
  atelier: [0.42, 0.44, 0.46],
};

/** Route pédagogique : la voiture reste à l'origine, le sol défile sous elle. */
export function Road() {
  const shown = useWorkshop((s) => s.focus === "simulations" && s.isolated === null);
  const group = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const rain = useRef<Mesh>(null);
  const geo = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(COLS * ROWS * 3);
    const col = new Float32Array(COLS * ROWS * 3);
    const idx: number[] = [];
    for (let j = 0; j < ROWS - 1; j++) {
      for (let i = 0; i < COLS - 1; i++) {
        const a = j * COLS + i;
        idx.push(a, a + COLS, a + 1, a + 1, a + COLS, a + COLS + 1);
      }
    }
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("color", new BufferAttribute(col, 3));
    g.setIndex(idx);
    return g;
  }, []);

  useFrame(() => {
    if (!shown || !mesh.current) return;
    const pos = geo.getAttribute("position") as BufferAttribute;
    const col = geo.getAttribute("color") as BufferAttribute;
    const tint = COLORS[surfaceOf(sim.scenario)] ?? COLORS.asphalte;
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const x = (i / (COLS - 1) - 0.5) * WIDTH;
        const z = (j / (ROWS - 1) - 0.35) * LENGTH;
        const along = sim.along - z;
        const y = -2.93 + roadHeight(sim.scenario, along, sim.lateral + x);
        const k = j * COLS + i;
        pos.setXYZ(k, x, y, z);
        const wet = sim.scenario === "21" ? 0.85 : 1;
        col.setXYZ(k, tint[0] * wet, tint[1] * wet, tint[2] * (sim.scenario === "21" ? 1.15 : 1));
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();
    if (group.current) group.current.rotation.y = -sim.yaw;
    if (rain.current) rain.current.visible = sim.rain > 0.2;
  });

  if (!shown) return null;
  return (
    <group ref={group}>
      <mesh ref={mesh} geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={sim.scenario === "21" ? 0.22 : 0.92} metalness={sim.scenario === "21" ? 0.18 : 0.02} />
      </mesh>
      <mesh ref={rain} position={[0, 8, -8]} visible={false} raycast={() => null}>
        <boxGeometry args={[18, 10, 22]} />
        <meshBasicMaterial color="#9bb4c4" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}
