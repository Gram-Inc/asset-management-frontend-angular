import { Component, Input } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { TicketStatus } from "src/app/core/ticket/ticket.types";

@Component({
   selector: "app-ticket-filter",
   templateUrl: "./ticket-filter.component.html",
   styleUrls: ["./ticket-filter.component.scss"],
})
export class TicketFilterComponent
{
   @Input() statusControl: UntypedFormControl = new UntypedFormControl("");

   statusOptions = [
      { value: "", label: "All statuses" },
      { value: TicketStatus.Open, label: "Open" },
      { value: TicketStatus.Assigned, label: "Assigned" },
      { value: TicketStatus.InProgress, label: "In progress" },
      { value: TicketStatus.Hold, label: "On hold" },
      { value: TicketStatus.VendorDependency, label: "Vendor" },
      { value: TicketStatus.Closed, label: "Closed" },
   ];

   get extraOption(): { value: string; label: string } | null
   {
      const value = this.statusControl?.value || "";
      if (!value || this.statusOptions.some((opt) => opt.value === value)) return null;
      return { value, label: value.includes(",") ? "Open tickets" : value };
   }
}