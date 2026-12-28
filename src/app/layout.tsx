import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Clio 2 Virtual Workshop : la mécanique d'une Clio II en 3D",
  description:
    "Atelier pédagogique pour explorer en 3D le train avant MacPherson, l'essieu arrière déformable, la direction, le freinage, la transmission, le moteur K9K et ses circuits, le soubassement, l'électricité, l'habitacle, la caisse autoporteuse et les simulations de conduite d'une Renault Clio II : vues éclatées, coupes, fiches et animations.",
};

export const viewport: Viewport = { themeColor: "#f3f6f8" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${barlow.variable} ${barlowCondensed.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
