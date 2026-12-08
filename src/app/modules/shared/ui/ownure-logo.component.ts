/**
 * Ownure logo: the "four phases" mark. Angular port of design/components/OwnureLogo.tsx.
 *
 *   top-left  = new moon (ring)       -> In pool
 *   top-right = full moon (accent)    -> Assigned (the only coloured part)
 *   bot-left  = half moon             -> In repair
 *   bot-right = crescent              -> Retired
 *
 * Geometry is fixed on a 120x120 grid. Do not redraw, rotate, re-order or recolour individual phases.
 */
import { ChangeDetectionStrategy, Component, Input } from "@angular/core";

export type OwnureTone = "light" | "dark" | "mono";

const INK: Record<OwnureTone, string> = { light: "#0B1324", dark: "#E8ECF7", mono: "currentColor" };
const ACCENT: Record<OwnureTone, string> = { light: "#4F5BD5", dark: "#959DE6", mono: "currentColor" };

/** Thicker rings at small sizes so the mark doesn't turn into dots. */
export function strokeFor(px: number): number
{
   if (px <= 20) return 9;
   if (px <= 32) return 8;
   if (px <= 56) return 6;
   return 5;
}

@Component({
   selector: "ow-mark",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <svg
         [attr.width]="size"
         [attr.height]="size"
         viewBox="0 0 120 120"
         [attr.role]="decorative ? null : 'img'"
         [attr.aria-label]="decorative ? null : title"
         [attr.aria-hidden]="decorative ? 'true' : null"
         focusable="false"
      >
         <circle cx="32" cy="32" r="20" fill="none" [attr.stroke]="ink" [attr.stroke-width]="stroke" />
         <circle cx="88" cy="32" r="22" [attr.fill]="accent" />
         <circle cx="32" cy="88" r="20" fill="none" [attr.stroke]="ink" [attr.stroke-width]="stroke" />
         <path d="M32 66 A22 22 0 0 1 32 110 Z" [attr.fill]="ink" />
         <circle cx="88" cy="88" r="20" fill="none" [attr.stroke]="ink" [attr.stroke-width]="stroke" />
         <path d="M88 66 A22 22 0 0 1 88 110 A11 22 0 0 0 88 66 Z" [attr.fill]="ink" />
      </svg>
   `,
   styles: [":host { display: inline-flex; line-height: 0; }"],
})
export class OwnureMarkComponent
{
   @Input() size = 32;
   /** "light" = for light backgrounds, "dark" = for dark backgrounds, "mono" = inherits currentColor */
   @Input() tone: OwnureTone = "light";
   @Input() title = "Ownure";
   @Input() decorative = false;

   get ink(): string
   {
      return INK[this.tone];
   }

   get accent(): string
   {
      return ACCENT[this.tone];
   }

   get stroke(): number
   {
      return strokeFor(this.size);
   }
}

/** Rounded-square app icon: favicon, PWA icon, avatar for the product. */
@Component({
   selector: "ow-app-icon",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 120 120" role="img" [attr.aria-label]="title" focusable="false">
         <rect width="120" height="120" rx="28" fill="#0B1324" />
         <g transform="translate(18 18) scale(0.7)">
            <circle cx="32" cy="32" r="20" fill="none" stroke="#FFFFFF" [attr.stroke-width]="stroke" />
            <circle cx="88" cy="32" r="22" fill="#959DE6" />
            <circle cx="32" cy="88" r="20" fill="none" stroke="#FFFFFF" [attr.stroke-width]="stroke" />
            <path d="M32 66 A22 22 0 0 1 32 110 Z" fill="#FFFFFF" />
            <circle cx="88" cy="88" r="20" fill="none" stroke="#FFFFFF" [attr.stroke-width]="stroke" />
            <path d="M88 66 A22 22 0 0 1 88 110 A11 22 0 0 0 88 66 Z" fill="#FFFFFF" />
         </g>
      </svg>
   `,
   styles: [":host { display: inline-flex; line-height: 0; }"],
})
export class OwnureAppIconComponent
{
   @Input() size = 40;
   @Input() title = "Ownure";

   get stroke(): number
   {
      return Math.max(7, strokeFor(this.size * 0.7) + 1);
   }
}

/** Mark + wordmark. Wordmark is live text in Space Grotesk 600. */
@Component({
   selector: "ow-logo",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <span class="ow-logo" [style.gap.px]="gap" role="img" aria-label="Ownure">
         <ow-mark [size]="size" [tone]="tone" [decorative]="true"></ow-mark>
         <span class="ow-logo-word" [style.fontSize.px]="wordSize" [style.color]="ink" aria-hidden="true">Ownure</span>
      </span>
   `,
   styles: [
      `
         :host {
            display: inline-flex;
         }
         .ow-logo {
            display: inline-flex;
            align-items: center;
         }
         .ow-logo-word {
            font-family: "Space Grotesk", Inter, system-ui, sans-serif;
            font-weight: 600;
            letter-spacing: -0.03em;
            line-height: 1;
         }
      `,
   ],
})
export class OwnureLogoComponent
{
   /** Mark height in px; the word scales with it. 22 = sidebar, 40 = sign-in. */
   @Input() size = 28;
   @Input() tone: "light" | "dark" = "light";

   get gap(): number
   {
      return Math.round(this.size * 0.36);
   }

   get wordSize(): number
   {
      return Math.round(this.size * 0.78);
   }

   get ink(): string
   {
      return INK[this.tone];
   }
}
