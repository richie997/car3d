"use client";

import type { ButtonHTMLAttributes, CSSProperties, Ref } from "react";

const PATHS = {
  search: "M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10Zm3.6-1.4L14 14",
  eye: "M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  eyeOff: "M2 2l12 12M6.4 3.7A6 6 0 0 1 8 3.5c4 0 6.5 4.5 6.5 4.5a12 12 0 0 1-2 2.5M4.2 4.8A11.400 11.400 0 0 0 1.500 8S4 12.500 8 12.500c1.200 0 2.300-.4 3.200-1",
  isolate: "M2 5V2h3M11 2h3v3M14 11v3h-3M5 14H2v-3M8 10.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  frame: "M8 1.500v3M8 11.500v3M1.500 8h3M11.500 8h3M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  reset: "M3 3v3.500h3.500M3.300 6.500A5.300 5.300 0 1 1 2.800 9.500",
  play: "M4.500 2.500v11l9-5.500-9-5.500Z",
  pause: "M5 3v10M11 3v10",
  close: "M3.500 3.500l9 9M12.500 3.500l-9 9",
} as const;

export function Icon({ name, size = 16 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** Bouton de commande ; `active` indique un état enfoncé. */
export function Button({ active, className = "", ...props }: ButtonProps) {
  const tone = active
    ? "border-ink bg-ink text-white"
    : "border-line bg-field text-ink hover:border-soft";
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded border px-3 text-sm font-medium transition-colors disabled:opacity-45 ${tone} ${className}`}
      {...props}
    />
  );
}

interface RangeProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
  valueText?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Range({ label, value, min = 0, max = 100, onChange, className = "", valueText, ...rest }: RangeProps) {
  const fill = { "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties;
  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`range min-w-0 ${className}`}
      style={fill}
      {...rest}
    />
  );
}
