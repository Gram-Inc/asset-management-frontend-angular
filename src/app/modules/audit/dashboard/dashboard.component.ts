import { Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { EMPTY, Subject } from "rxjs";
import { catchError, finalize, takeUntil } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import {
  IAuditStatistics,
  IDepartmentAuditHistory,
} from "src/app/core/audit/audit.types";

@Component({
  selector: "app-audit-dashboard",
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class AuditDashboardComponent implements OnInit, OnDestroy {
  statistics: IAuditStatistics | null = null;
  departmentHistory: IDepartmentAuditHistory[] = [];
  isLoading = false;
  loadError = false;
  private _destroy$ = new Subject<void>();

  constructor(
    private _auditService: AuditService,
    private _route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const routeData = this._route.snapshot.data;
    const resolved = this._unwrapResolver(routeData);
    if (resolved?.length >= 2) {
      this.statistics = resolved[0];
      this.departmentHistory = resolved[1] || [];
      return;
    }
    this.reload();
  }

  ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  reload(): void {
    this.isLoading = true;
    this.loadError = false;
    let statsDone = false;
    let historyDone = false;

    const finish = () => {
      if (statsDone && historyDone) {
        this.isLoading = false;
      }
    };

    this._auditService
      .getAuditStatistics()
      .pipe(
        takeUntil(this._destroy$),
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          statsDone = true;
          finish();
        })
      )
      .subscribe((stats) => {
        this.statistics = stats;
      });

    this._auditService
      .getDepartmentAuditHistory()
      .pipe(
        takeUntil(this._destroy$),
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          historyDone = true;
          finish();
        })
      )
      .subscribe((history) => {
        this.departmentHistory = history || [];
      });
  }

  trackByDept(_index: number, dept: IDepartmentAuditHistory): string {
    return dept.departmentId;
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
      if (values.length >= 2) {
        return values as any[];
      }
    }
    return null;
  }
}