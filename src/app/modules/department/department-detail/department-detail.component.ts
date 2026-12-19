import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { combineLatest, forkJoin, of, Subject } from "rxjs";
import { catchError, take, takeUntil } from "rxjs/operators";
import { AssetService } from "src/app/core/asset/asset.service";
import { IAsset } from "src/app/core/asset/asset.types";
import { AuditService } from "src/app/core/audit/audit.service";
import { IAudit } from "src/app/core/audit/audit.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { DepartmentService } from "src/app/core/department/department.service";
import { IDepartment, IDepartmentOverview, IDepartmentSnapshot } from "src/app/core/department/department.types";
import { TicketService } from "src/app/core/ticket/ticket.service";
import { ITicket } from "src/app/core/ticket/ticket.types";
import { UamService } from "src/app/core/uam/uam.service";
import { IUAM } from "src/app/core/uam/uam.types";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";

@Component({
  selector: "app-department-detail",
  templateUrl: "./department-detail.component.html",
  styleUrls: ["./department-detail.component.scss"],
})
export class DepartmentDetailComponent implements OnInit, OnDestroy {
  department: IDepartment;
  snapshot: IDepartmentSnapshot;
  users: IUser[] = [];
  assets: IAsset[] = [];
  tickets: ITicket[] = [];
  audits: IAudit[] = [];
  uams: IUAM[] = [];
  isLoading = true;
  loadError = false;
  canEdit = false;
  canViewUsers = false;
  canViewAssets = false;
  canViewTickets = false;
  canViewAudits = false;
  canViewUam = false;
  readonly openTicketQuery = "Open,Assigned,In Progress,Hold,Vendor Dependency";

  private _unsubscribeAll = new Subject<void>();

  constructor(
    private _route: ActivatedRoute,
    private _router: Router,
    private _departmentService: DepartmentService,
    private _userService: UserService,
    private _assetService: AssetService,
    private _ticketService: TicketService,
    private _auditService: AuditService,
    private _uamService: UamService,
    private _permissionService: PermissionService,
    private _changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    combineLatest([
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Department),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.User),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Asset),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Ticket),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Audit),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM),
    ])
      .pipe(take(1), takeUntil(this._unsubscribeAll))
      .subscribe(([department, user, asset, ticket, audit, uam]) => {
        this.canEdit = department === AccessType.ReadWrite || department === AccessType.FullAccess;
        this.canViewUsers = user !== AccessType.NoAcess;
        this.canViewAssets = asset !== AccessType.NoAcess;
        this.canViewTickets = ticket !== AccessType.NoAcess;
        this.canViewAudits = audit !== AccessType.NoAcess;
        this.canViewUam = uam !== AccessType.NoAcess;
        this.reload();
      });
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  reload(): void {
    const id = this._route.snapshot.paramMap.get("id") || this._route.parent?.snapshot.paramMap.get("id");
    this.isLoading = true;
    this.loadError = false;
    this._departmentService
      .getDepartmentOverview(id)
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe({
        next: (overview: IDepartmentOverview) => {
          this.department = overview.department;
          this.snapshot = overview.snapshot;
          this.loadRelated();
        },
        error: () => {
          this.isLoading = false;
          this.loadError = true;
          this._changeDetectorRef.markForCheck();
        },
      });
  }

  goBack(): void {
    this._router.navigate(["/department"]);
  }

  peopleCaption(): string {
    const joined = this.snapshot?.people?.joinedThisWeek || 0;
    return joined ? `${joined} joined this week` : "Assigned to this department";
  }

  userName(user: IUser): string {
    return `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || user?.email || "—";
  }

  assetLabel(asset: IAsset): string {
    return asset?.name || asset?.assetCode || "Asset";
  }

  ticketLabel(ticket: ITicket): string {
    return ticket?.subject || ticket?.description || "Ticket";
  }

  uamLabel(uam: IUAM): string {
    return uam?.uamNumber || uam?.uamNo || "Access request";
  }

  private loadRelated(): void {
    const id = this.department?._id;
    if (!id) {
      this.isLoading = false;
      return;
    }

    forkJoin({
      users: this.canViewUsers
        ? this._userService.getUsers(1, 8, "", { departmentId: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      assets: this.canViewAssets
        ? this._assetService.getAssets(1, 8, "", "", "", "", "", { departmentId: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      tickets: this.canViewTickets
        ? this._ticketService.getTickets(1, 8, "", "", { departmentId: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      audits: this.canViewAudits
        ? this._auditService.getAuditsPaginated(1, 8, "", "", "", id).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      uams: this.canViewUam
        ? this._uamService.getUAMS(1, 8, "", "", "", "", "", { departmentId: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
    })
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe({
        next: (result) => {
          this.users = result.users?.data || [];
          this.assets = result.assets?.data || [];
          this.tickets = result.tickets?.data || [];
          this.audits = result.audits?.data || [];
          this.uams = result.uams?.data || [];
          this.isLoading = false;
          this.loadError = false;
          this._changeDetectorRef.markForCheck();
        },
        error: () => {
          this.isLoading = false;
          this._changeDetectorRef.markForCheck();
        },
      });
  }
}
