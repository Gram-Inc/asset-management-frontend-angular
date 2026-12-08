import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { SignInComponent } from "./sign-in.component";
import { RouterModule } from "@angular/router";
import { CustomMaterialModule } from "../../custom-material/custom-material.module";
import { ReactiveFormsModule } from "@angular/forms";
import { OwnureUiModule } from "../../shared/ui/ownure-ui.module";

@NgModule({
  declarations: [SignInComponent],
  imports: [
    CommonModule,
    CustomMaterialModule,
    ReactiveFormsModule,
    OwnureUiModule,
    RouterModule.forChild([
      {
        path: "",
        component: SignInComponent,
      },
    ]),
  ],
})
export class SignInModule {}
