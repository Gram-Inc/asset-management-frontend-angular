import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from "@angular/core";
import { UntypedFormControl, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { EMPTY, Subject } from "rxjs";
import { catchError, finalize, take, takeUntil } from "rxjs/operators";
import { AuditService } from "src/app/core/audit/audit.service";
import { IAudit, IAuditAsset } from "src/app/core/audit/audit.types";
import { AuthService } from "src/app/core/auth/auth.service";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";

type BarcodeDetectorLike = {
  detect(image: ImageBitmapSource): Promise<{ rawValue: string }[]>;
};

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

@Component({
  selector: "app-audit-scanner",
  templateUrl: "./scanner.component.html",
  styleUrls: ["./scanner.component.scss"],
})
export class AuditScannerComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild("videoEl") videoEl?: ElementRef<HTMLVideoElement>;

  audit: IAudit | null = null;
  assets: IAuditAsset[] = [];
  isLoading = true;
  loadError = false;
  scanBusy = false;
  completing = false;
  cameraActive = false;
  cameraError = false;
  barcodeSupported = false;
  manualOnly = false;
  lastScanMessage = "";
  lastScanOk = true;
  manualCode = new UntypedFormControl("", Validators.required);
  showManual = false;

  private auditId: string | null = null;
  private _destroy$ = new Subject<void>();
  private _stream: MediaStream | null = null;
  private _detector: BarcodeDetectorLike | null = null;
  private _scanFrame = 0;
  private _lastCode = "";
  private _lastCodeAt = 0;

  constructor(
    private _route: ActivatedRoute,
    private _router: Router,
    private _auditService: AuditService,
    private _authService: AuthService,
    private _confirmation: OwnureConfirmationService
  ) {}

  ngOnInit(): void {
    this.auditId = this._route.snapshot.paramMap.get("id");
    if (!this.auditId) {
      this._router.navigate(["/audit/scan"]);
      return;
    }

    this.barcodeSupported = typeof window.BarcodeDetector !== "undefined";

    this._authService
      .checkRole("level2")
      .pipe(take(1))
      .subscribe((isLevel2) => {
        if (!isLevel2) {
          this._router.navigate(["/audit"]);
          return;
        }
        this.loadAudit();
      });
  }

  ngAfterViewInit(): void {
    if (this.barcodeSupported) {
      try {
        this._detector = new window.BarcodeDetector!({
          formats: ["qr_code", "code_128", "code_39", "ean_13", "ean_8"],
        });
      } catch {
        this.manualOnly = true;
      }
    } else {
      this.manualOnly = true;
    }
  }

  ngOnDestroy(): void {
    this.stopCamera();
    this._destroy$.next();
    this._destroy$.complete();
  }

  loadAudit(): void {
    if (!this.auditId) return;
    this.isLoading = true;
    this.loadError = false;
    this._auditService
      .getAuditForMobile(this.auditId)
      .pipe(
        takeUntil(this._destroy$),
        catchError(() => {
          this.loadError = true;
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
        })
      )
      .subscribe((payload) => {
        this.audit = payload.audit;
        this.assets = payload.assets || [];
        if (this.audit?.isClosed) {
          this._router.navigate(["/audit", this.auditId]);
          return;
        }
        if (!this.manualOnly) {
          void this.startCamera();
        }
      });
  }

  async startCamera(): Promise<void> {
    if (!this.videoEl?.nativeElement || !navigator.mediaDevices?.getUserMedia) {
      this.cameraError = true;
      this.manualOnly = true;
      return;
    }
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      const video = this.videoEl.nativeElement;
      video.srcObject = this._stream;
      await video.play();
      this.cameraActive = true;
      this.cameraError = false;
      this.scanLoop();
    } catch {
      this.cameraError = true;
      this.manualOnly = true;
      this.stopCamera();
    }
  }

  stopCamera(): void {
    if (this._scanFrame) {
      cancelAnimationFrame(this._scanFrame);
      this._scanFrame = 0;
    }
    if (this._stream) {
      this._stream.getTracks().forEach((t) => t.stop());
      this._stream = null;
    }
    this.cameraActive = false;
  }

  private scanLoop(): void {
    if (!this._detector || !this.videoEl?.nativeElement || !this.cameraActive) {
      return;
    }
    const video = this.videoEl.nativeElement;
    this._detector
      .detect(video)
      .then((codes) => {
        if (codes?.length) {
          this.onBarcode(codes[0].rawValue);
        }
      })
      .catch(() => {});
    this._scanFrame = requestAnimationFrame(() => this.scanLoop());
  }

  onBarcode(raw: string): void {
    const code = (raw || "").trim();
    if (!code || this.scanBusy) return;
    const now = Date.now();
    if (code === this._lastCode && now - this._lastCodeAt < 2500) {
      return;
    }
    this._lastCode = code;
    this._lastCodeAt = now;
    this.submitScan({ assetCode: code });
  }

  submitManual(): void {
    if (this.manualCode.invalid || this.scanBusy) return;
    const code = (this.manualCode.value || "").trim();
    if (!code) return;
    this.submitScan({ assetCode: code });
  }

  submitScan(payload: { assetCode: string }): void {
    if (!this.auditId || this.scanBusy) return;
    this.scanBusy = true;
    this._auditService
      .scanAuditAsset(this.auditId, payload)
      .pipe(
        takeUntil(this._destroy$),
        finalize(() => {
          this.scanBusy = false;
        })
      )
      .subscribe({
        next: (updated) => {
          this.lastScanOk = true;
          this.lastScanMessage = this.assetLabel(updated) + " scanned";
          this.manualCode.setValue("");
          this.refreshProgress();
        },
        error: (err) => {
          this.lastScanOk = false;
          const msg = err?.error?.message;
          this.lastScanMessage = Array.isArray(msg)
            ? msg.join(" ")
            : msg || "Could not scan this asset. Check the code and try again.";
        },
      });
  }

  refreshProgress(): void {
    if (!this.auditId) return;
    this._auditService
      .getAuditForMobile(this.auditId)
      .pipe(takeUntil(this._destroy$))
      .subscribe((payload) => {
        this.audit = payload.audit;
        this.assets = payload.assets || [];
      });
  }

  completeAudit(): void {
    if (!this.audit?._id || this.audit.isClosed || this.completing) return;
    const unscanned =
      (this.audit.totalAssets || 0) - (this.audit.scannedAssets || 0);
    const run = () => {
      this.completing = true;
      this.stopCamera();
      this._auditService
        .completeAuditFromMobile(this.audit!._id!, { forceComplete: true })
        .pipe(
          finalize(() => {
            this.completing = false;
          })
        )
        .subscribe({
          next: () => {
            this._router.navigate(["/audit"]);
          },
        });
    };

    if (unscanned > 0) {
      this._confirmation
        .open({
          title: "Complete audit?",
          message: `${unscanned} asset${unscanned === 1 ? " is" : "s are"} not scanned and will be marked as missing.`,
          icon: { name: "lucide:clipboard-check", color: "warning" },
          actions: { confirm: { label: "Complete audit", color: "primary" } },
        })
        .afterClosed()
        .pipe(take(1))
        .subscribe((result) => {
          if (result === "confirmed") run();
        });
      return;
    }
    run();
  }

  progressPct(): number {
    if (!this.audit?.totalAssets) return 0;
    return Math.round(
      ((this.audit.scannedAssets || 0) / this.audit.totalAssets) * 100
    );
  }

  get pendingAssets(): IAuditAsset[] {
    return this.assets.filter((a) => !a.isScanned && !a.isMissing);
  }

  pendingCount(): number {
    return this.pendingAssets.length;
  }

  assetLabel(asset: IAuditAsset): string {
    if (asset.assetId && typeof asset.assetId === "object") {
      return asset.assetId.name || asset.assetId.assetCode || "Asset";
    }
    return "Asset";
  }

  toggleManual(): void {
    this.showManual = !this.showManual;
  }
}