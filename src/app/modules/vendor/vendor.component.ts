import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewEncapsulation } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { Observable, of, Subject } from "rxjs";
import { debounceTime, switchMap, takeUntil } from "rxjs/operators";
import { applySortChoice, readListQuery, sortChoice, writeListQuery } from "src/app/core/list-query";
import { IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { VendorService } from "src/app/core/vendor/vendor.service";
import { IVendor } from "src/app/core/vendor/vendor.types";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

@Component({
   selector: "app-vendor",
   templateUrl: "./vendor.component.html",
   styleUrls: ["./vendor.component.scss"],
})
export class VendorComponent implements OnInit, OnDestroy
{
   private _unsubscribeAll: Subject<any> = new Subject<any>();
   vendors$: Observable<IVendor[]>;
   isLoading: boolean = false;
   searchCtrl: UntypedFormControl = new UntypedFormControl("");
   sort = "";
   order: "" | "asc" | "desc" = "";
   readonly sortOptions = [
      { value: "", label: "Newest" },
      { value: "name:asc", label: "Name A–Z" },
      { value: "city:asc", label: "City A–Z" },
      { value: "email:asc", label: "Email A–Z" },
   ];

   constructor(
      private _vendorService: VendorService,
      private _permissionService: PermissionService,
      private _route: ActivatedRoute,
      private _router: Router
   ) { }

   ngOnInit(): void
   {
      this._route.queryParamMap.pipe(takeUntil(this._unsubscribeAll)).subscribe((params) =>
      {
         const list = readListQuery(params);
         if ((this.searchCtrl.value || "") !== list.q) this.searchCtrl.setValue(list.q, { emitEvent: false });
         this.sort = list.sort;
         this.order = list.order;
      });

      this.searchCtrl.valueChanges
         .pipe(takeUntil(this._unsubscribeAll), debounceTime(300))
         .subscribe((query) =>
         {
            writeListQuery(this._router, this._route, { q: query, page: null });
         });

      // Get the Vendrors
      this.vendors$ = this._vendorService.vendors$;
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
   canExport(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Vendor).pipe(
         switchMap(value =>
         {
            //User should be able to Export only if He has full access
            if (value == AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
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

   canCreate(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.Vendor).pipe(
         switchMap(value =>
         {
            //User should be able to Create only if He has Readwrite or full access
            if (value == AccessType.ReadWrite || value == AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
   }
}
