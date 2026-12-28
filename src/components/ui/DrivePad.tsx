"use client";

import { useEffect, useRef, useState } from "react";
import { setSimInput, shiftBy, sim } from "@/lib/driveSim";
import { GEAR_NAMES, type Gear } from "@/lib/driveline";
import { useWorkshop } from "@/lib/store";
import { Button } from "./controls";

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Zone de conduite à la souris, posée sur la scène. */
export function DrivePad() {
  const focus = useWorkshop((s) => s.focus);
  const driveMode = useWorkshop((s) => s.driveMode);
  const cameraOrbit = useWorkshop((s) => s.cameraOrbit);
  const assistClutch = useWorkshop((s) => s.assistClutch);
  const { setCameraOrbit, setAssistClutch, setSimView } = useWorkshop.getState();
  const pad = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState({ steer: 0, throttle: 0, brake: 0, gear: 0 as Gear });
  const active = focus === "simulations" && driveMode === "interactif" && !cameraOrbit;

  useEffect(() => {
    if (focus !== "simulations" || driveMode !== "interactif") return;
    const id = window.setInterval(() => setHint((h) => ({ ...h, gear: sim.input.gear })), 120);
    return () => window.clearInterval(id);
  }, [focus, driveMode]);

  useEffect(() => {
    if (!active) {
      setSimInput({ throttle: 0, brake: 0, steer: 0 });
      return;
    }
    const el = pad.current;
    if (!el) return;

    const steerFrom = (clientX: number) => {
      const box = el.getBoundingClientRect();
      return clamp(-((clientX - box.left) / Math.max(1, box.width) - 0.5) * 2.2, -1, 1);
    };

    const move = (e: PointerEvent) => {
      const steer = steerFrom(e.clientX);
      setSimInput({ steer });
      setHint((h) => ({ ...h, steer }));
    };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      el.setPointerCapture(e.pointerId);
      const steer = steerFrom(e.clientX);
      if (e.button === 2) {
        setSimInput({ brake: 0.85, throttle: 0, steer });
        setHint((h) => ({ ...h, steer, throttle: 0, brake: 0.85 }));
      } else if (e.button === 0) {
        setSimInput({ throttle: 0.78, brake: 0, steer });
        setHint((h) => ({ ...h, steer, throttle: 0.78, brake: 0 }));
      }
    };
    const up = (e: PointerEvent) => {
      if (e.button === 2) {
        setSimInput({ brake: 0 });
        setHint((h) => ({ ...h, brake: 0 }));
      }
      if (e.button === 0) {
        setSimInput({ throttle: 0 });
        setHint((h) => ({ ...h, throttle: 0 }));
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      shiftBy(e.deltaY < 0 ? 1 : -1);
    };
    const menu = (e: Event) => e.preventDefault();
    const leave = () => {
      setSimInput({ throttle: 0, brake: 0, steer: 0 });
      setHint((h) => ({ ...h, steer: 0, throttle: 0, brake: 0 }));
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("contextmenu", menu);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("contextmenu", menu);
    };
  }, [active]);

  if (focus !== "simulations" || driveMode !== "interactif") return null;

  return (
    <div
      ref={pad}
      className={`absolute inset-0 z-10 ${active ? "cursor-crosshair" : "pointer-events-none"}`}
      aria-label="Conduite à la souris"
    >
      <div className="pointer-events-auto absolute left-3 top-12 flex max-w-[min(100%,22rem)] flex-col gap-2 rounded border border-line bg-field/90 p-2 text-sm">
        <p className="font-medium">Conduite à la souris</p>
        <p className="text-soft">Gauche : accélérer. Droite : freiner. Déplacer : braquer. Molette : changer de rapport.</p>
        <div className="flex flex-wrap gap-1">
          <Button className="px-2" onClick={() => setSimInput({ key: 1, seated: true, belt: true })}>Contact</Button>
          <Button className="px-2" onClick={() => setSimInput({ key: 2, seated: true, belt: true })}>Démarreur</Button>
          <Button className="px-2" onClick={() => setSimInput({ key: 1 })}>Relâcher</Button>
          <Button className="px-2" active={assistClutch} onClick={() => setAssistClutch(!assistClutch)}>Embrayage assisté</Button>
          <Button className="px-2" active={cameraOrbit} onClick={() => setCameraOrbit(!cameraOrbit)}>{cameraOrbit ? "Reprendre le volant" : "Caméra"}</Button>
          <Button className="px-2" onClick={() => setSimView("conducteur")}>Vue conducteur</Button>
        </div>
        <div className="flex flex-wrap gap-1">
          {([-1, 0, 1, 2, 3, 4, 5] as Gear[]).map((g) => (
            <Button key={g} className="px-2" active={hint.gear === g} onClick={() => setSimInput({ gear: g })}>
              {g === -1 ? "R" : g === 0 ? "N" : GEAR_NAMES[g]}
            </Button>
          ))}
        </div>
        <p className="tabular-nums text-soft">
          Volant {(hint.steer * 100).toFixed(0)} · Accélérateur {(hint.throttle * 100).toFixed(0)} · Frein {(hint.brake * 100).toFixed(0)}
        </p>
      </div>
    </div>
  );
}
