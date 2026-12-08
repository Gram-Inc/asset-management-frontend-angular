import
{
   AfterViewInit,
   ChangeDetectorRef,
   Component,
   OnDestroy,
   OnInit,
   ViewChild,
   ViewEncapsulation,
} from "@angular/core";
import { MatBottomSheet } from "@angular/material/bottom-sheet";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator } from "@angular/material/paginator";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { EMPTY, merge, Observable, of, Subject } from "rxjs";
import { catchError, debounceTime, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { AssetService } from "src/app/core/asset/asset.service";
import { IAsset, IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { QrService } from "src/app/core/qr/qr.service";
import { personName } from "src/app/modules/shared/ui/status";
import { AssetShortDetailComponent } from "../../shared/asset-short-detail/asset-short-detail.component";
import { AssetBottomSheetComponent } from "../asset-bottom-sheet/asset-bottom-sheet.component";

@Component({
   selector: "asset-list",
   templateUrl: "./asset.component.html",
   styleUrls: ["./asset.component.scss"],
   encapsulation: ViewEncapsulation.None,
})
export class AssetListComponent implements OnInit, AfterViewInit, OnDestroy
{
   @ViewChild(MatPaginator) private _paginator: MatPaginator;

   moduleType = ModuleTypes.Asset;
   private _unsubscribeAll: Subject<void> = new Subject<void>();
   private _reload$ = new Subject<void>();

   assets: IAsset[] = [];
   pagination: IPagination;
   isLoading = false;
   loadError = false;
   searchQuery = "";

   constructor(
      private _assetService: AssetService,
      private _changeDetectorRef: ChangeDetectorRef,
      private _matDialog: MatDialog,
      private _qrService: QrService,
      private _bottomSheet: MatBottomSheet,
      private router: Router,
      public _permissionService: PermissionService,
      private _snackBar: MatSnackBar,
      private _activatedRoute: ActivatedRoute
   ) { }

   ngOnInit(): void
   {
      this._assetService.assets$
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((list) =>
         {
            this.assets = list || [];
            this._changeDetectorRef.markForCheck();
         });

      this._assetService.pagination$
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((paginationResponse: IPagination) =>
         {
            this.pagination = paginationResponse;
            this._changeDetectorRef.markForCheck();
         });

      this._activatedRoute.queryParamMap
         .pipe(
            debounceTime(100),
            tap((params) =>
            {
               this.searchQuery = params.get("q") || "";
               if (this._paginator) this._paginator.pageIndex = 0;
            }),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe(() => this._reload$.next());

      this._reload$
         .pipe(
            switchMap(() => this.fetchAssets()),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe();
   }

   ngAfterViewInit(): void
   {
      if (!this._paginator) return;

      merge(this._paginator.page)
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe(() => this._reload$.next());

      this._reload$.next();
      this._changeDetectorRef.markForCheck();
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   reload(): void
   {
      this._reload$.next();
   }

   private fetchAssets()
   {
      const page = (this._paginator?.pageIndex ?? 0) + 1;
      const limit = this._paginator?.pageSize ?? 10;
      this.isLoading = true;
      this.loadError = false;
      this._changeDetectorRef.markForCheck();

      return this._assetService.getAssets(page, limit, this.searchQuery).pipe(
         catchError(() =>
         {
            this.loadError = true;
            return EMPTY;
         }),
         finalize(() =>
         {
            this.isLoading = false;
            this._changeDetectorRef.markForCheck();
         })
      );
   }

   createAsset(): void
   {
      this.router.navigate(["create"], { relativeTo: this._activatedRoute });
   }

   openDetail(ast: IAsset): void
   {
      this._matDialog.open(AssetShortDetailComponent, {
         data: ast,
         panelClass: "ow-dialog-panel",
         maxWidth: "min(920px, 96vw)",
      });
   }

   trackByFn(index: number, item: IAsset): string
   {
      return item?._id || String(index);
   }

   getBranchShortCode(obj: string | { branchCode?: string } | null | undefined): string
   {
      if (obj && typeof obj === "object") return obj.branchCode || "-";
      return "—";
   }

   assignToUser(ast: IAsset): void
   {
      this._bottomSheet.open(AssetBottomSheetComponent, { data: { ...ast } });
   }

   printQR(ast: IAsset): void
   {
      this._qrService.printQR(ast._id ?? "");
   }

   getAssetTitle(asset: IAsset): string
   {
      if (asset.type === "laptop" || asset.type === "server" || asset.type === "pc")
      {
         return asset[asset.type]?.system?.model || asset.name || asset.assetCode || "—";
      }
      return asset.name || asset.assetCode || "—";
   }

   getAssetSubtitle(asset: IAsset): string
   {
      if (asset.type === "laptop" || asset.type === "server" || asset.type === "pc")
      {
         return asset[asset.type]?.system?.serial || asset.sr_no || asset.assetCode || "—";
      }
      return asset.sr_no || asset.assetCode || "—";
   }

   getCurrentUser(asset: IAsset): string
   {
      return personName(asset.allocationToUserId) || "—";
   }

   getPrevUser(asset: IAsset): string
   {
      const name = personName(asset.perviousUser);
      return name || "—";
   }

   openCurrentUser(asset: IAsset): void
   {
      this.canOpenUserDetails().pipe(takeUntil(this._unsubscribeAll)).subscribe((val) =>
      {
         if (!val) return;
         if (asset.allocationToUserId && typeof asset.allocationToUserId == "object")
            this.router.navigate([`/user/${asset.allocationToUserId._id}`]);
      });
   }

   openPrevUser(asset: IAsset): void
   {
      this.canOpenUserDetails().pipe(takeUntil(this._unsubscribeAll)).subscribe((val) =>
      {
         if (!val) return;
         if (asset.perviousUser && typeof asset.perviousUser == "object")
            this.router.navigate([`/user/${asset.perviousUser._id}`]);
      });
   }

   canChangeStatus(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Asset).pipe(
         switchMap(value =>
         {
            if (value == AccessType.ReadWrite || value == AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
   }

   canEditAsset(): Observable<boolean>
   {
      return this.canChangeStatus();
   }

   canOpenUserDetails(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.User).pipe(
         switchMap(value =>
         {
            if (value == AccessType.NoAcess)
            {
               this._snackBar.open("You dont have enough permission !")._dismissAfter(4000);
               return of(false);
            }
            return of(true);
         })
      );
   }
}