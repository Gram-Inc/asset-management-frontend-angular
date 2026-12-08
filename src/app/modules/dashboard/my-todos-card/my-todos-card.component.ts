import { ChangeDetectionStrategy, Component, Input, OnInit } from "@angular/core";
import { differenceInCalendarDays } from "date-fns";
import { NotificationService } from "src/app/core/notification/notification.service";
import { ITask } from "src/app/core/task/task.types";

@Component({
  selector: "my-todos-card",
  templateUrl: "./my-todos-card.component.html",
  styleUrls: ["./my-todos-card.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyTodosCardComponent implements OnInit {
  /** Rows shown before "+N more" */
  @Input() limit = 6;

  readonly todos$ = this._notificationService.todos$;
  readonly loaded$ = this._notificationService.todosLoaded$;

  constructor(private _notificationService: NotificationService) {}

  ngOnInit(): void {
    this._notificationService.refreshTodos();
  }

  isOverdue(task: ITask): boolean {
    if (!task?.deadline) return false;
    const deadline = new Date(task.deadline);
    return !isNaN(deadline.getTime()) && differenceInCalendarDays(deadline, new Date()) < 0;
  }

  trackById(_: number, task: ITask): string {
    return task._id;
  }
}
