import { HttpClient, HttpContext } from "@angular/common/http";
import { Injectable, NgZone, OnDestroy } from "@angular/core";
import { BehaviorSubject, fromEvent, merge, Observable, of, Subscription, timer } from "rxjs";
import { catchError, exhaustMap, filter, map } from "rxjs/operators";
import { environment } from "src/environments/environment";
import { BACKGROUND_REQUEST } from "../auth/auth.interceptor";
import { ITask } from "../task/task.types";
import { NotificationSoundService } from "./notification-sound.service";
import { ToastService } from "./toast.service";

export interface IAppNotification
{
   _id: string;
   type: "TASK_ASSIGNED" | string;
   title: string;
   body?: string;
   link?: string;
   readAt?: string | null;
   createdAt: string;
   actor?: { _id: string; firstName?: string; lastName?: string } | null;
}

const POLL_MS = 30000;

/**
 * Polls the API for the signed-in user's notifications and to-dos (there is no websocket).
 * New task assignments raise the navy toast, play the chime and refresh the sidebar badge
 * and "My to-dos".
 */
@Injectable({ providedIn: "root" })
export class NotificationService implements OnDestroy
{
   private _baseUrl = environment.baseUrl;
   private _sub: Subscription | null = null;
   private _since: string | null = null;
   private _userId = "";

   private readonly _items$ = new BehaviorSubject<IAppNotification[]>([]);
   private readonly _unread$ = new BehaviorSubject<number>(0);
   private readonly _todos$ = new BehaviorSubject<ITask[]>([]);
   private readonly _todosLoaded$ = new BehaviorSubject<boolean>(false);

   readonly items$ = this._items$.asObservable();
   readonly unreadCount$ = this._unread$.asObservable();
   readonly todos$ = this._todos$.asObservable();
   readonly todosLoaded$ = this._todosLoaded$.asObservable();
   readonly openTodoCount$: Observable<number> = this._todos$.pipe(map((t) => t.length));

   private get _bg()
   {
      return { context: new HttpContext().set(BACKGROUND_REQUEST, true) };
   }

   constructor(
      private _http: HttpClient,
      private _zone: NgZone,
      private _toasts: ToastService,
      private _sound: NotificationSoundService
   ) { }

   start(userId: string): void
   {
      if (this._sub && this._userId === userId) return;
      this.stop();
      this._userId = userId;
      this._since = null;
      this._sound.setUser(userId);

      const visible$ = fromEvent(document, "visibilitychange").pipe(filter(() => document.visibilityState === "visible"));
      this._sub = merge(timer(0, POLL_MS), visible$)
         .pipe(
            filter(() => document.visibilityState === "visible"),
            exhaustMap(() => this._poll())
         )
         .subscribe();
   }

   stop(): void
   {
      this._sub?.unsubscribe();
      this._sub = null;
      this._items$.next([]);
      this._unread$.next(0);
      this._todos$.next([]);
      this._todosLoaded$.next(false);
   }

   refreshTodos(): void
   {
      this._loadTodos().subscribe();
   }

   markRead(n: IAppNotification): void
   {
      if (n.readAt) return;
      this._http.put(`${this._baseUrl}/notifications/${n._id}/read`, {}, this._bg).pipe(catchError(() => of(null))).subscribe();
      this._items$.next(this._items$.value.map((i) => (i._id === n._id ? { ...i, readAt: new Date().toISOString() } : i)));
      this._unread$.next(Math.max(0, this._unread$.value - 1));
   }

   markAllRead(): void
   {
      this._http.put(`${this._baseUrl}/notifications/read-all`, {}, this._bg).pipe(catchError(() => of(null))).subscribe();
      const now = new Date().toISOString();
      this._items$.next(this._items$.value.map((i) => ({ ...i, readAt: i.readAt || now })));
      this._unread$.next(0);
   }

   ngOnDestroy(): void
   {
      this.stop();
   }

   private _poll(): Observable<unknown>
   {
      const firstLoad = this._since === null;
      const params: Record<string, string> = { limit: "20" };
      if (!firstLoad) params.since = this._since as string;

      return this._http.get<any>(`${this._baseUrl}/notifications`, { params, ...this._bg }).pipe(
         map((res) => (res?.data || []) as IAppNotification[]),
         map((incoming) =>
         {
            if (incoming.length) this._since = incoming[0].createdAt;
            else if (firstLoad) this._since = new Date(0).toISOString();

            if (firstLoad)
            {
               this._items$.next(incoming);
            } else if (incoming.length)
            {
               this._items$.next([...incoming, ...this._items$.value].slice(0, 30));
               this._zone.run(() => this._announce(incoming));
            }
            this._loadUnread();
            if (firstLoad || incoming.some((n) => n.type === "TASK_ASSIGNED")) this._loadTodos().subscribe();
            return incoming;
         }),
         catchError(() =>
         {
            if (firstLoad) this._loadTodos().subscribe();
            return of([]);
         })
      );
   }

   private _announce(items: IAppNotification[]): void
   {
      items
         .slice()
         .reverse()
         .forEach((n) => this._toasts.show({ title: n.title, body: n.body, link: n.link, icon: "lucide:bell" }));
      this._sound.play();
   }

   private _loadUnread(): void
   {
      this._http
         .get<any>(`${this._baseUrl}/notifications/unread-count`, this._bg)
         .pipe(catchError(() => of(null)))
         .subscribe((res) =>
         {
            if (res?.data) this._unread$.next(Number(res.data.count) || 0);
         });
   }

   private _loadTodos(): Observable<ITask[]>
   {
      return this._http.get<any>(`${this._baseUrl}/tasks/my-todos`, this._bg).pipe(
         map((res) => (res?.data || []) as ITask[]),
         map((todos) =>
         {
            this._todos$.next(todos);
            this._todosLoaded$.next(true);
            return todos;
         }),
         catchError(() =>
         {
            this._todosLoaded$.next(true);
            return of([] as ITask[]);
         })
      );
   }
}
