"use client";

import { useEffect, useState } from "react";
import { DIAG_CASES, dashOf, type DriveInput, KMH, SCENARIOS, scenarioOf, setSimInput, sim } from "@/lib/driveSim";
import { GEAR_NAMES, GEARS, type Gear } from "@/lib/driveline";
import { useWorkshop } from "@/lib/store";
import { Button, Icon, Range } from "./controls";

const VIEWS = [
  { id: "route" as const, label: "Extérieure" },
  { id: "conducteur" as const, label: "Intérieure" },
  { id: "mecanique" as const, label: "Transparente" },
  { id: "coupe" as const, label: "Coupe" },
  { id: "eclate" as const, label: "Éclatée" },
];

function Gauge({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="min-w-20 rounded border border-line bg-field px-2 py-1">
      <p className="text-[11px] text-soft">{label}</p>
      <p className="font-cond text-lg font-semibold tabular-nums leading-none">
        {value}
        {unit ? <span className="ml-1 text-xs font-medium text-soft">{unit}</span> : null}
      </p>
    </div>
  );
}

/** Tableau de bord, scénarios et commandes des simulations. */
export function SimDeck() {
  const scenario = useWorkshop((s) => s.scenario);
  const driveMode = useWorkshop((s) => s.driveMode);
  const simView = useWorkshop((s) => s.simView);
  const playing = useWorkshop((s) => s.playing);
  const speed = useWorkshop((s) => s.speed);
  const sound = useWorkshop((s) => s.sound);
  const volume = useWorkshop((s) => s.volume);
  const labels = useWorkshop((s) => s.labels);
  const { setScenario, setDriveMode, setSimView, setPlaying, setSpeed, setSound, setVolume, seekScenario, toggle, reset, beginDrive } = useWorkshop.getState();
  const [hist, setHist] = useState<{ rpm: number; kmh: number }[]>([]);
  const info = scenarioOf(scenario);
  const dash = dashOf();

  useEffect(() => {
    const id = window.setInterval(() => {
      setHist((prev) => {
        const next = [...prev, { rpm: sim.rpm, kmh: Math.abs(sim.speed) * KMH }];
        return next.length > 80 ? next.slice(next.length - 80) : next;
      });
    }, 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (driveMode !== "interactif") return;
    const down = (e: KeyboardEvent) => {
      const patch: Partial<DriveInput> = {};
      if (e.key === "ArrowUp" || e.key === "z") patch.throttle = 0.7;
      if (e.key === "ArrowDown" || e.key === "s") patch.brake = 0.7;
      if (e.key === "ArrowLeft" || e.key === "q") patch.steer = 0.6;
      if (e.key === "ArrowRight" || e.key === "d") patch.steer = -0.6;
      if (e.key === " ") patch.clutch = 1;
      if (e.key === "Shift") patch.park = 1;
      if (Object.keys(patch).length) {
        e.preventDefault();
        setSimInput(patch);
      }
    };
    const up = (e: KeyboardEvent) => {
      const patch: Partial<DriveInput> = {};
      if (e.key === "ArrowUp" || e.key === "z") patch.throttle = 0;
      if (e.key === "ArrowDown" || e.key === "s") patch.brake = 0;
      if (e.key === "ArrowLeft" || e.key === "q" || e.key === "ArrowRight" || e.key === "d") patch.steer = 0;
      if (e.key === " ") patch.clutch = 0;
      if (e.key === "Shift") patch.park = 0;
      if (Object.keys(patch).length) setSimInput(patch);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [driveMode]);

  const diag = DIAG_CASES.find((c) => c.fault === sim.fault);

  return (
    <div className="flex flex-col bg-panel lg:max-h-[42dvh]">
      <div className="scroll flex flex-col gap-3 px-4 py-3 lg:overflow-y-auto">
        <p className="text-sm text-soft" role="note">
          Simulations pédagogiques. Les valeurs sont illustratives : elles ne valident ni une Clio réelle, ni une consigne de conduite.
        </p>

        <div className="flex flex-wrap items-end gap-2">
          <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
            Scénario
            <select
              className="h-9 rounded border border-line bg-field px-2"
              value={scenario}
              onChange={(e) => setScenario(e.target.value as typeof scenario)}
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </label>
          <Button active={driveMode === "demo"} onClick={() => setDriveMode("demo")}>Automatique</Button>
          <Button active={driveMode === "interactif"} onClick={() => setDriveMode("interactif")}>Conduire</Button>
          <Button onClick={beginDrive}>Conduire à la souris</Button>
        </div>
        <p className="text-sm">{info.hint}</p>

        <div className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <Button key={v.id} active={simView === v.id} className="px-2.5" onClick={() => setSimView(v.id)}>{v.label}</Button>
          ))}
          <Button active={playing} onClick={() => setPlaying(!playing)}>
            <Icon name={playing ? "pause" : "play"} /> {playing ? "Pause" : "Lecture"}
          </Button>
          <Button active={speed < 0.6} onClick={() => setSpeed(speed < 0.6 ? 1 : 0.35)}>Ralenti</Button>
          <Button onClick={() => { setScenario(scenario); }}>Rejouer</Button>
          <Button active={labels} onClick={() => toggle("labels")}>Repères</Button>
          <Button active={sound} onClick={() => setSound(!sound)}>Sons</Button>
          <Range label="Volume" value={volume} onChange={setVolume} className="w-24" valueText={`${volume} %`} />
          <Button onClick={reset} className="ml-auto"><Icon name="reset" /> Réinitialiser</Button>
        </div>

        <label className="flex items-center gap-2 text-sm">
          Chronologie
          <Range
            label="Chronologie du scénario"
            value={Math.round((sim.time / Math.max(1, sim.duration)) * 100)}
            onChange={(v) => seekScenario((v / 100) * sim.duration)}
            className="min-w-40 flex-1"
            valueText={`${sim.time.toFixed(1)} s`}
          />
          <span className="w-16 text-right tabular-nums">{sim.time.toFixed(1)} s</span>
        </label>

        <div className="flex flex-wrap gap-2">
          <Gauge label="Vitesse" value={dash.kmh.toFixed(0)} unit="km/h" />
          <Gauge label="Régime" value={dash.rpm.toFixed(0)} unit="tr/min" />
          <Gauge label="Rapport" value={dash.gear} />
          <Gauge label="Température" value={(dash.temp * 100).toFixed(0)} unit="%" />
          <Gauge label="Charge" value={(sim.load * 100).toFixed(0)} unit="%" />
          <Gauge label="Injection" value={(sim.inject * 100).toFixed(0)} unit="%" />
          <Gauge label="Turbo" value={(sim.turbo * 100).toFixed(0)} unit="%" />
          <Gauge label="Cycle" value={sim.degrees.toFixed(0)} unit="°" />
          <Gauge label="Roue AVG" value={sim.wheelSpin.fl.toFixed(1)} />
          <Gauge label="Roue AVD" value={sim.wheelSpin.fr.toFixed(1)} />
        </div>
        <p className="text-sm font-medium">{sim.phase}</p>
        <svg viewBox="0 0 160 36" className="h-10 w-full max-w-md text-pick" aria-hidden>
          <polyline fill="none" stroke="currentColor" strokeWidth="1.2" points={hist.map((p, i) => `${(i / 79) * 160},${34 - (p.rpm / 4200) * 30}`).join(" ")} />
          <polyline fill="none" stroke="#2f6fe0" strokeWidth="1.2" points={hist.map((p, i) => `${(i / 79) * 160},${34 - (p.kmh / 140) * 30}`).join(" ")} />
        </svg>

        {driveMode === "interactif" && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm">Accélérateur<Range label="Accélérateur" value={sim.input.throttle * 100} onChange={(v) => setSimInput({ throttle: v / 100 })} /></label>
            <label className="text-sm">Embrayage<Range label="Embrayage" value={sim.input.clutch * 100} onChange={(v) => setSimInput({ clutch: v / 100 })} /></label>
            <label className="text-sm">Frein<Range label="Frein" value={sim.input.brake * 100} onChange={(v) => setSimInput({ brake: v / 100 })} /></label>
            <label className="text-sm">Frein à main<Range label="Frein à main" value={sim.input.park * 100} onChange={(v) => setSimInput({ park: v / 100 })} /></label>
            <label className="text-sm">Volant<Range label="Volant" min={-100} value={sim.input.steer * 100} onChange={(v) => setSimInput({ steer: v / 100 })} /></label>
            <div className="flex flex-wrap gap-1">
              {GEARS.map((g) => (
                <Button key={g} active={sim.input.gear === g} className="px-2" onClick={() => setSimInput({ gear: g as Gear, clutch: 1 })}>
                  {g === -1 ? "R" : g === 0 ? "N" : GEAR_NAMES[g]}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1">
              <Button active={sim.input.key === 0} onClick={() => setSimInput({ key: 0 })}>Clé 0</Button>
              <Button active={sim.input.key === 1} onClick={() => setSimInput({ key: 1, seated: true, belt: true })}>Contact</Button>
              <Button active={sim.input.key === 2} onClick={() => setSimInput({ key: 2, seated: true, belt: true })}>Démarreur</Button>
            </div>
            <p className="text-sm text-soft">Souris sur la scène : gauche accélère, droite freine, le déplacement braque, la molette change de rapport. Clavier : Z/S, Q/D, Espace, Maj. En conduite libre, même un scénario d&apos;atelier peut avancer.</p>
          </div>
        )}

        {scenario === "28" && diag && (
          <aside className="rounded border border-line bg-field p-3 text-sm" aria-label="Valise pédagogique">
            <p className="font-medium">Valise OBD pédagogique</p>
            <p>Code illustratif : <span className="font-cond font-semibold">{diag.code}</span></p>
            <p>Voyant : {diag.lamp}. Système concerné : {diag.system}.</p>
            <p>{diag.hint}</p>
            <p className="mt-1 text-soft">Un code désigne un système observé. Il n&apos;indique pas automatiquement la pièce à remplacer. Mesures fictives, clairement identifiées.</p>
            <p>Mesure fictive de tension : {sim.fault === "batterie" ? "11,4 V" : "12,6 V"} · température fictive : {sim.fault === "temperature" ? "incohérente" : `${(sim.temp * 100).toFixed(0)} %`}</p>
          </aside>
        )}

        {scenario === "27" && (
          <p className="text-sm text-soft">Chauffage et ventilation représentés. Le circuit frigorifique n&apos;est montré que si la climatisation est confirmée sur le véhicule : ici, l&apos;équipement reste à confirmer.</p>
        )}
        {scenario === "21" && (
          <p className="text-sm text-soft">Adhérence réduite. Ni antipatinage ni ESP ne sont représentés : leur présence n&apos;est pas confirmée. Patinage illustratif : {(sim.slip * 100).toFixed(0)} %.</p>
        )}
        {scenario === "22" && (
          <p className="text-sm text-soft">Différentiel ouvert de traction avant. En virage, la roue intérieure tourne moins vite. Écart illustratif : {Math.abs(sim.wheelSpin.fl - sim.wheelSpin.fr).toFixed(2)}.</p>
        )}
      </div>
    </div>
  );
}
