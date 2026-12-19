import { Injectable } from "@angular/core";
import { Router, Resolve, RouterStateSnapshot, ActivatedRouteSnapshot } from "@angular/router";
import { forkJoin, Observable, of, throwError } from "rxjs";
import { catchError } from "rxjs/operators";
import { BranchService } from "../branch/branch.service";
import { DepartmentService } from "../department/department.service";
import { UserService } from "../user/user.service";
import { readListQuery } from "../list-query";
import { UamService } from "./uam.service";

@Injectable({
    providedIn: "root",
})
export class UamResolver implements Resolve<any> {
    constructor(private _uamService: UamService) { }
    resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any>
    {
        const list = readListQuery(route.queryParamMap, ["status", "branch", "departmentId"]);
        return this._uamService.getUAMS(
            list.page,
            list.limit,
            list.q,
            "",
            "",
            list.order,
            list.sort,
            { status: list.filters.status, branch: list.filters.branch, departmentId: list.filters.departmentId }
        );
    }
}

@Injectable({
    providedIn: "root",
})
export class CreateUAMResolver implements Resolve<any> {
    constructor(
        private _userService: UserService,
        private _uamService: UamService,
        private _departmentService: DepartmentService,
        private _branchService: BranchService
    ) { }
    resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any>
    {
        this._uamService.clrUAM();
        return forkJoin([
            this._userService.getUsers(),
            this._branchService.getBranchs(),
            this._departmentService.getDepartments(),
        ]);
    }
}

@Injectable({
    providedIn: "root",
})
export class EditUAMResolver implements Resolve<any> {
    constructor(private _uamService: UamService, private _router: Router) { }
    resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any>
    {
        this._uamService.clrUAM();
        return forkJoin([
            this._uamService.getUAMById(route.paramMap.get("id")).pipe(
                catchError(
                    // Asset with ID not found
                    (error) =>
                    {
                        // Get the parent url
                        const parentUrl = state.url.split("/").slice(0, -1).join("/");

                        // Navigate to there
                        this._router.navigateByUrl(parentUrl);

                        // Throw an error
                        return throwError(error);
                    }
                )
            ),
        ]);
    }
}
