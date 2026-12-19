import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable, of, throwError } from "rxjs";
import { filter, map, switchMap, take, tap } from "rxjs/operators";
import { environment } from "src/environments/environment";
import { IPagination } from "../asset/asset.types";
import { IDTO } from "../dto/dto.types";
import { IUAM } from "./uam.types";

@Injectable({
   providedIn: "root",
})
export class UamService
{
   private _baseUrl = environment.baseUrl;

   private _uams: BehaviorSubject<IUAM[] | null> = new BehaviorSubject<IUAM[]>([]);
   private _uam: BehaviorSubject<IUAM | null> = new BehaviorSubject<IUAM | null>(null);

   private _pagination: BehaviorSubject<IPagination | null> = new BehaviorSubject<IPagination | null>(null);

   constructor(private _httpClient: HttpClient) { }

   /**
   Getter For UAMS
   */
   get uams$(): Observable<IUAM[]>
   {
      return this._uams.asObservable();
   }

   /**
   Getter For Pagination
   */
   get pagination$(): Observable<IPagination>
   {
      return this._pagination.asObservable();
   }

   /**
   Getter For UAM
   */
   get uam$(): Observable<IUAM>
   {
      return this._uam.asObservable();
   }

   clrUAM()
   {
      this._uam.next(null);
   }

   createUAM(uam: IUAM): Observable<IUAM>
   {
      delete uam._id;
      return this.uams$.pipe(
         take(1),
         switchMap((uams) =>
            this._httpClient.post(`${this._baseUrl}/user-access-management`, uam).pipe(
               map((newUAM: IDTO) =>
               {
                  this._uams.next([...uams, newUAM.data]);
                  return newUAM.data;
               })
            )
         )
      );
   }

   /**
    * @param page
    * @param limit
    * @param searchText
    */
   getUAMS(
      page: number = 1,
      limit: number = 10,
      searchText: string = "",
      type: string = "",
      allocationStatus: string = "",
      order: "asc" | "desc" | "" = "",
      sort: string = "",
      extra?: { status?: string; branch?: string; departmentId?: string }
   ): Observable<IDTO>
   {
      const params: Record<string, string> = {
         page: "" + page,
         limit: "" + limit,
      };
      if (searchText) params.searchText = searchText;
      if (type) params.type = type;
      if (allocationStatus) params.allocationStatus = allocationStatus;
      if (extra?.status) params.status = extra.status;
      if (extra?.branch) params.branch = extra.branch;
      if (extra?.departmentId) params.departmentId = extra.departmentId;
      if (sort) {
         params.sort = sort;
         params.order = order || "desc";
      }
      return this._httpClient
         .get<IDTO>(`${this._baseUrl}/user-access-management/paginate`, {
            params,
         })
         .pipe(
            tap((response: IDTO) =>
            {
               this._uams.next(response.data);
               let _pg: IPagination = {
                  limit: response.limit,
                  page: response.page - 1, //@badalkhatri
                  totalPage: response.totalPage,
                  totalData: response.totaldata,
               };
               this._pagination.next(_pg);
            })
         );
   }

   getUAMById(id: string): Observable<IUAM>
   {
      return this._httpClient.get<IDTO>(`${this._baseUrl}/user-access-management/${id}`).pipe(
         map((response) =>
         {
            const uam = response.data;
            this._uam.next(uam);
            return uam;
         }),
         switchMap((uam) =>
         {
            if (!uam)
            {
               return throwError("Could not found UAM with id of " + id + "!");
            }

            return of(uam);
         })
      );
   }

   /**
    * Update UAM
    *
    * @param _id
    * @param uam
    */
   updateAsset(_id: string, uam: IUAM): Observable<any>
   {
      return this.uams$.pipe(
         take(1),
         switchMap((uams) =>
            this._httpClient.put<IUAM>(`${this._baseUrl}/user-access-management/${_id}`, uam).pipe(
               map((updatedUAM) =>
               {
                  // Find the index of the updated uam
                  const index = uams.findIndex((uam) => uam._id === _id);

                  // Update the uam
                  uams[index] = updatedUAM;

                  // Update the uams
                  this._uams.next(uams);

                  // Return the updated uam
                  return updatedUAM;
               }),
               switchMap((updatedUAM) =>
                  this.uam$.pipe(
                     take(1),
                     filter((uam) => uam && uam._id === _id),
                     tap(() =>
                     {
                        // Update the uam if it's selected
                        this._uam.next(updatedUAM);

                        // Return the updated uam
                        return updatedUAM;
                     })
                  )
               )
            )
         )
      );
   }

   /**
    * Delete the product
    *
    * @param _id
    */
   deleteUAM(_id: string): Observable<boolean>
   {
      return this.uams$.pipe(
         take(1),
         switchMap((uams) =>
            this._httpClient.delete(`${this._baseUrl}/user-access-management/${_id}`).pipe(
               map((isDeleted: boolean) =>
               {
                  // Find the index of the deleted uam
                  const index = uams.findIndex((uam) => uam._id === _id);

                  // Delete the product
                  uams.splice(index, 1);

                  // Update the uams
                  this._uams.next(uams);

                  // Return the deleted status
                  return isDeleted;
               })
            )
         )
      );
   }

   /** Workflow actions; each returns the updated request and refreshes `uam$`. */
   assignUamNumber(_id: string, uamNumber: string): Observable<IUAM>
   {
      return this._workflow(`assign-uam-number/${_id}`, { uamNumber });
   }

   approveByLineManager(_id: string): Observable<IUAM>
   {
      return this._workflow(`approval-from-line-manager/${_id}`, {});
   }

   closeUam(_id: string, note?: string): Observable<IUAM>
   {
      return this._workflow(`close-uam/${_id}`, note ? { note } : {});
   }

   rejectUam(_id: string, note?: string): Observable<IUAM>
   {
      return this._workflow(`reject-uam/${_id}`, note ? { note } : {});
   }

   private _workflow(path: string, body: object): Observable<IUAM>
   {
      const id = path.split("/").pop() as string;
      return this._httpClient.put<IDTO>(`${this._baseUrl}/user-access-management/${path}`, body).pipe(
         switchMap(() => this.getUAMById(id))
      );
   }
}
