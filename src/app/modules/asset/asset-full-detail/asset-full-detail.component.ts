import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { catchError, finalize, takeUntil } from 'rxjs/operators';
import { of } from 'rxjs';
import { AssetService } from 'src/app/core/asset/asset.service';
import { IAsset } from 'src/app/core/asset/asset.types';
import { ITicket } from 'src/app/core/ticket/ticket.types';
import { BasicService } from 'src/app/core/basic/basic.service';
import { IBranch } from 'src/app/core/branch/branch.types';
import { assetStatusLabel, BookValue, formatINR, personName, straightLineBookValue } from 'src/app/modules/shared/ui/status';

@Component({
  selector: 'app-asset-full-detail',
  templateUrl: './asset-full-detail.component.html',
  styleUrls: ['./asset-full-detail.component.scss']
})
export class AssetFullDetailComponent implements OnInit, OnDestroy {
  asset: IAsset | null = null;
  tickets: ITicket[] = [];
  isLoading = true;
  isLoadingTickets = true;
  loadError = false;
  ticketsError = false;
  private _unsubscribeAll: Subject<void> = new Subject<void>();

  constructor(
    private _route: ActivatedRoute,
    private _router: Router,
    private _assetService: AssetService,
    private _basicService: BasicService
  ) { }

  ngOnInit(): void {
    this._route.params.pipe(takeUntil(this._unsubscribeAll)).subscribe(params => {
      const assetId = params.id;
      if (assetId) {
        this.loadAssetDetails(assetId);
      }
    });
  }

  ngOnDestroy(): void {
    this._unsubscribeAll.next();
    this._unsubscribeAll.complete();
  }

  reload(): void {
    const id = this.asset?._id || this._route.snapshot.params.id;
    if (id) this.loadAssetDetails(id);
  }

  loadAssetDetails(assetId: string): void {
    this.isLoading = true;
    this.loadError = false;
    this._assetService.getAssetDetailsById(assetId)
      .pipe(
        takeUntil(this._unsubscribeAll),
        catchError(() => {
          this.loadError = true;
          this.asset = null;
          return of(null);
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe((asset) => {
        if (!asset) return;
        this.asset = asset;
        this.loadAssetTickets(assetId, asset.assetCode, this.getSerialNumber(asset));
      });
  }

  loadAssetTickets(assetId: string, assetCode?: string, serialNumber?: string): void {
    this.isLoadingTickets = true;
    this.ticketsError = false;
    this._assetService.getAssetTickets(assetId, assetCode, serialNumber)
      .pipe(
        takeUntil(this._unsubscribeAll),
        catchError(() => {
          this.ticketsError = true;
          return of([] as ITicket[]);
        }),
        finalize(() => {
          this.isLoadingTickets = false;
        })
      )
      .subscribe((tickets) => {
        this.tickets = tickets || [];
      });
  }

  get bookValue(): BookValue | null {
    if (!this.asset) return null;
    const cost = this.asset.purchaseCost;
    if (cost == null || cost === undefined) return null;
    return straightLineBookValue(
      Number(cost),
      this.asset.purchaseDate,
      this.asset.usefulLifeMonths ?? 36
    );
  }

  get hasCostData(): boolean {
    return this.asset?.purchaseCost != null && !isNaN(Number(this.asset.purchaseCost));
  }

  get purchaseCostLabel(): string {
    if (!this.hasCostData) return '—';
    return formatINR(Number(this.asset.purchaseCost));
  }

  get bookValueLabel(): string {
    if (!this.bookValue) return '—';
    return formatINR(this.bookValue.value);
  }

  get statusLabel(): string {
    if (!this.asset) return '—';
    return assetStatusLabel(this.asset.allocationStatus) || '—';
  }

  get ticketsCountLabel(): string {
    if (this.ticketsError) return '—';
    return String(this.tickets.length);
  }

  get assetDisplayName(): string {
    if (!this.asset) return '';
    if (this.asset.type === 'laptop' || this.asset.type === 'pc' || this.asset.type === 'server') {
      return this.asset[this.asset.type]?.system?.model || this.asset.name || this.asset.assetCode || 'Asset';
    }
    return this.asset.name || this.asset.assetCode || 'Asset';
  }

  getSerialNumber(asset: IAsset): string | undefined {
    if (asset.type === 'laptop' || asset.type === 'pc' || asset.type === 'server') {
      return asset[asset.type]?.system?.serial;
    }
    return asset.sr_no;
  }

  getBranchName(branch: string | Partial<IBranch>): string {
    if (branch) return typeof branch === 'object' ? branch.name : '-';
    return '—';
  }

  getBranchShortCode(branch: string | Partial<IBranch>): string {
    if (branch) return typeof branch === 'object' ? branch.branchCode : '-';
    return '—';
  }

  getCurrentUser(asset: IAsset): string {
    return personName(asset.allocationToUserId) || '—';
  }

  getPreviousUser(asset: IAsset): string {
    return personName(asset.perviousUser) || '—';
  }

  getLogo(): string {
    if (!this.asset) return '';
    return this._basicService.getAppropriateBrandLogo(
      this.asset.laptop?.system?.model ?? this.asset.type ?? ''
    );
  }

  getProcessorLogo(): string {
    if (!this.asset?.laptop?.cpu?.brand) return '';
    return this._basicService.getAppropriateCPULogo(this.asset.laptop.cpu.brand);
  }

  formatDuration(days: number, hours: number, minutes: number): string {
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
    if (minutes > 0 && days === 0) parts.push(`${minutes} minute${minutes > 1 ? 's' : ''}`);
    return parts.length > 0 ? parts.join(', ') : 'Less than a minute';
  }

  getTicketRequesterName(ticket: ITicket): string {
    return personName(ticket.requestFromUserId) || '—';
  }

  getTicketAssignedToName(ticket: ITicket): string {
    return personName(ticket.assignedToUserId) || '—';
  }

  openTicket(ticketId: string): void {
    this._router.navigate([`/ticket/${ticketId}`]);
  }

  goBack(): void {
    this._router.navigate(['/asset']);
  }

  isWarrantyValid(endAt: string | Date): boolean {
    if (!endAt) return false;
    return new Date(endAt) > new Date();
  }

  getWarrantyIcon(endAt: string | Date): string {
    return this.isWarrantyValid(endAt) ? 'lucide:circle-check' : 'lucide:circle-alert';
  }
}