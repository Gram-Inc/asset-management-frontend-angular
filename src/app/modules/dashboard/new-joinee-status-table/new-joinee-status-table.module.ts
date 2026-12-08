import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { NewJoineeStatusTableComponent } from "./new-joinee-status-table.component";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";

@NgModule({
  declarations: [NewJoineeStatusTableComponent],
  imports: [CommonModule, RouterModule, CustomMaterialModule, OwnureUiModule],
  exports: [NewJoineeStatusTableComponent],
})
export class NewJoineeStatusTableModule {}
