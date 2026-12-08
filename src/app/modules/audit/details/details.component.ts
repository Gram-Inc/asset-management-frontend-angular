import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { Observable, Subject } from "rxjs";
import { finalize, take, takeUntil } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import { AssetService } from "src/app/core/asset/asset.service";
import { AuthService } from "src/app/core/auth/auth.service";
import { IAudit, IAuditAsset } from "src/app/core/audit/audit.types";
import { IAsset } from "src/app/core/asset/asset.types";
import { AssetShortDetailComponent } from "../../shared/asset-short-detail/asset-short-detail.component";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

@Component({
  selector: "app-audit-details",
  templateUrl: "./details.component.html",
  styleUrls: ["./details.component.scss"],
})
export class AuditDetailsComponent implements OnInit, OnDestroy {
  audit: IAudit | null = null;
  assets: IAuditAsset[] = [];
  missingAssets: any[] = [];
  missingAssetsLoaded = false;
  assetsLoading = true;
  assetsError = false;
  auditError = false;
  completing = false;
  isLevel2$: Observable<boolean>;
  private auditId: string | null = null;
  private _destroy$ = new Subject<void>();

  constructor(
    private _route: ActivatedRoute,
    public router: Router,
    private _auditService: AuditService,
    private _assetService: AssetService,
    private _authService: AuthService,
    private _matDialog: MatDialog,
    private _confirmation: OwnureConfirmationService
  ) {}

  ngOnInit(): void {
    this.isLevel2$ = this._authService.checkRole("level2");
    this.auditId = this._route.snapshot.paramMap.get("id");
    if (!this.auditId) {
      this.router.navigate(["/audit"]);
      return;
    }
    this.reloadAudit();
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  reloadAudit(): void {
    if (!this.auditId) return;
    this.auditError = false;
    this._auditService
      .getAuditById(this.auditId)
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (audit) => {
          this.audit = audit;
          this.loadAssets();
          this.loadMissingAssets();
        },
        error: () => {
          this.auditError = true;
        },
      });
  }

  loadAssets(): void {
    if (!this.audit?._id) return;
    this.assetsLoading = true;
    this.assetsError = false;
    this._auditService
      .getAuditAssets(this.audit._id)
      .pipe(
        takeUntil(this._destroy$),
        finalize(() => {
          this.assetsLoading = false;
        })
      )
      .subscribe({
        next: (assets) => {
          this.assets = assets;
        },
        error: () => {
          this.assetsError = true;
        },
      });
  }

  loadMissingAssets(): void {
    if (!this.audit?._id) return;
    const auditId = this.audit._id;
    this.missingAssetsLoaded = false;
    this._auditService
      .getMissingAssets()
      .pipe(takeUntil(this._destroy$))
      .subscribe({
        next: (rows) => {
          this.missingAssets = (rows || []).filter((row) => row?.auditId === auditId);
          this.missingAssetsLoaded = true;
        },
        error: () => {
          this.missingAssets = [];
          this.missingAssetsLoaded = true;
        },
      });
  }

  getProgressPercentage(): number {
    if (!this.audit || !this.audit.totalAssets) return 0;
    return Math.round(
      ((this.audit.scannedAssets || 0) / this.audit.totalAssets) * 100
    );
  }

  completeAudit(): void {
    if (!this.audit?._id || this.audit.isClosed || this.completing) return;

    const unscanned =
      (this.audit.totalAssets || 0) - (this.audit.scannedAssets || 0);
    if (unscanned > 0) {
      this._confirmation
        .open({
          title: "Complete audit?",
          message: `${unscanned} asset${unscanned === 1 ? " is" : "s are"} not scanned and will be marked as missing.`,
          icon: { name: "lucide:clipboard-check", color: "warning" },
          actions: { confirm: { label: "Complete audit", color: "primary" } },
        })
        .afterClosed()
        .pipe(take(1))
        .subscribe((result) => {
          if (result === "confirmed") this._complete();
        });
      return;
    }
    this._complete();
  }

  private _complete(): void {
    if (!this.audit?._id) return;
    this.completing = true;
    this._auditService
      .completeAudit(this.audit._id, { forceComplete: true })
      .pipe(
        finalize(() => {
          this.completing = false;
        })
      )
      .subscribe({
        next: () => {
          this.router.navigate(["/audit"]);
        },
      });
  }

  viewReport(): void {
    if (this.audit?._id) {
      this.router.navigate([`/audit/${this.audit._id}/report`]);
    }
  }

  getBranchName(audit: IAudit): string {
    if (!audit.branchId) return "—";
    return typeof audit.branchId === "object" && audit.branchId?.name
      ? audit.branchId.name
      : "—";
  }

  getDepartmentsLabel(audit: IAudit): string {
    const names = this.getDepartmentNames(audit);
    return names.length ? names.join(", ") : "—";
  }

  getDepartmentNames(audit: IAudit): string[] {
    if (!audit.departmentIds) return [];
    const depts = Array.isArray(audit.departmentIds) ? audit.departmentIds : [];
    return depts.map((dept: any) =>
      typeof dept === "object" && dept?.name ? dept.name : String(dept)
    );
  }

  getAssetName(asset: IAuditAsset): string {
    if (!asset.assetId) return "—";
    if (typeof asset.assetId === "object") {
      return asset.assetId.name || asset.assetId._id || "—";
    }
    return asset.assetId || "—";
  }

  getMissingAssetName(row: { assetId?: string | Partial<IAsset> }): string {
    if (!row?.assetId) return "—";
    if (typeof row.assetId === "object") {
      return row.assetId.name || row.assetId._id || "—";
    }
    return row.assetId;
  }

  getScannedByName(asset: IAuditAsset): string {
    if (!asset.scannedBy) return "—";
    if (typeof asset.scannedBy === "object") {
      return `${asset.scannedBy.firstName || ""} ${asset.scannedBy.lastName || ""}`.trim() || "—";
    }
    return "—";
  }

  openAssetDetail(asset: IAuditAsset, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }

    if (asset.assetId && typeof asset.assetId === "object") {
      this._matDialog.open(AssetShortDetailComponent, {
        data: asset.assetId as IAsset,
        panelClass: "ow-dialog-panel",
        maxWidth: "min(920px, 96vw)",
      });
      return;
    }

    if (asset.assetId && typeof asset.assetId === "string") {
      this._assetService.getAssetById(asset.assetId).subscribe({
        next: (fullAsset) => {
          this._matDialog.open(AssetShortDetailComponent, {
            data: fullAsset,
            panelClass: "ow-dialog-panel",
            maxWidth: "min(920px, 96vw)",
          });
        },
      });
    }
  }

  trackByAsset(_index: number, item: IAuditAsset): string {
    return item._id || String(_index);
  }

  trackByMissing(_index: number, item: { _id?: string }): string {
    return item._id || String(_index);
  }
}