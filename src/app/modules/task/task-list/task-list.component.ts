import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { PageEvent } from "@angular/material/paginator";
import { Router } from "@angular/router";
import { EMPTY, merge, Observable, Subject } from "rxjs";
import { catchError, debounceTime, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { AuthService } from "src/app/core/auth/auth.service";
import { TaskService } from "src/app/core/task/task.service";
import { ITask, ITaskPage, TASK_STATUSES, TaskUser } from "src/app/core/task/task.types";
import { asUser, checklistDone, isOverdue } from "../task.utils";

type TaskScope = "mine" | "created" | "all";

@Component({
   selector: "task-list",
   templateUrl: "./task-list.component.html",
   styleUrls: ["./task-list.component.scss"],
})
export class TaskListComponent implements OnInit, OnDestroy
{
   private _destroy$ = new Subject<void>();
   private _reload$ = new Subject<void>();

   tasks: ITask[] = [];
   pageIndex = 0;
   pageSize = 10;
   total = 0;
   isLoading = false;
   loadError = false;

   scope: TaskScope = "mine";
   searchCtrl = new UntypedFormControl("");
   statusFilter = new UntypedFormControl("OPEN,IN_PROGRESS");

   readonly statusOptions = [
      { value: "OPEN,IN_PROGRESS", label: "Open and in progress" },
      { value: "OPEN", label: "Open" },
      { value: "IN_PROGRESS", label: "In progress" },
      { value: "DONE", label: "Done" },
      { value: "CANCELLED", label: "Cancelled" },
      { value: "", label: "All statuses" },
   ];

   canCreate$: Observable<boolean>;
   canSeeAll$: Observable<boolean>;

   constructor(
      private _taskService: TaskService,
      private _auth: AuthService,
      private _router: Router,
      private _cdr: ChangeDetectorRef
   ) { }

   ngOnInit(): void
   {
      this.canCreate$ = this._auth.hasPermission("TaskCreate");
      this.canSeeAll$ = this._auth.hasPermission("TaskView");

      merge(this.searchCtrl.valueChanges, this.statusFilter.valueChanges)
         .pipe(debounceTime(300), takeUntil(this._destroy$))
         .subscribe(() =>
         {
            this.pageIndex = 0;
            this._reload$.next();
         });

      this._reload$
         .pipe(switchMap(() => this._load()), takeUntil(this._destroy$))
         .subscribe();

      this._reload$.next();
   }

   ngOnDestroy(): void
   {
      this._destroy$.next();
      this._destroy$.complete();
   }

   setScope(scope: TaskScope): void
   {
      if (this.scope === scope) return;
      this.scope = scope;
      this.pageIndex = 0;
      this._reload$.next();
   }

   onPage(event: PageEvent): void
   {
      this.pageIndex = event.pageIndex;
      this.pageSize = event.pageSize;
      this._reload$.next();
   }

   reload(): void
   {
      this._reload$.next();
   }

   openTask(task: ITask): void
   {
      this._router.navigate(["/task", task._id]);
   }

   createTask(): void
   {
      this._router.navigate(["/task", "create"]);
   }

   trackById(_: number, task: ITask): string
   {
      return task._id;
   }

   assigneesOf(task: ITask): TaskUser[]
   {
      return (task.assignees || []).map((a) => asUser(a)).filter((u): u is TaskUser => !!u);
   }

   checklistLabel(task: ITask): string
   {
      const total = task.checklist?.length || 0;
      if (!total) return "—";
      return `${checklistDone(task)}/${total}`;
   }

   overdue(task: ITask): boolean
   {
      return isOverdue(task);
   }

   get hasFilters(): boolean
   {
      return !!(this.searchCtrl.value?.trim() || this.statusFilter.value !== "OPEN,IN_PROGRESS");
   }

   clearFilters(): void
   {
      this.searchCtrl.setValue("");
      this.statusFilter.setValue("OPEN,IN_PROGRESS");
   }

   private _load(): Observable<ITaskPage>
   {
      this.isLoading = true;
      this.loadError = false;
      const status = this.statusFilter.value || undefined;
      return this._taskService
         .paginate({
            page: this.pageIndex + 1,
            limit: this.pageSize,
            search: this.searchCtrl.value?.trim() || undefined,
            status,
            scope: this.scope,
         })
         .pipe(
            tap((res) =>
            {
               this.tasks = res.data || [];
               this.total = res.totaldata || 0;
            }),
            catchError(() =>
            {
               this.loadError = true;
               this.tasks = [];
               return EMPTY;
            }),
            finalize(() =>
            {
               this.isLoading = false;
               this._cdr.markForCheck();
            })
         );
   }
}