import { HttpEventType } from "@angular/common/http";
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from "@angular/core";
import { UntypedFormBuilder, UntypedFormGroup, Validators } from "@angular/forms";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { EMPTY, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { NotificationService } from "src/app/core/notification/notification.service";
import { TaskService } from "src/app/core/task/task.service";
import { ITask, ITaskAttachment, ITaskComment, TaskStatus, TaskUser } from "src/app/core/task/task.types";
import { UserService } from "src/app/core/user/user.service";
import { IUser } from "src/app/core/user/user.types";
import { OwnureConfirmationService } from "src/app/custom/confirmation/confirmation.service";
import { OwComment } from "../../shared/ui/interactive.components";
import { personName } from "../../shared/ui/status";
import {
   ALLOWED_EXTENSIONS,
   asUser,
   blobErrorMessage,
   buildDeadline,
   CHECKLIST_TEXT_MAX,
   errorMessage,
   idOf,
   isOverdue,
   linkedEntityOf,
   LinkedEntity,
   MAX_ATTACHMENT_BYTES,
   splitDeadline,
   TASK_DESCRIPTION_MAX,
   TASK_TITLE_MAX,
} from "../task.utils";

@Component({
   selector: "task-detail",
   templateUrl: "./task-detail.component.html",
   styleUrls: ["./task-detail.component.scss"],
})
export class TaskDetailComponent implements OnInit, OnDestroy
{
   private _destroy$ = new Subject<void>();

   task: ITask | null = null;
   comments: OwComment[] = [];
   commentsLoading = false;
   commentPosting = false;
   loading = true;
   notFound = false;
   editing = false;
   saving = false;
   statusBusy = false;
   uploadProgress = 0;
   uploading = false;
   dragOver = false;

   editForm: UntypedFormGroup;
   editAssignees: TaskUser[] = [];
   currentUser: IUser | null = null;

   readonly titleMax = TASK_TITLE_MAX;
   readonly descriptionMax = TASK_DESCRIPTION_MAX;
   readonly checklistMax = CHECKLIST_TEXT_MAX;

   constructor(
      private _route: ActivatedRoute,
      private _router: Router,
      private _taskService: TaskService,
      private _userService: UserService,
      private _fb: UntypedFormBuilder,
      private _snackBar: MatSnackBar,
      private _confirmation: OwnureConfirmationService,
      private _notification: NotificationService,
      private _cdr: ChangeDetectorRef
   )
   {
      this.editForm = this._fb.group({
         title: ["", [Validators.required, Validators.maxLength(TASK_TITLE_MAX)]],
         description: ["", [Validators.maxLength(TASK_DESCRIPTION_MAX)]],
         priority: [""],
         deadlineDate: [""],
         deadlineTime: [""],
      });
   }

   ngOnInit(): void
   {
      this._userService.user$.pipe(takeUntil(this._destroy$)).subscribe((u) => (this.currentUser = u || null));

      this._route.paramMap
         .pipe(
            switchMap((params) =>
            {
               const id = params.get("id");
               if (!id) return EMPTY;
               return this._loadTask(id);
            }),
            takeUntil(this._destroy$)
         )
         .subscribe();
   }

   ngOnDestroy(): void
   {
      this._destroy$.next();
      this._destroy$.complete();
   }

   get linked(): LinkedEntity | null
   {
      return this.task ? linkedEntityOf(this.task) : null;
   }

   get canWork(): boolean
   {
      return !!this.task?.can?.work;
   }

   get canManage(): boolean
   {
      return !!this.task?.can?.manage;
   }

   get canDelete(): boolean
   {
      return !!this.task?.can?.delete;
   }

   creatorName(): string
   {
      return personName(asUser(this.task?.createdBy as any) || this.task?.createdBy) || "Someone";
   }

   assignees(): TaskUser[]
   {
      return (this.task?.assignees || []).map((a) => asUser(a)).filter((u): u is TaskUser => !!u);
   }

   overdue(): boolean
   {
      return this.task ? isOverdue(this.task) : false;
   }

   canRemoveAttachment(att: ITaskAttachment): boolean
   {
      if (!this.task) return false;
      if (this.canManage) return true;
      const me = this.currentUser?._id;
      return !!me && idOf(att.uploadedBy) === me;
   }

   checklistEditable(): boolean
   {
      return this.canWork;
   }

   checklistAddable(): boolean
   {
      return this.canWork;
   }

   checklistRemovable(): boolean
   {
      return this.canManage;
   }

   showStart(): boolean
   {
      return this.canWork && this.task?.status === "OPEN";
   }

   showMarkDone(): boolean
   {
      return this.canWork && (this.task?.status === "OPEN" || this.task?.status === "IN_PROGRESS");
   }

   showReopen(): boolean
   {
      return this.canWork && (this.task?.status === "DONE" || this.task?.status === "CANCELLED");
   }

   showCancel(): boolean
   {
      return this.canWork && this.task?.status !== "DONE" && this.task?.status !== "CANCELLED";
   }

   startTask(): void
   {
      this._setStatus("IN_PROGRESS");
   }

   markDone(): void
   {
      this._setStatus("DONE");
   }

   reopenTask(): void
   {
      this._setStatus("OPEN");
   }

   cancelTask(): void
   {
      const ref = this._confirmation.open({
         title: "Cancel task",
         message: "This task will be marked cancelled. You can reopen it later if needed.",
         actions: { confirm: { label: "Cancel task", color: "warn" }, cancel: { label: "Keep open" } },
      });
      ref.afterClosed().subscribe((ok) =>
      {
         if (ok === "confirmed") this._setStatus("CANCELLED");
      });
   }

   deleteTask(): void
   {
      if (!this.task) return;
      const ref = this._confirmation.open({
         title: "Delete task",
         message: `Delete ${this.task.code}? This cannot be undone.`,
         icon: { name: "lucide:trash-2", color: "error" },
         actions: { confirm: { label: "Delete", color: "warn" }, cancel: { label: "Keep" } },
      });
      ref.afterClosed().subscribe((ok) =>
      {
         if (ok !== "confirmed" || !this.task) return;
         this._taskService.delete(this.task._id).pipe(takeUntil(this._destroy$)).subscribe({
            next: () =>
            {
               this._toast("Task deleted");
               this._notification.refreshTodos();
               this._router.navigate(["/task"]);
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't delete this task."), true),
         });
      });
   }

   beginEdit(): void
   {
      if (!this.task || !this.canManage) return;
      const split = splitDeadline(this.task.deadline);
      this.editForm.patchValue({
         title: this.task.title,
         description: this.task.description || "",
         priority: this.task.priority,
         deadlineDate: split.date,
         deadlineTime: split.time,
      });
      this.editAssignees = this.assignees();
      this.editing = true;
   }

   cancelEdit(): void
   {
      this.editing = false;
   }

   saveEdit(): void
   {
      if (!this.task || this.editForm.invalid || this.saving)
      {
         this.editForm.markAllAsTouched();
         return;
      }
      const raw = this.editForm.value;
      const deadline = buildDeadline(raw.deadlineDate, raw.deadlineTime);
      this.saving = true;
      this._taskService
         .update(this.task._id, {
            title: String(raw.title).trim(),
            description: String(raw.description || "").trim(),
            priority: raw.priority,
            deadline,
            assignees: this.editAssignees.map((u) => u._id),
         })
         .pipe(
            finalize(() =>
            {
               this.saving = false;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (task) =>
            {
               this.task = task;
               this.editing = false;
               this._toast("Task updated");
               this._notification.refreshTodos();
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't save changes."), true),
         });
   }

   onChecklistToggle(item: { _id?: string; done: boolean }): void
   {
      if (!this.task || !item._id) return;
      this._taskService.updateChecklistItem(this.task._id, item._id, { done: !item.done }).pipe(takeUntil(this._destroy$)).subscribe({
         next: (task) =>
         {
            this.task = task;
            this._notification.refreshTodos();
            this._cdr.markForCheck();
         },
         error: (err) => this._toast(errorMessage(err, "Couldn't update checklist."), true),
      });
   }

   onChecklistAdd(text: string): void
   {
      if (!this.task) return;
      this._taskService.addChecklistItem(this.task._id, text).pipe(takeUntil(this._destroy$)).subscribe({
         next: (task) =>
         {
            this.task = task;
            this._cdr.markForCheck();
         },
         error: (err) => this._toast(errorMessage(err, "Couldn't add checklist item."), true),
      });
   }

   onChecklistRemove(item: { _id?: string }): void
   {
      if (!this.task || !item._id) return;
      this._taskService.removeChecklistItem(this.task._id, item._id).pipe(takeUntil(this._destroy$)).subscribe({
         next: (task) =>
         {
            this.task = task;
            this._cdr.markForCheck();
         },
         error: (err) => this._toast(errorMessage(err, "Couldn't remove checklist item."), true),
      });
   }

   onCommentPost(message: string): void
   {
      if (!this.task) return;
      this.commentPosting = true;
      this._taskService
         .postComment(this.task._id, message)
         .pipe(
            finalize(() =>
            {
               this.commentPosting = false;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (comment) =>
            {
               this.comments = [...this.comments, this._toComment(comment)];
               this._toast("Comment posted");
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't post comment."), true),
         });
   }

   onFilesSelected(event: Event): void
   {
      const input = event.target as HTMLInputElement;
      if (input.files?.length) this._uploadFile(input.files[0]);
      input.value = "";
   }

   onDrop(event: DragEvent): void
   {
      event.preventDefault();
      this.dragOver = false;
      const file = event.dataTransfer?.files?.[0];
      if (file) this._uploadFile(file);
   }

   onDragOver(event: DragEvent): void
   {
      event.preventDefault();
      if (this.canWork) this.dragOver = true;
   }

   onDragLeave(): void
   {
      this.dragOver = false;
   }

   downloadAttachment(att: ITaskAttachment): void
   {
      if (!this.task) return;
      this._taskService.downloadAttachment(this.task._id, att._id).pipe(takeUntil(this._destroy$)).subscribe({
         next: (blob) =>
         {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = att.originalName;
            a.click();
            URL.revokeObjectURL(url);
         },
         error: async (err) => this._toast(await blobErrorMessage(err, "Couldn't download this file."), true),
      });
   }

   removeAttachment(att: ITaskAttachment): void
   {
      if (!this.task) return;
      this._taskService.removeAttachment(this.task._id, att._id).pipe(takeUntil(this._destroy$)).subscribe({
         next: (task) =>
         {
            this.task = task;
            this._cdr.markForCheck();
         },
         error: (err) => this._toast(errorMessage(err, "Couldn't remove attachment."), true),
      });
   }

   backToList(): void
   {
      this._router.navigate(["/task"]);
   }

   private _loadTask(id: string)
   {
      this.loading = true;
      this.notFound = false;
      this.editing = false;
      return this._taskService.get(id).pipe(
         tap((task) =>
         {
            this.task = task;
            this._loadComments(id);
         }),
         catchError(() =>
         {
            this.notFound = true;
            this.task = null;
            return EMPTY;
         }),
         finalize(() =>
         {
            this.loading = false;
            this._cdr.markForCheck();
         })
      );
   }

   private _loadComments(taskId: string): void
   {
      this.commentsLoading = true;
      this._taskService
         .comments(taskId)
         .pipe(
            finalize(() =>
            {
               this.commentsLoading = false;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (rows) => (this.comments = (rows || []).map((c) => this._toComment(c))),
            error: () => (this.comments = []),
         });
   }

   private _toComment(c: ITaskComment): OwComment
   {
      const me = this.currentUser?._id;
      return {
         id: c._id,
         author: c.messageByUser,
         time: c.createdAt,
         text: c.message,
         mine: !!me && idOf(c.messageByUser) === me,
      };
   }

   private _setStatus(status: TaskStatus): void
   {
      if (!this.task || this.statusBusy) return;
      this.statusBusy = true;
      this._taskService
         .setStatus(this.task._id, status)
         .pipe(
            finalize(() =>
            {
               this.statusBusy = false;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (task) =>
            {
               this.task = task;
               this._toast("Status updated");
               this._notification.refreshTodos();
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't update status."), true),
         });
   }

   private _uploadFile(file: File): void
   {
      if (!this.task || !this.canWork || this.uploading) return;
      const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext))
      {
         this._toast("This file type is not allowed. Use PDF, images, Office files, CSV, text or ZIP.", true);
         return;
      }
      if (file.size > MAX_ATTACHMENT_BYTES)
      {
         this._toast("File must be 10 MB or smaller.", true);
         return;
      }
      this.uploading = true;
      this.uploadProgress = 0;
      this._taskService
         .uploadAttachment(this.task._id, file)
         .pipe(
            finalize(() =>
            {
               this.uploading = false;
               this.uploadProgress = 0;
               this._cdr.markForCheck();
            }),
            takeUntil(this._destroy$)
         )
         .subscribe({
            next: (event) =>
            {
               if (event.type === HttpEventType.UploadProgress && event.total)
               {
                  this.uploadProgress = Math.round((event.loaded / event.total) * 100);
                  this._cdr.markForCheck();
               }
               else if (event.type === HttpEventType.Response)
               {
                  const body = event.body;
                  if (body?.data) this.task = body.data;
                  else if (body?.message) this._reloadTask();
                  this._toast(body?.message || "File attached");
               }
            },
            error: (err) => this._toast(errorMessage(err, "Couldn't upload file."), true),
         });
   }

   private _reloadTask(): void
   {
      if (!this.task) return;
      this._taskService.get(this.task._id).pipe(takeUntil(this._destroy$)).subscribe((task) => (this.task = task));
   }

   private _toast(msg: string, isError = false): void
   {
      this._snackBar.open(msg, "Close", {
         duration: isError ? 5000 : 3500,
         verticalPosition: "top",
         horizontalPosition: "center",
      });
   }
}