import {
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  ViewEncapsulation,
} from "@angular/core";
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { PageEvent } from "@angular/material/paginator";
import { ActivatedRoute, Router } from "@angular/router";
import { Observable, of, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { ListQuery, readListQuery, writeListQuery } from "src/app/core/list-query";
import { IPagination } from "src/app/core/asset/asset.types";
import { AuthService } from "src/app/core/auth/auth.service";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { Tone } from "src/app/modules/shared/ui/status";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

@Component({
  selector: "user-list",
  templateUrl: "./user-list.component.html",
  styleUrls: ["./user-list.component.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class UserListComponent implements OnInit, OnDestroy {

  private _unsubscribeAll: Subject<void> = new Subject<void>();
  users$: Observable<IUser[]>;
  users: IUser[] = [];
  pagination: IPagination;
  flashMessage: "success" | "error" | null = null;
  selectedAssetForm: UntypedFormGroup;
  isLoading = false;
  loadError = false;
  searchCtrl: UntypedFormControl = new UntypedFormControl("");
  private listQuery: ListQuery = { q: "", page: 1, limit: 10, sort: "", order: "", filters: {} };

  constructor(
    private _userService: UserService,
    private _formBuilder: UntypedFormBuilder,
    private _changeDetectorRef: ChangeDetectorRef,
    private _ownureConfirmationService: OwnureConfirmationService,
    private _matDialog: MatDialog,
    private _permissionService: PermissionService,
    private _authService: AuthService,
    private _snackBar: MatSnackBar,
    private _route: ActivatedRoute,
    private _router: Router
  ) {}

  ngOnInit(): void {
    this.users$ = this._userService.users$;
    this._userService.users$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((users) => {
        this.users = users ?? [];
        this._changeDetectorRef.markForCheck();
      });

    this._route.queryParamMap
      .pipe(
        tap((params) => {
          this.listQuery = readListQuery(params, ["branch", "departmentId", "role", "joinedWithin"]);
        }),
        switchMap(() => this._fetchUsers()),
        takeUntil(this._unsubscribeAll)
      )
      .subscribe();

    this._userService.pagination$
      .pipe(takeUntil(this._unsubscribeAll))
      .subscribe((paginationResponse: IPagination) => (this.pagination = paginationResponse));
  }

  onPage(event: PageEvent): void {
    writeListQuery(this._router, this._route, {
      page: event.pageIndex + 1,
      limit: event.pageSize,
    });
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  retryLoad(): void {
    this._fetchUsers().subscribe();
  }

  roleTone(role: string): Tone {
    if (role === "level1") return "info";
    if (role === "level2") return "warning";
    return "neutral";
  }

  roleLabel(role: string): string {
    if (role === "level1") return "Level 1";
    if (role === "level2") return "Level 2";
    return "Level 3";
  }

  trackByFn(index: number, item: IUser): string | number {
    return item._id || index;
  }

  getBranchShortCode(obj: unknown): string {
    if (obj && typeof obj === "object" && "branchCode" in (obj as object)) {
      return String((obj as { branchCode?: string }).branchCode ?? "-");
    }
    return "—";
  }

  getUserName(user: IUser): string {
    if (user.firstName && user.lastName) {
      if (user.firstName?.toUpperCase() === user.lastName?.toUpperCase()) return user.firstName;
      return `${user.firstName} ${user.lastName}`;
    }
    return "N/A";
  }

  getDepartmentCode(user: IUser): string {
    if (user.departmentId && typeof user.departmentId === "object") return user.departmentId.name;
    return "—";
  }

  resetPassword(user: IUser): void {
    const pas = prompt("Enter new password", "");
    if (pas && pas.trim()) {
      this._authService.resetPassword({ id: user._id, password: pas }).subscribe((_) => {
        this.openSnackBar("Success", _.message);
      });
    }
  }

  openSnackBar(type: "Error" | "Info" | "Success", msg: string): void {
    this._snackBar.open(msg, "Close", {
      duration: 3000,
      verticalPosition: "top",
      horizontalPosition: "center",
      panelClass: type === "Error" ? "text-red-500" : type === "Info" ? "text-blue-500" : "text-green-500",
    });
  }

  canEdit(): Observable<boolean> {
    return this._permissionService.checkCurrentUserPermission(ModuleTypes.User).pipe(
      switchMap((value) => {
        if (value === AccessType.ReadWrite || value === AccessType.FullAccess) return of(true);
        return of(false);
      })
    );
  }

  private _fetchUsers() {
    this.isLoading = true;
    this.loadError = false;
    const list = this.listQuery;
    return this._userService.getUsers(list.page, list.limit, list.q, {
      branch: list.filters.branch,
      departmentId: list.filters.departmentId,
      role: list.filters.role,
      joinedWithin: list.filters.joinedWithin,
      sort: list.sort,
      order: list.order,
    }).pipe(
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