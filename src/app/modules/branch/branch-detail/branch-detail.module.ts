import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { BranchDetailComponent } from "./branch-detail.component";

@NgModule({
  declarations: [BranchDetailComponent],
  imports: [
    CommonModule,
    SharedModule,
    CustomMaterialModule,
    RouterModule.forChild([{ path: "", component: BranchDetailComponent }]),
  ],
})
export class BranchDetailModule {}
