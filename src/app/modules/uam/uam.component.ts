import { Component } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { Observable, of } from "rxjs";
import { switchMap } from "rxjs/operators";
import { PermissionService } from "src/app/core/auth/permission.service";
import { AccessType, ModuleTypes } from "src/app/core/auth/permission.types";

@Component({
   selector: "app-uam",
   templateUrl: "./uam.component.html",
   styleUrls: ["./uam.component.scss"],
})
export class UamComponent
{
   searchCtrl: UntypedFormControl = new UntypedFormControl("");

   constructor(private _permissionService: PermissionService) { }

   canCreate(): Observable<boolean>
   {
      return this._permissionService.checkCurrentUserPermission(ModuleTypes.UAM).pipe(
         switchMap((value) =>
         {
            if (value === AccessType.ReadWrite || value === AccessType.FullAccess) return of(true);
            return of(false);
         })
      );
   }
}