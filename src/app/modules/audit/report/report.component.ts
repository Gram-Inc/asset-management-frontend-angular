import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Subject } from "rxjs";
import { finalize, takeUntil } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import { IAudit, IAuditAsset } from "src/app/core/audit/audit.types";
import { IAsset } from "src/app/core/asset/asset.types";
import { IUser } from "src/app/core/user/user.types";

@Component({
  selector: "app-audit-report",
  templateUrl: "./report.component.html",
  styleUrls: ["./report.component.scss"],
})
export class AuditReportComponent implements OnInit, OnDestroy {
  audit: IAudit | null = null;
  scannedAssets: IAuditAsset[] = [];
  missingAssets: IAuditAsset[] = [];
  isLoading = false;
  loadError = false;
  auditError = false;
  private auditId: string | null = null;
  private _destroy$ = new Subject<void>();

  constructor(
    private _route: ActivatedRoute,
    public router: Router,
    private _auditService: AuditService
  ) {}

  ngOnInit(): void {
    this.auditId = this._route.snapshot.paramMap.get("id");
    if (!this.auditId) {
      this.router.navigate(["/audit"]);
      return;
    }

    const routeData = this._route.snapshot.data;
    const resolved = this._unwrapResolver(routeData);
    if (resolved?.length >= 1 && resolved[0]) {
      this.audit = resolved[0];
      this.loadReportData();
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
          this.loadReportData();
        },
        error: () => {
          this.auditError = true;
        },
      });
  }

  loadReportData(): void {
    if (!this.audit?._id) return;
    this.isLoading = true;
    this.loadError = false;
    this._auditService
      .getAuditAssets(this.audit._id)
      .pipe(
        takeUntil(this._destroy$),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe({
        next: (assets) => {
          this.scannedAssets = assets.filter((a) => a.isScanned);
          this.missingAssets = assets.filter((a) => a.isMissing);
        },
        error: () => {
          this.loadError = true;
        },
      });
  }

  getAssetName(asset: IAuditAsset): string {
    if (!asset.assetId) return "—";
    return typeof asset.assetId === "object" && (asset.assetId as IAsset).name
      ? (asset.assetId as IAsset).name
      : (asset.assetId as IAsset)._id || "—";
  }

  getScannedByName(asset: IAuditAsset): string {
    if (!asset.scannedBy) return "—";
    return typeof asset.scannedBy === "object" &&
      (asset.scannedBy as IUser).firstName
      ? `${(asset.scannedBy as IUser).firstName} ${(asset.scannedBy as IUser).lastName}`
      : "—";
  }

  trackByAsset(_index: number, item: IAuditAsset): string {
    return item._id || String(_index);
  }

  private _unwrapResolver(routeData: unknown): any[] | null {
    if (Array.isArray(routeData)) {
      return routeData;
    }
    if (routeData && typeof routeData === "object") {
      const values = Object.values(routeData);
      if (values.length === 1 && Array.isArray(values[0])) {
        return values[0] as any[];
      }
      if (values.length >= 1) {
        return values as any[];
      }
    }
    return null;
  }
}