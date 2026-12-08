import { Component, Inject, OnInit, ViewEncapsulation } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { OwnureConfirmationConfig } from "../confimation.types";

@Component({
  selector: "ow-confirmation-dialog",
  templateUrl: "./dialog.component.html",
  styles: [
    /* language=SCSS */
    `
      .ow-confirm-panel {
        max-width: 480px !important;
        width: calc(100vw - 32px);
      }
      .ow-confirm-close {
        position: absolute;
        top: 12px;
        right: 12px;
      }
      .ow-confirm-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 12px;
        flex: 0 0 40px;
        background: var(--muted);
        color: var(--text-secondary);
      }
      .ow-confirm-icon mat-icon {
        width: 20px;
        height: 20px;
      }
      .ow-confirm-icon.is-info {
        background: var(--brand-subtle);
        color: var(--brand);
      }
      .ow-confirm-icon.is-success {
        background: var(--success-tint);
        color: var(--success-text);
      }
      .ow-confirm-icon.is-warning {
        background: var(--warning-tint);
        color: var(--warning-text);
      }
      .ow-confirm-icon.is-error {
        background: var(--danger-tint);
        color: var(--danger-text);
      }
      .ow-confirm-message {
        font-size: 13px;
        line-height: 19px;
        color: var(--text-secondary);
      }
    `,
  ],
  encapsulation: ViewEncapsulation.None,
})
export class OwnureConfirmationDialogComponent implements OnInit {
  /**
   * Constructor
   */
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: OwnureConfirmationConfig,
    public matDialogRef: MatDialogRef<OwnureConfirmationDialogComponent>
  ) {}

  // -----------------------------------------------------------------------------------------------------
  // @ Lifecycle hooks
  // -----------------------------------------------------------------------------------------------------

  /**
   * On init
   */
  ngOnInit(): void {}

  // -----------------------------------------------------------------------------------------------------
  // @ Public methods
  // -----------------------------------------------------------------------------------------------------
}
