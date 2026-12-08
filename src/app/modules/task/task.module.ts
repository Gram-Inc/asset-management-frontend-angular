import { NgModule } from "@angular/core";
import { RouterModule } from "@angular/router";
import { SharedModule } from "../shared/shared.module";
import { CustomMaterialModule } from "../custom-material/custom-material.module";
import { TaskListComponent } from "./task-list/task-list.component";
import { TaskCreateComponent } from "./task-create/task-create.component";
import { TaskDetailComponent } from "./task-detail/task-detail.component";
import { TaskAssigneePickerComponent } from "./task-assignee-picker/task-assignee-picker.component";

@NgModule({
   declarations: [
      TaskListComponent,
      TaskCreateComponent,
      TaskDetailComponent,
      TaskAssigneePickerComponent,
   ],
   imports: [
      SharedModule,
      CustomMaterialModule,
      RouterModule.forChild([
         { path: "", component: TaskListComponent },
         { path: "create", component: TaskCreateComponent },
         { path: ":id", component: TaskDetailComponent },
      ]),
   ],
})
export class TaskModule { }