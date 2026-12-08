import { Component } from "@angular/core";
import { ThemeMode, ThemeService } from "src/app/core/theme/theme.service";

@Component({
  selector: "app-theme-toggler",
  templateUrl: "./theme-toggler.component.html",
  styleUrls: ["./theme-toggler.component.scss"],
})
export class ThemeTogglerComponent {
  readonly modes: { value: ThemeMode; label: string }[] = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
  ];

  constructor(public theme: ThemeService) {}
}