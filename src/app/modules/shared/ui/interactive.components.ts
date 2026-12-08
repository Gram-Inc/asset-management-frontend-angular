import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, Pipe, PipeTransform } from "@angular/core";
import { differenceInCalendarDays, format, formatDistanceToNowStrict, isValid } from "date-fns";
import { fileSize, initials, personName } from "./status";

/* ---------- Comment thread ---------- */
export interface OwComment
{
   id?: string;
   author: any;
   role?: string;
   time: string | Date;
   text: string;
   mine?: boolean;
}

@Component({
   selector: "ow-comment-thread",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-thread">
         <ow-skeleton *ngIf="loading" variant="rows" [count]="3"></ow-skeleton>
         <ng-container *ngIf="!loading">
            <ow-empty-state
               *ngIf="!comments?.length"
               icon="lucide:message-square"
               [title]="emptyTitle"
               caption="Comments from everyone involved show up here."
            ></ow-empty-state>
            <div *ngFor="let c of comments; trackBy: track" class="ow-comment">
               <span class="ow-avatar" [class.ow-avatar--brand]="c.mine">{{ initialsOf(c.author) }}</span>
               <div class="min-w-0 flex-1">
                  <div class="ow-comment-meta">
                     <strong>{{ nameOf(c.author) }}</strong>
                     <ng-container *ngIf="c.role"> · {{ c.role }}</ng-container>
                     · <span [attr.title]="c.time | owDate: 'datetime'">{{ c.time | owDate: 'time-or-date' }}</span>
                  </div>
                  <div class="ow-bubble">{{ c.text }}</div>
               </div>
            </div>
         </ng-container>
         <form *ngIf="canPost" class="ow-composer" (ngSubmit)="submit()">
            <label class="sr-only" for="ow-composer-input">{{ placeholder }}</label>
            <textarea
               id="ow-composer-input"
               class="ow-textarea"
               rows="2"
               style="min-height: 40px"
               name="comment"
               [placeholder]="placeholder"
               [(ngModel)]="draft"
               (keydown.control.enter)="submit()"
               (keydown.meta.enter)="submit()"
               [disabled]="posting"
            ></textarea>
            <button type="submit" class="ow-btn ow-btn--primary" [disabled]="posting || !draft.trim()">
               {{ posting ? 'Posting…' : 'Post' }}
            </button>
         </form>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class CommentThreadComponent
{
   @Input() comments: OwComment[] = [];
   @Input() loading = false;
   @Input() canPost = true;
   @Input() posting = false;
   @Input() placeholder = "Write a comment";
   @Input() emptyTitle = "No comments yet";
   @Output() post = new EventEmitter<string>();

   draft = "";

   submit(): void
   {
      const text = this.draft.trim();
      if (!text || this.posting) return;
      this.post.emit(text);
      this.draft = "";
   }

   track(_: number, c: OwComment): string
   {
      return c.id ?? `${c.time}-${c.text}`;
   }

   nameOf(p: any): string
   {
      return personName(p) || "Someone";
   }

   initialsOf(p: any): string
   {
      return initials(personName(p));
   }
}

/* ---------- Checklist ---------- */
export interface OwChecklistItem
{
   _id?: string;
   text: string;
   done: boolean;
}

@Component({
   selector: "ow-checklist",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-card-header" style="margin-bottom: 10px">
         <h3 class="ow-card-title">Checklist · {{ doneCount }} of {{ items?.length || 0 }}</h3>
      </div>
      <ow-progress *ngIf="items?.length" [value]="doneCount" [max]="items.length" size="sm" color="var(--status-pool)" style="margin-bottom: 12px"></ow-progress>
      <ul class="ow-checklist">
         <li *ngFor="let item of items; let i = index" class="ow-check" [class.is-done]="item.done">
            <input
               type="checkbox"
               class="ow-checkbox"
               [id]="'ow-check-' + i"
               [checked]="item.done"
               [disabled]="!editable"
               (change)="toggle.emit(item)"
            />
            <label class="ow-check-text flex-1" [for]="'ow-check-' + i">{{ item.text }}</label>
            <button *ngIf="editable && removable" type="button" class="ow-icon-btn" aria-label="Remove item" (click)="remove.emit(item)">
               <mat-icon svgIcon="lucide:x"></mat-icon>
            </button>
         </li>
      </ul>
      <p *ngIf="!items?.length" class="caption">No checklist items.</p>
      <form *ngIf="editable && addable" class="flex gap-2" style="margin-top: 12px" (ngSubmit)="submit()">
         <label class="sr-only" for="ow-check-new">Add checklist item</label>
         <input id="ow-check-new" class="ow-input ow-input--sm" name="newItem" placeholder="Add an item" [(ngModel)]="draft" />
         <button type="submit" class="ow-btn ow-btn--secondary ow-btn--sm" [disabled]="!draft.trim()">Add</button>
      </form>
   `,
   styles: [":host { display: block; }"],
})
export class ChecklistComponent
{
   @Input() items: OwChecklistItem[] = [];
   @Input() editable = true;
   @Input() addable = true;
   @Input() removable = true;
   @Output() toggle = new EventEmitter<OwChecklistItem>();
   @Output() add = new EventEmitter<string>();
   @Output() remove = new EventEmitter<OwChecklistItem>();

   draft = "";

   get doneCount(): number
   {
      return (this.items || []).filter((i) => i.done).length;
   }

   submit(): void
   {
      const text = this.draft.trim();
      if (!text) return;
      this.add.emit(text);
      this.draft = "";
   }
}

/* ---------- Attachment row ---------- */
@Component({
   selector: "ow-attachment-row",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-attachment">
         <mat-icon [svgIcon]="icon" [ngClass]="iconClass"></mat-icon>
         <button type="button" class="min-w-0 flex-1 truncate text-left" style="background: none; border: 0; padding: 0; color: inherit; cursor: pointer" (click)="open.emit()">
            {{ name }}
         </button>
         <span class="caption tabular">{{ sizeLabel }}</span>
         <button *ngIf="removable" type="button" class="ow-icon-btn" [attr.aria-label]="'Remove ' + name" (click)="remove.emit()">
            <mat-icon svgIcon="lucide:trash-2"></mat-icon>
         </button>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class AttachmentRowComponent
{
   @Input() name: string;
   @Input() size: number;
   @Input() mimeType = "";
   @Input() removable = false;
   @Output() open = new EventEmitter<void>();
   @Output() remove = new EventEmitter<void>();

   private get kind(): "pdf" | "sheet" | "image" | "file"
   {
      const n = (this.name || "").toLowerCase();
      const m = (this.mimeType || "").toLowerCase();
      if (m.includes("pdf") || n.endsWith(".pdf")) return "pdf";
      if (m.includes("sheet") || m.includes("excel") || m.includes("csv") || /\.(xlsx?|csv)$/.test(n)) return "sheet";
      if (m.startsWith("image/")) return "image";
      return "file";
   }

   get icon(): string
   {
      return { pdf: "lucide:file-text", sheet: "lucide:file-spreadsheet", image: "lucide:file-image", file: "lucide:file" }[this.kind];
   }

   get iconClass(): string
   {
      return this.kind === "pdf" ? "is-pdf" : this.kind === "sheet" ? "is-sheet" : "is-file";
   }

   get sizeLabel(): string
   {
      return fileSize(this.size);
   }
}

/* ---------- Dates ---------- */
const toDate = (value: unknown): Date | null =>
{
   if (value === null || value === undefined || value === "") return null;
   const d = value instanceof Date ? value : new Date(value as any);
   return isValid(d) ? d : null;
};

/**
 * 'date'         -> 12 Mar 2025
 * 'datetime'     -> 12 Mar 2025, 09:12
 * 'time-or-date' -> 09:12 today, otherwise 12 Mar 2025
 */
@Pipe({ name: "owDate" })
export class OwDatePipe implements PipeTransform
{
   transform(value: unknown, mode: "date" | "datetime" | "time-or-date" = "date", fallback = "-"): string
   {
      const d = toDate(value);
      if (!d) return fallback;
      if (mode === "datetime") return format(d, "d MMM yyyy, HH:mm");
      if (mode === "time-or-date") return differenceInCalendarDays(new Date(), d) === 0 ? format(d, "HH:mm") : format(d, "d MMM yyyy");
      return format(d, "d MMM yyyy");
   }
}

/** "13 days ago", or with 'due': "Due in 2 days" / "Overdue by 3 days" / "Due today" */
@Pipe({ name: "owRelative" })
export class OwRelativePipe implements PipeTransform
{
   transform(value: unknown, mode: "ago" | "due" = "ago", fallback = ""): string
   {
      const d = toDate(value);
      if (!d) return fallback;
      if (mode === "due")
      {
         const days = differenceInCalendarDays(d, new Date());
         if (days === 0) return "Due today";
         if (days === 1) return "Due tomorrow";
         if (days > 1) return `Due in ${days} days`;
         return `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
      }
      return formatDistanceToNowStrict(d, { addSuffix: true });
   }
}
