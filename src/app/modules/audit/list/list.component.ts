import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { PageEvent } from "@angular/material/paginator";
import { Router } from "@angular/router";
import { EMPTY, merge, Observable, Subject } from "rxjs";
import { catchError, debounceTime, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import { IAudit, IPagination, AuditStatus } from "src/app/core/audit/audit.types";
import { AuthService } from "src/app/core/auth/auth.service";
import { BranchService } from "src/app/core/branch/branch.service";
import { DepartmentService } from "src/app/core/department/department.service";
import { IBranch } from "src/app/core/branch/branch.types";
import { IDepartment } from "src/app/core/department/department.types";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

@Component({
  selector: "app-audit-list",
  templateUrl: "./list.component.html",
  styleUrls: ["./list.component.scss"],
})
export class AuditListComponent implements OnInit, OnDestroy {
  private _unsubscribeAll: Subject<any> = new Subject<any>();
  private _reload$ = new Subject<void>();
  audits: IAudit[] = [];
  pagination: IPagination;
  pageIndex = 0;
  pageSize = 10;
  isLoading: boolean = false;
  loadError = false;
  completingId: string | null = null;
  isLevel2$: Observable<boolean>;
  searchCtrl: UntypedFormControl = new UntypedFormControl("");
  statusFilter: UntypedFormControl = new UntypedFormControl("");
  branchFilter: UntypedFormControl = new UntypedFormControl("");
  departmentFilter: UntypedFormControl = new UntypedFormControl("");

  branches: IBranch[] = [];
  departments: IDepartment[] = [];
  statusOptions = [
    { value: "", label: "All statuses" },
    { value: AuditStatus.OPEN, label: "Open" },
    { value: AuditStatus.IN_PROGRESS, label: "In progress" },
    { value: AuditStatus.COMPLETED, label: "Completed" },
    { value: AuditStatus.CLOSED, label: "Closed" },
  ];

  constructor(
    private _auditService: AuditService,
    private _authService: AuthService,
    private _changeDetectorRef: ChangeDetectorRef,
    private _router: Router,
    private _branchService: BranchService,
    private _departmentService: DepartmentService,
    private _confirmation: OwnureConfirmationService
  ) {}

  ngOnInit(): void {
    this.isLevel2$ = this._authService.checkRole("level2");

    // Load branches and departments for filters
    this._branchService.getBranchs().subscribe((response) => {
      this.branches = response.data || [];
    });
    this._departmentService.getDepartments().subscribe((response) => {
      this.departments = response.data || [];
    });

    // Search and filters reset to the first page
    merge(
      this.searchCtrl.valueChanges,
      this.statusFilter.valueChanges,
      this.branchFilter.valueChanges,
      this.departmentFilter.valueChanges
    )
      .pipe(debounceTime(300), takeUntil(this._unsubscribeAll))
      .subscribe(() => {
        this.pageIndex = 0;
        this._reload$.next();
      });

    this._reload$
      .pipe(
        switchMap(() => this.loadAudits()),
        takeUntil(this._unsubscribeAll)
      )
      .subscribe();

    this._reload$.next();
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next(null);
    this._unsubscribeAll.complete();
  }

  loadAudits(): Observable<any> {
    this.isLoading = true;
    this.loadError = false;
    return this._auditService
      .getAuditsPaginated(
        this.pageIndex + 1,
        this.pageSize,
        this.searchCtrl.value || "",
        this.statusFilter.value || undefined,
        this.branchFilter.value || undefined,
        this.departmentFilter.value || undefined
      )
      .pipe(
        tap((response: any) => {
          this.audits = response.data || [];
          this.pagination = {
            limit: response.limit,
            page: response.page - 1,
            totalPage: response.totalPage,
            totalData: response.totaldata || response.totalData || 0,
          };
        }),
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
          this._changeDetectorRef.markForCheck();
        })
      );
  }

  reload(): void {
    this._reload$.next();
  }

  onPage(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this._reload$.next();
  }

  get hasFilters(): boolean {
    return !!(
      this.searchCtrl.value ||
      this.statusFilter.value ||
      this.branchFilter.value ||
      this.departmentFilter.value
    );
  }

  clearFilters(): void {
    this.searchCtrl.setValue("", { emitEvent: false });
    this.statusFilter.setValue("", { emitEvent: false });
    this.branchFilter.setValue("", { emitEvent: false });
    this.departmentFilter.setValue("", { emitEvent: false });
    this.pageIndex = 0;
    this._reload$.next();
  }

  getProgressPercentage(audit: IAudit): number {
    if (!audit.totalAssets || audit.totalAssets === 0) return 0;
    return Math.round((audit.scannedAssets / audit.totalAssets) * 100);
  }

  viewAudit(audit: IAudit): void {
    this._router.navigate([`/audit/${audit._id}`]);
  }

  createAudit(): void {
    this._router.navigate(["/audit/create"]);
  }

  completeAudit(audit: IAudit, event: Event): void {
    event.stopPropagation();
    if (audit.isClosed || this.completingId) return;

    // Show confirmation if there are unscanned assets
    const unscanned = (audit.totalAssets || 0) - (audit.scannedAssets || 0);
    if (unscanned > 0) {
      this._confirmation
        .open({
          title: "Complete audit?",
          message: `${unscanned} asset${unscanned === 1 ? " is" : "s are"} not scanned and will be marked as missing.`,
          icon: { name: "lucide:clipboard-check", color: "warning" },
          actions: { confirm: { label: "Complete audit", color: "primary" } },
        })
        .afterClosed()
        .subscribe((result) => {
          if (result === "confirmed") this._complete(audit);
        });
      return;
    }
    this._complete(audit);
  }

  private _complete(audit: IAudit): void {
    this.completingId = audit._id!;
    this._auditService
      .completeAudit(audit._id!, { forceComplete: true })
      .pipe(
        finalize(() => {
          this.completingId = null;
          this._changeDetectorRef.markForCheck();
        })
      )
      .subscribe(() => {
        this._reload$.next();
      });
  }

  getDepartmentNames(audit: IAudit): string {
    if (!audit.departmentIds || audit.departmentIds.length === 0) return "-";
    const depts = audit.departmentIds.map((dept: any) =>
      typeof dept === "object" ? dept.name : dept
    );
    return depts.join(", ");
  }

  getBranchName(audit: IAudit): string {
    if (!audit.branchId) return "-";
    return typeof audit.branchId === "object"
      ? audit.branchId.name || "-"
      : "-";
  }

  trackByFn(index: number, item: any): any {
    return item._id || index;
  }
}
