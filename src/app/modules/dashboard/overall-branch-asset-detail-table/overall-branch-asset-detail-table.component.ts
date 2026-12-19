import { Component, Input, OnInit } from "@angular/core";
import { IBranchSnapshot } from "src/app/core/branch/branch.types";
import { IAssetDashboard, IOfficeScore } from "src/app/core/dashboard/dashboard.types";
import { formatINRCompact } from "../../shared/ui/status";

@Component({
  selector: "overall-branch-asset-detail-table",
  templateUrl: "./overall-branch-asset-detail-table.component.html",
  styleUrls: ["./overall-branch-asset-detail-table.component.scss"],
})
export class OverallBranchAssetDetailTableComponent implements OnInit {
  @Input() data: IAssetDashboard;
  @Input() branches: IBranchSnapshot[];
  @Input() scores: IOfficeScore[] | null = null;

  displayedColumns: string[] = [
    "office",
    "people",
    "ASSIGNED",
    "IN_POOL",
    "DOWN",
    "SCRAP",
    "tickets",
    "ticketsPer100",
    "coverage",
    "bookValue",
    "remainingPercentage",
    "health",
  ];
  readonly openTicketQuery = "Open,Assigned,In Progress,Hold,Vendor Dependency";

  constructor() {}

  ngOnInit(): void {}

  rows(): IBranchSnapshot[] {
    if (this.branches?.length) return this.branches;
    return (this.data?.branchWiseAssetAllocationAssets || []).map((branch) => ({
      _id: branch._id,
      name: branch.name,
      branchCode: branch.branchCode,
      city: "",
      state: "",
      country: "",
      isActive: true,
      people: { total: 0, joinedThisWeek: 0, byRole: { level1: 0, level2: 0, level3: 0 } },
      assets: {
        total: (branch.IN_POOL || 0) + (branch.ASSIGNED || 0) + (branch.SCRAP || 0) + (branch.DOWN || 0),
        IN_POOL: branch.IN_POOL || 0,
        ASSIGNED: branch.ASSIGNED || 0,
        SCRAP: branch.SCRAP || 0,
        DOWN: branch.DOWN || 0,
        workingPercent: this.getPercentage(branch),
        totalPurchaseCost: 0,
        totalBookValue: 0,
        costedAssets: 0,
        warrantyExpired: 0,
        warrantySoon: 0,
        amcExpired: 0,
        amcSoon: 0,
      },
      tickets: { total: 0, open: 0, criticalOpen: 0, byStatus: {} },
      uam: { open: 0, byStatus: {} },
      audits: { open: 0, inProgress: 0, lastCompletedAt: null },
    }));
  }

  totalCaption(): string {
    const count = this.rows().length;
    return `${count} ${count === 1 ? "office" : "offices"} in the fleet`;
  }

  getPercentage(branch: { ASSIGNED?: number; IN_POOL?: number; SCRAP?: number; DOWN?: number; workingPercent?: number }): number {
    if (branch?.workingPercent != null && this.branches?.length) return branch.workingPercent;
    const total = (branch.ASSIGNED || 0) + (branch.IN_POOL || 0) + (branch.SCRAP || 0) + (branch.DOWN || 0);
    if (!total) return 0;
    return Math.round((((branch.IN_POOL || 0) + (branch.ASSIGNED || 0)) / total) * 100);
  }

  coverageCount(branch: IBranchSnapshot): number {
    const assets = branch?.assets;
    if (!assets) return 0;
    return (assets.warrantyExpired || 0) + (assets.warrantySoon || 0) + (assets.amcExpired || 0) + (assets.amcSoon || 0);
  }

  bookValue(branch: IBranchSnapshot): string {
    if (!branch?.assets?.costedAssets) return "—";
    return formatINRCompact(branch.assets.totalBookValue || 0);
  }

  scoreFor(branch: IBranchSnapshot): IOfficeScore | undefined {
    return this.scores?.find((row) => row.id === branch._id);
  }

  ticketsPer100(branch: IBranchSnapshot): string {
    const score = this.scoreFor(branch);
    if (score) return String(score.ticketsPer100);
    const people = branch.people?.total || 0;
    if (!people) return "—";
    return String(Math.round(((branch.tickets?.open || 0) / people) * 1000) / 10);
  }

  healthLabel(branch: IBranchSnapshot): string {
    const score = this.scoreFor(branch);
    if (!score) return "—";
    return `${score.healthScore} · #${score.rank}`;
  }
}
