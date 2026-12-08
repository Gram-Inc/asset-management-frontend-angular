import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Router } from "@angular/router";
import { OwToast, ToastService } from "src/app/core/notification/toast.service";

@Component({
   selector: "ow-toast-host",
   changeDetection: ChangeDetectionStrategy.OnPush,
   template: `
      <div class="ow-toast-host" aria-live="polite" aria-atomic="false">
         <button *ngFor="let t of toasts.toasts$ | async; trackBy: track" type="button" class="ow-toast" (click)="open(t)">
            <span class="ow-toast-icon"><mat-icon [svgIcon]="t.icon || 'lucide:bell'"></mat-icon></span>
            <span class="min-w-0 flex-1">
               <span class="ow-toast-title block">{{ t.title }}</span>
               <span *ngIf="t.body" class="ow-toast-body block">{{ t.body }}</span>
            </span>
            <span class="ow-toast-time">now</span>
         </button>
      </div>
   `,
})
export class ToastHostComponent
{
   constructor(public toasts: ToastService, private _router: Router) { }

   open(t: OwToast): void
   {
      this.toasts.dismiss(t.id);
      if (t.link) this._router.navigateByUrl(t.link);
   }

   track(_: number, t: OwToast): number
   {
      return t.id;
   }
}
