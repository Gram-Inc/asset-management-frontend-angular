import { Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Observable, Subject } from "rxjs";
import { map, switchMap, takeUntil } from "rxjs/operators";
import { IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { ReportService } from "src/app/core/report/report.service";
import { TicketService } from "src/app/core/ticket/ticket.service";
import { UserService } from "src/app/core/user/user.service";

@Component({
   selector: "app-ticket",
   templateUrl: "./ticket.component.html",
   styleUrls: ["./ticket.component.scss"],
})
export class TicketComponent implements OnInit, OnDestroy
{
   private _unsubscribeAll: Subject<void> = new Subject<void>();
   pagination: IPagination;
   searchCtrl: UntypedFormControl = new UntypedFormControl("");
   statusFilter: UntypedFormControl = new UntypedFormControl("");

   constructor(
      private _ticketService: TicketService,
      private _permissionService: PermissionService,
      private _userService: UserService,
      private _reportService: ReportService,
      private _snackBar: MatSnackBar
   ) { }

   ngOnInit(): void
   {
      this._ticketService.pagination$
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((paginationResponse: IPagination) => (this.pagination = paginationResponse));
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   canExport(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Ticket).pipe(
         switchMap((value) =>
            this._userService.user$.pipe(
               map((user) =>
               {
                  const canView =
                     value === AccessType.Read || value === AccessType.ReadWrite || value === AccessType.FullAccess;
                  return canView && (user?.role === "level1" || user?.role === "level2");
               })
            )
         )
      );
   }

   exportCsv(): void
   {
      this._reportService
         .download("tickets", {
            searchText: this.searchCtrl.value || "",
         })
         .subscribe({
            error: () => this._snackBar.open("Could not export tickets", "Close", { duration: 3000 }),
         });
   }

   canCreate(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Ticket).pipe(
         map((value) => value === AccessType.ReadWrite || value === AccessType.FullAccess)
      );
   }
}