import type { BufferGeometry } from "three";
import { box, merge, type P3, rod } from "./builders";

/**
 * Habitacle pédagogique d'une Clio II cinq portes, conduite à gauche.
 * Formes et emplacements approximatifs : aucune cote constructeur.
 */

const both = (make: (s: number) => BufferGeometry) => merge(make(1), make(-1));

export const DRIVER = 3.4;
export const PASSENGER = -3.4;
export const SEAT_Z = -13.9;
export const REAR_SEAT_Z = -20.4;

export const dashBeam = rod([-6.6, 5.5, -8.2], [6.6, 5.5, -8.2], 0.18);
export const dashShell = merge(
  box(13.2, 1.55, 2.4, [0, 5.85, -7.55], 0.12),
  box(13.2, 0.7, 1.6, [0, 5.15, -8.55], 0.1),
  box(2.2, 1.1, 1.4, [0, 4.55, -8.35], 0.08),
);
export const binnacle = merge(
  box(3.05, 0.14, 1.55, [DRIVER, 6.98, -8.15], 0.05),
  box(0.12, 0.62, 1.45, [DRIVER + 1.45, 6.72, -8.15], 0.04),
  box(0.12, 0.62, 1.45, [DRIVER - 1.45, 6.72, -8.15], 0.04),
);

export const throttlePedal = {
  arm: merge(rod([0, 0, 0], [0, -2.15, -0.55], 0.07), box(0.55, 0.08, 0.85, [0, -2.2, -0.7], 0.03)),
  pad: box(0.62, 0.1, 0.95, [0, -2.22, -0.72], 0.03),
};
export const pedalBox = merge(
  box(3.6, 0.18, 1.1, [2.85, 5.35, -4.55], 0.04),
  box(0.16, 1.4, 0.7, [4.5, 4.7, -4.55], 0.03),
  box(0.16, 1.4, 0.7, [1.15, 4.7, -4.55], 0.03),
  rod([4.35, 5.2, -4.7], [1.25, 5.2, -4.7], 0.07),
);

export const consoleBody = merge(
  box(1.7, 0.55, 5.2, [0, 1.15, -10.5], 0.1),
  box(1.55, 1.35, 1.8, [0, 2.05, -8.55], 0.08),
  box(1.35, 0.7, 1.4, [0, 1.55, -12.4], 0.08),
);
export const vents = merge(
  box(0.85, 0.42, 0.18, [0.95, 6.05, -8.55], 0.04),
  box(0.85, 0.42, 0.18, [-0.95, 6.05, -8.55], 0.04),
  box(0.7, 0.38, 0.18, [6.15, 6.05, -7.85], 0.04),
  box(0.7, 0.38, 0.18, [-6.15, 6.05, -7.85], 0.04),
);
export const glovebox = {
  bin: box(2.6, 1.15, 1.35, [PASSENGER, 4.55, -8.15], 0.08),
  lid: box(2.55, 1.05, 0.12, [0, 0, 0], 0.05),
  hinge: rod([-1.15, 0, 0], [1.15, 0, 0], 0.05),
};
export const cubbies = merge(
  box(1.15, 0.22, 0.7, [0, 1.48, -9.55], 0.04),
  box(0.42, 0.18, 0.42, [-0.38, 1.42, -11.55], 0.08),
  box(0.42, 0.18, 0.42, [0.38, 1.42, -11.55], 0.08),
  box(0.7, 0.16, 0.45, [0, 1.38, -12.55], 0.04),
);

const railPair = (x: number) =>
  merge(
    box(0.14, 0.12, 2.7, [x - 0.85, 0.72, SEAT_Z], 0.02),
    box(0.14, 0.12, 2.7, [x + 0.85, 0.72, SEAT_Z], 0.02),
    box(1.9, 0.08, 0.18, [x, 0.78, SEAT_Z + 1.15], 0.02),
    box(1.9, 0.08, 0.18, [x, 0.78, SEAT_Z - 1.15], 0.02),
  );
export const seatRails = merge(railPair(DRIVER), railPair(PASSENGER));
export const slideLevers = merge(
  box(1.3, 0.08, 0.12, [DRIVER, 1.15, SEAT_Z + 1.45], 0.03),
  box(1.3, 0.08, 0.12, [PASSENGER, 1.15, SEAT_Z + 1.45], 0.03),
);
export const reclineLevers = merge(
  box(0.12, 0.55, 0.18, [DRIVER + 1.45, 2.35, SEAT_Z - 0.4], 0.03),
  box(0.12, 0.55, 0.18, [PASSENGER - 1.45, 2.35, SEAT_Z - 0.4], 0.03),
);
export const heightLever = box(0.12, 0.18, 0.7, [DRIVER + 1.5, 1.85, SEAT_Z + 0.2], 0.03);

const frame = (x: number) =>
  merge(
    box(2.5, 0.12, 2.6, [x, 1.35, SEAT_Z], 0.04),
    box(0.12, 2.8, 0.12, [x - 1.15, 2.7, SEAT_Z - 1.15], 0.03),
    box(0.12, 2.8, 0.12, [x + 1.15, 2.7, SEAT_Z - 1.15], 0.03),
    box(2.4, 0.12, 0.12, [x, 4.05, SEAT_Z - 1.15], 0.03),
  );
export const driverFrame = frame(DRIVER);
export const passengerFrame = frame(PASSENGER);

export const frontCushions = merge(
  box(2.7, 0.42, 2.7, [DRIVER, 1.85, SEAT_Z], 0.16),
  box(2.7, 0.42, 2.7, [PASSENGER, 1.85, SEAT_Z], 0.16),
);
export const frontBacks = merge(
  box(2.55, 3.5, 0.42, [DRIVER, 3.85, SEAT_Z - 1.35], 0.14),
  box(2.55, 3.5, 0.42, [PASSENGER, 3.85, SEAT_Z - 1.35], 0.14),
);
export const seatCovers = merge(
  box(2.78, 0.12, 2.78, [DRIVER, 2.08, SEAT_Z], 0.08),
  box(2.78, 0.12, 2.78, [PASSENGER, 2.08, SEAT_Z], 0.08),
);
export const backCovers = merge(
  box(2.62, 3.55, 0.12, [DRIVER, 3.85, SEAT_Z - 1.58], 0.08),
  box(2.62, 3.55, 0.12, [PASSENGER, 3.85, SEAT_Z - 1.58], 0.08),
);
export const frontHeadrests = merge(
  box(1.35, 0.85, 0.38, [DRIVER, 6.35, SEAT_Z - 1.45], 0.12),
  box(1.35, 0.85, 0.38, [PASSENGER, 6.35, SEAT_Z - 1.45], 0.12),
  rod([DRIVER - 0.35, 5.7, SEAT_Z - 1.4], [DRIVER - 0.35, 6.05, SEAT_Z - 1.4], 0.05),
  rod([DRIVER + 0.35, 5.7, SEAT_Z - 1.4], [DRIVER + 0.35, 6.05, SEAT_Z - 1.4], 0.05),
  rod([PASSENGER - 0.35, 5.7, SEAT_Z - 1.4], [PASSENGER - 0.35, 6.05, SEAT_Z - 1.4], 0.05),
  rod([PASSENGER + 0.35, 5.7, SEAT_Z - 1.4], [PASSENGER + 0.35, 6.05, SEAT_Z - 1.4], 0.05),
);

export const rearBench = box(8.8, 0.5, 2.7, [0, 1.85, REAR_SEAT_Z], 0.16);
export const rearBacks = merge(
  box(4.15, 3.35, 0.42, [2.2, 3.8, REAR_SEAT_Z - 1.2], 0.14),
  box(4.15, 3.35, 0.42, [-2.2, 3.8, REAR_SEAT_Z - 1.2], 0.14),
);
export const rearLocks = merge(
  rod([-4.3, 5.35, REAR_SEAT_Z - 1.15], [4.3, 5.35, REAR_SEAT_Z - 1.15], 0.06),
  box(0.22, 0.28, 0.18, [4.35, 5.35, REAR_SEAT_Z - 1.15], 0.04),
  box(0.22, 0.28, 0.18, [-4.35, 5.35, REAR_SEAT_Z - 1.15], 0.04),
  box(0.22, 0.28, 0.18, [0, 5.35, REAR_SEAT_Z - 1.15], 0.04),
);
export const rearHeadrests = merge(
  box(1.2, 0.7, 0.32, [2.4, 6.15, REAR_SEAT_Z - 1.25], 0.1),
  box(1.2, 0.7, 0.32, [-2.4, 6.15, REAR_SEAT_Z - 1.25], 0.1),
);
export const seatMounts = merge(
  ...[DRIVER, PASSENGER].flatMap((x) => [-0.9, 0.9].flatMap((dx) => [1.2, -1.2].map((dz) => rod([x + dx, 0.45, SEAT_Z + dz], [x + dx, 0.78, SEAT_Z + dz], 0.07)))),
  ...[-3.2, 3.2].map((x) => rod([x, 0.45, REAR_SEAT_Z], [x, 1.55, REAR_SEAT_Z], 0.08)),
);
export const isofix = merge(
  rod([2.55, 2.05, REAR_SEAT_Z - 0.85], [2.55, 2.05, REAR_SEAT_Z - 1.25], 0.05),
  rod([3.15, 2.05, REAR_SEAT_Z - 0.85], [3.15, 2.05, REAR_SEAT_Z - 1.25], 0.05),
  rod([-2.55, 2.05, REAR_SEAT_Z - 0.85], [-2.55, 2.05, REAR_SEAT_Z - 1.25], 0.05),
  rod([-3.15, 2.05, REAR_SEAT_Z - 0.85], [-3.15, 2.05, REAR_SEAT_Z - 1.25], 0.05),
);

const belt = (x: number, z: number) =>
  merge(
    rod([x, 6.4, z], [x * 0.55, 2.15, z + 1.6], 0.045),
    rod([x * 0.55, 2.15, z + 1.6], [x * 0.35, 1.55, z + 0.4], 0.045),
  );
export const frontBelts = merge(belt(6.55, -14.6), belt(-6.55, -14.6));
export const retractors = merge(
  box(0.35, 0.7, 0.45, [6.7, 1.55, -15.4], 0.06),
  box(0.35, 0.7, 0.45, [-6.7, 1.55, -15.4], 0.06),
);
export const buckles = merge(
  box(0.18, 0.42, 0.22, [1.55, 1.85, -13.2], 0.04),
  box(0.18, 0.42, 0.22, [-1.55, 1.85, -13.2], 0.04),
  box(0.18, 0.38, 0.2, [1.4, 2.05, -19.6], 0.04),
  box(0.18, 0.38, 0.2, [-1.4, 2.05, -19.6], 0.04),
  box(0.18, 0.38, 0.2, [0, 2.05, -19.6], 0.04),
);
export const beltAnchors = merge(
  box(0.22, 0.18, 0.18, [6.55, 6.45, -14.6], 0.03),
  box(0.22, 0.18, 0.18, [-6.55, 6.45, -14.6], 0.03),
  box(0.22, 0.16, 0.18, [6.55, 1.15, -14.2], 0.03),
  box(0.22, 0.16, 0.18, [-6.55, 1.15, -14.2], 0.03),
  box(0.2, 0.16, 0.16, [6.2, 5.9, -21.4], 0.03),
  box(0.2, 0.16, 0.16, [-6.2, 5.9, -21.4], 0.03),
);
export const rearBelts = merge(belt(6.2, -21.2), belt(-6.2, -21.2), rod([0, 5.7, -21.6], [0, 2.1, -19.7], 0.04));

const doorCard = (s: number, z: number, d: number) => box(0.12, 3.6, d, [s * 7.15, 3.55, z], 0.05);
export const frontDoorCards = merge(doorCard(1, -9.1, 5.4), doorCard(-1, -9.1, 5.4));
export const rearDoorCards = merge(doorCard(1, -17.6, 4.6), doorCard(-1, -17.6, 4.6));
export const doorHandles = merge(
  ...([1, -1] as const).flatMap((s) => [box(0.1, 0.18, 0.7, [s * 6.95, 4.55, -8.2], 0.04), box(0.1, 0.18, 0.7, [s * 6.95, 4.55, -16.8], 0.04)]),
);
export const doorPockets = merge(
  ...([1, -1] as const).flatMap((s) => [
    box(0.28, 0.7, 2.4, [s * 6.85, 2.55, -9.2], 0.06),
    box(0.28, 0.55, 1.8, [s * 6.85, 2.55, -17.5], 0.06),
    box(0.22, 0.18, 1.6, [s * 6.9, 3.85, -9.4], 0.04),
  ]),
);
export const windowSwitches = merge(
  box(0.12, 0.16, 0.7, [6.92, 4.15, -8.6], 0.03),
  box(0.12, 0.16, 0.55, [-6.92, 4.15, -8.6], 0.03),
  box(0.1, 0.14, 0.4, [6.92, 4.05, -17.2], 0.03),
  box(0.1, 0.14, 0.4, [-6.92, 4.05, -17.2], 0.03),
);
export const windowGlass = {
  front: both((s) => box(0.06, 2.3, 3.6, [s * 7.28, 6.55, -9.1], 0.02)),
  rear: both((s) => box(0.06, 2.1, 3.1, [s * 7.22, 6.45, -17.6], 0.02)),
};
export const lockButtons = merge(
  box(0.12, 0.16, 0.28, [6.92, 4.55, -7.5], 0.03),
  box(0.1, 0.12, 0.22, [-6.92, 4.55, -7.5], 0.03),
);

const pillar = (s: number, z: number, h: number, y: number) => box(0.22, h, 0.28, [s * 6.55, y, z], 0.05);
export const pillars = merge(
  both((s) => pillar(s, -5.2, 4.4, 7.4)),
  both((s) => pillar(s, -14.35, 5.2, 6.6)),
  both((s) => pillar(s, -23.6, 4.2, 6.8)),
);
export const sills = both((s) => box(0.28, 0.35, 16.5, [s * 6.85, 0.85, -13.2], 0.05));
export const carpet = merge(box(12.4, 0.08, 16.8, [0, 0.52, -13.4], 0.04), box(4.2, 0.12, 3.2, [0, 0.62, -8.6], 0.04));
export const insulation = merge(box(12.2, 0.1, 16.4, [0, 0.4, -13.4], 0.03), box(12.6, 0.12, 1.4, [0, 5.55, -4.15], 0.04));
export const headliner = box(12.2, 0.1, 18.4, [0, 11.05, -14.2], 0.06);
export const sunVisors = merge(
  box(2.6, 0.08, 0.85, [DRIVER, 10.55, -6.35], 0.04),
  box(2.6, 0.08, 0.85, [PASSENGER, 10.55, -6.35], 0.04),
);
export const interiorMirror = merge(box(1.5, 0.42, 0.12, [0, 10.35, -6.15], 0.04), rod([0, 10.55, -6.15], [0, 10.95, -6.35], 0.04));
export const grabHandles = merge(
  box(0.12, 0.12, 1.15, [5.7, 10.55, -10.2], 0.04),
  box(0.12, 0.12, 1.15, [-5.7, 10.55, -10.2], 0.04),
  box(0.12, 0.12, 1.05, [5.6, 10.5, -18.2], 0.04),
  box(0.12, 0.12, 1.05, [-5.6, 10.5, -18.2], 0.04),
);

export const bootFloor = box(11.2, 0.1, 5.4, [0, 1.15, -26.4], 0.05);
export const bootSides = both((s) => box(0.16, 2.4, 5.2, [s * 6.35, 2.45, -26.3], 0.05));
export const parcelShelf = box(11.4, 0.1, 2.3, [0, 5.55, -23.5], 0.04);
export const spareWell = merge(box(4.6, 0.7, 3.6, [0, 0.55, -26.5], 0.08), box(4.2, 0.08, 3.2, [0, 0.22, -26.5], 0.04));
export const spareWheel = merge(
  box(3.4, 0.55, 3.4, [0, 0.62, -26.5], 0.4),
  box(1.4, 0.2, 1.4, [0, 0.78, -26.5], 0.2),
);
export const jackKit = merge(
  box(1.1, 0.28, 0.7, [2.4, 0.55, -27.6], 0.05),
  rod([2.1, 0.72, -27.6], [2.7, 0.72, -27.6], 0.05),
  box(0.7, 0.18, 0.45, [-2.3, 0.52, -27.5], 0.04),
);
export const bootLamp = merge(box(0.55, 0.18, 0.35, [5.6, 3.6, -25.2], 0.04), box(11.4, 0.22, 0.35, [0, 1.35, -29.15], 0.04));
export const tailgateTrim = merge(box(11.2, 2.6, 0.12, [0, 4.55, -29.35], 0.05), box(0.7, 0.18, 0.16, [0, 3.55, -29.2], 0.03));

export const THROTTLE_AT: P3 = [1.25, 5.2, -4.7];
export const GLOVE_AT: P3 = [PASSENGER, 4.05, -8.75];
