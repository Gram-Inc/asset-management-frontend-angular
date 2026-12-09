import { CommonModule } from "@angular/common";
import { NgModule } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { MatTooltipModule } from "@angular/material/tooltip";
import { RouterModule } from "@angular/router";
import {
   AttachmentRowComponent,
   ChecklistComponent,
   CommentThreadComponent,
   OwDatePipe,
   OwRelativePipe,
} from "./interactive.components";
import { OwnureAppIconComponent, OwnureLogoComponent, OwnureMarkComponent } from "./ownure-logo.component";
import {
   AvatarComponent,
   AvatarStackComponent,
   EmptyStateComponent,
   ErrorStateComponent,
   LifecycleBarComponent,
   LinkedStripComponent,
   ProgressComponent,
   OverviewSkeletonComponent,
   SkeletonComponent,
   SpecTileComponent,
   StatTileComponent,
   StepperComponent,
   TimelineComponent,
} from "./recipes.components";
import {
   AssetStatusLabelPipe,
   AssetStatusPillComponent,
   InrCompactPipe,
   InrPipe,
   PhaseGlyphComponent,
   PillComponent,
   PriorityPillComponent,
   StatusLabelPipe,
   StatusPillComponent,
   StatusTonePipe,
   TicketStatusPillComponent,
} from "./status.components";
import { ToastHostComponent } from "./toast-host.component";

const DECLARATIONS = [
   OwnureMarkComponent,
   OwnureAppIconComponent,
   OwnureLogoComponent,
   PhaseGlyphComponent,
   AssetStatusPillComponent,
   PillComponent,
   PriorityPillComponent,
   TicketStatusPillComponent,
   StatusPillComponent,
   InrPipe,
   InrCompactPipe,
   AssetStatusLabelPipe,
   StatusLabelPipe,
   StatusTonePipe,
   StatTileComponent,
   LifecycleBarComponent,
   StepperComponent,
   TimelineComponent,
   LinkedStripComponent,
   ProgressComponent,
   AvatarComponent,
   AvatarStackComponent,
   SkeletonComponent,
   OverviewSkeletonComponent,
   EmptyStateComponent,
   ErrorStateComponent,
   SpecTileComponent,
   CommentThreadComponent,
   ChecklistComponent,
   AttachmentRowComponent,
   OwDatePipe,
   OwRelativePipe,
   ToastHostComponent,
];

@NgModule({
   declarations: DECLARATIONS,
   imports: [CommonModule, FormsModule, RouterModule, MatIconModule, MatTooltipModule],
   exports: DECLARATIONS,
})
export class OwnureUiModule { }
