import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { UnauthorizedComponent } from "./unauthorized.component";
import { RouterModule, Routes } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";

const unauthorizedRoutes: Routes = [
  {
    path: "",
    component: UnauthorizedComponent,
  },
];

@NgModule({
  declarations: [UnauthorizedComponent],
  imports: [CommonModule, RouterModule.forChild(unauthorizedRoutes), SharedModule],
})
export class UnauthorizedModule {}
