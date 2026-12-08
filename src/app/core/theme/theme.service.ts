import { Injectable, OnDestroy } from "@angular/core";
import { BehaviorSubject } from "rxjs";

export type ThemeMode = "light" | "dark" | "system";

const STORAGE_KEY = "ownure-theme";

@Injectable({ providedIn: "root" })
export class ThemeService implements OnDestroy
{
   private readonly _media = window.matchMedia("(prefers-color-scheme: dark)");
   private readonly _mode$ = new BehaviorSubject<ThemeMode>(this._readMode());
   private readonly _isDark$ = new BehaviorSubject<boolean>(false);
   private readonly _onMediaChange = () =>
   {
      if (this._mode$.value === "system") this._apply();
   };

   readonly mode$ = this._mode$.asObservable();
   readonly isDark$ = this._isDark$.asObservable();

   constructor()
   {
      this._apply();
      this._media.addEventListener?.("change", this._onMediaChange);
   }

   get mode(): ThemeMode
   {
      return this._mode$.value;
   }

   get isDark(): boolean
   {
      return this._isDark$.value;
   }

   setMode(mode: ThemeMode): void
   {
      if (mode === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, mode);
      this._mode$.next(mode);
      this._apply();
   }

   ngOnDestroy(): void
   {
      this._media.removeEventListener?.("change", this._onMediaChange);
   }

   private _readMode(): ThemeMode
   {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored === "light" || stored === "dark" ? stored : "system";
   }

   private _apply(): void
   {
      const mode = this._mode$.value;
      const dark = mode === "dark" || (mode === "system" && this._media.matches);
      const root = document.documentElement;
      root.classList.toggle("dark", dark);
      const canvas = getComputedStyle(root).getPropertyValue("--background").trim();
      if (canvas) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", canvas);
      if (this._isDark$.value !== dark) this._isDark$.next(dark);
   }
}
