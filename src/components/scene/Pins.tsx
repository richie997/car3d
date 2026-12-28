"use client";

import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { useShallow } from "zustand/react/shallow";
import { bodyOf, code, PARTS, twinsOf } from "@/lib/parts";
import { isLabelled, useWorkshop } from "@/lib/store";
import { partObjects } from "./rig";

const elements = new Map<number, HTMLButtonElement>();
const point = new Vector3();

/** Dans le Canvas : place chaque repère à l'écran après le calcul de la pose et de la caméra. */
export function PinTracker() {
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    for (const [id, element] of elements) {
      const object = partObjects.get(bodyOf(id));
      const anchor = object?.userData.anchor as [number, number, number] | undefined;
      if (!object || !anchor) {
        element.style.visibility = "hidden";
        continue;
      }
      object.updateWorldMatrix(true, false);
      point.set(...anchor).applyMatrix4(object.matrixWorld).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      element.style.visibility = point.z < 1 ? "visible" : "hidden";
      element.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  });
  return null;
}

/** Hors du Canvas : les repères sont de vrais boutons, accessibles au clavier. */
export function Pins() {
  const ids = useWorkshop(useShallow((s) => PARTS.filter((p) => isLabelled(s, p.id)).map((p) => p.id)));
  const selected = useWorkshop((s) => s.selected);
  const select = useWorkshop((s) => s.select);
  const whole = useWorkshop((s) => s.focus === "complet" || s.focus === "simulations");
  // En vue complète, une pièce commune porte tous ses repères.
  const text = (id: number) => (whole ? [id, ...twinsOf(id)] : [id]).map(code).join(" = ");

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {ids.map((id) => (
        <button
          key={id}
          ref={(element) => {
            if (element) elements.set(id, element);
            return () => {
              elements.delete(id);
            };
          }}
          type="button"
          className="pin"
          style={{ visibility: "hidden" }}
          data-active={selected === id}
          aria-label={`Repère ${code(id)}, ${PARTS[id - 1].name}`}
          onClick={() => select(id)}
        >
          {text(id)}
        </button>
      ))}
    </div>
  );
}
