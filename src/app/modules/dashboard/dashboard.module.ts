import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { DashboardComponent } from "./dashboard/dashboard.component";
import { RouterModule, Routes } from "@angular/router";
import { CustomMaterialModule } from "../custom-material/custom-material.module";
import { SharedModule } from "../shared/shared.module";
import { OverallBranchAssetDetailTableModule } from "./overall-branch-asset-detail-table/overall-branch-asset-detail-table.module";
import { NewJoineeStatusTableModule } from "./new-joinee-status-table/new-joinee-status-table.module";
import { MyTodosCardModule } from "./my-todos-card/my-todos-card.module";
import { InsightsChartsComponent } from "./insights-charts/insights-charts.component";

const dashboardRoutes: Routes = [
  {
    path: "",
    component: DashboardComponent,
  },
];

@NgModule({
  declarations: [DashboardComponent, InsightsChartsComponent],
  imports: [
    RouterModule.forChild(dashboardRoutes),
    CommonModule,
    CustomMaterialModule,
    SharedModule,
    OverallBranchAssetDetailTableModule,
    NewJoineeStatusTableModule,
    MyTodosCardModule,
  ],
})
export class DashboardModule {}
