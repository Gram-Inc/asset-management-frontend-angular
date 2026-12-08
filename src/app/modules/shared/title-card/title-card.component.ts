import { Component, Input, OnInit } from "@angular/core";

@Component({
  selector: "title-card",
  templateUrl: "./title-card.component.html",
  styleUrls: ["./title-card.component.scss"],
})
export class TitleCardComponent implements OnInit {
  /** @deprecated Use tone; kept for existing bindings */
  @Input() icon: string;
  @Input() title: string;
  @Input() value: number | string;
  /** @deprecated Token styling is handled via tone */
  @Input() bgColor?: string;
  /** @deprecated Token styling is handled via tone */
  @Input() color?: string;
  @Input() tone: "default" | "warning" = "default";

  ngOnInit(): void {
    if (this.color?.includes("orange") || this.bgColor?.includes("orange")) {
      this.tone = "warning";
    }
  }
}