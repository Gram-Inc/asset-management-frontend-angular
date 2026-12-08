/**
 * Lifecycle phases, status tones and money formatting.
 * Angular port of design/components/Status.tsx. Accepts the API's real values
 * (e.g. ticket "In Progress", priority "Low", UAM priority "low").
 */

export type AssetStatus = "IN_POOL" | "ASSIGNED" | "DOWN" | "SCRAP";
export type Tone = "info" | "success" | "warning" | "danger" | "critical" | "neutral";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type TicketStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "HOLD" | "VENDOR_DEPENDENCY" | "CLOSED";

export const ASSET_STATUS: Record<AssetStatus, { label: string; key: string; phase: string; solid: string }> = {
   IN_POOL: { label: "In pool", key: "pool", phase: "new", solid: "var(--status-pool)" },
   ASSIGNED: { label: "Assigned", key: "assigned", phase: "full", solid: "var(--status-assigned)" },
   DOWN: { label: "In repair", key: "repair", phase: "half", solid: "var(--status-repair)" },
   SCRAP: { label: "Retired", key: "retired", phase: "crescent", solid: "var(--status-retired)" },
};

export const ASSET_STATUS_ORDER: AssetStatus[] = ["IN_POOL", "ASSIGNED", "DOWN", "SCRAP"];

const key = (value: unknown): string =>
   String(value ?? "")
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, "_");

export function normalizeAssetStatus(value: unknown): AssetStatus | null
{
   const k = key(value);
   if (k in ASSET_STATUS) return k as AssetStatus;
   if (k === "INPOOL" || k === "POOL") return "IN_POOL";
   if (k === "REPAIR" || k === "IN_REPAIR") return "DOWN";
   if (k === "RETIRED") return "SCRAP";
   return null;
}

export function assetStatusLabel(value: unknown): string
{
   const s = normalizeAssetStatus(value);
   return s ? ASSET_STATUS[s].label : String(value ?? "");
}

const PRIORITY_TONE: Record<Priority, Tone> = { LOW: "success", MEDIUM: "warning", HIGH: "danger", CRITICAL: "critical" };

export function normalizePriority(value: unknown): Priority | null
{
   const k = key(value);
   return k in PRIORITY_TONE ? (k as Priority) : null;
}

export function priorityTone(value: unknown): Tone
{
   const p = normalizePriority(value);
   return p ? PRIORITY_TONE[p] : "neutral";
}

export function priorityLabel(value: unknown): string
{
   const p = normalizePriority(value);
   return p ? p[0] + p.slice(1).toLowerCase() : String(value ?? "");
}

const TICKET: Record<TicketStatus, [Tone, string]> = {
   OPEN: ["info", "Open"],
   ASSIGNED: ["info", "Assigned"],
   IN_PROGRESS: ["warning", "In progress"],
   HOLD: ["neutral", "On hold"],
   VENDOR_DEPENDENCY: ["neutral", "Vendor"],
   CLOSED: ["success", "Closed"],
};

export function normalizeTicketStatus(value: unknown): TicketStatus | null
{
   const k = key(value);
   if (k in TICKET) return k as TicketStatus;
   if (k === "ON_HOLD") return "HOLD";
   if (k === "VENDOR") return "VENDOR_DEPENDENCY";
   return null;
}

export function ticketStatusTone(value: unknown): Tone
{
   const s = normalizeTicketStatus(value);
   return s ? TICKET[s][0] : "neutral";
}

export function ticketStatusLabel(value: unknown): string
{
   const s = normalizeTicketStatus(value);
   return s ? TICKET[s][1] : String(value ?? "");
}

const AUDIT: Record<string, [Tone, string]> = {
   OPEN: ["info", "Open"],
   IN_PROGRESS: ["warning", "In progress"],
   COMPLETED: ["success", "Completed"],
   CLOSED: ["neutral", "Closed"],
};

const UAM: Record<string, [Tone, string]> = {
   Created: ["info", "Created"],
   UAMNumberCreated: ["info", "UAM number assigned"],
   AssignedToLineManager: ["warning", "With line manager"],
   ApprovedByLineManager: ["warning", "Approved by manager"],
   AssignedToITAfterApprovalOfLineManager: ["warning", "With IT"],
   Closed: ["success", "Closed"],
   Rejected: ["danger", "Rejected"],
};

const TASK: Record<string, [Tone, string]> = {
   OPEN: ["info", "Open"],
   IN_PROGRESS: ["warning", "In progress"],
   DONE: ["success", "Done"],
   CANCELLED: ["neutral", "Cancelled"],
};

export type StatusKind = "audit" | "uam" | "task" | "ticket" | "priority";

export function statusTone(kind: StatusKind, value: unknown): Tone
{
   switch (kind)
   {
      case "ticket":
         return ticketStatusTone(value);
      case "priority":
         return priorityTone(value);
      case "uam":
         return UAM[String(value)]?.[0] ?? "neutral";
      case "audit":
         return AUDIT[key(value)]?.[0] ?? "neutral";
      case "task":
         return TASK[key(value)]?.[0] ?? "neutral";
   }
}

export function statusLabel(kind: StatusKind, value: unknown): string
{
   switch (kind)
   {
      case "ticket":
         return ticketStatusLabel(value);
      case "priority":
         return priorityLabel(value);
      case "uam":
         return UAM[String(value)]?.[1] ?? String(value ?? "");
      case "audit":
         return AUDIT[key(value)]?.[1] ?? String(value ?? "");
      case "task":
         return TASK[key(value)]?.[1] ?? String(value ?? "");
   }
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */

const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** ₹1,18,000 */
export const formatINR = (n: number): string => INR.format(n);

/** ₹1.42 Cr · ₹62.9 L · ₹85,000, for KPI tiles and chart labels */
export function formatINRCompact(n: number): string
{
   if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
   if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1).replace(/\.0$/, "")} L`;
   return INR.format(n);
}

/* ------------------------------------------------------------------ */
/* Depreciation (straight line)                                         */
/* ------------------------------------------------------------------ */

export interface BookValue
{
   cost: number;
   value: number;
   depreciatedPercent: number;
   fullyDepreciatedOn: Date | null;
}

export function straightLineBookValue(cost: number, purchaseDate: string | Date | null | undefined, usefulLifeMonths = 36, at = new Date()): BookValue | null
{
   if (cost == null || isNaN(Number(cost))) return null;
   const life = Math.max(1, Number(usefulLifeMonths) || 36);
   if (!purchaseDate) return { cost, value: cost, depreciatedPercent: 0, fullyDepreciatedOn: null };
   const start = new Date(purchaseDate);
   if (isNaN(start.getTime())) return { cost, value: cost, depreciatedPercent: 0, fullyDepreciatedOn: null };
   const end = new Date(start);
   end.setMonth(end.getMonth() + life);
   const elapsed = Math.min(1, Math.max(0, (at.getTime() - start.getTime()) / (end.getTime() - start.getTime())));
   return {
      cost,
      value: Math.round(cost * (1 - elapsed)),
      depreciatedPercent: Math.round(elapsed * 100),
      fullyDepreciatedOn: end,
   };
}

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export function initials(name: unknown): string
{
   const parts = String(name ?? "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
   if (!parts.length) return "?";
   return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function personName(user: any): string
{
   if (!user) return "";
   if (typeof user === "string") return user;
   return [user.firstName, user.lastName].filter(Boolean).join(" ") || user.name || user.email || "";
}

export function fileSize(bytes: number): string
{
   if (bytes == null || isNaN(bytes)) return "";
   if (bytes < 1024) return `${bytes} B`;
   if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
   return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
