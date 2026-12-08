import { Injectable } from "@angular/core";
import { BehaviorSubject } from "rxjs";

export interface OwToast
{
   id: number;
   title: string;
   body?: string;
   icon?: string;
   link?: string;
   createdAt: Date;
}

@Injectable({ providedIn: "root" })
export class ToastService
{
   private _seq = 0;
   private readonly _toasts$ = new BehaviorSubject<OwToast[]>([]);
   readonly toasts$ = this._toasts$.asObservable();

   show(toast: Omit<OwToast, "id" | "createdAt">, durationMs = 7000): number
   {
      const id = ++this._seq;
      const next = [...this._toasts$.value, { ...toast, id, createdAt: new Date() }].slice(-4);
      this._toasts$.next(next);
      if (durationMs > 0) setTimeout(() => this.dismiss(id), durationMs);
      return id;
   }

   dismiss(id: number): void
   {
      this._toasts$.next(this._toasts$.value.filter((t) => t.id !== id));
   }
}
