/**
 * Lifecycle phase glyphs + status / priority pills.
 * Requires the Tailwind theme from tokens/globals.css (pool/assigned/repair/retired colours).
 */
import * as React from "react";

/* ------------------------------------------------------------------ */
/* Asset lifecycle                                                     */
/* ------------------------------------------------------------------ */

export type AssetStatus = "IN_POOL" | "ASSIGNED" | "DOWN" | "SCRAP";

export const ASSET_STATUS = {
  IN_POOL:  { label: "In pool",   key: "pool",     phase: "new",      solid: "var(--status-pool)" },
  ASSIGNED: { label: "Assigned",  key: "assigned", phase: "full",     solid: "var(--status-assigned)" },
  DOWN:     { label: "In repair", key: "repair",   phase: "half",     solid: "var(--status-repair)" },
  SCRAP:    { label: "Retired",   key: "retired",  phase: "crescent", solid: "var(--status-retired)" },
} as const;

/** One moon phase, drawn in a 100×100 box. Same shapes as the logo. */
export function PhaseGlyph({
  status,
  size = 14,
  color,
  className,
}: { status: AssetStatus; size?: number; color?: string; className?: string }) {
  const c = color ?? ASSET_STATUS[status].solid;
  const sw = size <= 16 ? 12 : size <= 28 ? 9 : 7;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={className}>
      {status === "ASSIGNED" ? (
        <circle cx="50" cy="50" r="46" fill={c} />
      ) : (
        <circle cx="50" cy="50" r={46 - sw / 2} fill="none" stroke={c} strokeWidth={sw} />
      )}
      {status === "DOWN" && <path d="M50 4 A46 46 0 0 1 50 96 Z" fill={c} />}
      {status === "SCRAP" && <path d="M50 4 A46 46 0 0 1 50 96 A23 46 0 0 0 50 4 Z" fill={c} />}
    </svg>
  );
}

const STATUS_PILL: Record<AssetStatus, string> = {
  IN_POOL:  "bg-pool-tint text-pool-text",
  ASSIGNED: "bg-assigned-tint text-assigned-text",
  DOWN:     "bg-repair-tint text-repair-text",
  SCRAP:    "bg-retired-tint text-retired-text",
};

/** "● Assigned" pill used in tables, detail headers and cards. */
export function AssetStatusPill({ status }: { status: AssetStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[18px] ${STATUS_PILL[status]}`}
    >
      <PhaseGlyph status={status} size={10} />
      {ASSET_STATUS[status].label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Generic pills                                                       */
/* ------------------------------------------------------------------ */

type Tone = "info" | "success" | "warning" | "danger" | "critical" | "neutral";

const TONE: Record<Tone, string> = {
  info:     "bg-brand-subtle text-accent-foreground",
  success:  "bg-success-tint text-success-text",
  warning:  "bg-warning-tint text-warning-text",
  danger:   "bg-danger-tint text-danger-text",
  critical: "bg-critical-tint text-critical-text",
  neutral:  "bg-muted text-body",
};

export function Pill({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[18px] whitespace-nowrap ${TONE[tone]}`}>
      {children}
    </span>
  );
}

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
const PRIORITY_TONE: Record<Priority, Tone> = { LOW: "success", MEDIUM: "warning", HIGH: "danger", CRITICAL: "critical" };
export const PriorityPill = ({ priority }: { priority: Priority }) => (
  <Pill tone={PRIORITY_TONE[priority]}>{priority[0] + priority.slice(1).toLowerCase()}</Pill>
);

export type TicketStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "HOLD" | "VENDOR_DEPENDENCY" | "CLOSED";
const TICKET: Record<TicketStatus, [Tone, string]> = {
  OPEN: ["info", "Open"],
  ASSIGNED: ["info", "Assigned"],
  IN_PROGRESS: ["warning", "In progress"],
  HOLD: ["neutral", "On hold"],
  VENDOR_DEPENDENCY: ["neutral", "Vendor"],
  CLOSED: ["success", "Closed"],
};
export const TicketStatusPill = ({ status }: { status: TicketStatus }) => (
  <Pill tone={TICKET[status][0]}>{TICKET[status][1]}</Pill>
);

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,18,000 */
export const formatINR = (n: number) => INR.format(n);

/** ₹1.42 Cr · ₹62.9 L · ₹85,000 — for KPI tiles and chart labels */
export function formatINRCompact(n: number) {
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1).replace(/\.0$/, "")} L`;
  return INR.format(n);
}
