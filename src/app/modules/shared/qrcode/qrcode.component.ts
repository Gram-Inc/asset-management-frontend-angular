import
{
   ChangeDetectorRef,
   Component,
   Input,
   OnInit,
} from "@angular/core";
import * as QRCode from "qrcode";
import { QrService } from "src/app/core/qr/qr.service";

@Component({
   selector: "app-qrcode",
   templateUrl: "./qrcode.component.html",
   styles: [
      `
      .ow-qr-tile {
        position: relative;
        display: inline-block;
        margin: 4px;
      }
      .ow-qr-hit {
        position: absolute;
        inset: 0;
        z-index: 1;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: transparent;
        cursor: pointer;
      }
      .ow-qr-hit:hover {
        background: color-mix(in srgb, var(--brand) 8%, transparent);
        border-color: var(--ring);
      }
      .ow-qr-tile img {
        display: block;
        border-radius: 10px;
      }
      `,
   ],
})
export class QrcodeComponent implements OnInit
{
   src: string;
   @Input("id") id: string;

   constructor(private _changeDetectorRef: ChangeDetectorRef, private _qrService: QrService) { }

   async ngOnInit()
   {
      try
      {
         this.src = await QRCode.toDataURL(this.id, { errorCorrectionLevel: "M" });
         this._changeDetectorRef.detectChanges();
      } catch
      {
         this.src = "";
         this._changeDetectorRef.detectChanges();
      }
   }

   printQR(): void
   {
      this._qrService.printQR(this.id ?? "");
   }
}