import { Injectable } from "@angular/core";
import { Router, Resolve, RouterStateSnapshot, ActivatedRouteSnapshot } from "@angular/router";
import { Observable, throwError } from "rxjs";
import { catchError } from "rxjs/operators";
import { BranchService } from "./branch.service";

@Injectable({
  providedIn: "root",
})
export class BranchResolver implements Resolve<any> {
  constructor(private _branchService: BranchService) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._branchService.getBranchs();
  }
}

@Injectable({
  providedIn: "root",
})
export class EditBranchResolver implements Resolve<any> {
  constructor(private _branchService: BranchService, private _router: Router) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    this._branchService.clrBranch();
    return this._branchService.getBranchById(route.paramMap.get("id")).pipe(
      catchError((error) => {
        this._router.navigateByUrl("/branch");
        return throwError(error);
      })
    );
  }
}

@Injectable({
  providedIn: "root",
})
export class BranchDetailResolver implements Resolve<any> {
  constructor(private _branchService: BranchService, private _router: Router) {}
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._branchService.getBranchOverview(route.paramMap.get("id")).pipe(
      catchError((error) => {
        this._router.navigateByUrl("/branch");
        return throwError(error);
      })
    );
  }
}
