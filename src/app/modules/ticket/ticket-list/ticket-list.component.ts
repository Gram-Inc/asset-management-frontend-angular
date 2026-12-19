import {
   ChangeDetectorRef,
   Component,
   Input,
   OnDestroy,
   OnInit,
} from "@angular/core";
import { UntypedFormControl } from "@angular/forms";
import { PageEvent } from "@angular/material/paginator";
import { ActivatedRoute, Router } from "@angular/router";
import { EMPTY, Observable, Subject } from "rxjs";
import { catchError, finalize, switchMap, takeUntil, tap } from "rxjs/operators";
import { ListQuery, readListQuery, writeListQuery } from "src/app/core/list-query";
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
   private listQuery: ListQuery = { q: "", page: 1, limit: 10, sort: "", order: "", filters: {} };

   tickets: ITicket[] = [];
   pagination: IPagination;
   pageIndex = 0;
   pageSize = 10;
   isLoading = false;
   loadError = false;

   constructor(
      private _ticketService: TicketService,
      private _changeDetectorRef: ChangeDetectorRef,
      private _router: Router,
      private _route: ActivatedRoute
   ) { }

   ngOnInit(): void
   {
      this._route.queryParamMap
         .pipe(
            tap((params) =>
            {
               const list = readListQuery(params, ["callStatus", "priority", "branch", "departmentId", "category"]);
               this.pageIndex = list.page - 1;
               this.pageSize = list.limit;
               this.listQuery = list;
            }),
            switchMap(() => this.loadTickets()),
            takeUntil(this._unsubscribeAll)
         )
         .subscribe();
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
            this.listQuery.q,
            this.listQuery.filters.callStatus,
            {
               priority: this.listQuery.filters.priority,
               sort: this.listQuery.sort,
               order: this.listQuery.order,
               branch: this.listQuery.filters.branch,
               departmentId: this.listQuery.filters.departmentId,
               category: this.listQuery.filters.category,
            }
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
      this.loadTickets().pipe(takeUntil(this._unsubscribeAll)).subscribe();
   }

   onPage(event: PageEvent): void
   {
      writeListQuery(this._router, this._route, {
         page: event.pageIndex + 1,
         limit: event.pageSize,
      });
   }

   get hasFilters(): boolean
   {
      return !!(this.searchControl.value || this.statusControl.value || this.listQuery.filters.branch || this.listQuery.filters.departmentId);
   }

   clearFilters(): void
   {
      this.searchControl.setValue("");
      this.statusControl.setValue("");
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