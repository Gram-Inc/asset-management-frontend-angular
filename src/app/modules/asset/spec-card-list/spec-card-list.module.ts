import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { SpecCardComponent } from "./spec-card/spec-card.component";
import { SpecCardListComponent } from "./spec-card-list.component";
import { BytesToGBPipe } from "src/app/core/pipes/bytes-to-gb.pipe";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";

@NgModule({
  declarations: [SpecCardComponent, SpecCardListComponent, BytesToGBPipe],
  imports: [CommonModule, OwnureUiModule],
  exports: [SpecCardListComponent],
})
export class SpecCardListModule {}
