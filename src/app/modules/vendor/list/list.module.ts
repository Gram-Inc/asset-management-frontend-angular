import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ListComponent } from "./list.component";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { RouterModule } from "@angular/router";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";

@NgModule({
  declarations: [ListComponent],
  imports: [CommonModule, CustomMaterialModule, RouterModule, OwnureUiModule],
  exports: [ListComponent],
})
export class ListModule {}
