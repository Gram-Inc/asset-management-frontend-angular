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
import { BranchService } from "src/app/core/branch/branch.service";
import { IBranch, IBranchOverview, IBranchSnapshot } from "src/app/core/branch/branch.types";
import { TicketService } from "src/app/core/ticket/ticket.service";
import { ITicket } from "src/app/core/ticket/ticket.types";
import { UamService } from "src/app/core/uam/uam.service";
import { IUAM } from "src/app/core/uam/uam.types";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { formatINRCompact } from "../../shared/ui/status";

@Component({
  selector: "app-branch-detail",
  templateUrl: "./branch-detail.component.html",
  styleUrls: ["./branch-detail.component.scss"],
})
export class BranchDetailComponent implements OnInit, OnDestroy {
  overview: IBranchOverview;
  branch: IBranch;
  snapshot: IBranchSnapshot;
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
    private _branchService: BranchService,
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
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Branch),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.User),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Asset),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Ticket),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.Audit),
      this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM),
    ])
      .pipe(take(1), takeUntil(this._unsubscribeAll))
      .subscribe(([branch, user, asset, ticket, audit, uam]) => {
        this.canEdit = branch === AccessType.ReadWrite || branch === AccessType.FullAccess;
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
    this._branchService
      .getBranchOverview(id)
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe({
        next: (overview) => {
          this.applyOverview(overview);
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
    this._router.navigate(["/branch"]);
  }

  peopleCaption(): string {
    const joined = this.snapshot?.people?.joinedThisWeek || 0;
    return joined ? `${joined} joined this week` : "Assigned to this office";
  }

  assetsCaption(): string {
    return `${this.snapshot?.assets?.workingPercent || 0}% working`;
  }

  ticketsCaption(): string {
    const critical = this.snapshot?.tickets?.criticalOpen || 0;
    return critical ? `${critical} critical` : `${this.snapshot?.tickets?.total || 0} total`;
  }

  bookValueLabel(): string {
    if (!this.snapshot?.assets?.costedAssets) return "—";
    return formatINRCompact(this.snapshot.assets.totalBookValue || 0);
  }

  coverageCount(): number {
    const assets = this.snapshot?.assets;
    if (!assets) return 0;
    return (assets.warrantyExpired || 0) + (assets.warrantySoon || 0) + (assets.amcExpired || 0) + (assets.amcSoon || 0);
  }

  coverageCaption(): string {
    const assets = this.snapshot?.assets;
    if (!assets) return "No coverage dates";
    const expired = (assets.warrantyExpired || 0) + (assets.amcExpired || 0);
    const soon = (assets.warrantySoon || 0) + (assets.amcSoon || 0);
    if (!expired && !soon) return "Nothing ending in the next 30 days";
    return `${expired} expired · ${soon} ending in 30 days`;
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

  private applyOverview(overview: IBranchOverview): void {
    this.overview = overview;
    this.branch = overview.branch;
    this.snapshot = overview.snapshot;
    this._changeDetectorRef.markForCheck();
  }

  private loadRelated(): void {
    const id = this.branch?._id;
    if (!id) {
      this.isLoading = false;
      return;
    }

    forkJoin({
      users: this.canViewUsers
        ? this._userService.getUsers(1, 8, "", { branch: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      assets: this.canViewAssets
        ? this._assetService.getAssets(1, 8, "", "", "", "", "", { branch: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      tickets: this.canViewTickets
        ? this._ticketService.getTickets(1, 8, "", "", { branch: id }).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      audits: this.canViewAudits
        ? this._auditService.getAuditsPaginated(1, 8, "", "", id).pipe(catchError(() => of({ data: [] })))
        : of({ data: [] }),
      uams: this.canViewUam
        ? this._uamService.getUAMS(1, 8, "", "", "", "", "", { branch: id }).pipe(catchError(() => of({ data: [] })))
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
