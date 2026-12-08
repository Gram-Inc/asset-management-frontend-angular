import { HttpErrorResponse } from "@angular/common/http";
import { ITask, TaskUser } from "src/app/core/task/task.types";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const ALLOWED_EXTENSIONS = [
   ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp",
   ".doc", ".docx", ".xls", ".xlsx", ".csv", ".ppt", ".pptx",
   ".txt", ".log", ".zip", ".json",
];

export const TASK_TITLE_MAX = 200;
export const TASK_DESCRIPTION_MAX = 5000;
export const CHECKLIST_TEXT_MAX = 300;

export function idOf(value: unknown): string
{
   if (!value) return "";
   if (typeof value === "string") return value;
   return String((value as any)._id ?? "");
}

export function asUser(value: TaskUser | string | null | undefined): TaskUser | null
{
   if (!value || typeof value === "string") return null;
   return value;
}

/** Backend `message` may be a string or a class-validator array. */
export function errorMessage(err: unknown, fallback = "Something went wrong. Try again."): string
{
   const e = err as HttpErrorResponse;
   const body = e?.error;
   const msg = body?.message ?? (typeof body === "string" ? body : null);
   if (Array.isArray(msg) && msg.length) return String(msg[0]);
   if (typeof msg === "string" && msg.trim()) return msg;
   if (e?.status === 0) return "Can't reach the server. Check your connection, then try again.";
   return fallback;
}

/** Blob responses carry the JSON error body as a Blob. */
export async function blobErrorMessage(err: unknown, fallback: string): Promise<string>
{
   const body = (err as HttpErrorResponse)?.error;
   if (body instanceof Blob)
   {
      try
      {
         const parsed = JSON.parse(await body.text());
         const msg = parsed?.message;
         if (Array.isArray(msg) && msg.length) return String(msg[0]);
         if (typeof msg === "string" && msg.trim()) return msg;
      } catch
      {
         return fallback;
      }
   }
   return errorMessage(err, fallback);
}

/** Date-only deadlines are stored as 23:59 local so "Due today" stays not overdue all day. */
export function buildDeadline(date: string, time: string): string | null
{
   if (!date) return null;
   const [y, m, d] = date.split("-").map(Number);
   const [hh, mm] = time ? time.split(":").map(Number) : [23, 59];
   const value = new Date(y, m - 1, d, hh, mm, time ? 0 : 59, time ? 0 : 999);
   return isNaN(value.getTime()) ? null : value.toISOString();
}

export function hasDeadlineTime(deadline: string | null | undefined): boolean
{
   if (!deadline) return false;
   const d = new Date(deadline);
   return !(d.getHours() === 23 && d.getMinutes() === 59);
}

const pad = (n: number) => String(n).padStart(2, "0");

export function splitDeadline(deadline: string | null | undefined): { date: string; time: string }
{
   if (!deadline) return { date: "", time: "" };
   const d = new Date(deadline);
   if (isNaN(d.getTime())) return { date: "", time: "" };
   return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: hasDeadlineTime(deadline) ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : "",
   };
}

export function isOverdue(task: Pick<ITask, "deadline" | "status">): boolean
{
   if (!task?.deadline || task.status === "DONE" || task.status === "CANCELLED") return false;
   return new Date(task.deadline).getTime() < Date.now();
}

export function checklistDone(task: Pick<ITask, "checklist">): number
{
   return (task?.checklist || []).filter((c) => c.done).length;
}

export interface LinkedEntity
{
   kind: "asset" | "ticket" | "uam";
   id: string;
   icon: string;
   title: string;
   caption: string;
   link: string[];
   actionLabel: string;
}

const truncate = (text: string, max = 80) => (text.length > max ? text.slice(0, max - 1) + "…" : text);

export function linkedEntityOf(task: ITask): LinkedEntity | null
{
   const asset = task.linkedAssetId;
   if (asset)
   {
      const id = idOf(asset);
      const a = typeof asset === "string" ? null : asset;
      return {
         kind: "asset",
         id,
         icon: "lucide:laptop",
         title: [a?.name || "Asset", a?.assetCode].filter(Boolean).join(" · "),
         caption: "Linked asset",
         link: ["/asset", id],
         actionLabel: "View asset",
      };
   }
   const ticket = task.linkedTicketId;
   if (ticket)
   {
      const id = idOf(ticket);
      const t = typeof ticket === "string" ? null : ticket;
      return {
         kind: "ticket",
         id,
         icon: "lucide:ticket",
         title: truncate(t?.subject || t?.description || "Ticket"),
         caption: t?.callStatus ? `Linked ticket · ${t.callStatus}` : "Linked ticket",
         link: ["/ticket", id],
         actionLabel: "View ticket",
      };
   }
   const uam = task.linkedUamId;
   if (uam)
   {
      const id = idOf(uam);
      const u = typeof uam === "string" ? null : uam;
      return {
         kind: "uam",
         id,
         icon: "lucide:key-round",
         title: u?.uamNumber || "Access request",
         caption: u?.requestTypeAction ? `Linked access request · ${u.requestTypeAction}` : "Linked access request",
         link: ["/uam", id],
         actionLabel: "View request",
      };
   }
   return null;
}
