import { Component, OnDestroy, OnInit } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { EMPTY, Observable, of, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil } from "rxjs/operators";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { DepartmentService } from "src/app/core/department/department.service";
import { IDepartment } from "src/app/core/department/department.types";

@Component({
  selector: "app-department",
  templateUrl: "./department.component.html",
  styleUrls: ["./department.component.scss"],
})
export class DepartmentComponent implements OnInit, OnDestroy {
  departments$: Observable<IDepartment[]> = new Observable<IDepartment[]>();
  isLoading = true;
  loadError = false;
  private _unsubscribeAll = new Subject<void>();

  constructor(
    private _departmentService: DepartmentService,
    private _permissionService: PermissionService,
    private _snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.departments$ = this._departmentService.departments$;
    this._departmentService.departments$.pipe(takeUntil(this._unsubscribeAll)).subscribe(() => {
      this.isLoading = false;
    });
    this.loadDepartments();
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  loadDepartments(): void {
    this.isLoading = true;
    this.loadError = false;
    this._departmentService
      .getDepartments()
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
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Department).pipe(
      switchMap((value) => of(value === AccessType.FullAccess))
    );
  }

  canCreate(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Department).pipe(
      switchMap((value) =>
        of(value === AccessType.ReadWrite || value === AccessType.FullAccess)
      )
    );
  }

  canEdit(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Department).pipe(
      switchMap((value) =>
        of(value === AccessType.ReadWrite || value === AccessType.FullAccess)
      )
    );
  }

  canDelete(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.Department).pipe(
      switchMap((value) => of(value === AccessType.FullAccess))
    );
  }

  deleteDepartment(department: IDepartment) {
    if (confirm("Are you sure you want to delete this department?")) {
      this._departmentService.deleteDepartment(department._id).subscribe(
        () => {
          this.openSnackBar("Success", "Department deleted");
        },
        (err) => {
          this.openSnackBar("Error", err.message);
        }
      );
    }
  }

  openSnackBar(type: "Error" | "Info" | "Success", msg: string) {
    this._snackBar.open(msg, "Close", {
      duration: 3000,
      verticalPosition: "top",
      horizontalPosition: "center",
      panelClass: type === "Error" ? "text-red-500" : type === "Info" ? "text-blue-500" : "text-green-500",
    });
  }
}