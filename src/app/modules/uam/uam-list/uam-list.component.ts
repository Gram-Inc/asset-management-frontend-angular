import
{
   AfterViewInit,
   ChangeDetectorRef,
   Component,
   Input,
   OnDestroy,
   OnInit,
   ViewChild,
   ViewEncapsulation,
} from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { Router } from "@angular/router";
import { EMPTY, merge, Observable, of, Subject } from "rxjs";
import { catchError, debounceTime, finalize, map, switchMap, takeUntil, tap } from "rxjs/operators";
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
export class UamListComponent implements OnInit, AfterViewInit, OnDestroy
{
   @Input() searchCtrl: UntypedFormControl = new UntypedFormControl("");
   @Input() canCreate$: Observable<boolean> = of(false);

   @ViewChild(MatPaginator) private _paginator: MatPaginator;
   @ViewChild(MatSort) private _sort: MatSort;

   private _unsubscribeAll: Subject<void> = new Subject<void>();
   private _reload$ = new Subject<void>();

   uams: IUAM[] = [];
   pagination: IPagination;
   isLoading = false;
   loadError = false;
   canEdit$: Observable<boolean>;

   constructor(
      private _uamService: UamService,
      private _changeDetectorRef: ChangeDetectorRef,
      private _permissionService: PermissionService,
      private _router: Router
   ) { }

   ngOnInit(): void
   {
      this.canEdit$ = this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM).pipe(
         map((value) => value === AccessType.ReadWrite || value === AccessType.FullAccess)
      );

      this.searchCtrl.valueChanges
         .pipe(debounceTime(300), takeUntil(this._unsubscribeAll))
         .subscribe(() =>
         {
            if (this._paginator)
            {
               this._paginator.pageIndex = 0;
            }
            this._reload$.next();
         });

      this._reload$
         .pipe(
            switchMap(() => this.loadUams()),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe();

      this._reload$.next();
   }

   ngAfterViewInit(): void
   {
      if (this._paginator)
      {
         this._changeDetectorRef.markForCheck();
         merge(this._paginator.page)
            .pipe(takeUntil(this._unsubscribeAll))
            .subscribe(() => this._reload$.next());
      }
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
      const page = (this._paginator?.pageIndex ?? 0) + 1;
      const limit = this._paginator?.pageSize ?? 10;
      const q = this.searchCtrl.value || "";

      return this._uamService.getUAMS(page, limit, q).pipe(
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
      this._reload$.next();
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