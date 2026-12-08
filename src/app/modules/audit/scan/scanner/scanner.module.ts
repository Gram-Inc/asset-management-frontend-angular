import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule, Routes } from "@angular/router";
import { ReactiveFormsModule } from "@angular/forms";
import { SharedModule } from "../../../shared/shared.module";
import { CustomMaterialModule } from "../../../custom-material/custom-material.module";
import { AuditScannerComponent } from "./scanner.component";

const routes: Routes = [{ path: "", component: AuditScannerComponent }];

@NgModule({
  declarations: [AuditScannerComponent],
  imports: [
    CommonModule,
    SharedModule,
    CustomMaterialModule,
    ReactiveFormsModule,
    RouterModule.forChild(routes),
  ],
})
export class AuditScannerModule {}