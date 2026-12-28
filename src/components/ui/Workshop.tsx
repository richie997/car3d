"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import { code, partById } from "@/lib/parts";
import { type Focus, useWorkshop } from "@/lib/store";
import { CommandDeck } from "./CommandDeck";
import { DrivePad } from "./DrivePad";
import { PartSheet } from "./PartSheet";
import { PartsList } from "./PartsList";

const Scene = dynamic(() => import("@/components/scene/Scene"), {
  ssr: false,
  loading: () => (
    <p className="grid h-full place-items-center text-[15px] text-soft" role="status">
      Préparation de la scène 3D…
    </p>
  ),
});

/** Sans WebGL, les fiches et la liste restent consultables. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-6 text-center" role="alert">
        <p className="max-w-sm text-[15px]">
          La scène 3D n&apos;a pas pu démarrer. Activez l&apos;accélération matérielle (WebGL) dans votre navigateur, puis rechargez la page. Les fiches restent consultables.
        </p>
      </div>
    );
  }
}

function Status() {
  const hovered = useWorkshop((s) => s.hovered);
  const section = useWorkshop((s) => s.section);
  const isolated = useWorkshop((s) => s.isolated);
  const spread = useWorkshop((s) => (s.focus === "structure" || s.focus === "complet") && s.explode.structure > 0);
  const { setSection, isolate } = useWorkshop.getState();
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3">
      <p className="min-h-7 rounded bg-field/85 px-2.5 py-1 text-sm">
        {hovered ? (
          <>
            <span className="font-cond font-semibold text-pick">{code(hovered)}</span> {partById(hovered).name}
          </>
        ) : (
          <span className="text-soft">
            <span className="pointer-coarse:hidden">Glisser : tourner. Molette : zoomer. Clic droit : déplacer.</span>
            <span className="hidden pointer-coarse:inline">Un doigt : tourner. Deux doigts : zoomer, déplacer.</span>
          </span>
        )}
      </p>
      {(section || isolated !== null) && (
        <button
          type="button"
          onClick={() => (isolated !== null ? isolate(null) : setSection(null))}
          className="pointer-events-auto rounded bg-ink px-3 py-1 text-sm font-medium text-white"
        >
          {isolated !== null ? "Quitter l'isolation" : "Quitter la coupe"}
        </button>
      )}
      {spread && (
        <p className="max-w-md rounded border border-line bg-field/90 px-2.5 py-1 text-sm" role="note">
          Caisse soudée : l&apos;écart montre la forme des zones, elles ne se déboulonnent pas. Seuls les trains se déposent.
        </p>
      )}
    </div>
  );
}

const TRAINS: { id: Focus; label: string; short: string }[] = [
  { id: "structure", label: "Structure", short: "Caisse" },
  { id: "avant", label: "Train avant", short: "Avant" },
  { id: "arriere", label: "Train arrière", short: "Arrière" },
  { id: "direction", label: "Direction", short: "Direction" },
  { id: "freinage", label: "Freinage", short: "Freins" },
  { id: "transmission", label: "Transmission", short: "Transm." },
  { id: "moteur", label: "Moteur K9K", short: "Moteur" },
  { id: "distribution", label: "Distribution", short: "Distribution" },
  { id: "injection", label: "Injection", short: "Injection" },
  { id: "air", label: "Admission/Turbo", short: "Turbo" },
  { id: "refroidissement", label: "Refroidissement", short: "Refroid." },
  { id: "echappement", label: "Échappement", short: "Échapp." },
  { id: "soubassement", label: "Soubassement et réseaux", short: "Réseaux" },
  { id: "electricite", label: "Électricité", short: "Électricité" },
  { id: "habitacle", label: "Habitacle", short: "Habitacle" },
  { id: "complet", label: "Véhicule complet", short: "Complet" },
  { id: "simulations", label: "Simulations de conduite", short: "Simul." },
];

/** Choix de l'ensemble : la caméra, la liste, l'éclatement et les animations suivent. */
function TrainTabs() {
  const focus = useWorkshop((s) => s.focus);
  const setFocus = useWorkshop((s) => s.setFocus);
  const strip = useRef<HTMLDivElement>(null);
  // Sur écran étroit, la bande défile : l'onglet actif reste visible.
  useEffect(() => {
    const box = strip.current;
    const tab = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (box && tab) box.scrollTo({ left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [focus]);
  return (
    <div
      ref={strip}
      role="group"
      aria-label="Ensemble affiché"
      className="scroll relative flex min-w-0 rounded border border-line bg-field max-lg:w-full max-lg:overflow-x-auto lg:flex-1 lg:flex-wrap"
    >
      {TRAINS.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={focus === t.id}
          aria-label={t.label}
          onClick={() => setFocus(t.id)}
          className={`h-9 shrink-0 whitespace-nowrap rounded-[3px] px-2.5 text-sm font-medium transition-colors lg:h-8 ${focus === t.id ? "bg-ink text-white" : "text-soft hover:text-ink"}`}
        >
          <span className="max-md:hidden">{t.label}</span>
          <span className="md:hidden">{t.short}</span>
        </button>
      ))}
    </div>
  );
}

type Tab = "commandes" | "pieces" | "fiche";
const TABS: { id: Tab; label: string }[] = [
  { id: "commandes", label: "Commandes" },
  { id: "pieces", label: "Pièces" },
  { id: "fiche", label: "Fiche" },
];

export function Workshop() {
  // Sur petit écran, un seul panneau est visible sous la scène.
  const [tab, setTab] = useState<Tab>("commandes");
  const only = (id: Tab) => (tab === id ? "" : "max-lg:hidden");

  return (
    <div className="flex h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[286px_minmax(0,1fr)_340px] lg:grid-rows-[auto_minmax(0,1fr)_auto]">
      <header className="flex shrink-0 items-center max-lg:flex-wrap justify-between gap-x-6 gap-y-2 border-b border-line px-4 py-2 lg:col-span-3">
        <h1 className="whitespace-nowrap font-cond text-xl font-semibold leading-none">Clio 2 Virtual Workshop</h1>
        <TrainTabs />
        <p className="shrink-0 truncate text-sm text-soft max-2xl:hidden">
          <span className="max-2xl:hidden">Clio II 1.5 dCi 2003. </span>Modèle pédagogique non coté
        </p>
      </header>

      <main className="stage relative h-[46dvh] shrink-0 md:h-[54dvh] lg:order-2 lg:h-auto lg:min-h-0" aria-label="Scène 3D du soubassement">
        <SceneBoundary>
          <Scene />
        </SceneBoundary>
        <Status />
        <DrivePad />
      </main>

      <div className="flex shrink-0 border-y border-line bg-panel lg:hidden" role="tablist" aria-label="Panneaux">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`h-11 flex-1 text-[15px] font-medium ${tab === t.id ? "bg-ink text-white" : "text-soft"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <aside
        aria-label="Navigateur des composants"
        className={`flex min-h-0 flex-1 flex-col border-line lg:order-1 lg:border-r ${only("pieces")}`}
      >
        <PartsList onPick={() => setTab("fiche")} />
      </aside>

      <aside
        aria-label="Fiche technique"
        className={`scroll min-h-0 flex-1 overflow-y-auto border-line lg:order-3 lg:border-l ${only("fiche")}`}
      >
        <PartSheet />
      </aside>

      <section
        aria-label="Commandes de visualisation"
        className={`scroll min-h-0 border-line max-lg:flex-1 overflow-y-auto lg:order-4 lg:col-span-3 lg:max-h-[42dvh] lg:border-t ${only("commandes")}`}
      >
        <CommandDeck />
      </section>
    </div>
  );
}
