import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { PageEvent } from "@angular/material/paginator";
import { ActivatedRoute, Router } from "@angular/router";
import { applySortChoice, readListQuery, sortChoice, writeListQuery } from "src/app/core/list-query";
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

   sort = "";
   order: "" | "asc" | "desc" = "";
   readonly sortOptions = [
      { value: "", label: "Recently updated" },
      { value: "deadline:asc", label: "Deadline" },
      { value: "priority:desc", label: "Priority" },
      { value: "title:asc", label: "Title A–Z" },
      { value: "status:asc", label: "Status" },
   ];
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
      private _route: ActivatedRoute,
      private _cdr: ChangeDetectorRef
   ) { }

   ngOnInit(): void
   {
      this.canCreate$ = this._auth.hasPermission("TaskCreate");
      this.canSeeAll$ = this._auth.hasPermission("TaskView");

      merge(this.searchCtrl.valueChanges, this.statusFilter.valueChanges)
         .pipe(debounceTime(300), takeUntil(this._destroy$))
         .subscribe(() => this.writeFilters());

      this._reload$
         .pipe(switchMap(() => this._load()), takeUntil(this._destroy$))
         .subscribe();

      this._route.queryParamMap.pipe(takeUntil(this._destroy$)).subscribe((params) =>
      {
         const list = readListQuery(params, ["status", "scope"]);
         const status = !params.has("status")
            ? "OPEN,IN_PROGRESS"
            : list.filters.status === "all"
               ? ""
               : list.filters.status;
         const scope = (list.filters.scope || "mine") as TaskScope;
         this.pageIndex = list.page - 1;
         this.pageSize = list.limit;
         this.sort = list.sort;
         this.order = list.order;
         this.scope = scope;
         if ((this.searchCtrl.value || "") !== list.q) this.searchCtrl.setValue(list.q, { emitEvent: false });
         if ((this.statusFilter.value ?? "") !== status) this.statusFilter.setValue(status, { emitEvent: false });
         this._reload$.next();
      });
   }

   get sortValue(): string
   {
      return sortChoice(this.sort, this.order);
   }

   setSort(value: string): void
   {
      if ((value || "") === this.sortValue) return;
      applySortChoice(this._router, this._route, value);
   }

   private writeFilters(): void
   {
      const status = this.statusFilter.value ?? "";
      writeListQuery(this._router, this._route, {
         q: this.searchCtrl.value,
         status: status === "OPEN,IN_PROGRESS" ? null : status === "" ? "all" : status,
         scope: this.scope === "mine" ? null : this.scope,
         page: null,
      });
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
      this.writeFilters();
   }

   onPage(event: PageEvent): void
   {
      writeListQuery(this._router, this._route, {
         page: event.pageIndex + 1,
         limit: event.pageSize,
      });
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
            sort: this.sort || undefined,
            order: this.order || undefined,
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