import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { forkJoin, of, Subject } from "rxjs";
import { catchError, finalize, takeUntil } from "rxjs/operators";
import { DashboardService } from "src/app/core/dashboard/dashboard.service";
import { IDashboard, IDashboardInsights, IWarrantyCoverageItem } from "src/app/core/dashboard/dashboard.types";
import { IDTO } from "src/app/core/dto/dto.types";
import { ThemeService } from "src/app/core/theme/theme.service";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { AssetStatus, formatINRCompact } from "../../shared/ui/status";

type CoverageType = "WARRANTY" | "AMC";

@Component({
  selector: "app-dashboard",
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class DashboardComponent implements OnInit, OnDestroy {
  user: IUser;
  dashboard: IDashboard;
  insights: IDashboardInsights | null = null;
  insightsError = false;
  dark = false;
  /** True until the first payload arrives, so the skeleton shows as soon as the route opens. */
  loading = true;
  error = false;

  /** Ticket statuses that still need work, in the order they move through the desk */
  readonly openTicketStatuses: string[] = ["Open", "Assigned", "In Progress", "Hold", "Vendor Dependency"];
  readonly openTicketQuery = this.openTicketStatuses.join(",");

  private _unsubscribeAll: Subject<any> = new Subject<any>();
  constructor(
    private _userService: UserService,
    private _dashboardService: DashboardService,
    private _themeService: ThemeService,
    private _changeDetectorRef: ChangeDetectorRef,
    private _router: Router
  ) {}

  ngOnInit(): void {
    this._userService.user$.pipe(takeUntil(this._unsubscribeAll)).subscribe((user: IUser) => {
      if (user != null) this.user = user;
      this._changeDetectorRef.markForCheck();
    });

    this._themeService.isDark$.pipe(takeUntil(this._unsubscribeAll)).subscribe((dark) => {
      this.dark = dark;
      this._changeDetectorRef.markForCheck();
    });

    this.reload();
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  reload(): void {
    this.loading = true;
    this.error = false;
    this.insightsError = false;
    forkJoin({
      dashboard: this._dashboardService.getDashboardData(),
      insights: this._dashboardService.getInsights().pipe(catchError(() => of(null))),
    })
      .pipe(
        takeUntil(this._unsubscribeAll),
        finalize(() => {
          this.loading = false;
          this._changeDetectorRef.markForCheck();
        })
      )
      .subscribe({
        next: ({ dashboard, insights }: { dashboard: IDTO; insights: IDTO | null }) => {
          if (dashboard?.data) {
            this.dashboard = dashboard.data;
            this.error = false;
          } else if (!this.dashboard) {
            this.error = true;
          }
          if (insights?.data) {
            this.insights = insights.data;
            this.insightsError = false;
          } else {
            this.insightsError = !this.insights;
          }
        },
        error: () => {
          this.error = !this.dashboard;
        },
      });
  }

  /* ---------- Assets ---------- */

  statusCount(key: AssetStatus): number {
    return this.dashboard?.assets?.assetStatusCount?.[key] || 0;
  }

  fleetTotal(): number {
    return this.statusCount("IN_POOL") + this.statusCount("ASSIGNED") + this.statusCount("DOWN") + this.statusCount("SCRAP");
  }

  share(key: AssetStatus): number {
    const total = this.fleetTotal();
    if (!total) return 0;
    return Math.round((this.statusCount(key) / total) * 100);
  }

  shareCaption(key: AssetStatus): string {
    return `${this.share(key)}% of fleet`;
  }

  officeCount(): number {
    return this.dashboard?.assets?.branchWiseAssetAllocationAssets?.length || 0;
  }

  totalCaption(): string {
    const offices = this.officeCount();
    return `Across ${offices} ${offices === 1 ? "office" : "offices"}`;
  }

  /* ---------- Fleet value ---------- */

  hasFleetValue(): boolean {
    return this.dashboard?.assets?.totalBookValue != null;
  }

  fleetValueCaption(): string {
    const assets = this.dashboard?.assets;
    if (!this.hasFleetValue()) return "Book value isn't available yet";
    const costed = assets?.costedAssets || 0;
    if (!costed) return "No purchase costs recorded yet";
    return `Cost ${formatINRCompact(assets?.totalPurchaseCost || 0)} · ${costed} costed ${costed === 1 ? "asset" : "assets"}`;
  }

  /* ---------- Coverage ---------- */

  coverageCount(type: CoverageType): number {
    const expired = this.dashboard?.assets?.assetsCountExpired?.[type] || 0;
    const soon = this.dashboard?.assets?.assetsCountWithUpcommingExpireingInDays?.[type] || 0;
    return expired + soon;
  }

  coverageCaption(type: CoverageType): string {
    const expired = this.dashboard?.assets?.assetsCountExpired?.[type] || 0;
    const soon = this.dashboard?.assets?.assetsCountWithUpcommingExpireingInDays?.[type] || 0;
    if (!expired && !soon) return "Nothing ending in the next 30 days";
    return `${expired} expired · ${soon} ending in 30 days`;
  }

  coverageQuery(warrantyType: CoverageType): Record<string, any> {
    return { expiring: true, expired: true, expiringIn: 30, warrantyType };
  }

  openCoverageAsset(item: IWarrantyCoverageItem): void {
    if (item?.assetId) this._router.navigate(["/asset", item.assetId]);
  }

  /* ---------- Tickets ---------- */

  ticketCount(status: string): number {
    const counts = this.dashboard?.ticket?.ticketStatusCount as { [key: string]: number } | undefined;
    return counts?.[status] || 0;
  }

  openTicketTotal(): number {
    return this.openTicketStatuses.reduce((sum, status) => sum + this.ticketCount(status), 0);
  }

  openTicketCaption(): string {
    return `${this.ticketCount("Open")} new · ${this.ticketCount("In Progress")} in progress`;
  }

  /* ---------- People ---------- */

  peopleCaption(): string {
    const joined = this.dashboard?.users?.thisWeekNewJoinees?.length || 0;
    return `${joined} joined this week`;
  }
}
