import type { PartInfo } from "./parts.ts";

/** Dans les liaisons ci-dessous, un numéro négatif désigne une pièce du train avant. */
const av = (n: number) => -n;

/**
 * Fiches de la direction, de DIR-01 à DIR-10.
 * Les trois premières décrivent des pièces déjà présentes dans le train avant :
 * `parts.ts` les relie aux mêmes objets de la scène (AV-21, AV-22 et AV-23).
 */
export const STEERING_PARTS: PartInfo[] = [
  {
    id: 1,
    name: "Crémaillère de direction",
    group: "Crémaillère et biellettes",
    count: "1",
    role: "Transformer la rotation du pignon en déplacement latéral vers la gauche ou la droite.",
    position: "En travers du véhicule, montée sur le berceau avant, derrière l'axe des roues.",
    links: [
      { id: 9, how: "Le pignon engrène avec sa denture" },
      { id: av(1), how: "Carter fixé sur le berceau" },
      { id: 2, how: "Une biellette axiale à chaque extrémité de la barre" },
      { id: 4, how: "Un soufflet ferme chaque bout du carter" },
    ],
    principle: "Le pignon engrène sur la denture de la barre. Quand il tourne, il roule sur elle et la fait glisser dans le carter : une biellette est poussée pendant que l'autre est tirée.",
    material: "Carter en aluminium, barre et pignon en acier",
    caution: "Denture, rapport de démultiplication et poussoir de rattrapage de jeu schématiques. Utilisez la coupe de crémaillère pour voir l'engrènement.",
  },
  {
    id: 2,
    name: "Biellettes axiales",
    group: "Crémaillère et biellettes",
    count: "2 (gauche et droite)",
    role: "Transmettre la poussée ou la traction de la crémaillère vers les roues.",
    position: "Dans le prolongement de la barre, de chaque côté, jusqu'aux rotules de direction.",
    links: [
      { id: 1, how: "Articulation à bille en bout de barre" },
      { id: 4, how: "Articulation interne protégée par le soufflet" },
      { id: 3, how: "Extrémité filetée vissée dans la rotule" },
    ],
    principle: "L'articulation interne laisse la biellette s'incliner quand la suspension travaille. Sa longueur ne change pas pendant la marche ; son filetage sert au réglage du parallélisme.",
    material: "Acier",
    caution: "Longueur et diamètre illustratifs.",
  },
  {
    id: 3,
    name: "Rotules de direction",
    group: "Crémaillère et biellettes",
    count: "2 (gauche et droite)",
    role: "Relier chaque biellette au porte-fusée en acceptant le braquage et le débattement.",
    position: "À l'extrémité extérieure des biellettes, sous le bras de direction du porte-fusée.",
    links: [
      { id: 2, how: "Vissées et bloquées sur la biellette axiale" },
      { id: 10, how: "Queue fixée au bras de direction" },
    ],
    principle: "La rotule pousse ou tire le bras de direction, qui fait tourner le porte-fusée et la roue autour de l'axe de pivot. L'orientation des bras fait braquer davantage la roue intérieure au virage.",
    material: "Acier et soufflet de protection",
    caution: "Position du bras choisie pour montrer cet écart entre les roues ; ce n'est pas l'épure Renault.",
  },
  {
    id: 4,
    name: "Soufflets de crémaillère",
    group: "Crémaillère et biellettes",
    count: "2 (gauche et droit)",
    role: "Protéger les articulations internes et la barre de l'eau, du sable et de la poussière.",
    position: "De chaque côté, entre le bout du carter et la biellette axiale.",
    links: [
      { id: 1, how: "Grande extrémité serrée sur le carter" },
      { id: 2, how: "Petite extrémité serrée sur la biellette" },
    ],
    principle: "Un soufflet se comprime pendant que l'autre s'étire. Percé, il laisse entrer l'humidité et l'abrasion use rapidement l'articulation : il se contrôle donc avec attention.",
    material: "Élastomère, colliers en acier",
    caution: "Nombre de plis illustratif.",
  },
  {
    id: 5,
    name: "Colonne de direction",
    group: "Colonne et assistance",
    count: "1, avec l'arbre intermédiaire",
    role: "Transmettre la rotation du volant vers la crémaillère.",
    position: "Du volant, dans l'habitacle, jusque sous le tableau de bord, puis à travers le tablier.",
    links: [
      { id: 8, how: "Le volant est fixé en haut de l'arbre supérieur" },
      { id: 6, how: "Un cardan à chaque bout de l'arbre intermédiaire" },
      { id: 7, how: "Porte le moteur d'assistance" },
    ],
    principle: "L'arbre supérieur tourne dans un tube fixé sous la planche de bord. L'arbre intermédiaire prolonge le mouvement jusqu'au compartiment moteur en contournant les obstacles.",
    material: "Acier",
    caution: "Tracé, réglage en hauteur et dispositif de rétraction non représentés.",
  },
  {
    id: 6,
    name: "Cardans de colonne de direction",
    group: "Colonne et assistance",
    count: "2",
    role: "Transmettre la rotation entre des arbres qui ne sont pas alignés.",
    position: "Aux deux extrémités de l'arbre intermédiaire : sous la planche de bord et au-dessus de la crémaillère.",
    links: [
      { id: 5, how: "Relient les tronçons de la colonne" },
      { id: 9, how: "Le cardan inférieur est serré sur l'axe du pignon" },
    ],
    principle: "Deux fourches sont reliées par un croisillon. Un cardan seul tourne de façon légèrement irrégulière ; le calage des deux compense une grande partie de cet écart.",
    material: "Acier forgé, croisillons sur roulements",
    caution: "À ne pas confondre avec les cardans de transmission, qui entraînent les roues avant et se trouvent dans l'onglet Transmission.",
  },
  {
    id: 7,
    name: "Assistance de direction",
    group: "Colonne et assistance",
    count: "1",
    role: "Ajouter un effort à celui du conducteur pour alléger le volant.",
    position: "Sur la partie haute de la colonne, sous la planche de bord.",
    links: [{ id: 5, how: "Moteur et réducteur montés sur la colonne" }],
    principle: "Un capteur mesure l'effort exercé sur le volant. Un calculateur commande alors un moteur électrique qui aide la colonne à tourner par l'intermédiaire d'un réducteur.",
    material: "Moteur électrique, réducteur, calculateur",
    caution: "Assistance électrique sur colonne représentée à titre illustratif. Le type d'assistance dépend de la version : à confirmer sur le véhicule.",
    unsure: true,
  },
  {
    id: 8,
    name: "Volant",
    group: "Colonne et assistance",
    count: "1",
    role: "Permettre au conducteur de commander la direction en tournant.",
    position: "Dans l'habitacle, face au conducteur, en haut de la colonne.",
    links: [
      { id: 5, how: "Fixé sur l'arbre supérieur de la colonne" },
      { id: 7, how: "Son effort est mesuré par l'assistance" },
    ],
    principle: "Son grand diamètre réduit l'effort à fournir. Il fait plus d'un tour de chaque côté : la démultiplication par le pignon et la crémaillère change cette rotation en un petit angle de roue.",
    material: "Armature métallique garnie",
    caution: "Dessin original, sans logo ni airbag détaillé. Course de rotation illustrative.",
  },
  {
    id: 9,
    name: "Pignon de direction",
    group: "Crémaillère et biellettes",
    count: "1",
    role: "Transformer la rotation de la colonne en translation de la barre dentée.",
    position: "À l'intérieur du boîtier de direction, en prise avec la denture de la crémaillère.",
    links: [
      { id: 6, how: "Entraîné par le cardan inférieur" },
      { id: 1, how: "Engrène avec la barre dentée, dans le même boîtier" },
    ],
    principle: "Ses dents entrent dans celles de la barre et la poussent sans glisser : un tour de pignon correspond toujours au même déplacement. Un poussoir à ressort plaque habituellement la barre contre lui.",
    material: "Acier trempé",
    caution: "Denture droite et nombre de dents simplifiés, poussoir non représenté. Utilisez la coupe de crémaillère pour voir l'engrènement.",
  },
  {
    id: 10,
    name: "Bras de direction",
    group: "Crémaillère et biellettes",
    count: "2 (gauche et droit)",
    role: "Faire pivoter le porte-fusée quand la rotule de direction le pousse ou le tire.",
    position: "À l'arrière de chaque porte-fusée, tourné vers l'intérieur du véhicule.",
    links: [
      { id: 3, how: "Reçoit la queue de la rotule de direction" },
      { id: av(11), how: "Forme une seule pièce avec le porte-fusée" },
    ],
    principle: "C'est un levier : la rotule agit à distance de l'axe de pivot, ce qui fait tourner le porte-fusée, le moyeu et la roue. Son orientation fait braquer davantage la roue intérieure.",
    material: "Fonte, comme le porte-fusée",
    joint: "intégré",
    caution: "Généralement venu de fonderie avec le porte-fusée : il ne se démonte pas seul. Forme et orientation approximatives.",
  },
];

/** Repères de direction qui désignent un objet déjà modélisé dans le train avant. */
export const SHARED_WITH_FRONT: Record<number, number> = { 1: 21, 2: 22, 3: 23 };
