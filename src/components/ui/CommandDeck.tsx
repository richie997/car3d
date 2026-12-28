"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { DRIVES, ENGINE, oneWay, rig } from "@/components/scene/rig";
import { ABS_NAMES, CIRCUIT, WHEEL_NAMES, WHEELS } from "@/lib/brakes";
import { type Gear, GEAR_NAMES, GEARS } from "@/lib/driveline";
import { type Axle, axleOf, brake, code, drive, partById, steer } from "@/lib/parts";
import { LOAD_PATHS, stepAt } from "@/lib/structure";
import { type Anim, animsOf, covers, type Focus, offers, type Section, SECTION_ZONE, useWorkshop, type View, type Zone, ZONE_GROUP, zonesOf } from "@/lib/store";
import { Button, Icon, Range } from "./controls";
import { SimDeck } from "./SimDeck";
import { CircuitChips, hasLegend, Legend, ScanTool, Steps, SYSTEM_ANIMS, SYSTEM_CHAINS, SYSTEM_VIEWS, systemReadout } from "./systems";

const VIEWS: { id: View; label: string }[] = [
  { id: "quart", label: "Trois-quarts" },
  { id: "face", label: "Face" },
  { id: "cote", label: "Côté" },
  { id: "dessous", label: "Dessous" },
  { id: "dessus", label: "Dessus" },
];

interface AnimInfo {
  label: string;
  hint: string;
  low: string;
  high: string;
}

const ANIMS: Record<Anim, AnimInfo> = {
  suspension: {
    label: "Suspension",
    hint: "Les deux roues montent et descendent : le ressort se comprime, la tige rentre dans le corps, le triangle pivote.",
    low: "Détente",
    high: "Compression",
  },
  direction: {
    label: "Braquage",
    hint: "La crémaillère glisse et pousse une biellette pendant qu'elle tire l'autre. Le porte-fusée tourne autour de l'axe de pivot.",
    low: "À gauche",
    high: "À droite",
  },
  bosse: {
    label: "Roue sur bosse",
    hint: "Seule la roue arrière gauche monte : son bras pivote, l'autre reste en place et la traverse se vrille légèrement. La couleur signale la torsion, sans calcul de résistance.",
    low: "Avant la bosse",
    high: "Après la bosse",
  },
  roulis: {
    label: "Anti-roulis",
    hint: "Une roue monte, l'autre descend : les bras de la barre tournent en sens opposés et sa partie centrale se tord. La couleur signale la torsion.",
    low: "Roue droite haute",
    high: "Roue gauche haute",
  },
  freinage: {
    label: "Freinage",
    hint: "Le piston pousse la plaquette intérieure, le corps coulisse et tire l'autre. Le disque chauffe et la roue ralentit.",
    low: "Relâché",
    high: "Pression",
  },
  stationnement: {
    label: "Frein de stationnement",
    hint: "Le levier à main tire les câbles. Dans chaque tambour arrière, un petit levier écarte les mâchoires sans pression hydraulique : les pistons du cylindre ne bougent pas.",
    low: "Desserré",
    high: "Serré",
  },
  abs: {
    label: "Régulation ABS",
    hint: "Une roue ralentit plus vite que le véhicule : le calculateur maintient sa pression, la réduit, puis la réapplique. Les autres roues gardent la leur. Cycle ralenti et qualitatif, sans valeur de performance.",
    low: "Roulage",
    high: "Arrêt",
  },
  efforts: {
    label: "Chemin des efforts",
    hint: "Les tracés partent du contact des roues, passent par les trains et leurs fixations, puis se répartissent dans les longerons, le plancher, les traverses et les bas de caisse. Aucune barre ne relie directement les deux essieux. Lecture qualitative, sans calcul.",
    low: "Roue",
    high: "Caisse",
  },
  transmission: {
    label: "Chaîne en marche",
    hint: "Le moteur entraîne l'embrayage, la boîte, le couple final, le différentiel, puis les deux demi-arbres et les roues avant. Le curseur règle le régime, les boutons choisissent le rapport. Vitesses relatives : aucun rapport constructeur.",
    low: "Ralenti",
    high: "Accéléré",
  },
  embrayage: {
    label: "Embrayage",
    hint: "La pédale tire le câble, la fourchette bascule sur son pivot et pousse la butée. Le diaphragme s'inverse, le plateau recule et le disque se libère : l'arbre primaire n'est plus entraîné, le moteur continue de tourner. Déplacements exagérés pour être visibles.",
    low: "Relâchée",
    high: "Enfoncée",
  },
  rapports: {
    label: "Passage des rapports",
    hint: "Point mort, cinq rapports, puis marche arrière à l'arrêt. À chaque passage, l'embrayage s'ouvre, la fourchette déplace un baladeur, la bague égalise les vitesses et le pignon choisi devient solidaire de son arbre.",
    low: "Point mort",
    high: "Marche arrière",
  },
  virage: {
    label: "Virage",
    hint: "La roue extérieure parcourt plus de chemin et tourne plus vite. Les satellites pivotent sur leur axe et laissent les deux planétaires tourner à des vitesses différentes. Différentiel ouvert, sans glissement limité.",
    low: "À gauche",
    high: "À droite",
  },
  joints: {
    label: "Joints en mouvement",
    hint: "Roues braquées, suspension comprimée puis détendue : les joints extérieurs prennent l'angle, le demi-arbre garde sa longueur et le tripode coulisse dans la tulipe.",
    low: "Détente, à gauche",
    high: "Compression, à droite",
  },
  ...SYSTEM_ANIMS,
  sieges: {
    label: "Réglage des sièges",
    hint: "Les sièges avant avancent, les dossiers s'inclinent et le siège conducteur peut monter. Courses illustratives, sans valeur constructeur.",
    low: "Position de conduite",
    high: "Réglage extrême",
  },
  banquette: {
    label: "Rabattement de la banquette",
    hint: "Les dossiers arrière basculent vers l'avant pour agrandir le coffre. Configuration fractionnée représentée à titre pédagogique.",
    low: "Dossiers relevés",
    high: "Dossiers rabattus",
  },
  pedales: {
    label: "Pédales",
    hint: "L'accélérateur, le frein et l'embrayage s'enfoncent ensemble pour montrer leur course. Les liaisons restent celles des systèmes déjà présents.",
    low: "Relâchées",
    high: "Enfoncées",
  },
  boiteGants: {
    label: "Boîte à gants",
    hint: "Le couvercle pivote sur ses charnières. Ouverture pédagogique, sans cote.",
    low: "Fermée",
    high: "Ouverte",
  },
  vitres: {
    label: "Lève-vitres",
    hint: "Les vitres descendent dans les portes. Interrupteurs représentés selon une finition électrique ; des manivelles restent possibles.",
    low: "Fermées",
    high: "Ouvertes",
  },
  plafonnier: {
    label: "Éclairage intérieur",
    hint: "Le plafonnier s'allume. Intensité relative, sans valeur d'éclairement.",
    low: "Éteint",
    high: "Allumé",
  },
};

/** Textes propres au train affiché, quand le même mouvement s'y observe autrement. */
const BY_FOCUS: Partial<Record<Focus, Partial<Record<Anim, Partial<AnimInfo>>>>> = {
  arriere: {
    suspension: {
      hint: "Les deux roues montent et descendent ensemble : les bras pivotent autour des silentblocs, la traverse suit sans se tordre, ressorts et amortisseurs se compriment séparément.",
    },
    roulis: {
      label: "Torsion",
      hint: "Une roue monte, l'autre descend : chaque extrémité de la traverse suit son bras et la partie centrale se vrille. La couleur signale la torsion, sans calcul de résistance.",
    },
    freinage: {
      label: "Freinage tambour",
      hint: "Les pistons du cylindre écartent les mâchoires jusqu'au tambour, rendu translucide ici. Au relâchement, les ressorts de rappel les referment.",
    },
  },
  direction: {
    direction: {
      hint: "Le volant se tourne aussi dans la scène. La colonne et ses deux cardans entraînent le pignon, la crémaillère glisse et les biellettes font pivoter les roues : celle qui est à l'intérieur du virage braque davantage. Mouvement pédagogique, sans valeur constructeur.",
    },
    suspension: {
      hint: "Volant immobile, les roues montent et descendent : les biellettes s'inclinent autour de leurs articulations internes et les soufflets accompagnent le mouvement.",
    },
  },
  freinage: {
    freinage: {
      hint: "Appuyez avec le curseur. La pédale pousse la tige, l'assistance ajoute sa force, le maître-cylindre met le liquide sous pression : les tubes se colorent, les plaquettes pincent les disques et les mâchoires s'écartent.",
    },
    stationnement: {
      label: "Frein à main",
      hint: "Commande purement mécanique : le levier tire le palonnier et les deux câbles, puis un levier écarte les mâchoires arrière. Aucune pression n'apparaît dans les tubes et les pistons ne bougent pas.",
    },
  },
  structure: {
    suspension: {
      hint: "Les roues bougent, la caisse reste immobile : les efforts entrent par les chapelles, les supports de berceau, les paliers d'essieu, les appuis de ressort et les ancrages d'amortisseur.",
    },
  },
  complet: {
    direction: {
      hint: "Le volant entraîne la colonne, ses cardans et le pignon. La crémaillère glisse, une biellette pousse, l'autre tire, et les roues avant pivotent. Le volant peut être tourné dans la scène.",
    },
    suspension: {
      hint: "Les quatre roues montent et descendent ensemble : les triangles pivotent à l'avant, les bras tirés à l'arrière. La traverse ne se tord pas.",
    },
    roulis: {
      hint: "Les roues gauches et droites se déplacent en sens opposés : la barre se tord à l'avant, la traverse déformable à l'arrière.",
    },
    freinage: {
      hint: "La même pression agit à l'avant sur les plaquettes et à l'arrière sur les mâchoires. Les roues ralentissent ensemble.",
    },
  },
};

const animInfo = (anim: Anim, focus: Focus): AnimInfo => ({ ...ANIMS[anim], ...BY_FOCUS[focus]?.[anim] });

const deg = (r: number) => Math.round(Math.abs((r * 180) / Math.PI));

function readout(anim: Anim, focus: Focus) {
  const system = systemReadout(anim);
  if (system) return system;
  const v = rig.value;
  const pct = Math.round(Math.abs(v) * 100);
  const twist = deg(rig.rearLeft.angle - rig.rearRight.angle);
  if (anim === "suspension") return pct < 2 ? "Position d'équilibre" : `${v > 0 ? "Compression" : "Détente"} ${pct} %`;
  if (anim === "direction") {
    const turn = deg(rig.steering.angle);
    const wheel = turn < 1 ? "Volant droit" : `Volant ${turn}° à ${rig.steering.angle > 0 ? "gauche" : "droite"}`;
    return `${wheel}. Roues : gauche ${deg(rig.left.steerAngle)}°, droite ${deg(rig.right.steerAngle)}°`;
  }
  if (anim === "bosse") return `Torsion du modèle ${twist}°`;
  if (anim === "roulis" && focus === "arriere") return `Torsion du modèle ${twist}°`;
  if (anim === "roulis") return `Torsion ${Math.round(Math.min(1, Math.abs(rig.left.barAngle - rig.right.barAngle) / 0.265) * 100)} %`;
  if (anim === "stationnement") return `Levier serré à ${Math.round(rig.park * 100)} %`;
  if (anim === "abs") return rig.regulating ? ABS_NAMES[rig.abs.phase] : ABS_NAMES.roulage;
  if (anim === "efforts") return "De la roue vers la caisse";
  if (DRIVES.includes(anim)) {
    const d = rig.drive;
    const press = Math.round(d.press * 100);
    if (anim === "embrayage") return `Pédale ${press} % : ${d.clutch.coupling > 0.98 ? "embrayé" : d.clutch.coupling < 0.02 ? "débrayé" : "patinage"}`;
    if (anim === "joints") return `Joints gauches : extérieur ${deg(rig.shaftL.outerAngle)}°, intérieur ${deg(rig.shaftL.innerAngle)}°`;
    if (anim === "virage") return `${GEAR_NAMES[d.gear]}. Écart entre les roues ${Math.round(Math.abs(d.split) * 200)} %`;
    return press > 5 ? `${GEAR_NAMES[d.gear]}, embrayage ouvert` : GEAR_NAMES[d.gear];
  }
  return `Pression ${Math.round(rig.brake * 100)} %, vitesse ${Math.round(rig.speed * 100)} %`;
}

const CIRCUIT_TONE = { 1: "#0f7fe0", 2: "#cf2f8f" } as const;

/** Pression et vitesse de chaque roue, lues à chaque image sans repasser par React. */
function WheelGauges() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      for (const w of WHEELS) {
        const row = root.current?.querySelector<HTMLElement>(`[data-wheel="${w}"]`);
        if (!row) continue;
        const pressure = Math.round(rig.line[w] * 100);
        const speed = Math.round(rig.wheelSpeed[w] * 100);
        row.style.setProperty("--p", `${pressure}%`);
        row.style.setProperty("--v", `${speed}%`);
        const text = row.querySelector("output");
        if (text) text.textContent = `${pressure} % / ${speed} %`;
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="flex basis-full flex-col gap-1.5">
      <div ref={root} role="group" aria-label="Pression et vitesse relatives par roue" className="grid grid-cols-2 gap-x-5 gap-y-1.5 md:grid-cols-4">
        {WHEELS.map((w) => (
          <div key={w} data-wheel={w} className="text-[13px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{WHEEL_NAMES[w]}</span>
              <output aria-live="off" className="tabular-nums text-soft" />
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-line">
              <div className="h-full rounded-full" style={{ width: "var(--p)", background: CIRCUIT_TONE[CIRCUIT[w]] }} />
            </div>
            <div className="mt-0.5 h-1 rounded-full bg-line">
              <div className="h-full rounded-full bg-soft" style={{ width: "var(--v)" }} />
            </div>
          </div>
        ))}
      </div>
      <p className="flex flex-wrap gap-x-4 text-[13px] text-soft">
        <span>Pression / vitesse de roue, en valeurs relatives.</span>
        {([1, 2] as const).map((n) => (
          <span key={n} className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full" style={{ background: CIRCUIT_TONE[n] }} /> Circuit {n}
          </span>
        ))}
      </p>
    </div>
  );
}

/** Roue sur sol glissant pendant la démonstration de l'ABS. */
function SlipChoice() {
  const slipping = useWorkshop((s) => s.slipping);
  const setSlipping = useWorkshop((s) => s.setSlipping);
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Roue qui tend à se bloquer">
      <span className="mr-1 text-[13px] text-soft">Roue qui se bloque</span>
      {WHEELS.map((w) => (
        <Button key={w} active={slipping === w} className="h-8 px-2" onClick={() => setSlipping(w)}>
          {WHEEL_NAMES[w]}
        </Button>
      ))}
    </div>
  );
}

/** Légende des chemins d'efforts, avec l'étape atteinte par chacun. */
function PathLegend() {
  const root = useRef<HTMLUListElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      root.current?.querySelectorAll("output").forEach((out, i) => {
        const step = stepAt(LOAD_PATHS[i], rig.value);
        if (out.textContent !== step) out.textContent = step;
      });
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <ul ref={root} className="grid basis-full gap-x-5 gap-y-1 text-[13px] sm:grid-cols-2 xl:grid-cols-4">
      {LOAD_PATHS.map((path) => (
        <li key={path.name} className="flex items-center gap-2">
          <span className="h-1.5 w-5 shrink-0 rounded-full" style={{ background: path.color }} />
          <span className="font-medium">{path.name}</span>
          <output aria-live="off" className="text-soft" />
        </li>
      ))}
    </ul>
  );
}

/** Vitesses relatives le long de la chaîne, lues à chaque image. */
function DriveGauges() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const { omega, split, clutch } = rig.drive;
      const rolling = Math.abs(omega.crown) > 0.02;
      const values = [
        omega.engine / ENGINE,
        clutch.coupling,
        omega.input / ENGINE,
        rolling ? 1 + split : 0,
        rolling ? 1 - split : 0,
      ];
      root.current?.querySelectorAll<HTMLElement>("[data-gauge]").forEach((row, i) => {
        const value = Math.round(Math.abs(values[i]) * 100);
        // Les roues dépassent 100 % en virage : la barre pleine correspond à 150 %.
        row.style.setProperty("--v", `${Math.min(100, i > 2 ? value / 1.5 : value)}%`);
        const text = row.querySelector("output");
        if (text) text.textContent = `${value} %`;
      });
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="basis-full">
      <div ref={root} role="group" aria-label="Vitesses relatives de la chaîne" className="grid grid-cols-2 gap-x-5 gap-y-1.5 md:grid-cols-5">
        {["Moteur", "Couplage", "Arbre primaire", "Roue gauche", "Roue droite"].map((name) => (
          <div key={name} data-gauge className="text-[13px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{name}</span>
              <output aria-live="off" className="tabular-nums text-soft" />
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-line">
              <div className="h-full rounded-full bg-soft" style={{ width: "var(--v)" }} />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[13px] text-soft">Valeurs relatives. Pour les roues, 100 % est la vitesse du différentiel.</p>
    </div>
  );
}

const DRIVE_CHAIN = [1, 2, 3, 16, 17, 32, 33, 34, 40, 50, 51].map(drive);
/** Pièces traversées par le mouvement, dans l'ordre. */
const CHAINS: Partial<Record<Anim, number[]>> = {
  direction: [...[8, 5, 6, 9, 1, 2, 3, 10].map(steer), 11, 29],
  freinage: [1, 3, 8, 32, 15, 24].map(brake),
  embrayage: [13, 11, 9, 7, 6, 5, 3, 2, 16].map(drive),
  transmission: DRIVE_CHAIN,
  rapports: [30, 31, 27, 25, 26, 17].map(drive),
  virage: [32, 33, 34, 36, 35, 37, 40, 51].map(drive),
  joints: [37, 43, 44, 40, 42, 50, 51].map(drive),
  ...SYSTEM_CHAINS,
};

function Chain({ ids }: { ids: number[] }) {
  const focus = useWorkshop((s) => s.focus);
  const selected = useWorkshop((s) => s.selected);
  const select = useWorkshop((s) => s.select);
  return (
    <ol aria-label="Chaîne de mouvement" className="flex basis-full flex-wrap items-center gap-y-1 text-[13px]">
      {ids.map((id, i) => (
        <li key={id} className="flex items-center">
          {i > 0 && (
            <span aria-hidden className="px-1.5 text-soft">
              →
            </span>
          )}
          {/* Une pièce d'un autre onglet reste une simple étape : la choisir ferait quitter l'animation. */}
          {covers(focus, axleOf(id)) ? (
            <button
              type="button"
              title={code(id)}
              aria-pressed={selected === id}
              onClick={() => select(id)}
              className={`rounded px-1 py-0.5 underline-offset-2 hover:underline ${selected === id ? "bg-pick-wash font-medium text-pick" : ""}`}
            >
              {partById(id).name}
            </button>
          ) : (
            <span className="px-1 py-0.5 text-soft">{partById(id).name}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** Onglets où une animation est proposée d'emblée : le panneau y commande le mécanisme. */
const DRIVEN: Focus[] = ["direction", "freinage", "transmission", "moteur", "distribution", "injection", "air", "refroidissement", "echappement", "soubassement", "electricite", "habitacle"];

function AnimationPanel({ anim }: { anim: Anim }) {
  const focus = useWorkshop((s) => s.focus);
  const running = useWorkshop((s) => s.anim === anim);
  const drives = DRIVES.includes(anim);
  // La chaîne continue de tourner quand on déplace le curseur : seule la pause l'arrête.
  const playing = useWorkshop((s) => s.playing || (drives && !s.held)) && running;
  const speed = useWorkshop((s) => s.speed);
  const manual = useWorkshop((s) => s.manual);
  const { setPlaying, setSpeed, setManual, hold, setAnim, steerTo, pressTo } = useWorkshop.getState();
  const place = (value: number) => {
    if (!running) setAnim(anim);
    setManual(value);
  };
  const steers = anim === "direction";
  const presses = anim === "freinage" && focus === "freinage";
  const info = animInfo(anim, focus);
  const min = oneWay(anim) ? 0 : -100;
  const slider = useRef<HTMLInputElement>(null);
  const text = useRef<HTMLSpanElement>(null);

  // Valeurs lues à chaque image sans repasser par React.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      if (text.current) text.current.textContent = readout(anim, focus);
      if (slider.current && useWorkshop.getState().playing) {
        const value = rig.value * 100;
        slider.current.value = String(value);
        slider.current.style.setProperty("--fill", `${((value - min) / (100 - min)) * 100}%`);
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [anim, focus, min]);

  return (
    <div
      className={`flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-2.5 ${DRIVEN.includes(focus) ? "max-lg:order-first max-lg:border-b max-lg:border-t-0" : ""}`}
    >
      <Button
        active={playing}
        className="w-28"
        aria-pressed={undefined}
        onClick={() => {
          // La pause fige le mécanisme là où il se trouve.
          if (playing) hold(Math.round(rig.value * 100));
          else if (running) setPlaying(true);
          else setAnim(anim);
        }}
      >
        <Icon name={playing ? "pause" : "play"} />
        {playing ? "Pause" : "Lecture"}
      </Button>
      <div className="flex min-w-64 flex-1 items-center gap-2 text-[13px] text-soft">
        <span className="shrink-0">{info.low}</span>
        <Range
          ref={slider}
          label={steers ? "Volant, de la gauche vers la droite" : presses ? "Pédale de frein" : anim === "embrayage" ? "Pédale d'embrayage" : `Position manuelle : ${info.label}`}
          min={min}
          max={100}
          value={running ? manual : 0}
          onChange={steers ? steerTo : presses ? pressTo : place}
          className="flex-1"
        />
        <span className="shrink-0">{info.high}</span>
      </div>
      {steers && (
        <Button className="h-8 px-2" onClick={() => steerTo(0)}>
          Roues droites
        </Button>
      )}
      {anim === "abs" && <SlipChoice />}
      <span ref={text} className={`text-sm font-medium tabular-nums ${steers || drives || anim in SYSTEM_ANIMS ? "w-80 max-w-full" : "w-52"}`} />
      <div className="flex items-center gap-1" role="group" aria-label="Vitesse de l'animation">
        {[0.25, 0.5, 1].map((v) => (
          <Button key={v} active={speed === v} className="h-8 px-2" onClick={() => setSpeed(v)}>
            {v === 1 ? "Normal" : v === 0.5 ? "Lent" : "Très lent"}
          </Button>
        ))}
      </div>
      {(focus === "freinage" || anim === "abs") && <WheelGauges />}
      {anim === "efforts" && <PathLegend />}
      <Steps anim={anim} />
      {drives && <DriveGauges />}
      {CHAINS[anim] && <Chain ids={CHAINS[anim]} />}
      <p className="basis-full text-sm leading-snug text-soft">{info.hint}</p>
    </div>
  );
}

function Cluster({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-soft">{title}</span>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

const AXLES: { id: Axle; label: string }[] = [
  { id: "structure", label: "Structure" },
  { id: "avant", label: "Avant" },
  { id: "arriere", label: "Arrière" },
  { id: "direction", label: "Direction" },
  { id: "freinage", label: "Freinage" },
  { id: "transmission", label: "Transmission" },
  { id: "moteur", label: "Moteur" },
  { id: "distribution", label: "Distribution" },
  { id: "injection", label: "Injection" },
  { id: "air", label: "Admission" },
  { id: "refroidissement", label: "Refroid." },
  { id: "echappement", label: "Échapp." },
  { id: "soubassement", label: "Réseaux" },
  { id: "electricite", label: "Électricité" },
  { id: "habitacle", label: "Habitacle" },
];

const SECTIONS: { id: Section; label: string }[] = [
  { id: "amortisseur", label: "Coupe amortisseur" },
  { id: "cremaillere", label: "Coupe crémaillère" },
  { id: "servo", label: "Coupe servo-frein" },
  { id: "etrier", label: "Coupe étrier" },
  { id: "tambour", label: "Coupe tambour" },
  { id: "embrayage", label: "Coupe embrayage" },
  { id: "boite", label: "Coupe boîte" },
  { id: "differentiel", label: "Coupe différentiel" },
  { id: "joint", label: "Coupe joints" },
  { id: "moteurLong", label: "Coupe longitudinale" },
  { id: "moteurTrans", label: "Coupe transversale" },
  { id: "turbo", label: "Coupe turbo" },
  { id: "pompeHP", label: "Coupe pompe HP" },
  { id: "injecteur", label: "Coupe injecteur" },
];

/** Gros plans du freinage : ses organes sont répartis dans tout le véhicule. */
const BRAKE_VIEWS: { id: View; label: string }[] = [
  { id: "commande", label: "Pédale et servo-frein" },
  { id: "bloc", label: "Bloc ABS" },
  { id: "frein", label: "Frein avant" },
  { id: "tambour", label: "Frein arrière" },
  { id: "main", label: "Frein à main" },
];

/** Gros plans de la transmission, avec la sous-rubrique où chacun a un sens. */
const DRIVE_VIEWS: { id: View; label: string; zone: Zone }[] = [
  { id: "cable", label: "Pédale et câble", zone: "embrayage" },
  { id: "levier", label: "Levier et tringlerie", zone: "boite" },
  { id: "joints", label: "Joints gauches", zone: "arbres" },
];

const GEAR_KEYS: Record<Gear, string> = { [-1]: "R", 0: "N", 1: "1", 2: "2", 3: "3", 4: "4", 5: "5" };

/** Sous-rubriques de l'onglet affiché. */
function ZoneControls() {
  const focus = useWorkshop((s) => s.focus);
  const zone = useWorkshop((s) => s.zone);
  const { setZone } = useWorkshop.getState();
  const zones = zonesOf(focus);
  if (zones.length === 0) return null;
  return (
    <Cluster title={focus === "soubassement" ? "Réseau à isoler" : "Sous-rubrique"}>
      <Button active={zone === null} className="px-2.5" onClick={() => setZone(null)}>
        Ensemble
      </Button>
      {zones.map((z) => (
        <Button key={z} active={zone === z} className="px-2.5" onClick={() => setZone(z)}>
          {ZONE_GROUP[z]}
        </Button>
      ))}
    </Cluster>
  );
}

/** Choix du rapport. */
function DriveControls() {
  const gear = useWorkshop((s) => s.gear);
  const auto = useWorkshop((s) => s.anim === "rapports");
  const { setGear } = useWorkshop.getState();
  return (
    <Cluster title="Rapport engagé">
      {GEARS.map((g) => (
        <Button key={g} active={!auto && gear === g} aria-label={GEAR_NAMES[g]} title={GEAR_NAMES[g]} className="w-9 px-0" onClick={() => setGear(g)}>
          {GEAR_KEYS[g]}
        </Button>
      ))}
    </Cluster>
  );
}

const ZONE_PANEL: Partial<Record<Zone, Anim>> = { embrayage: "embrayage", boite: "transmission", differentiel: "virage", arbres: "joints" };
/** Panneau affiché avant toute animation. */
const panelOf = (focus: Focus, zone: Zone | null) => (DRIVEN.includes(focus) ? ((zone && ZONE_PANEL[zone]) ?? animsOf(focus, zone)[0] ?? null) : null);
/** Onglets dont les carters peuvent devenir translucides. */
const OPENABLE: Focus[] = ["transmission", "moteur", "distribution", "injection", "air", "refroidissement", "echappement", "electricite"];

/** Présentations de la caisse dans l'onglet Structure. */
function HullControls() {
  const bare = useWorkshop((s) => s.bare);
  const shell = useWorkshop((s) => s.shell);
  const skeleton = useWorkshop((s) => s.skeleton);
  const mounts = useWorkshop((s) => s.mounts);
  const { setHullMode, toggle } = useWorkshop.getState();
  return (
    <>
      <Cluster title="Présentation">
        <Button active={bare && shell === 100} className="px-2.5" onClick={() => setHullMode("nue")}>
          Caisse nue
        </Button>
        <Button active={!bare && shell === 100} className="px-2.5" onClick={() => setHullMode("assemblee")}>
          Assemblée
        </Button>
        <Button active={!bare && shell < 100} className="px-2.5" onClick={() => setHullMode("transparente")}>
          Transparente
        </Button>
      </Cluster>
      <Cluster title="Isoler">
        <Button active={skeleton} className="px-2.5" onClick={() => toggle("skeleton")}>
          Longerons et traverses
        </Button>
        <Button active={bare} className="px-2.5" onClick={() => toggle("bare")}>
          Masquer les organes
        </Button>
        <Button active={mounts} className="px-2.5" onClick={() => toggle("mounts")}>
          Points de fixation
        </Button>
        {mounts && (
          <span className="flex gap-3 text-[13px] text-soft">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#f04e0a]" /> Avant
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#2f6fe0]" /> Arrière
            </span>
          </span>
        )}
      </Cluster>
    </>
  );
}

/** Un curseur pour l'ensemble affiché, ou un par ensemble en vue complète. */
function ExplodeControls() {
  const focus = useWorkshop((s) => s.focus);
  const explode = useWorkshop((s) => s.explode);
  const setExplode = useWorkshop((s) => s.setExplode);
  const shown = AXLES.filter((a) => focus === "complet" || a.id === focus);
  // En vue complète, "Vue éclatée" laisse la caisse d'un bloc : elle est soudée.
  const all = (value: number) =>
    shown.every((a) => explode[a.id] === value || (value > 0 && focus === "complet" && a.id === "structure"));
  return (
    <Cluster title="Montage">
      <Button active={all(0)} onClick={() => setExplode(0)}>
        Assemblé
      </Button>
      <Button active={all(100)} onClick={() => setExplode(100)}>
        Vue éclatée
      </Button>
      {shown.map((a) => (
        <span key={a.id} className="flex items-center gap-1.5">
          {shown.length > 1 && <span className="text-sm text-soft">{a.label}</span>}
          <Range
            label={`Éclatement : ${a.label.toLowerCase()}`}
            value={explode[a.id]}
            valueText={`${explode[a.id]} %`}
            onChange={(value) => setExplode(value, a.id)}
            className={shown.length > 1 ? "w-16" : "w-20 sm:w-32 xl:w-40"}
          />
          <output className="w-11 text-right text-sm font-medium tabular-nums">{explode[a.id]} %</output>
        </span>
      ))}
    </Cluster>
  );
}

export function CommandDeck() {
  const focus = useWorkshop((s) => s.focus);
  const hull = focus === "structure";
  const zone = useWorkshop((s) => s.zone);
  const open = useWorkshop((s) => s.open);
  const chassis = useWorkshop((s) => (s.focus === "structure" ? s.shell : s.focus === "soubassement" ? s.under : s.chassis));
  const trains = useWorkshop((s) => s.trains);
  const tool = useWorkshop((s) => s.tool);
  const xray = useWorkshop((s) => s.xray);
  const body = useWorkshop((s) => s.body);
  const labels = useWorkshop((s) => s.labels);
  const section = useWorkshop((s) => s.section);
  const anim = useWorkshop((s) => s.anim);
  const view = useWorkshop((s) => s.camera.view);
  const panel = anim ?? panelOf(focus, zone);
  const under = focus === "soubassement";
  const opacity = hull ? "Opacité de la caisse" : under ? "Opacité du plancher et de la caisse" : focus === "electricite" || focus === "habitacle" ? "Caisse transparente" : "Opacité du châssis";
  const closeUps = (SYSTEM_VIEWS[focus] ?? []).filter((v) => zone === null || !v.zone || v.zone.includes(zone));
  const { setChassis, toggle, setSection, setAnim, goTo, reset } = useWorkshop.getState();

  if (focus === "simulations") return <SimDeck />;

  return (
    // Sur grand écran, la scène garde au moins la moitié de la hauteur : les réglages défilent, l'animation reste en vue.
    <div className="flex flex-col bg-panel lg:max-h-[42dvh]">
      <div className="scroll flex flex-wrap items-end gap-x-6 gap-y-3 px-4 py-3 lg:min-h-28 lg:overflow-y-auto">
        <ExplodeControls />
        {hull && <HullControls />}
        <ZoneControls />
        {focus === "transmission" && <DriveControls />}
        {focus === "electricite" && (
          <Cluster title="Circuits : isoler ou masquer">
            <CircuitChips />
          </Cluster>
        )}

        <Cluster title="Vues">
          {VIEWS.map((v) => (
            <Button key={v.id} active={view === v.id} className="px-2.5" onClick={() => goTo(v.id)}>
              {v.id === "face" && focus === "arriere" ? "Arrière" : v.label}
            </Button>
          ))}
        </Cluster>

        {focus === "freinage" && (
          <Cluster title="Gros plans">
            {BRAKE_VIEWS.map((v) => (
              <Button key={v.id} active={view === v.id} className="px-2.5" onClick={() => goTo(v.id)}>
                {v.label}
              </Button>
            ))}
          </Cluster>
        )}

        {focus === "transmission" && zone !== "differentiel" && (
          <Cluster title="Gros plans">
            {DRIVE_VIEWS.filter((v) => zone === null || v.zone === zone).map((v) => (
              <Button key={v.id} active={view === v.id} className="px-2.5" onClick={() => goTo(v.id)}>
                {v.label}
              </Button>
            ))}
          </Cluster>
        )}

        {closeUps.length > 0 && (
          <Cluster title="Gros plans">
            {closeUps.map((v) => (
              <Button key={v.id} active={view === v.id} className="px-2.5" onClick={() => goTo(v.id)}>
                {v.label}
              </Button>
            ))}
          </Cluster>
        )}

        {animsOf(focus, zone).length > 0 && (
          <Cluster title="Animations">
            {animsOf(focus, zone).map((id) => (
              <Button key={id} active={anim === id} className="px-2.5" onClick={() => setAnim(anim === id ? null : id)}>
                {animInfo(id, focus).label}
              </Button>
            ))}
          </Cluster>
        )}

        <Cluster title="Affichage">
          {SECTIONS.filter((c) => offers(focus, c.id) && (zone === null || focus !== "transmission" || SECTION_ZONE[c.id] === zone)).map((c) => (
            <Button
              key={c.id}
              active={section === c.id}
              className="px-2.5"
              onClick={() => setSection(section === c.id ? null : c.id)}
            >
              {c.label}
            </Button>
          ))}
          {focus === "freinage" && (
            <Button active={xray} className="px-2.5" onClick={() => toggle("xray")}>
              Transparence
            </Button>
          )}
          {OPENABLE.includes(focus) && (
            <Button active={open} className="px-2.5" onClick={() => toggle("open")}>
              Carters transparents
            </Button>
          )}
          {under && (
            <Button active={trains} className="px-2.5" onClick={() => toggle("trains")}>
              Trains roulants
            </Button>
          )}
          {focus === "electricite" && (
            <Button active={tool} className="px-2.5" onClick={() => toggle("tool")}>
              Valise virtuelle
            </Button>
          )}
          <Button active={labels} className="px-2.5" onClick={() => toggle("labels")}>
            Repères
          </Button>
          {!hull && (
            <Button active={body} className="px-2.5" onClick={() => toggle("body")}>
              Carrosserie
            </Button>
          )}
        </Cluster>

        {hasLegend(focus) && (
          <Cluster title={under ? "Couleurs des réseaux" : "Couleurs des fluides"}>
            <Legend />
          </Cluster>
        )}

        <Cluster title={opacity}>
          <Range label={opacity} value={chassis} valueText={`${chassis} %`} onChange={setChassis} className="w-28" />
          <output className="w-11 text-right text-sm font-medium tabular-nums">{chassis} %</output>
        </Cluster>

        <Button onClick={reset} className="ml-auto">
          <Icon name="reset" /> Réinitialiser
        </Button>
      </div>
      {panel && <AnimationPanel key={panel} anim={panel} />}
      {focus === "electricite" && (tool || anim === "diagnostic") && <ScanTool />}
    </div>
  );
}
