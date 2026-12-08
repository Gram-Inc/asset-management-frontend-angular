import { Component, OnDestroy, OnInit } from "@angular/core";
import { EMPTY, Observable, of, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil } from "rxjs/operators";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { BranchService } from "src/app/core/branch/branch.service";
import { IBranch } from "src/app/core/branch/branch.types";

@Component({
  selector: "app-branch",
  templateUrl: "./branch.component.html",
  styleUrls: ["./branch.component.scss"],
})
export class BranchComponent implements OnInit, OnDestroy {
  branchs$: Observable<IBranch[]> = new Observable<IBranch[]>();
  isLoading = true;
  loadError = false;
  private _unsubscribeAll = new Subject<void>();

  constructor(private _branchService: BranchService, private _permissionService: PermissionService) {}

  ngOnInit(): void {
    this.branchs$ = this._branchService.branchs$;
    this._branchService.branchs$.pipe(takeUntil(this._unsubscribeAll)).subscribe(() => {
      this.isLoading = false;
    });
    this.loadBranches();
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  loadBranches(): void {
    this.isLoading = true;
    this.loadError = false;
    this._branchService
      .getBranchs()
      .pipe(
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe();
  }

  canExport(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Branch).pipe(
      switchMap((value) => of(value === AccessType.FullAccess))
    );
  }

  canCreate(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Branch).pipe(
      switchMap((value) =>
        of(value === AccessType.ReadWrite || value === AccessType.FullAccess)
      )
    );
  }

  canEdit(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Branch).pipe(
      switchMap((value) =>
        of(value === AccessType.ReadWrite || value === AccessType.FullAccess)
      )
    );
  }
}