import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from "@angular/core";
import { ASSET_STATUS, ASSET_STATUS_ORDER, AssetStatus, initials, personName } from "./status";

/* ---------- Stat tile (KPI) ---------- */
@Component({
   selector: "ow-stat-tile",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <a *ngIf="link; else plain" class="ow-stat" [class.ow-stat--warning]="warning" [class.ow-stat--hero]="size === 'hero'" [class.ow-stat--compact]="size === 'compact'" [routerLink]="link" [queryParams]="queryParams">
         <ng-container *ngTemplateOutlet="body"></ng-container>
      </a>
      <ng-template #plain>
         <div class="ow-stat" [class.ow-stat--warning]="warning" [class.ow-stat--hero]="size === 'hero'" [class.ow-stat--compact]="size === 'compact'">
            <ng-container *ngTemplateOutlet="body"></ng-container>
         </div>
      </ng-template>
      <ng-template #body>
         <div class="flex items-center justify-between gap-2">
            <span class="uppercase caption font-semibold">{{ label }}</span>
            <span *ngIf="icon" class="ow-stat-icon-wrap">
               <mat-icon class="ow-stat-icon" [svgIcon]="icon"></mat-icon>
            </span>
         </div>
         <span class="ow-stat-value">
            <ng-container *ngIf="!loading; else skel">{{ value }}</ng-container>
            <ng-template #skel><span class="ow-skeleton ow-skeleton--line" style="width: 64px; height: 28px; margin-top: 2px"></span></ng-template>
         </span>
         <span *ngIf="caption" class="ow-stat-caption">{{ caption }}</span>
         <ng-content></ng-content>
      </ng-template>
   `,
   styles: [
      `
         :host { display: block; min-width: 0; }
         .ow-stat { height: 100%; }
         .ow-stat-icon { width: 16px; height: 16px; color: inherit; }
      `,
   ],
})
export class StatTileComponent
{
   @Input() label: string;
   @Input() value: string | number;
   @Input() caption?: string;
   @Input() icon?: string;
   @Input() warning = false;
   @Input() loading = false;
   @Input() link?: string | any[];
   @Input() queryParams?: Record<string, any>;
   @Input() size: "default" | "hero" | "compact" = "default";
}

/* ---------- Lifecycle bar ---------- */
@Component({
   selector: "ow-lifecycle-bar",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-lifecycle" role="img" [attr.aria-label]="ariaLabel">
         <ng-container *ngFor="let s of segments">
            <span *ngIf="s.count > 0" [style.flex-grow]="s.count" [style.background]="s.solid" [attr.title]="s.label + ' ' + s.count"></span>
         </ng-container>
      </div>
      <div *ngIf="legend" class="ow-legend" style="margin-top: 10px">
         <span *ngFor="let s of segments" class="ow-legend-item">
            <span class="ow-dot" [ngClass]="'ow-dot--' + s.key"></span>
            {{ s.label }} <strong class="tabular" style="color: var(--foreground); font-weight: 600">{{ s.count }}</strong>
         </span>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class LifecycleBarComponent
{
   @Input() counts: Partial<Record<AssetStatus, number>> = {};
   @Input() legend = true;

   get segments(): { key: string; label: string; solid: string; count: number }[]
   {
      return ASSET_STATUS_ORDER.map((s) => ({
         key: ASSET_STATUS[s].key,
         label: ASSET_STATUS[s].label,
         solid: ASSET_STATUS[s].solid,
         count: Number(this.counts?.[s] ?? 0),
      }));
   }

   get ariaLabel(): string
   {
      return this.segments.map((s) => `${s.label} ${s.count}`).join(", ");
   }
}

/* ---------- Stepper ---------- */
export type StepState = "done" | "current" | "future" | "rejected";
export interface OwStep
{
   label: string;
   state: StepState;
   meta?: string;
   meta2?: string;
}

@Component({
   selector: "ow-stepper",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <ol *ngIf="!compact" class="ow-stepper" style="list-style: none; margin: 0; padding: 0">
         <li *ngFor="let step of steps; let i = index" class="ow-step" [ngClass]="'is-' + step.state" [attr.aria-current]="step.state === 'current' ? 'step' : null">
            <span class="ow-step-circle">
               <mat-icon *ngIf="step.state === 'done'" svgIcon="lucide:check"></mat-icon>
               <mat-icon *ngIf="step.state === 'rejected'" svgIcon="lucide:x"></mat-icon>
               <ng-container *ngIf="step.state === 'current' || step.state === 'future'">{{ i + 1 }}</ng-container>
            </span>
            <span class="ow-step-label">{{ step.label }}</span>
            <span *ngIf="step.meta" class="ow-step-meta">{{ step.meta }}</span>
            <span *ngIf="step.meta2" class="ow-step-meta">{{ step.meta2 }}</span>
         </li>
      </ol>
      <div *ngIf="compact" class="ow-stepper ow-stepper--compact" role="list">
         <ng-container *ngFor="let step of steps; let i = index; let last = last">
            <span
               role="listitem"
               class="ow-pill"
               [ngClass]="step.state === 'done' ? 'ow-pill--success' : step.state === 'current' ? 'ow-pill--info' : step.state === 'rejected' ? 'ow-pill--danger' : 'ow-pill--neutral'"
               [attr.aria-current]="step.state === 'current' ? 'step' : null"
               [attr.title]="step.meta || null"
            >
               <mat-icon *ngIf="step.state === 'done'" svgIcon="lucide:check" style="width: 12px; height: 12px"></mat-icon>
               {{ step.label }}
            </span>
            <span *ngIf="!last" class="ow-chip-link" [class.is-done]="step.state === 'done'"></span>
         </ng-container>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class StepperComponent
{
   @Input() steps: OwStep[] = [];
   @Input() compact = false;
}

/* ---------- Timeline ---------- */
export type TimelineKind = "pool" | "assigned" | "repair" | "retired" | "ticket" | "neutral";
export interface OwTimelineItem
{
   kind: TimelineKind;
   title: string;
   caption?: string;
   meta?: string;
   link?: string | any[];
}

@Component({
   selector: "ow-timeline",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <ol class="ow-timeline">
         <li *ngFor="let item of items">
            <span class="ow-timeline-marker" [ngClass]="'ow-timeline-marker--' + item.kind" aria-hidden="true"></span>
            <a *ngIf="item.link; else plainTitle" class="ow-timeline-title" [routerLink]="item.link" style="text-decoration: none">{{ item.title }}</a>
            <ng-template #plainTitle><div class="ow-timeline-title">{{ item.title }}</div></ng-template>
            <div *ngIf="item.caption" class="ow-timeline-caption">{{ item.caption }}</div>
            <div *ngIf="item.meta" class="ow-timeline-caption">{{ item.meta }}</div>
         </li>
      </ol>
   `,
   styles: [":host { display: block; }"],
})
export class TimelineComponent
{
   @Input() items: OwTimelineItem[] = [];
}

/* ---------- Linked-entity strip ---------- */
@Component({
   selector: "ow-linked-strip",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-linked-strip">
         <mat-icon [svgIcon]="icon"></mat-icon>
         <div class="min-w-0 flex-1">
            <div class="ow-linked-strip-title truncate">{{ title }}</div>
            <div *ngIf="caption" class="caption truncate">{{ caption }}</div>
         </div>
         <a *ngIf="link && actionLabel" class="ow-card-action" [routerLink]="link">{{ actionLabel }} &rarr;</a>
         <ng-content></ng-content>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class LinkedStripComponent
{
   @Input() icon = "lucide:link";
   @Input() title: string;
   @Input() caption?: string;
   @Input() actionLabel?: string;
   @Input() link?: string | any[];
}

/* ---------- Progress ---------- */
@Component({
   selector: "ow-progress",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div *ngIf="label" class="flex items-center justify-between gap-2" style="margin-bottom: 6px">
         <span class="caption" style="color: var(--text-secondary)">{{ label }}</span>
         <span *ngIf="showPercent" class="caption tabular" style="color: var(--foreground); font-weight: 600">{{ percent }}%</span>
      </div>
      <div
         class="ow-progress"
         [class.ow-progress--sm]="size === 'sm'"
         role="progressbar"
         [attr.aria-valuenow]="percent"
         aria-valuemin="0"
         aria-valuemax="100"
         [attr.aria-label]="label || 'Progress'"
      >
         <span [style.width.%]="percent" [style.background]="color || null"></span>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class ProgressComponent
{
   @Input() value = 0;
   @Input() max = 100;
   @Input() label?: string;
   @Input() showPercent = false;
   @Input() size: "sm" | "md" = "md";
   @Input() color?: string;

   get percent(): number
   {
      if (!this.max) return 0;
      return Math.max(0, Math.min(100, Math.round((Number(this.value) / Number(this.max)) * 100)));
   }
}

/* ---------- Avatars ---------- */
@Component({
   selector: "ow-avatar",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `<span class="ow-avatar" [ngClass]="cls" [attr.title]="label" [attr.aria-label]="label" role="img">{{ text }}</span>`,
   styles: [":host { display: inline-flex; }"],
})
export class AvatarComponent
{
   @Input() name: any;
   @Input() size: "sm" | "md" | "lg" = "md";
   @Input() tone: "default" | "brand" | "pool" = "default";

   get label(): string
   {
      return personName(this.name);
   }

   get text(): string
   {
      return initials(this.label);
   }

   get cls(): string[]
   {
      const out = [];
      if (this.size !== "md") out.push("ow-avatar--" + this.size);
      if (this.tone !== "default") out.push("ow-avatar--" + this.tone);
      return out;
   }
}

@Component({
   selector: "ow-avatar-stack",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <span class="ow-avatar-stack">
         <span *ngFor="let p of shown" class="ow-avatar ow-avatar--sm" [attr.title]="nameOf(p)">{{ initialsOf(p) }}</span>
         <span *ngIf="extra > 0" class="ow-avatar ow-avatar--sm" [attr.title]="extra + ' more'">+{{ extra }}</span>
      </span>
   `,
   styles: [":host { display: inline-flex; }"],
})
export class AvatarStackComponent
{
   @Input() people: any[] = [];
   @Input() max = 4;

   get shown(): any[]
   {
      return (this.people || []).slice(0, this.max);
   }

   get extra(): number
   {
      return Math.max(0, (this.people || []).length - this.max);
   }

   nameOf(p: any): string
   {
      return personName(p);
   }

   initialsOf(p: any): string
   {
      return initials(personName(p));
   }
}

/* ---------- Skeleton ---------- */
@Component({
   selector: "ow-skeleton",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div *ngIf="variant === 'rows'" class="flex flex-col" style="gap: 8px" aria-busy="true" aria-label="Loading">
         <span *ngFor="let _ of items" class="ow-skeleton ow-skeleton--row"></span>
      </div>
      <div *ngIf="variant === 'tiles'" class="ow-stat-grid" aria-busy="true" aria-label="Loading">
         <span *ngFor="let _ of items" class="ow-skeleton ow-skeleton--tile"></span>
      </div>
      <div *ngIf="variant === 'lines'" class="flex flex-col" style="gap: 10px" aria-busy="true" aria-label="Loading">
         <span *ngFor="let _ of items; let i = index" class="ow-skeleton ow-skeleton--line" [style.width.%]="i % 3 === 2 ? 60 : i % 2 ? 80 : 100"></span>
      </div>
      <div *ngIf="variant === 'card'" class="ow-skeleton" [style.height.px]="height" aria-busy="true" aria-label="Loading" style="border-radius: 16px"></div>
   `,
   styles: [":host { display: block; }"],
})
export class SkeletonComponent
{
   @Input() variant: "rows" | "tiles" | "lines" | "card" = "rows";
   @Input() count = 5;
   @Input() height = 160;

   get items(): number[]
   {
      return Array.from({ length: this.count }, (_, i) => i);
   }
}

/** Page-shaped placeholder shown the moment a route starts opening. */
@Component({
   selector: "ow-overview-skeleton",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="overview-skel" aria-busy="true" aria-live="polite" aria-label="Loading page">
         <div *ngIf="showHeader" class="ow-page-header">
            <div class="min-w-0">
               <h2 class="entity-title">{{ heading }}</h2>
               <p class="caption">Loading…</p>
            </div>
         </div>
         <ng-container [ngSwitch]="variant">
            <div *ngSwitchCase="'home'" class="home-skel">
               <div class="module-skel">
                  <ow-skeleton *ngFor="let _ of homeCards" variant="card" [height]="176"></ow-skeleton>
               </div>
               <ow-skeleton variant="card" [height]="280"></ow-skeleton>
            </div>
            <ng-container *ngSwitchCase="'dashboard'">
               <div class="dash-skel-hero">
                  <ow-skeleton *ngFor="let _ of dashHero" variant="card" [height]="148"></ow-skeleton>
               </div>
               <ow-skeleton variant="tiles" [count]="4"></ow-skeleton>
               <ow-skeleton variant="card" [height]="132"></ow-skeleton>
               <div class="dash-skel-grid">
                  <ow-skeleton class="span-all" variant="card" [height]="260"></ow-skeleton>
                  <ow-skeleton variant="card" [height]="220"></ow-skeleton>
                  <ow-skeleton variant="card" [height]="220"></ow-skeleton>
                  <ow-skeleton variant="card" [height]="220"></ow-skeleton>
                  <ow-skeleton variant="card" [height]="220"></ow-skeleton>
               </div>
            </ng-container>
            <div *ngSwitchDefault class="ow-card skel-list">
               <ow-skeleton variant="rows" [count]="8"></ow-skeleton>
            </div>
         </ng-container>
      </div>
   `,
   styles: [`
      :host { display: block; }
      .overview-skel { display: flex; flex-direction: column; gap: 16px; }
      .home-skel {
         display: grid;
         grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
         gap: 16px;
         align-items: start;
      }
      .module-skel {
         display: grid;
         grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
         gap: 16px;
      }
      .dash-skel-hero {
         display: grid;
         gap: 16px;
         grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      .dash-skel-grid {
         display: grid;
         gap: 16px;
         grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .span-all { grid-column: 1 / -1; }
      .skel-list { padding: 16px; }
      @media (max-width: 900px) {
         .home-skel, .dash-skel-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 720px) {
         .dash-skel-hero { grid-template-columns: 1fr; }
      }
   `],
})
export class OverviewSkeletonComponent
{
   @Input() variant: "dashboard" | "home" | "list" = "list";
   /** Destination name, shown while that page is still opening. */
   @Input() title = "";
   /** Shell overlay has no page header yet; the open page already renders its own. */
   @Input() showHeader = false;
   readonly homeCards = [0, 1, 2, 3, 4, 5];
   readonly dashHero = [0, 1, 2];

   get heading(): string
   {
      if (this.title) return this.title;
      if (this.variant === "home") return "Home";
      if (this.variant === "dashboard") return "Dashboard";
      return "Loading";
   }
}

/* ---------- Empty state ---------- */
@Component({
   selector: "ow-empty-state",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-empty">
         <mat-icon [svgIcon]="icon" aria-hidden="true"></mat-icon>
         <div class="ow-empty-title">{{ title }}</div>
         <div *ngIf="caption" class="ow-empty-caption">{{ caption }}</div>
         <div *ngIf="actionLabel" class="ow-empty-action">
            <a *ngIf="actionLink; else btn" class="ow-btn ow-btn--primary" [routerLink]="actionLink" [queryParams]="actionQueryParams">{{ actionLabel }}</a>
            <ng-template #btn>
               <button type="button" class="ow-btn ow-btn--primary" (click)="action.emit()">{{ actionLabel }}</button>
            </ng-template>
         </div>
         <ng-content></ng-content>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class EmptyStateComponent
{
   @Input() icon = "lucide:inbox";
   @Input() title = "Nothing here yet";
   @Input() caption?: string;
   @Input() actionLabel?: string;
   @Input() actionLink?: string | any[];
   @Input() actionQueryParams?: Record<string, any>;
   @Output() action = new EventEmitter<void>();
}

/* ---------- Error state ---------- */
@Component({
   selector: "ow-error-state",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-empty ow-error" role="alert">
         <mat-icon svgIcon="lucide:circle-alert" aria-hidden="true"></mat-icon>
         <div class="ow-empty-title">{{ title }}</div>
         <div class="ow-empty-caption">{{ caption }}</div>
         <div class="ow-empty-action">
            <button type="button" class="ow-btn ow-btn--secondary" (click)="retry.emit()">
               <mat-icon svgIcon="lucide:rotate-cw"></mat-icon>
               Try again
            </button>
         </div>
      </div>
   `,
   styles: [":host { display: block; }"],
})
export class ErrorStateComponent
{
   @Input() title = "Couldn't load this list";
   @Input() caption = "Check your connection, then try again. If it keeps failing, contact IT.";
   @Output() retry = new EventEmitter<void>();
}

/* ---------- Spec tile ---------- */
@Component({
   selector: "ow-spec-tile",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-spec-tile">
         <div class="uppercase caption font-semibold">{{ label }}</div>
         <div class="ow-spec-value">{{ value || '-' }}</div>
         <div *ngIf="caption" class="ow-spec-caption">{{ caption }}</div>
      </div>
   `,
   styles: [":host { display: block; min-width: 0; }"],
})
export class SpecTileComponent
{
   @Input() label: string;
   @Input() value: string | number;
   @Input() caption?: string;
}
