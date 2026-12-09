import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { OverallBranchAssetDetailTableComponent } from "./overall-branch-asset-detail-table.component";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";

@NgModule({
  declarations: [OverallBranchAssetDetailTableComponent],
  imports: [CommonModule, RouterModule, CustomMaterialModule, OwnureUiModule],
  exports: [OverallBranchAssetDetailTableComponent],
})
export class OverallBranchAssetDetailTableModule {}
