import { Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { merge, Observable, Subject } from "rxjs";
import { debounceTime, map, switchMap, takeUntil } from "rxjs/operators";
import { applySortChoice, readListQuery, sortChoice, writeListQuery } from "src/app/core/list-query";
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
   branchId = "";
   departmentId = "";
   priority = "";
   category = "";
   sort = "";
   order: "" | "asc" | "desc" = "";
   readonly sortOptions = [
      { value: "", label: "Newest" },
      { value: "subject:asc", label: "Subject A–Z" },
      { value: "callStatus:asc", label: "Status" },
      { value: "priority:asc", label: "Priority" },
   ];

   constructor(
      private _ticketService: TicketService,
      private _permissionService: PermissionService,
      private _userService: UserService,
      private _reportService: ReportService,
      private _snackBar: MatSnackBar,
      private _route: ActivatedRoute,
      private _router: Router
   ) { }

   ngOnInit(): void
   {
      this._ticketService.pagination$
         .pipe(takeUntil(this._unsubscribeAll))
         .subscribe((paginationResponse: IPagination) => (this.pagination = paginationResponse));

      this._route.queryParamMap.pipe(takeUntil(this._unsubscribeAll)).subscribe((params) =>
      {
         const list = readListQuery(params, ["callStatus", "priority", "branch", "departmentId", "category"]);
         if ((this.searchCtrl.value || "") !== list.q) this.searchCtrl.setValue(list.q, { emitEvent: false });
         if ((this.statusFilter.value || "") !== (list.filters.callStatus || ""))
         {
            this.statusFilter.setValue(list.filters.callStatus, { emitEvent: false });
         }
         this.branchId = list.filters.branch;
         this.departmentId = list.filters.departmentId;
         this.priority = list.filters.priority;
         this.category = list.filters.category;
         this.sort = list.sort;
         this.order = list.order;
      });

      merge(this.searchCtrl.valueChanges, this.statusFilter.valueChanges)
         .pipe(debounceTime(300), takeUntil(this._unsubscribeAll))
         .subscribe(() =>
         {
            writeListQuery(this._router, this._route, {
               q: this.searchCtrl.value,
               callStatus: this.statusFilter.value,
               page: null,
            });
         });
   }

   get sortValue(): string
   {
      return sortChoice(this.sort, this.order);
   }

   setSort(value: string): void
   {
      if ((value || "") === this.sortValue) return;
      applySortChoice(this._router, this._route, value);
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

   clearQuery(key: string): void
   {
      writeListQuery(this._router, this._route, { [key]: null, page: null });
   }
}