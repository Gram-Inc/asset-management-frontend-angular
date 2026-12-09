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
  /**
   * Not wired to `/dashboard`. That route used to wait here, so Overview stayed on the
   * previous page until GET /dashboard returned. The page now opens immediately and loads itself.
   */
  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<any> {
    return this._dashboardService.getDashboardData().pipe(catchError(() => of(null)));
  }
}
