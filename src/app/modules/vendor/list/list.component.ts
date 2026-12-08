import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { UntypedFormBuilder } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";
import { Router } from "@angular/router";
import { EMPTY, merge, Observable, of, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil } from "rxjs/operators";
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
export class ListComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(MatPaginator) private _paginator: MatPaginator;
  @ViewChild(MatSort) private _sort: MatSort;

  private _unsubscribeAll: Subject<void> = new Subject<void>();
  vendors$: Observable<IVendor[]>;
  vendors: IVendor[] = [];
  pagination: IPagination;
  isLoading = false;
  loadError = false;

  constructor(
    private _formBuilder: UntypedFormBuilder,
    private _changeDetectorRef: ChangeDetectorRef,
    private _matDialog: MatDialog,
    private router: Router,
    private _vendorService: VendorService,
    private _permissionService: PermissionService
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
  }

  ngAfterViewInit(): void {
    if (this._paginator) {
      this._changeDetectorRef.markForCheck();

      merge(this._sort?.sortChange ?? EMPTY, this._paginator.page)
        .pipe(
          takeUntil(this._unsubscribeAll),
          switchMap(() =>
            this._fetchVendors(this._paginator.pageIndex + 1, this._paginator.pageSize)
          )
        )
        .subscribe();
    }
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  retryLoad(): void {
    this._fetchVendors((this._paginator?.pageIndex ?? 0) + 1, this._paginator?.pageSize ?? 10).subscribe();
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

  private _fetchVendors(page: number, limit: number) {
    this.isLoading = true;
    this.loadError = false;
    return this._vendorService.getVendors(page, limit).pipe(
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