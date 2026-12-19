import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { DepartmentDetailComponent } from "./department-detail.component";

@NgModule({
  declarations: [DepartmentDetailComponent],
  imports: [
    CommonModule,
    SharedModule,
    CustomMaterialModule,
    RouterModule.forChild([{ path: "", component: DepartmentDetailComponent }]),
  ],
})
export class DepartmentDetailModule {}
