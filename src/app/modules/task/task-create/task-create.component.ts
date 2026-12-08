import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormBuilder, UntypedFormGroup, Validators } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { Subject } from "rxjs";
import { finalize, takeUntil } from "rxjs/operators";
import { AssetService } from "src/app/core/asset/asset.service";
import { NotificationService } from "src/app/core/notification/notification.service";
import { TaskService } from "src/app/core/task/task.service";
import { ITask, TASK_PRIORITIES, TaskPriority, TaskUser } from "src/app/core/task/task.types";
import { TicketService } from "src/app/core/ticket/ticket.service";
import { UamService } from "src/app/core/uam/uam.service";
import {
   buildDeadline,
   CHECKLIST_TEXT_MAX,
   errorMessage,
   LinkedEntity,
   linkedEntityOf,
   TASK_DESCRIPTION_MAX,
   TASK_TITLE_MAX,
} from "../task.utils";
@Component({
   selector: "task-create",
   templateUrl: "./task-create.component.html",
   styleUrls: ["./task-create.component.scss"],
})
export class TaskCreateComponent implements OnInit, OnDestroy
{
   private _destroy$ = new Subject<void>();

   form: UntypedFormGroup;
   assignees: TaskUser[] = [];
   checklistLines: string[] = [""];
   submitting = false;

   readonly priorities = TASK_PRIORITIES;
   readonly titleMax = TASK_TITLE_MAX;
   readonly descriptionMax = TASK_DESCRIPTION_MAX;
   readonly checklistMax = CHECKLIST_TEXT_MAX;

   linkedPreview: LinkedEntity | null = null;
   linkedIds = { assetId: null as string | null, ticketId: null as string | null, uamId: null as string | null };

   constructor(
      private _fb: UntypedFormBuilder,
      private _taskService: TaskService,
      private _router: Router,
      private _route: ActivatedRoute,
      private _snackBar: MatSnackBar,
      private _notification: NotificationService,
      private _assetService: AssetService,
      private _ticketService: TicketService,
      private _uamService: UamService,
      private _cdr: ChangeDetectorRef
   )
   {
      this.form = this._fb.group({
         title: ["", [Validators.required, Validators.maxLength(TASK_TITLE_MAX)]],
         description: ["", [Validators.maxLength(TASK_DESCRIPTION_MAX)]],
         priority: ["MEDIUM" as TaskPriority],
         deadlineDate: [""],
         deadlineTime: [""],
      });
   }

   ngOnInit(): void
   {
      const q = this._route.snapshot.queryParamMap;
      this.linkedIds = {
         assetId: q.get("assetId"),
         ticketId: q.get("ticketId"),
         uamId: q.get("uamId"),
      };
      this._loadLinkedPreview();
   }

   ngOnDestroy(): void
   {
      this._destroy$.next();
      this._destroy$.complete();
   }

   addChecklistLine(): void
   {
      this.checklistLines.push("");
   }

   removeChecklistLine(index: number): void
   {
      this.checklistLines.splice(index, 1);
      if (!this.checklistLines.length) this.checklistLines.push("");
   }

   submit(): void
   {
      if (this.form.invalid || this.submitting)
      {
         this.form.markAllAsTouched();
         return;
      }
      const raw = this.form.value;
      const deadline = buildDeadline(raw.deadlineDate, raw.deadlineTime);
      const checklist = this.checklistLines.map((t) => t.trim()).filter(Boolean).map((text) => ({ text }));
      const payload = {
         title: String(raw.title).trim(),
         description: String(raw.description || "").trim() || undefined,
         priority: raw.priority as TaskPriority,
         deadline,
         assignees: this.assignees.map((u) => u._id),
         checklist: checklist.length ? checklist : undefined,
         linkedAssetId: this.linkedIds.assetId,
         linkedTicketId: this.linkedIds.ticketId,
         linkedUamId: this.linkedIds.uamId,
      };

      this.submitting = true;
      this._taskService
         .create(payload)
         .pipe(
            finalize(() =>
            {
               this.submitting = false;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (task) =>
            {
               this._toast("Task created");
               this._notification.refreshTodos();
               this._router.navigate(["/task", task._id]);
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't create this task. Try again."), true),
         });
   }

   cancel(): void
   {
      this._router.navigate(["/task"]);
   }

   private _toast(msg: string, isError = false): void
   {
      this._snackBar.open(msg, "Close", {
         duration: isError ? 5000 : 3500,
         verticalPosition: "top",
         horizontalPosition: "center",
      });
   }

   private _loadLinkedPreview(): void
   {
      const { assetId, ticketId, uamId } = this.linkedIds;
      if (assetId)
      {
         this._assetService.getAssetById(assetId).pipe(takeUntil(this._destroy$)).subscribe({
            next: (asset) =>
            {
               this.linkedPreview = linkedEntityOf({ linkedAssetId: asset } as ITask);
               this._cdr.markForCheck();
            },
            error: () =>
            {
               this.linkedPreview = {
                  kind: "asset",
                  id: assetId,
                  icon: "lucide:laptop",
                  title: assetId,
                  caption: "Linked asset",
                  link: ["/asset", assetId],
                  actionLabel: "View asset",
               };
               this._cdr.markForCheck();
            },
         });
         return;
      }
      if (ticketId)
      {
         this._ticketService.getTicketById(ticketId).pipe(takeUntil(this._destroy$)).subscribe({
            next: (ticket) =>
            {
               this.linkedPreview = linkedEntityOf({ linkedTicketId: ticket } as ITask);
               this._cdr.markForCheck();
            },
            error: () =>
            {
               this.linkedPreview = {
                  kind: "ticket",
                  id: ticketId,
                  icon: "lucide:ticket",
                  title: ticketId,
                  caption: "Linked ticket",
                  link: ["/ticket", ticketId],
                  actionLabel: "View ticket",
               };
               this._cdr.markForCheck();
            },
         });
         return;
      }
      if (uamId)
      {
         this._uamService.getUAMById(uamId).pipe(takeUntil(this._destroy$)).subscribe({
            next: (uam) =>
            {
               this.linkedPreview = linkedEntityOf({ linkedUamId: uam } as ITask);
               this._cdr.markForCheck();
            },
            error: () =>
            {
               this.linkedPreview = {
                  kind: "uam",
                  id: uamId,
                  icon: "lucide:key-round",
                  title: uamId,
                  caption: "Linked access request",
                  link: ["/uam", uamId],
                  actionLabel: "View request",
               };
               this._cdr.markForCheck();
            },
         });
      }
   }
}