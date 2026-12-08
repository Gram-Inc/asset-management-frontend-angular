/**
 * Ownure logo — the "four phases" mark.
 *
 * Four moon phases in a 2×2 grid, one per asset lifecycle state:
 *   top-left  = new moon (ring)       → In pool
 *   top-right = full moon (accent)    → Assigned   ← the only coloured part
 *   bot-left  = half moon             → In repair
 *   bot-right = crescent              → Retired
 *
 * Geometry is fixed on a 120×120 grid. Do not redraw, rotate, re-order or
 * recolour individual phases. Stroke weight scales with render size so the
 * rings stay visible when small (see strokeFor).
 */
import * as React from "react";

type Tone = "light" | "dark" | "mono";

const INK = { light: "#0B1324", dark: "#E8ECF7", mono: "currentColor" } as const;
const ACCENT = { light: "#4F5BD5", dark: "#959DE6", mono: "currentColor" } as const;

/** Thicker rings at small sizes so the mark doesn't turn into dots. */
export function strokeFor(px: number): number {
  if (px <= 20) return 9;
  if (px <= 32) return 8;
  if (px <= 56) return 6;
  return 5;
}

function Phases({ ink, accent, stroke }: { ink: string; accent: string; stroke: number }) {
  return (
    <>
      <circle cx="32" cy="32" r="20" fill="none" stroke={ink} strokeWidth={stroke} />
      <circle cx="88" cy="32" r="22" fill={accent} />
      <circle cx="32" cy="88" r="20" fill="none" stroke={ink} strokeWidth={stroke} />
      <path d="M32 66 A22 22 0 0 1 32 110 Z" fill={ink} />
      <circle cx="88" cy="88" r="20" fill="none" stroke={ink} strokeWidth={stroke} />
      <path d="M88 66 A22 22 0 0 1 88 110 A11 22 0 0 0 88 66 Z" fill={ink} />
    </>
  );
}

export interface OwnureMarkProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  /** "light" = for light backgrounds, "dark" = for dark backgrounds, "mono" = inherits currentColor */
  tone?: Tone;
  title?: string;
}

export function OwnureMark({ size = 32, tone = "light", title = "Ownure", ...rest }: OwnureMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={title} {...rest}>
      <Phases ink={INK[tone]} accent={ACCENT[tone]} stroke={strokeFor(size)} />
    </svg>
  );
}

/** Rounded-square app icon: favicon, PWA icon, avatar for the product. */
export function OwnureAppIcon({ size = 40, title = "Ownure", ...rest }: Omit<OwnureMarkProps, "tone">) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={title} {...rest}>
      <rect width="120" height="120" rx="28" fill="#0B1324" />
      <g transform="translate(18 18) scale(0.7)">
        <Phases ink="#FFFFFF" accent="#959DE6" stroke={Math.max(7, strokeFor(size * 0.7) + 1)} />
      </g>
    </svg>
  );
}

export interface OwnureLogoProps {
  /** Mark height in px; the word scales with it. 28 = sidebar, 40 = sign-in. */
  size?: number;
  tone?: "light" | "dark";
  className?: string;
}

/** Mark + wordmark. Wordmark is live text in Space Grotesk 600 (load the font globally). */
export function OwnureLogo({ size = 28, tone = "light", className }: OwnureLogoProps) {
  return (
    <span
      className={className}
      style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.36) }}
    >
      <OwnureMark size={size} tone={tone} title="" aria-hidden />
      <span
        style={{
          fontFamily: "'Space Grotesk', Inter, system-ui, sans-serif",
          fontWeight: 600,
          fontSize: Math.round(size * 0.78),
          letterSpacing: "-0.03em",
          lineHeight: 1,
          color: INK[tone],
        }}
      >
        Ownure
      </span>
    </span>
  );
}
