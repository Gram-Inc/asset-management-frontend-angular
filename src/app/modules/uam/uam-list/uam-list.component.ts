import
{
   ChangeDetectorRef,
   Component,
   Input,
   OnDestroy,
   OnInit,
   ViewEncapsulation,
} from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { EMPTY, Observable, of, Subject } from "rxjs";
import { catchError, debounceTime, finalize, map, switchMap, takeUntil, tap } from "rxjs/operators";
import { applySortChoice, ListQuery, readListQuery, sortChoice, writeListQuery } from "src/app/core/list-query";
import { IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { UamService } from "src/app/core/uam/uam.service";
import { IUAM, IUserInformationUAM } from "src/app/core/uam/uam.types";
import { IUser } from "src/app/core/user/user.types";
import { personName } from "src/app/modules/shared/ui/status";

@Component({
   selector: "uam-list",
   templateUrl: "./uam-list.component.html",
   styleUrls: ["./uam-list.component.scss"],
   encapsulation: ViewEncapsulation.None,
})
export class UamListComponent implements OnInit, OnDestroy
{
   @Input() searchCtrl: UntypedFormControl = new UntypedFormControl("");
   @Input() canCreate$: Observable<boolean> = of(false);

   private _unsubscribeAll: Subject<void> = new Subject<void>();

   uams: IUAM[] = [];
   pagination: IPagination;
   isLoading = false;
   loadError = false;
   canEdit$: Observable<boolean>;
   status = "";
   branch = "";
   departmentId = "";
   sort = "";
   order: "" | "asc" | "desc" = "";
   private listQuery: ListQuery = { q: "", page: 1, limit: 10, sort: "", order: "", filters: {} };
   readonly statusOptions = [
      { value: "", label: "All statuses" },
      { value: "Created", label: "Created" },
      { value: "UAMNumberCreated", label: "Number assigned" },
      { value: "AssignedToLineManager", label: "With line manager" },
      { value: "ApprovedByLineManager", label: "Approved" },
      { value: "AssignedToITAfterApprovalOfLineManager", label: "With IT" },
      { value: "Closed", label: "Closed" },
      { value: "Rejected", label: "Rejected" },
   ];
   readonly sortOptions = [
      { value: "", label: "Newest" },
      { value: "uamNumber:asc", label: "UAM number" },
      { value: "status:asc", label: "Status" },
      { value: "priority:asc", label: "Priority" },
   ];

   constructor(
      private _uamService: UamService,
      private _changeDetectorRef: ChangeDetectorRef,
      private _permissionService: PermissionService,
      private _router: Router,
      private _route: ActivatedRoute
   ) { }

   ngOnInit(): void
   {
      this.canEdit$ = this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM).pipe(
         map((value) => value === AccessType.ReadWrite || value === AccessType.FullAccess)
      );

      this.searchCtrl.valueChanges
         .pipe(debounceTime(300), takeUntil(this._unsubscribeAll))
         .subscribe((value) =>
         {
            writeListQuery(this._router, this._route, { q: value, page: null });
         });

      this._route.queryParamMap
         .pipe(
            tap((params) =>
            {
               const list = readListQuery(params, ["status", "branch", "departmentId"]);
               this.listQuery = list;
               this.status = list.filters.status;
               this.branch = list.filters.branch;
               this.departmentId = list.filters.departmentId;
               this.sort = list.sort;
               this.order = list.order;
               if ((this.searchCtrl.value || "") !== list.q) this.searchCtrl.setValue(list.q, { emitEvent: false });
            }),
            switchMap(() => this.loadUams()),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe();
   }

   get sortValue(): string
   {
      return sortChoice(this.sort, this.order);
   }

   setStatus(value: string): void
   {
      if ((value || "") === (this.status || "")) return;
      writeListQuery(this._router, this._route, { status: value, page: null });
   }

   setSort(value: string): void
   {
      if ((value || "") === this.sortValue) return;
      applySortChoice(this._router, this._route, value);
   }

   clearBranch(): void
   {
      writeListQuery(this._router, this._route, { branch: null, page: null });
   }

   clearDepartment(): void
   {
      writeListQuery(this._router, this._route, { departmentId: null, page: null });
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   loadUams()
   {
      this.isLoading = true;
      this.loadError = false;
      const list = this.listQuery;
      return this._uamService.getUAMS(
         list.page,
         list.limit,
         list.q,
         "",
         "",
         list.order,
         list.sort,
         { status: list.filters.status, branch: list.filters.branch, departmentId: list.filters.departmentId }
      ).pipe(
         tap((response) =>
         {
            this.uams = response.data || [];
            this.pagination = {
               limit: response.limit,
               page: response.page - 1,
               totalPage: response.totalPage,
               totalData: response.totaldata,
            };
         }),
         catchError(() =>
         {
            this.loadError = true;
            this.uams = [];
            return EMPTY;
         }),
         finalize(() =>
         {
            this.isLoading = false;
            this._changeDetectorRef.markForCheck();
         })
      );
   }

   reload(): void
   {
      this.loadUams().pipe(takeUntil(this._unsubscribeAll)).subscribe();
   }

   onPage(event: { pageIndex: number; pageSize: number }): void
   {
      writeListQuery(this._router, this._route, {
         page: event.pageIndex + 1,
         limit: event.pageSize,
      });
   }

   trackByFn(index: number, item: IUAM): string
   {
      return item._id || String(index);
   }

   displayFnCreatedBy(createdBy?: string | IUser): string
   {
      return personName(createdBy) || "—";
   }

   displayFnNoOfUser(userInformation?: IUserInformationUAM): string
   {
      if (!userInformation?.users?.length) return "—";
      const users = userInformation.users;
      if (users.length > 1)
      {
         return `${users[0].firstName || ""} ${users[0].lastName || ""} + ${users.length}`.trim();
      }
      return `${users[0].firstName || ""} ${users[0].lastName || ""}`.trim() || "—";
   }

   uamRef(uam: IUAM): string
   {
      return uam.uamNumber || uam.uamNo || "Pending number";
   }

   openRow(uam: IUAM): void
   {
      if (uam._id)
      {
         this._router.navigate(["/uam", uam._id]);
      }
   }
}