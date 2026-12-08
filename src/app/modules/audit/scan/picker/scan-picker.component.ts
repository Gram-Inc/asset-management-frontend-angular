import { Component, OnDestroy, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { EMPTY, Subject } from "rxjs";
import { catchError, finalize, take, takeUntil } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import { IAudit } from "src/app/core/audit/audit.types";
import { AuthService } from "src/app/core/auth/auth.service";

@Component({
  selector: "app-audit-scan-picker",
  templateUrl: "./scan-picker.component.html",
  styleUrls: ["./scan-picker.component.scss"],
})
export class AuditScanPickerComponent implements OnInit, OnDestroy {
  audits: IAudit[] = [];
  isLoading = false;
  loadError = false;
  accessDenied = false;
  private _destroy$ = new Subject<void>();

  constructor(
    private _auditService: AuditService,
    private _authService: AuthService,
    public router: Router
  ) {}

  ngOnInit(): void {
    this._authService
      .checkRole("level2")
      .pipe(take(1))
      .subscribe((isLevel2) => {
        if (!isLevel2) {
          this.accessDenied = true;
          this.router.navigate(["/audit"]);
          return;
        }
        this.reload();
      });
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  reload(): void {
    this.isLoading = true;
    this.loadError = false;
    this._auditService
      .getAuditsForMobile()
      .pipe(
        takeUntil(this._destroy$),
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe((audits) => {
        this.audits = (audits || []).filter((a) => !a.isClosed);
      });
  }

  openScanner(audit: IAudit): void {
    if (!audit._id) return;
    this.router.navigate(["/audit", audit._id, "scan"]);
  }

  progressPct(audit: IAudit): number {
    if (!audit.totalAssets) return 0;
    return Math.round(((audit.scannedAssets || 0) / audit.totalAssets) * 100);
  }

  trackByAudit(_index: number, audit: IAudit): string {
    return audit._id || String(_index);
  }
}