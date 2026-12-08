import { HttpErrorResponse } from "@angular/common/http";
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from "@angular/core";
import { FormControl } from "@angular/forms";
import { MatAutocompleteSelectedEvent } from "@angular/material/autocomplete";
import { Observable, of, Subject } from "rxjs";
import { catchError, debounceTime, distinctUntilChanged, map, shareReplay, startWith, switchMap, takeUntil, tap } from "rxjs/operators";
import { AutoCompleteService } from "src/app/core/auto-complete/auto-complete.service";
import { TaskService } from "src/app/core/task/task.service";
import { TaskUser } from "src/app/core/task/task.types";
import { personName } from "../../shared/ui/status";

const MAX_ASSIGNEES = 25;

@Component({
   selector: "task-assignee-picker",
   templateUrl: "./task-assignee-picker.component.html",
   styleUrls: ["./task-assignee-picker.component.scss"],
   changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskAssigneePickerComponent implements OnInit, OnChanges, OnDestroy
{
   @Input() selected: TaskUser[] = [];
   @Input() inputId = "task-assignees";
   @Input() disabled = false;
   @Output() selectedChange = new EventEmitter<TaskUser[]>();

   readonly max = MAX_ASSIGNEES;
   query = new FormControl<string | TaskUser>("");
   options: TaskUser[] = [];
   loading = false;

   private _useDirectory = false;
   private _directory$: Observable<TaskUser[]> | null = null;
   private _destroy$ = new Subject<void>();

   constructor(
      private _autoComplete: AutoCompleteService,
      private _taskService: TaskService,
      private _cdr: ChangeDetectorRef
   ) { }

   ngOnInit(): void
   {
      this.query.valueChanges
         .pipe(
            startWith(""),
            map((v) => (typeof v === "string" ? v.trim() : "")),
            debounceTime(250),
            distinctUntilChanged(),
            tap(() =>
            {
               this.loading = true;
               this._cdr.markForCheck();
            }),
            switchMap((q) => this._search(q)),
            takeUntil(this._destroy$)
         )
         .subscribe((users) =>
         {
            const taken = new Set(this.selected.map((u) => u._id));
            this.options = users.filter((u) => !taken.has(u._id));
            this.loading = false;
            this._cdr.markForCheck();
         });
   }

   ngOnChanges(changes: SimpleChanges): void
   {
      if (changes.disabled)
      {
         if (this.disabled) this.query.disable({ emitEvent: false });
         else this.query.enable({ emitEvent: false });
      }
   }

   ngOnDestroy(): void
   {
      this._destroy$.next();
      this._destroy$.complete();
   }

   get queryText(): string
   {
      const v = this.query.value;
      return typeof v === "string" ? v.trim() : "";
   }

   nameOf(u: TaskUser): string
   {
      return personName(u) || "Unknown user";
   }

   displayWith = (): string => "";

   pick(event: MatAutocompleteSelectedEvent): void
   {
      const user = event.option.value as TaskUser;
      if (!user || this.selected.some((u) => u._id === user._id) || this.selected.length >= this.max) return;
      this.selectedChange.emit([...this.selected, user]);
      this.options = this.options.filter((u) => u._id !== user._id);
      this.query.setValue("");
   }

   remove(user: TaskUser): void
   {
      this.selectedChange.emit(this.selected.filter((u) => u._id !== user._id));
   }

   trackById(_: number, u: TaskUser): string
   {
      return u._id;
   }

   private _search(q: string): Observable<TaskUser[]>
   {
      if (this._useDirectory) return this._fromDirectory(q);
      return this._autoComplete.getRequesters(1, 10, q).pipe(
         map((res) => (res?.data || []) as TaskUser[]),
         catchError((err: HttpErrorResponse) =>
         {
            if (err?.status === 403 || err?.status === 401)
            {
               this._useDirectory = true;
               return this._fromDirectory(q);
            }
            return of([] as TaskUser[]);
         })
      );
   }

   private _fromDirectory(q: string): Observable<TaskUser[]>
   {
      if (!this._directory$)
      {
         this._directory$ = this._taskService.userDirectory().pipe(
            catchError(() => of([] as TaskUser[])),
            shareReplay(1)
         );
      }
      const needle = q.toLowerCase();
      return this._directory$.pipe(
         map((users) => users.filter((u) => !needle || personName(u).toLowerCase().includes(needle)).slice(0, 10))
      );
   }
}
