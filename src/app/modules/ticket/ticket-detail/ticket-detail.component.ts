import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subject, of } from 'rxjs';
import { finalize, map, switchMap, takeUntil } from 'rxjs/operators';
import { AssetService } from 'src/app/core/asset/asset.service';
import { IAsset } from 'src/app/core/asset/asset.types';
import { AuthService } from 'src/app/core/auth/auth.service';
import { TicketService } from 'src/app/core/ticket/ticket.service';
import { ITicket, ITicketChat, TicketStatus } from 'src/app/core/ticket/ticket.types';
import { UserService } from 'src/app/core/user/user.service';
import { IUser } from 'src/app/core/user/user.types';
import { OwComment } from 'src/app/modules/shared/ui/interactive.components';
import { OwStep } from 'src/app/modules/shared/ui/recipes.components';
import { TicketAssignComponent } from '../ticket-assign/ticket-assign.component';

@Component({
   selector: 'app-ticket-detail',
   templateUrl: './ticket-detail.component.html',
   styleUrls: ['./ticket-detail.component.scss']
})
export class TicketDetailComponent implements OnInit, OnDestroy
{

   ticket: ITicket;
   requestedUser: IUser;
   assignedUser: IUser;
   currentUserId = '';
   chat: ITicketChat[];
   chatLoading = false;
   postingComment = false;
   statusCtrl: FormControl = new FormControl('');
   closingDescriptionCtrl: FormControl = new FormControl('', [Validators.required]);
   showCloseDialog = false;
   linkedAsset: IAsset | null = null;
   linkedAssetLoading = false;
   ticketSteps: OwStep[] = [];
   TicketStatus = TicketStatus;
   availableStatuses: TicketStatus[] = [
      TicketStatus.Open,
      TicketStatus.Assigned,
      TicketStatus.InProgress,
      TicketStatus.Hold,
      TicketStatus.VendorDependency,
      TicketStatus.Closed
   ];
   private _unsubscribeAll: Subject<void> = new Subject();

   constructor(
      private _ticketService: TicketService,
      private _authService: AuthService,
      private _userService: UserService,
      private _assetService: AssetService,
      private dialog: MatDialog,
      private _snackBar: MatSnackBar,
      private _route: ActivatedRoute,
      private _changeDetectorRef: ChangeDetectorRef
   ) { }

   private ticketId(): string
   {
      if (this.ticket?._id) return this.ticket._id;
      let route = this._route.snapshot;
      while (route)
      {
         const id = route.paramMap.get('id');
         if (id) return id;
         route = route.parent;
      }
      return '';
   }

   ngOnInit(): void
   {
      this._userService.user$.pipe(takeUntil(this._unsubscribeAll)).subscribe(user =>
      {
         this.currentUserId = user?._id || '';
      });

      this._ticketService.ticket$.pipe(takeUntil(this._unsubscribeAll)).subscribe(x =>
      {
         if (x)
         {
            this.ticket = x;
            this.statusCtrl.setValue(x.callStatus || TicketStatus.Open);
            this.ticketSteps = this.buildTicketSteps(x.callStatus || TicketStatus.Open);

            const requestFromUserId = typeof x.requestFromUserId === 'string'
               ? x.requestFromUserId
               : (x.requestFromUserId?._id || '');
            if (requestFromUserId) {
               this._userService.getUserById(requestFromUserId).subscribe(usr => this.requestedUser = usr);
            } else if (typeof x.requestFromUserId === 'object' && x.requestFromUserId !== null) {
               this.requestedUser = x.requestFromUserId as IUser;
            }

            if (x.assignedToUserId) {
               const assignedToUserId = typeof x.assignedToUserId === 'string'
                  ? x.assignedToUserId
                  : (x.assignedToUserId?._id || '');
               if (assignedToUserId) {
                  this._userService.getUserById(assignedToUserId).subscribe(usr => this.assignedUser = usr);
               } else if (typeof x.assignedToUserId === 'object' && x.assignedToUserId !== null) {
                  this.assignedUser = x.assignedToUserId as IUser;
               }
            } else {
               this.assignedUser = null;
            }

            this.loadLinkedAsset(x.assetId);

            const chatTicketId = x._id || this.ticketId();
            if (chatTicketId) {
               this.loadChat(chatTicketId);
            }
         }
      });
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   get threadComments(): OwComment[]
   {
      return (this.chat || []).map((cht) => ({
         id: cht._id,
         author: cht.messageByUser,
         time: cht.createdAt,
         text: cht.message,
         mine: this.isMine(cht),
      }));
   }

   loadChat(ticketId: string): void
   {
      this.chatLoading = true;
      this._ticketService.getTicketChat(ticketId).pipe(
         finalize(() =>
         {
            this.chatLoading = false;
            this._changeDetectorRef.markForCheck();
         })
      ).subscribe((messages) =>
      {
         this.chat = messages || [];
         this._changeDetectorRef.markForCheck();
      });
   }

   onPostComment(text: string): void
   {
      if (!text?.trim() || !this.ticket?._id) return;
      this.postingComment = true;
      this._ticketService.postTicketChatComment({ ticket: this.ticket._id, message: text.trim() }).pipe(
         finalize(() =>
         {
            this.postingComment = false;
            this._changeDetectorRef.markForCheck();
         })
      ).subscribe(() =>
      {
         this.loadChat(this.ticket._id);
      });
   }

   private loadLinkedAsset(assetRef: ITicket['assetId']): void
   {
      const id = typeof assetRef === 'string' ? assetRef : assetRef?._id;
      if (!id)
      {
         this.linkedAsset = null;
         this.linkedAssetLoading = false;
         return;
      }
      if (typeof assetRef === 'object' && assetRef?.assetCode)
      {
         this.linkedAsset = assetRef as IAsset;
         return;
      }
      this.linkedAssetLoading = true;
      this._assetService.getAssetById(id).pipe(
         finalize(() =>
         {
            this.linkedAssetLoading = false;
            this._changeDetectorRef.markForCheck();
         })
      ).subscribe({
         next: (asset) => { this.linkedAsset = asset; },
         error: () => { this.linkedAsset = null; },
      });
   }

   buildTicketSteps(status: string): OwStep[]
   {
      const steps: { status: TicketStatus; label: string }[] = [
         { status: TicketStatus.Open, label: 'Open' },
         { status: TicketStatus.Assigned, label: 'Assigned' },
         { status: TicketStatus.InProgress, label: 'In progress' },
         { status: TicketStatus.Closed, label: 'Closed' },
      ];

      if (status === TicketStatus.Hold || status === TicketStatus.VendorDependency)
      {
         return steps.map((step, i) =>
         {
            if (i < 2) return { label: step.label, state: 'done' as const };
            if (i === 2)
            {
               return {
                  label: step.label,
                  state: 'current' as const,
                  meta: status === TicketStatus.Hold ? 'On hold' : 'Vendor dependency',
               };
            }
            return { label: step.label, state: 'future' as const };
         });
      }

      if (status === TicketStatus.Closed)
      {
         return steps.map((step) => ({ label: step.label, state: 'done' as const }));
      }

      const currentIndex = Math.max(0, steps.findIndex((s) => s.status === status));
      return steps.map((step, i) => ({
         label: step.label,
         state: i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'future',
      }));
   }

   branchName(user?: IUser): string
   {
      const branch = user?.branch as { name?: string } | string | undefined;
      if (!branch) return '—';
      if (typeof branch === 'object' && branch?.name) return branch.name;
      return typeof branch === 'string' ? branch : '—';
   }

   departmentName(user?: IUser): string
   {
      const dept = user?.departmentId as { name?: string } | string | undefined;
      if (!dept) return '—';
      if (typeof dept === 'object' && dept?.name) return dept.name;
      return typeof dept === 'string' ? dept : '—';
   }

   checkRole(role: 'level1' | 'level2' | 'level3')
   {
      return this._authService.checkRole(role);
   }

   checkLevel1OrLevel2()
   {
      return this._authService.checkRole('level1').pipe(
         switchMap(level1 => {
            if (level1) return of(true);
            return this._authService.checkRole('level2');
         })
      );
   }

   canChangeStatus(): Observable<boolean>
   {
      return this.checkLevel1OrLevel2().pipe(
         map(hasAccess => hasAccess && this.ticket?.callStatus !== 'Closed')
      );
   }

   showReadOnlyStatus(): Observable<boolean>
   {
      return this.checkLevel1OrLevel2().pipe(
         map(hasAccess => !hasAccess || this.ticket?.callStatus === 'Closed')
      );
   }

   assignTicket()
   {
      const ticketId = this.ticketId();
      if (!ticketId)
      {
         this.openSnackBar('Error', 'Ticket ID is missing.');
         return;
      }
      this.dialog.open(TicketAssignComponent, {
         data: { ...this.ticket, _id: ticketId },
         panelClass: "ow-confirm-panel",
      }).afterClosed().subscribe((assigned) =>
      {
         if (assigned === true)
         {
            this._ticketService.getTicketById(ticketId).subscribe();
         }
      });
   }

   selectStatus(status: TicketStatus)
   {
      if (!this.ticketId()) return;

      this.statusCtrl.setValue(status);

      if (status === TicketStatus.Closed) {
         this.showCloseDialog = true;
         return;
      }

      this.updateStatus();
   }

   updateStatus()
   {
      const ticketId = this.ticketId();
      if (!ticketId) return;

      const newStatus = this.statusCtrl.value;

      if (newStatus === this.ticket.callStatus) {
         return;
      }

      const updateData = {
         ...this.ticket,
         callStatus: newStatus
      };

      this._ticketService.updateTicket(ticketId, updateData).subscribe(
         () => {
            this.openSnackBar('Success', 'Ticket status updated successfully');
            this._ticketService.getTicketById(ticketId).subscribe();
         },
         (err) => {
            this.openSnackBar('Error', err.message || 'Failed to update ticket status');
            this.statusCtrl.setValue(this.ticket.callStatus || TicketStatus.Open);
         }
      );
   }

   closeTicket()
   {
      if (this.closingDescriptionCtrl.invalid) {
         this.closingDescriptionCtrl.markAsTouched();
         return;
      }

      const ticketId = this.ticketId();
      if (!ticketId) return;

      const updateData = {
         ...this.ticket,
         callStatus: TicketStatus.Closed,
         closingDescription: this.closingDescriptionCtrl.value
      };

      this._ticketService.updateTicket(ticketId, updateData).subscribe(
         () => {
            this.openSnackBar('Success', 'Ticket closed successfully');
            this.showCloseDialog = false;
            this.closingDescriptionCtrl.reset();
            this._ticketService.getTicketById(ticketId).subscribe();
         },
         (err) => {
            this.openSnackBar('Error', err.message || 'Failed to close ticket');
         }
      );
   }

   cancelClose()
   {
      this.showCloseDialog = false;
      this.closingDescriptionCtrl.reset();
      this.statusCtrl.setValue(this.ticket?.callStatus || TicketStatus.Open);
   }

   callMediumLabel(value?: string): string
   {
      if (!value) return '';
      const key = value.replace(/[\s_-]/g, '').toLowerCase();
      const labels: Record<string, string> = {
         phone: 'Phone',
         chat: 'Chat',
         email: 'Email',
         walkin: 'Walk-in',
      };
      return labels[key] || value;
   }

   isMine(cht: ITicketChat): boolean
   {
      return !!(this.currentUserId && cht?.messageByUser?._id === this.currentUserId);
   }

   openSnackBar(type: "Error" | "Info" | "Success", msg: string)
   {
      this._snackBar.open(msg, "Close", {
         duration: 3000,
         verticalPosition: "top",
         horizontalPosition: "center",
      });
   }
}