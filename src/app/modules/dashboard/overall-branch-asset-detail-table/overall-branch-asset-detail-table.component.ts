import { Component, Input, OnInit } from "@angular/core";
import { IAssetDashboard } from "src/app/core/dashboard/dashboard.types";

@Component({
  selector: "overall-branch-asset-detail-table",
  templateUrl: "./overall-branch-asset-detail-table.component.html",
  styleUrls: ["./overall-branch-asset-detail-table.component.scss"],
})
export class OverallBranchAssetDetailTableComponent implements OnInit {
  @Input() data: IAssetDashboard;

  displayedColumns: string[] = ["branchCode", "ASSIGNED", "IN_POOL", "DOWN", "SCRAP", "remainingPercentage"];
  constructor() {}

  ngOnInit(): void {}

  totalCaption(): string {
    const count = this.data?.branchWiseAssetAllocationAssets?.length || 0;
    return `${count} ${count === 1 ? "office" : "offices"} in the fleet`;
  }

  getPercentage(branch): number {
    const total = (branch.ASSIGNED || 0) + (branch.IN_POOL || 0) + (branch.SCRAP || 0) + (branch.DOWN || 0);
    if (!total) return 0;
    return Math.round((((branch.IN_POOL || 0) + (branch.ASSIGNED || 0)) / total) * 100);
  }
}
