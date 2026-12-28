"use client";

import { under } from "@/lib/parts";
import { Part, Solid } from "./Part";
import { OnBody } from "./Systems";
import { downPipe, flexible, returnLine } from "./systemGeometry";
import * as U from "./underbodyGeometry";

/**
 * Réseaux et protections du soubassement. Réservoir, conduite d'alimentation, tubes de frein,
 * câbles et ligne d'échappement déjà modélisés ailleurs gardent un seul objet.
 */
export function Underbody() {
  return (
    <OnBody>
      <Part id={under(2)} main offset={[-1.2, -0.6, 0]} anchor={[-6.9, 3.6, -20.9]}>
        <Solid geo={U.filler.neck} finish="hose" />
        <Solid geo={U.filler.cap} finish="plastic" />
      </Part>
      <Part id={under(4)} main offset={[0.7, -0.8, 0]} also={{ injection: [0.8, 0, 0] }} anchor={[-2.05, -0.86, -7.6]}>
        <Solid geo={returnLine} finish="gazole" />
      </Part>
      <Part id={under(5)} main offset={[-1.2, -0.2, -0.9]} anchor={[-4.2, 1.28, -21.15]}>
        <Solid geo={U.vent} finish="hose" />
      </Part>
      <Part id={under(7)} main offset={[0, -2.2, 0]} anchor={[-1.15, 0.12, -20]}>
        <Solid geo={U.straps} finish="zinc" />
      </Part>
      <Part id={under(9)} main offset={[0, -1.4, 0]} anchor={[3.3, -0.76, -14]}>
        <Solid geo={U.unions} finish="brass" />
      </Part>
      <Part id={under(12)} main offset={[0, -1.3, 0]} anchor={[2.8, 0.05, -19.2]}>
        <Solid geo={U.sheaths.tube} finish="hose" />
        <Solid geo={U.sheaths.guides} finish="zinc" />
      </Part>
      <Part id={under(14)} main offset={[0, -0.9, 0]} also={{ echappement: [0, -0.8, -1.2] }} anchor={[-0.3, -0.7, -0.44]}>
        <Solid geo={downPipe} finish="gaz" />
      </Part>
      <Part id={under(16)} main offset={[0, -1.5, 0]} also={{ echappement: [0, -1.4, -0.6] }} anchor={[0, -1.13, -2.6]}>
        <Solid geo={flexible} finish="chrome" />
      </Part>
      <Part id={under(21)} main offset={[0, -0.35, 0]} anchor={[0, 0.17, -9.4]}>
        <Solid geo={U.shields} finish="shield" />
      </Part>
      <Part id={under(22)} main offset={[0, -0.7, 0.6]} anchor={[5, 3.4, -1.2]}>
        <Solid geo={U.wheelLooms} finish="loom" />
      </Part>
      <Part id={under(23)} main offset={[0, -1.3, 0.6]} anchor={[5.5, 2.5, -0.7]}>
        <Solid geo={U.wheelPlugs} finish="casing" />
      </Part>
      <Part id={under(24)} main offset={[0, 0.7, 0]} anchor={[0, 2.6, -19.6]}>
        <Solid geo={U.gaugeLoom} finish="loom" />
      </Part>
      <Part id={under(25)} main offset={[0, 1.2, 0]} anchor={[0, 2.36, -19.6]}>
        <Solid geo={U.grommets} finish="rubber" />
      </Part>
      <Part id={under(26)} main offset={[0, -1.6, 0]} anchor={[1, -0.86, 4.6]}>
        <Solid geo={U.undertray} finish="plastic" />
      </Part>
      <Part id={under(27)} main offset={[0, -1.6, 0]} anchor={[-2.17, -1.06, -8.6]}>
        <Solid geo={U.lineCovers} finish="plastic" />
      </Part>
      <Part id={under(28)} main offset={[0, 0.9, 0]} anchor={[6.4, 2.6, 1.8]}>
        <Solid geo={U.mudguards} finish="plastic" />
      </Part>
      <Part id={under(29)} main offset={[0, -0.5, 0]} anchor={[3.3, -0.76, -7.4]}>
        <Solid geo={U.clips} finish="rubber" />
      </Part>
      <Part id={under(30)} main offset={[0, 0.5, 0]} anchor={[0.42, 0.66, -7.6]}>
        <Solid geo={U.brackets} finish="body" />
      </Part>
    </OnBody>
  );
}
