import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from "@angular/core";
import { UntypedFormBuilder } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { PageEvent } from "@angular/material/paginator";
import { ActivatedRoute, Router } from "@angular/router";
import { Observable, of, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { ListQuery, readListQuery, writeListQuery } from "src/app/core/list-query";
import { IPagination } from "src/app/core/asset/asset.types";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { VendorService } from "src/app/core/vendor/vendor.service";
import { IVendor } from "src/app/core/vendor/vendor.types";

@Component({
  selector: "vendor-list",
  templateUrl: "./list.component.html",
  styleUrls: ["./list.component.scss"],
})
export class ListComponent implements OnInit, OnDestroy {

  private _unsubscribeAll: Subject<void> = new Subject<void>();
  vendors$: Observable<IVendor[]>;
  vendors: IVendor[] = [];
  pagination: IPagination;
  isLoading = false;
  loadError = false;
  private listQuery: ListQuery = { q: "", page: 1, limit: 10, sort: "", order: "", filters: {} };

  constructor(
    private _formBuilder: UntypedFormBuilder,
    private _changeDetectorRef: ChangeDetectorRef,
    private _matDialog: MatDialog,
    private router: Router,
    private _vendorService: VendorService,
    private _permissionService: PermissionService,
    private _route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.vendors$ = this._vendorService.vendors$;
    this._vendorService.vendors$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((vendors) => {
        this.vendors = vendors ?? [];
        this._changeDetectorRef.markForCheck();
      });

    this._vendorService.pagination$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((paginationResponse: IPagination) => (this.pagination = paginationResponse));

    this._route.queryParamMap
      .pipe(
        tap((params) => {
          this.listQuery = readListQuery(params);
        }),
        switchMap(() => this._fetchVendors()),
        takeUntil(this._unsubscribeAll)
      )
      .subscribe();
  }

  onPage(event: PageEvent): void {
    writeListQuery(this.router, this._route, {
      page: event.pageIndex + 1,
      limit: event.pageSize,
    });
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  retryLoad(): void {
    this._fetchVendors().subscribe();
  }

  openDetail(vendor: IVendor) {}

  trackByFn(index: number, item: IVendor): string | number {
    return item?._id || index;
  }

  canEdit() {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Vendor).pipe(
      switchMap((value) => {
        if (value === AccessType.ReadWrite || value === AccessType.FullAccess) return of(true);
        return of(false);
      })
    );
  }

  private _fetchVendors() {
    this.isLoading = true;
    this.loadError = false;
    const list = this.listQuery;
    return this._vendorService.getVendors(list.page, list.limit, list.q, "", "", list.order, list.sort).pipe(
      catchError(() => {
        this.loadError = true;
        return of(null);
      }),
      finalize(() => {
        this.isLoading = false;
        this._changeDetectorRef.markForCheck();
      })
    );
  }
}