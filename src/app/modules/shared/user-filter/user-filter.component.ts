import { COMMA, ENTER } from "@angular/cdk/keycodes";
import { Component, ElementRef, OnInit, ViewChild } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { MatAutocompleteSelectedEvent } from "@angular/material/autocomplete";
import { Observable } from "rxjs";
import { map, startWith } from "rxjs/operators";

@Component({
  selector: "app-user-filter",
  templateUrl: "./user-filter.component.html",
  styleUrls: ["./user-filter.component.scss"],
})
export class UserFilterComponent implements OnInit {
  removableFilter = true;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  filters: string[] = [];
  filterCtrl: UntypedFormControl = new UntypedFormControl("");
  filteredFilters: Observable<string[]>;
  private readonly _suggestions = ["Level 1", "Level 2", "Level 3", "IT", "Operations"];

  @ViewChild("filterInput", { static: false })
  filterInput: ElementRef<HTMLInputElement>;

  ngOnInit(): void {
    this.filteredFilters = this.filterCtrl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterSuggestions(typeof value === "string" ? value : ""))
    );
  }

  removeFilter(filter: string): void {
    const index = this.filters.indexOf(filter);
    if (index >= 0) {
      this.filters.splice(index, 1);
    }
  }

  selectedFilter(event: MatAutocompleteSelectedEvent): void {
    const value = event.option.viewValue;
    if (this.filters.includes(value)) {
      return;
    }
    this.filters.push(value);
    if (this.filterInput) {
      this.filterInput.nativeElement.value = "";
    }
    this.filterCtrl.setValue("");
  }

  private _filterSuggestions(value: string): string[] {
    const needle = value.trim().toLowerCase();
    const pool = this._suggestions.filter((s) => !this.filters.includes(s));
    if (!needle) {
      return pool;
    }
    return pool.filter((s) => s.toLowerCase().includes(needle));
  }
}