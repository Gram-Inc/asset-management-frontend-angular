import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewEncapsulation } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatSnackBar } from "@angular/material/snack-bar";
import { combineLatest, Observable, of, Subject } from "rxjs";
import { map, switchMap, takeUntil } from "rxjs/operators";
import { AssetService } from "src/app/core/asset/asset.service";
import { IAsset, IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { ReportService } from "src/app/core/report/report.service";
import { UserService } from "src/app/core/user/user.service";

@Component({
   selector: "app-asset",
   templateUrl: "./asset.component.html",
   styleUrls: ["./asset.component.scss"],
   encapsulation: ViewEncapsulation.None,
})
export class AssetComponent implements OnInit, OnDestroy
{
   private _unsubscribeAll: Subject<void> = new Subject<void>();
   assets$: Observable<IAsset[]>;
   pagination: IPagination;
   searchQuery = "";

   constructor(
      private _assetService: AssetService,
      private _permissionService: PermissionService,
      private _userService: UserService,
      private _reportService: ReportService,
      private _snackBar: MatSnackBar,
      private _activatedRoute: ActivatedRoute,
      private _changeDetectorRef: ChangeDetectorRef
   ) { }

   ngOnInit(): void
   {
      this.assets$ = this._assetService.assets$;

      this._assetService.pagination$
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((paginationResponse: IPagination) =>
         {
            this.pagination = paginationResponse;
            this._changeDetectorRef.markForCheck();
         });

      this._activatedRoute.queryParamMap
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((params) =>
         {
            this.searchQuery = params.get("q") || "";
            this._changeDetectorRef.markForCheck();
         });
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   get hasSearchQuery(): boolean
   {
      return !!this.searchQuery?.trim();
   }

   canExport(): Observable<boolean>
   {
      return combineLatest([
         this._permissionService.checkCurrentUserPermission(ModuleTypes.Asset),
         this._userService.user$,
      ]).pipe(
         map(([value, user]) => this.canDownload(value, user?.role))
      );
   }

   exportCsv(): void
   {
      this._reportService.download("assets", {
         searchText: this.searchQuery || "",
      }).subscribe({
         error: () => this._snackBar.open("Could not export assets", "Close", { duration: 3000 }),
      });
   }

   private canDownload(value: AccessType, role?: string): boolean
   {
      const canView = value == AccessType.Read || value == AccessType.ReadWrite || value == AccessType.FullAccess;
      return canView && (role == "level1" || role == "level2");
   }

   canCreateAsset(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Asset).pipe(
         switchMap(value =>
         {
            if (value == AccessType.ReadWrite || value == AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
   }
}