import { Injectable } from "@angular/core";
import { MatDialog, MatDialogRef } from "@angular/material/dialog";
import { OwnureConfirmationConfig } from "./confimation.types";
import { OwnureConfirmationDialogComponent } from "./dialog/dialog.component";
import { merge } from "lodash-es";

@Injectable({
  providedIn: "root",
})
export class OwnureConfirmationService {
  private _defaultConfig: OwnureConfirmationConfig = {
    title: "Confirm action",
    message: "Are you sure you want to confirm this action?",
    icon: {
      show: true,
      name: "lucide:triangle-alert",
      color: "error",
    },
    actions: {
      confirm: {
        show: true,
        label: "Confirm",
        color: "warn",
      },
      cancel: {
        show: true,
        label: "Cancel",
      },
    },
    dismissible: false,
  };

  /**
   * Constructor
   */
  constructor(private _matDialog: MatDialog) {}

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------

  open(config: OwnureConfirmationConfig = {}): MatDialogRef<OwnureConfirmationDialogComponent> {
    // Merge the user config with the default config
    const userConfig = merge({}, this._defaultConfig, config);

    // Open the dialog
    return this._matDialog.open(OwnureConfirmationDialogComponent, {
      autoFocus: false,
      disableClose: !userConfig.dismissible,
      data: userConfig,
      panelClass: "ow-confirm-panel",
    });
  }
}
