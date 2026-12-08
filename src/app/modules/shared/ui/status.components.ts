import { ChangeDetectionStrategy, Component, Input, Pipe, PipeTransform } from "@angular/core";
import {
   ASSET_STATUS,
   AssetStatus,
   assetStatusLabel,
   formatINR,
   formatINRCompact,
   normalizeAssetStatus,
   priorityLabel,
   priorityTone,
   StatusKind,
   statusLabel,
   statusTone,
   ticketStatusLabel,
   ticketStatusTone,
   Tone,
} from "./status";

/** One moon phase, drawn in a 100x100 box. Same shapes as the logo. */
@Component({
   selector: "ow-phase-glyph",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <svg *ngIf="phase" [attr.width]="size" [attr.height]="size" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
         <circle *ngIf="phase === 'ASSIGNED'" cx="50" cy="50" r="46" [style.fill]="c" />
         <circle *ngIf="phase !== 'ASSIGNED'" cx="50" cy="50" [attr.r]="46 - sw / 2" fill="none" [style.stroke]="c" [attr.stroke-width]="sw" />
         <path *ngIf="phase === 'DOWN'" d="M50 4 A46 46 0 0 1 50 96 Z" [style.fill]="c" />
         <path *ngIf="phase === 'SCRAP'" d="M50 4 A46 46 0 0 1 50 96 A23 46 0 0 0 50 4 Z" [style.fill]="c" />
      </svg>
   `,
   styles: [":host { display: inline-flex; line-height: 0; flex: 0 0 auto; }"],
})
export class PhaseGlyphComponent
{
   @Input() status: AssetStatus | string;
   @Input() size = 14;
   @Input() color?: string;

   get phase(): AssetStatus | null
   {
      return normalizeAssetStatus(this.status);
   }

   get c(): string
   {
      return this.color ?? (this.phase ? ASSET_STATUS[this.phase].solid : "currentColor");
   }

   get sw(): number
   {
      return this.size <= 16 ? 12 : this.size <= 28 ? 9 : 7;
   }
}

const STATUS_PILL: Record<AssetStatus, string> = {
   IN_POOL: "ow-pill--pool",
   ASSIGNED: "ow-pill--assigned",
   DOWN: "ow-pill--repair",
   SCRAP: "ow-pill--retired",
};

/** Asset lifecycle pill with its phase glyph. */
@Component({
   selector: "ow-asset-status-pill",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <span class="ow-pill" [ngClass]="cls">
         <ow-phase-glyph [status]="status" [size]="10"></ow-phase-glyph>
         {{ label }}
      </span>
   `,
})
export class AssetStatusPillComponent
{
   @Input() status: AssetStatus | string;

   get cls(): string
   {
      const s = normalizeAssetStatus(this.status);
      return s ? STATUS_PILL[s] : "ow-pill--neutral";
   }

   get label(): string
   {
      return assetStatusLabel(this.status);
   }
}

@Component({
   selector: "ow-pill",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `<span class="ow-pill" [ngClass]="'ow-pill--' + tone"><ng-content></ng-content></span>`,
})
export class PillComponent
{
   @Input() tone: Tone = "neutral";
}

@Component({
   selector: "ow-priority-pill",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `<span class="ow-pill" [ngClass]="'ow-pill--' + tone">{{ label }}</span>`,
})
export class PriorityPillComponent
{
   @Input() priority: string;

   get tone(): Tone
   {
      return priorityTone(this.priority);
   }

   get label(): string
   {
      return priorityLabel(this.priority);
   }
}

@Component({
   selector: "ow-ticket-status-pill",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `<span class="ow-pill" [ngClass]="'ow-pill--' + tone">{{ label }}</span>`,
})
export class TicketStatusPillComponent
{
   @Input() status: string;

   get tone(): Tone
   {
      return ticketStatusTone(this.status);
   }

   get label(): string
   {
      return ticketStatusLabel(this.status);
   }
}

/** Status pill for audit, UAM and task statuses. */
@Component({
   selector: "ow-status-pill",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `<span class="ow-pill" [ngClass]="'ow-pill--' + tone">{{ label }}</span>`,
})
export class StatusPillComponent
{
   @Input() kind: StatusKind = "task";
   @Input() status: string;

   get tone(): Tone
   {
      return statusTone(this.kind, this.status);
   }

   get label(): string
   {
      return statusLabel(this.kind, this.status);
   }
}

/** ₹1,18,000 */
@Pipe({ name: "inr" })
export class InrPipe implements PipeTransform
{
   transform(value: number | string | null | undefined, fallback = "-"): string
   {
      if (value === null || value === undefined || value === "" || isNaN(Number(value))) return fallback;
      return formatINR(Number(value));
   }
}

/** ₹1.42 Cr · ₹62.9 L */
@Pipe({ name: "inrCompact" })
export class InrCompactPipe implements PipeTransform
{
   transform(value: number | string | null | undefined, fallback = "-"): string
   {
      if (value === null || value === undefined || value === "" || isNaN(Number(value))) return fallback;
      return formatINRCompact(Number(value));
   }
}

@Pipe({ name: "assetStatusLabel" })
export class AssetStatusLabelPipe implements PipeTransform
{
   transform(value: unknown): string
   {
      return assetStatusLabel(value);
   }
}

@Pipe({ name: "statusLabel" })
export class StatusLabelPipe implements PipeTransform
{
   transform(value: unknown, kind: StatusKind): string
   {
      return statusLabel(kind, value);
   }
}

@Pipe({ name: "statusTone" })
export class StatusTonePipe implements PipeTransform
{
   transform(value: unknown, kind: StatusKind): Tone
   {
      return statusTone(kind, value);
   }
}
