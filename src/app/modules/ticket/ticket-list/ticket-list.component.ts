import {
   ChangeDetectorRef,
   Component,
   Input,
   OnDestroy,
   OnInit,
} from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { PageEvent } from "@angular/material/paginator";
import { Router } from "@angular/router";
import { EMPTY, merge, Observable, Subject } from "rxjs";
import { catchError, debounceTime, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { IPagination } from "src/app/core/asset/asset.types";
import { IDTO } from "src/app/core/dto/dto.types";
import { TicketService } from "src/app/core/ticket/ticket.service";
import { ITicket } from "src/app/core/ticket/ticket.types";

@Component({
   selector: "ticket-list",
   templateUrl: "./ticket-list.component.html",
})
export class TicketListComponent implements OnInit, OnDestroy
{
   @Input() searchControl: UntypedFormControl = new UntypedFormControl("");
   @Input() statusControl: UntypedFormControl = new UntypedFormControl("");

   private _unsubscribeAll: Subject<void> = new Subject<void>();
   private _reload$ = new Subject<void>();

   tickets: ITicket[] = [];
   pagination: IPagination;
   pageIndex = 0;
   pageSize = 10;
   isLoading = false;
   loadError = false;

   constructor(
      private _ticketService: TicketService,
      private _changeDetectorRef: ChangeDetectorRef,
      private _router: Router
   ) { }

   ngOnInit(): void
   {
      merge(this.searchControl.valueChanges, this.statusControl.valueChanges)
         .pipe(debounceTime(300), takeUntil(this._unsubscribeAll))
         .subscribe(() =>
         {
            this.pageIndex = 0;
            this._reload$.next();
         });

      this._reload$
         .pipe(
            switchMap(() => this.loadTickets()),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe();

      this._reload$.next();
   }

   ngOnDestroy(): void
   {
      this._unsubscribeAll.next();
      this._unsubscribeAll.complete();
   }

   loadTickets(): Observable<IDTO>
   {
      this.isLoading = true;
      this.loadError = false;
      return this._ticketService
         .getTickets(
            this.pageIndex + 1,
            this.pageSize,
            this.searchControl.value || "",
            this.statusControl.value || ""
         )
         .pipe(
            tap((response: IDTO) =>
            {
               this.tickets = response.data || [];
               this.pagination = {
                  limit: response.limit,
                  page: response.page - 1,
                  totalPage: response.totalPage,
                  totalData: response.totaldata,
               };
            }),
            catchError(() =>
            {
               this.loadError = true;
               return EMPTY;
            }),
            finalize(() =>
            {
               this.isLoading = false;
               this._changeDetectorRef.markForCheck();
            })
         );
   }

   reload(): void
   {
      this._reload$.next();
   }

   onPage(event: PageEvent): void
   {
      this.pageIndex = event.pageIndex;
      this.pageSize = event.pageSize;
      this._reload$.next();
   }

   get hasFilters(): boolean
   {
      return !!(this.searchControl.value || this.statusControl.value);
   }

   clearFilters(): void
   {
      this.searchControl.setValue("", { emitEvent: false });
      this.statusControl.setValue("", { emitEvent: false });
      this.pageIndex = 0;
      this._reload$.next();
   }

   goCreate(): void
   {
      this._router.navigate(["/ticket/create"]);
   }

   trackByFn(index: number, item: ITicket): string
   {
      return item._id || String(index);
   }

   getTrimmedWork(word: string): string
   {
      if (!word) return "";
      if (word.length > 55) return `${word.substring(0, 55)}…`;
      return word;
   }
}