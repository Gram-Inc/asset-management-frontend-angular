import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { combineLatest, Observable, of, Subject } from "rxjs";
import { debounceTime, map, switchMap, takeUntil } from "rxjs/operators";
import { applySortChoice, readListQuery, sortChoice, writeListQuery } from "src/app/core/list-query";
import { IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { ReportService } from "src/app/core/report/report.service";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";
@Component({
   selector: "app-user",
   templateUrl: "./user.component.html",
   styleUrls: ["./user.component.scss"],
})
export class UserComponent implements OnInit, OnDestroy
{
   private _unsubscribeAll: Subject<any> = new Subject<any>();
   users$: Observable<IUser[]>;
   types: string[];
   pagination: IPagination;
   flashMessage: "success" | "error" | null = null;

   isLoading: boolean = false;
   searchCtrl: UntypedFormControl = new UntypedFormControl("");
   joinedWithin = "";
   branchId = "";
   departmentId = "";
   sort = "";
   order: "" | "asc" | "desc" = "";
   readonly sortOptions = [
      { value: "", label: "Newest" },
      { value: "firstName:asc", label: "Name A–Z" },
      { value: "email:asc", label: "Email A–Z" },
      { value: "role:asc", label: "Role" },
   ];

   constructor(private _userService: UserService,
      private _permissionService: PermissionService,
      private _reportService: ReportService,
      private _snackBar: MatSnackBar,
      private _route: ActivatedRoute,
      private _router: Router) { }

   ngOnInit(): void
   {
      this._route.queryParamMap.pipe(takeUntil(this._unsubscribeAll)).subscribe((params) =>
      {
         const list = readListQuery(params, ["branch", "departmentId", "role", "joinedWithin"]);
         if ((this.searchCtrl.value || "") !== list.q) this.searchCtrl.setValue(list.q, { emitEvent: false });
         this.joinedWithin = list.filters.joinedWithin;
         this.branchId = list.filters.branch;
         this.departmentId = list.filters.departmentId;
         this.sort = list.sort;
         this.order = list.order;
      });

      this.searchCtrl.valueChanges
         .pipe(takeUntil(this._unsubscribeAll), debounceTime(300))
         .subscribe((query) =>
         {
            writeListQuery(this._router, this._route, { q: query, page: null });
         });

      // Get the Assets
      this.users$ = this._userService.users$;
   }

   /**
    * On destroy
    */
   ngOnDestroy(): void
   {
      // Unsubscribe from all subscriptions
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   /**
  *
  * Font View Manipulators ------Permissions
  */
   get sortValue(): string
   {
      return sortChoice(this.sort, this.order);
   }

   setSort(value: string): void
   {
      if ((value || "") === this.sortValue) return;
      applySortChoice(this._router, this._route, value);
   }

   clearJoined(): void
   {
      writeListQuery(this._router, this._route, { joinedWithin: null, page: null });
   }

   clearQuery(key: string): void
   {
      writeListQuery(this._router, this._route, { [key]: null, page: null });
   }

   canExport(): Observable<boolean>
   {
      return combineLatest([
         this._permissionService.checkCurrentUserPermission(ModuleTypes.User),
         this._userService.user$,
      ]).pipe(
         map(([value, user]) =>
         {
            const canView = value == AccessType.Read || value == AccessType.ReadWrite || value == AccessType.FullAccess;
            return canView && (user?.role == "level1" || user?.role == "level2");
         })
      );
   }

   exportCsv(): void
   {
      this._reportService.download("users", {
         searchText: this.searchCtrl.value || "",
      }).subscribe({
         error: () => this._snackBar.open("Could not export users", "Close", { duration: 3000 }),
      });
   }

   canCreate(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.User).pipe(
         switchMap(value =>
         {
            //User should be able to Create only if He has Readwrite or full access
            if (value == AccessType.ReadWrite || value == AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
   }
}
