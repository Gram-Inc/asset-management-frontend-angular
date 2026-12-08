import { Injectable } from "@angular/core";
import { BehaviorSubject } from "rxjs";

const MUTE_KEY = (userId: string) => `ownure-mute:${userId}`;

/**
 * Short, soft two-note chime (~350 ms) generated with Web Audio, so no audio file ships.
 * Browsers block audio until the user interacts with the page, so the context is created
 * on the first pointer or key event.
 */
@Injectable({ providedIn: "root" })
export class NotificationSoundService
{
   private _ctx: AudioContext | null = null;
   private _userId = "";
   private readonly _muted$ = new BehaviorSubject<boolean>(false);
   readonly muted$ = this._muted$.asObservable();

   constructor()
   {
      const arm = () =>
      {
         this._ensureContext();
         window.removeEventListener("pointerdown", arm);
         window.removeEventListener("keydown", arm);
      };
      window.addEventListener("pointerdown", arm, { passive: true });
      window.addEventListener("keydown", arm);
   }

   get muted(): boolean
   {
      return this._muted$.value;
   }

   setUser(userId: string): void
   {
      this._userId = userId || "";
      this._muted$.next(!!this._userId && localStorage.getItem(MUTE_KEY(this._userId)) === "1");
   }

   setMuted(muted: boolean): void
   {
      if (this._userId)
      {
         if (muted) localStorage.setItem(MUTE_KEY(this._userId), "1");
         else localStorage.removeItem(MUTE_KEY(this._userId));
      }
      this._muted$.next(muted);
   }

   play(): void
   {
      if (this.muted || !this._ctx) return;
      const ctx = this._ctx;
      if (ctx.state === "suspended") ctx.resume().catch(() => undefined);

      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);

      [
         { freq: 880, start: 0, length: 0.18 },
         { freq: 1318.5, start: 0.11, length: 0.24 },
      ].forEach(({ freq, start, length }) =>
      {
         const osc = ctx.createOscillator();
         const gain = ctx.createGain();
         osc.type = "sine";
         osc.frequency.value = freq;
         gain.gain.setValueAtTime(0.0001, now + start);
         gain.gain.exponentialRampToValueAtTime(1, now + start + 0.015);
         gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
         osc.connect(gain);
         gain.connect(master);
         osc.start(now + start);
         osc.stop(now + start + length + 0.02);
      });
   }

   private _ensureContext(): void
   {
      if (this._ctx) return;
      const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return;
      try
      {
         this._ctx = new Ctor();
      } catch
      {
         this._ctx = null;
      }
   }
}
