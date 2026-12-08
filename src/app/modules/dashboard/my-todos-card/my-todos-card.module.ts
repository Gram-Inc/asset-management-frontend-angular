import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";
import { MyTodosCardComponent } from "./my-todos-card.component";

@NgModule({
  declarations: [MyTodosCardComponent],
  imports: [CommonModule, RouterModule, OwnureUiModule],
  exports: [MyTodosCardComponent],
})
export class MyTodosCardModule {}
