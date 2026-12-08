import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { OwnureConfirmationDialogComponent } from "./dialog/dialog.component";
import { CustomMaterialModule } from "src/app/modules/custom-material/custom-material.module";
import { SharedModule } from "src/app/modules/shared/shared.module";
import { MatIconModule } from "@angular/material/icon";
import { MatDialogModule } from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { OwnureConfirmationService } from "./confirmation.service";

@NgModule({
  declarations: [OwnureConfirmationDialogComponent],
  imports: [MatButtonModule, MatDialogModule, MatIconModule, CommonModule],
  providers: [OwnureConfirmationService],
})
export class ConfirmationModule {
  /**
   * Constructor
   */
  constructor(private _ownureConfirmationService: OwnureConfirmationService) {}
}
