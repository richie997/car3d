"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { sim } from "@/lib/driveSim";
import { useWorkshop } from "@/lib/store";

/** Sons illustratifs, synchronisés sur le régime et les organes. Aucun enregistrement constructeur. */
export function SimSound() {
  const ctx = useRef<AudioContext | null>(null);
  const osc = useRef<OscillatorNode | null>(null);
  const gain = useRef<GainNode | null>(null);
  const click = useRef(0);

  useEffect(() => () => {
    osc.current?.stop();
    void ctx.current?.close();
  }, []);

  useFrame(() => {
    const { focus, sound, volume } = useWorkshop.getState();
    if (focus !== "simulations" || !sound) {
      if (gain.current) gain.current.gain.value = 0;
      return;
    }
    if (!ctx.current) {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      const amp = audio.createGain();
      oscillator.type = "sawtooth";
      oscillator.connect(amp);
      amp.connect(audio.destination);
      oscillator.start();
      ctx.current = audio;
      osc.current = oscillator;
      gain.current = amp;
    }
    const audio = ctx.current;
    if (audio.state === "suspended") void audio.resume();
    const rpm = sim.running ? sim.rpm : sim.starter ? 280 : 0;
    if (osc.current) osc.current.frequency.value = 38 + rpm * 0.045;
    if (gain.current) gain.current.gain.value = (volume / 100) * (rpm > 40 ? 0.045 + sim.load * 0.03 : 0);
    if (sim.wipe > 0.85 && click.current <= 0 && audio) {
      const beep = audio.createOscillator();
      const g = audio.createGain();
      beep.frequency.value = 180;
      g.gain.value = (volume / 100) * 0.03;
      beep.connect(g);
      g.connect(audio.destination);
      beep.start();
      beep.stop(audio.currentTime + 0.04);
      click.current = 0.25;
    }
    click.current = Math.max(0, click.current - 0.016);
  });

  return null;
}
