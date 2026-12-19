import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { BehaviorSubject, Observable, of, ReplaySubject, throwError } from "rxjs";
import { filter, map, switchMap, take, tap } from "rxjs/operators";
import { environment } from "src/environments/environment";
import { IDTO } from "../dto/dto.types";
import { AllocationStatus, IAsset, IAssetTypes, IPagination } from "./asset.types";

@Injectable({
  providedIn: "root",
})
export class AssetService {
  private _baseUrl = environment.baseUrl;

  private _asset: BehaviorSubject<IAsset | null> = new BehaviorSubject<IAsset | null>(null);
  private _assets: BehaviorSubject<IAsset[] | null> = new BehaviorSubject<IAsset[]>([]);
  private _assetTypes: BehaviorSubject<IAssetTypes | null> = new BehaviorSubject<IAssetTypes | null>(null);
  private _pagination: BehaviorSubject<IPagination | null> = new BehaviorSubject<IPagination | null>(null);

  constructor(private _httpClient: HttpClient) {}

  /**
  Getter For Assets
  */
  get assets$(): Observable<IAsset[]> {
    return this._assets.asObservable();
  }

  /**
  Getter For Assets Types
  */
  get assetTypes$(): Observable<IAssetTypes> {
    return this._assetTypes.asObservable();
  }
  /**
  Getter For Pagination
  */
  get pagination$(): Observable<IPagination> {
    return this._pagination.asObservable();
  }

  /**
  Getter For Asset
  */
  get asset$(): Observable<IAsset> {
    return this._asset.asObservable();
  }

  clrAst() {
    this._asset.next(null);
  }

  createAsset(asset: IAsset): Observable<IAsset> {
    return this.assets$.pipe(
      take(1),
      switchMap((asts) =>
        this._httpClient.post(`${this._baseUrl}/asset`, asset).pipe(
          map((newAsset: IDTO) => {
            this._assets.next([...asts, newAsset.data]);
            return newAsset.data;
          })
        )
      )
    );
  }
  /**
   * @param page
   * @param limit
   * @param searchText
   * @param type
   * @param allocationStatus
   */
  getAssets(
    page: number = 1,
    limit: number = 10,
    searchText: string = "",
    type: string = "",
    allocationStatus: string = "",
    order: "asc" | "desc" | "" = "",
    sort: string = "",
    extra?: {
      expiring?: boolean;
      expired?: boolean;
      expiringIn?: number;
      warrantyType?: string;
      branch?: string;
      departmentId?: string;
      category?: string;
    }
  ): Observable<IDTO> {
    const params: { [key: string]: string } = {
      page: "" + page,
      limit: "" + limit,
    };
    if (type) params.type = type;
    if (searchText) params.searchText = searchText;
    if (allocationStatus) params.allocationStatus = allocationStatus;
    if (extra?.branch) params.branch = extra.branch;
    if (extra?.departmentId) params.departmentId = extra.departmentId;
    if (extra?.category) params.category = extra.category;
    if (sort) {
      params.sort = sort;
      params.order = order || "desc";
    }
    if (extra?.expiring) {
      params.expiring = "true";
      params.expiringIn = "" + (extra.expiringIn || 30);
    }
    if (extra?.expired) {
      params.expired = "true";
      params.expiringIn = "" + (extra.expiringIn || 30);
    }
    if (extra?.warrantyType) {
      params.warrantyType = extra.warrantyType;
    }

    return this._httpClient
      .get<IDTO>(`${this._baseUrl}/asset/paginate`, {
        params,
      })
      .pipe(
        tap((response: IDTO) => {
          this._assets.next(response.data);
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

  getAssetById(id: string): Observable<IAsset> {
    return this._httpClient.get<IDTO>(`${this._baseUrl}/asset/${id}`).pipe(
      map((response: IDTO) => {
        const asset = response.data;
        this._asset.next(asset);
        return asset;
      })
    );
  }

  getAssetDetailsById(id: string): Observable<IAsset> {
    return this.getAssetById(id);
  }

  assignAssetToUser(assetId: string, userId: string): Observable<IAsset> {
    return this.assets$.pipe(
      take(1),
      switchMap((assets) =>
        this._httpClient.put<IDTO>(`${this._baseUrl}/asset/${assetId}/user/${userId}/assign`, "").pipe(
          map((response) => {
            // Find the index of the updated asset
            const index = assets.findIndex((ast) => ast._id === assetId);

            // Update the asset
            assets[index] = response.data;

            // Update the assets
            this._assets.next(assets);

            // Return the updated asset
            return response.data;
          })
        )
      )
    );
  }

  changeAllocationStatus(assetId: string, allocationStatus: AllocationStatus): Observable<IAsset> {
    return this.assets$.pipe(
      take(1),
      switchMap((assets) =>
        this._httpClient
          .put<IDTO>(`${this._baseUrl}/asset/${assetId}/update-allocation-status/${allocationStatus}`, "")
          .pipe(
            map((response) => {
              // Find the index of the updated asset
              const index = assets.findIndex((ast) => ast._id === assetId);

              // Update the asset
              assets[index] = response.data;

              // Update the assets
              this._assets.next(assets);

              // Return the updated asset
              return response.data;
            })
          )
      )
    );
  }
  /**
   * Update product
   *
   * @param _id
   * @param asset
   */
  updateAsset(_id: string, asset: IAsset): Observable<IAsset> {
    return this.assets$.pipe(
      take(1),
      switchMap((assets) =>
        this._httpClient.put<IDTO>(`${this._baseUrl}/asset/${_id}`, asset).pipe(
          map((response) => {
            // Find the index of the updated asset
            const index = assets.findIndex((ast) => ast._id === _id);

            // Update the asset
            assets[index] = response.data;

            // Update the assets
            this._assets.next(assets);

            // Return the updated asset
            return response.data;
          }),
          switchMap((updatedAsset) =>
            this.asset$.pipe(
              take(1),
              filter((item) => item && item._id === _id),
              tap(() => {
                // Update the asset if it's selected
                this._asset.next(updatedAsset);

                // Return the updated asset
                return updatedAsset;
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
  deleteAsset(_id: string): Observable<boolean> {
    return this.assets$.pipe(
      take(1),
      switchMap((assets) =>
        this._httpClient.delete(`${this._baseUrl}/asset/${_id}`).pipe(
          map((isDeleted: boolean) => {
            // Find the index of the deleted asset
            const index = assets.findIndex((item) => item._id === _id);

            // Delete the product
            assets.splice(index, 1);

            // Update the assets
            this._assets.next(assets);

            // Return the deleted status
            return isDeleted;
          })
        )
      )
    );
  }

  //Get All Asset Tpyes field
  getAssetTyes() {
    return this._httpClient.get<IDTO>(`${this._baseUrl}/asset-type/types`).pipe(
      tap((response: IDTO) => {
        this._assetTypes.next(response.data);
      })
    );
  }

  convertGBtoBytes(value: any) {
    return Number.parseInt(value) * 1073741824;
  }

  getAssetTickets(assetId: string, assetCode?: string, serialNumber?: string): Observable<any[]> {
    const params: any = {};
    if (assetCode) params.assetCode = assetCode;
    if (serialNumber) params.serialNumber = serialNumber;

    return this._httpClient.get<IDTO>(`${this._baseUrl}/ticketing/asset/${assetId}`, { params }).pipe(
      map((response: IDTO) => response.data || [])
    );
  }

  getAssetsByUserId(userId: string): Observable<IAsset[]> {
    return this._httpClient.get<IDTO>(`${this._baseUrl}/asset/user/${userId}`).pipe(
      map((response: IDTO) => response.data || [])
    );
  }
}
