import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { SharedModule } from "../../../shared/shared.module";
import { CustomMaterialModule } from "../../../custom-material/custom-material.module";
import { AuditScanPickerComponent } from "./scan-picker.component";

const routes: Routes = [{ path: "", component: AuditScanPickerComponent }];

@NgModule({
  declarations: [AuditScanPickerComponent],
  imports: [
    CommonModule,
    SharedModule,
    CustomMaterialModule,
    RouterModule.forChild(routes),
  ],
})
export class AuditScanPickerModule {}