import { Injectable } from "@angular/core";
import { Router, Resolve, RouterStateSnapshot, ActivatedRouteSnapshot } from "@angular/router";
import { Observable, throwError } from "rxjs";
import { catchError } from "rxjs/operators";
import { DepartmentService } from "./department.service";

@Injectable({
  providedIn: "root",
})
export class DepartmentResolver implements Resolve<any> {
  constructor(private _departmentService: DepartmentService) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._departmentService.getDepartments();
  }
}

@Injectable({
  providedIn: "root",
})
export class EditDepartmentResolver implements Resolve<any> {
  constructor(private _departmentService: DepartmentService, private _router: Router) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    this._departmentService.clrDepartment();
    return this._departmentService.getDepartmentById(route.paramMap.get("id")).pipe(
      catchError((error) => {
        this._router.navigateByUrl("/department");
        return throwError(error);
      })
    );
  }
}

@Injectable({
  providedIn: "root",
})
export class DepartmentDetailResolver implements Resolve<any> {
  constructor(private _departmentService: DepartmentService, private _router: Router) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._departmentService.getDepartmentOverview(route.paramMap.get("id")).pipe(
      catchError((error) => {
        this._router.navigateByUrl("/department");
        return throwError(error);
      })
    );
  }
}
