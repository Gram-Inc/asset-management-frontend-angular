import { HttpClient, HttpEvent, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { environment } from "src/environments/environment";
import { CreateTaskInput, ITask, ITaskComment, ITaskPage, TaskStatus, TaskUser, UpdateTaskInput } from "./task.types";

@Injectable({ providedIn: "root" })
export class TaskService
{
   private _baseUrl = environment.baseUrl;

   constructor(private _http: HttpClient) { }

   paginate(options: { page?: number; limit?: number; search?: string; status?: string; scope?: "all" | "mine" | "created"; sort?: string; order?: string } = {}): Observable<ITaskPage>
   {
      let params = new HttpParams().set("page", String(options.page ?? 1)).set("limit", String(options.limit ?? 10));
      if (options.search) params = params.set("search", options.search);
      if (options.status) params = params.set("status", options.status);
      if (options.scope && options.scope !== "all") params = params.set("scope", options.scope);
      if (options.sort) {
         params = params.set("sort", options.sort).set("order", options.order || "desc");
      }
      return this._http.get<any>(`${this._baseUrl}/tasks/paginate`, { params }).pipe(
         map((res) => ({ page: res.page, limit: res.limit, totalPage: res.totalPage, totaldata: res.totaldata, data: res.data || [] }))
      );
   }

   myTodos(): Observable<ITask[]>
   {
      return this._http.get<any>(`${this._baseUrl}/tasks/my-todos`).pipe(map((res) => res.data || []));
   }

   get(id: string): Observable<ITask>
   {
      return this._http.get<any>(`${this._baseUrl}/tasks/${id}`).pipe(map((res) => res.data));
   }

   create(input: CreateTaskInput): Observable<ITask>
   {
      return this._http.post<any>(`${this._baseUrl}/tasks`, input).pipe(map((res) => res.data));
   }

   update(id: string, input: UpdateTaskInput): Observable<ITask>
   {
      return this._http.put<any>(`${this._baseUrl}/tasks/${id}`, input).pipe(map((res) => res.data));
   }

   setStatus(id: string, status: TaskStatus): Observable<ITask>
   {
      return this._http.put<any>(`${this._baseUrl}/tasks/${id}/status`, { status }).pipe(map((res) => res.data));
   }

   delete(id: string): Observable<any>
   {
      return this._http.delete<any>(`${this._baseUrl}/tasks/${id}`);
   }

   addChecklistItem(id: string, text: string): Observable<ITask>
   {
      return this._http.post<any>(`${this._baseUrl}/tasks/${id}/checklist`, { text }).pipe(map((res) => res.data));
   }

   updateChecklistItem(id: string, itemId: string, patch: { done?: boolean; text?: string }): Observable<ITask>
   {
      return this._http.put<any>(`${this._baseUrl}/tasks/${id}/checklist/${itemId}`, patch).pipe(map((res) => res.data));
   }

   removeChecklistItem(id: string, itemId: string): Observable<ITask>
   {
      return this._http.delete<any>(`${this._baseUrl}/tasks/${id}/checklist/${itemId}`).pipe(map((res) => res.data));
   }

   uploadAttachment(id: string, file: File): Observable<HttpEvent<any>>
   {
      const body = new FormData();
      body.append("file", file, file.name);
      return this._http.post<any>(`${this._baseUrl}/tasks/${id}/attachments`, body, { reportProgress: true, observe: "events" });
   }

   downloadAttachment(id: string, attachmentId: string): Observable<Blob>
   {
      return this._http.get(`${this._baseUrl}/tasks/${id}/attachments/${attachmentId}`, { responseType: "blob" });
   }

   removeAttachment(id: string, attachmentId: string): Observable<ITask>
   {
      return this._http.delete<any>(`${this._baseUrl}/tasks/${id}/attachments/${attachmentId}`).pipe(map((res) => res.data));
   }

   comments(taskId: string): Observable<ITaskComment[]>
   {
      return this._http.get<any>(`${this._baseUrl}/task-comments`, { params: { taskId } }).pipe(map((res) => res.data || []));
   }

   postComment(taskId: string, message: string): Observable<ITaskComment>
   {
      return this._http.post<any>(`${this._baseUrl}/task-comments`, { task: taskId, message }).pipe(map((res) => res.data));
   }

   /** Everyone signed in can read this list (`/users/paginate` is level1/level2 only); used as the assignee picker fallback. */
   userDirectory(): Observable<TaskUser[]>
   {
      return this._http.get<any>(`${this._baseUrl}/users/dropdown-list`).pipe(
         map((res) =>
            Object.entries((res?.data || {}) as Record<string, string>).map(([_id, name]) =>
            {
               const [firstName, ...rest] = String(name || "").trim().split(/\s+/);
               return { _id, firstName: firstName || "", lastName: rest.join(" "), email: "" } as TaskUser;
            })
         )
      );
   }
}
