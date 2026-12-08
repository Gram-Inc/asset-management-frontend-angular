import { ChangeDetectorRef, Component, HostListener, Input, OnDestroy, OnInit, ViewEncapsulation } from "@angular/core";
import { Router } from "@angular/router";
import { BooleanInput } from "@angular/cdk/coercion";
import { Observable, Subject } from "rxjs";
import { takeUntil } from "rxjs/operators";
import { IUser } from "src/app/core/user/user.types";
import { UserService } from "src/app/core/user/user.service";
import { ThemeMode, ThemeService } from "src/app/core/theme/theme.service";
import { NotificationSoundService } from "src/app/core/notification/notification-sound.service";

@Component({
   selector: "user",
   templateUrl: "./user.component.html",
   encapsulation: ViewEncapsulation.None,
   exportAs: "user",
})
export class UserComponent implements OnInit, OnDestroy
{
   /* eslint-disable @typescript-eslint/naming-convention */
   static ngAcceptInputType_showAvatar: BooleanInput;
   /* eslint-enable @typescript-eslint/naming-convention */

   @Input() showAvatar: boolean = true;
   user: IUser;
   isFullscreen = false;
   readonly themeMode$: Observable<ThemeMode>;
   readonly muted$: Observable<boolean>;
   readonly themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
      { value: "light", label: "Light", icon: "lucide:sun" },
      { value: "dark", label: "Dark", icon: "lucide:moon" },
      { value: "system", label: "System", icon: "lucide:monitor" },
   ];

   private _unsubscribeAll: Subject<any> = new Subject<any>();

   constructor(
      private _changeDetectorRef: ChangeDetectorRef,
      private _router: Router,
      private _userService: UserService,
      private _theme: ThemeService,
      private _sound: NotificationSoundService
   )
   {
      this.themeMode$ = _theme.mode$;
      this.muted$ = _sound.muted$;
   }

   ngOnInit(): void
   {
      this._userService.user$.pipe(takeUntil(this._unsubscribeAll)).subscribe((user: IUser) =>
      {
         if (user != null) this.user = user;
      });
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   get fullName(): string
   {
      return [this.user?.firstName, this.user?.lastName].filter(Boolean).join(" ") || this.user?.email || "";
   }

   get roleLabel(): string
   {
      switch (this.user?.role)
      {
         case "level1": return "Admin";
         case "level2": return "IT";
         default: return "Member";
      }
   }

   setTheme(mode: ThemeMode): void
   {
      this._theme.setMode(mode);
   }

   toggleMute(): void
   {
      this._sound.setMuted(!this._sound.muted);
   }

   @HostListener("document:fullscreenchange")
   onFullscreenChange(): void
   {
      this.isFullscreen = !!document.fullscreenElement;
      this._changeDetectorRef.markForCheck();
   }

   toggleFullscreen(): void
   {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
      else document.documentElement.requestFullscreen?.().catch(() => undefined);
   }

   signOut(): void
   {
      this._router.navigate(["/sign-out"]);
   }
}
