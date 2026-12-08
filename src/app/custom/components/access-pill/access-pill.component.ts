import { Component, Input } from "@angular/core";
import { AccessType } from "src/app/core/auth/permission.types";
import { Tone } from "src/app/modules/shared/ui/status";

@Component({
  selector: "app-access-pill",
  templateUrl: "./access-pill.component.html",
  styleUrls: ["./access-pill.component.scss"],
})
export class AccessPillComponent {
  accessTypes = AccessType;
  @Input() data: AccessType = AccessType.NoAcess;

  get tone(): Tone {
    switch (this.data) {
      case AccessType.FullAccess:
        return "warning";
      case AccessType.ReadWrite:
        return "info";
      case AccessType.Read:
        return "success";
      default:
        return "neutral";
    }
  }

  get label(): string {
    return this.data ?? AccessType.NoAcess;
  }
}