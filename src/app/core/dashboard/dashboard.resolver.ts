import { Injectable } from "@angular/core";
import { Router, Resolve, RouterStateSnapshot, ActivatedRouteSnapshot } from "@angular/router";
import { Observable, of } from "rxjs";
import { catchError } from "rxjs/operators";
import { DashboardService } from "./dashboard.service";

@Injectable({
  providedIn: "root",
})
export class DashboardResolver implements Resolve<any> {
  constructor(private _dashboardService: DashboardService) {}
  /** A failed load still opens the page, which shows an error state with a retry. */
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._dashboardService.getDashboardData().pipe(catchError(() => of(null)));
  }
}
