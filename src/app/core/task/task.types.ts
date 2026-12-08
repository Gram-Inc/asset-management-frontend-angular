import { IUser } from "../user/user.types";

export type TaskStatus = "OPEN" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
   { value: "OPEN", label: "Open" },
   { value: "IN_PROGRESS", label: "In progress" },
   { value: "DONE", label: "Done" },
   { value: "CANCELLED", label: "Cancelled" },
];

export const TASK_PRIORITIES: { value: TaskPriority; label: string }[] = [
   { value: "LOW", label: "Low" },
   { value: "MEDIUM", label: "Medium" },
   { value: "HIGH", label: "High" },
   { value: "CRITICAL", label: "Critical" },
];

export type TaskUser = Pick<IUser, "_id" | "firstName" | "lastName" | "email">;

export interface ITaskChecklistItem
{
   _id: string;
   text: string;
   done: boolean;
   doneBy?: TaskUser | string | null;
   doneAt?: string | null;
}

export interface ITaskAttachment
{
   _id: string;
   originalName: string;
   mimeType: string;
   size: number;
   uploadedBy?: TaskUser | string;
   uploadedAt: string;
}

export interface ITask
{
   _id: string;
   code: string;
   title: string;
   description?: string;
   status: TaskStatus;
   priority: TaskPriority;
   createdBy: TaskUser | string;
   assignees: (TaskUser | string)[];
   deadline?: string | null;
   completedAt?: string | null;
   checklist: ITaskChecklistItem[];
   attachments?: ITaskAttachment[];
   linkedAssetId?: { _id: string; name?: string; assetCode?: string; type?: string; allocationStatus?: string } | string | null;
   linkedTicketId?: { _id: string; subject?: string; description?: string; callStatus?: string } | string | null;
   linkedUamId?: { _id: string; uamNumber?: string; status?: string; requestTypeAction?: string } | string | null;
   createdAt?: string;
   updatedAt?: string;
   can?: { manage: boolean; work: boolean; delete: boolean };
}

export interface ITaskComment
{
   _id: string;
   task: string;
   message: string;
   messageByUser: TaskUser | string;
   createdAt: string;
}

export interface ITaskPage
{
   page: number;
   limit: number;
   totalPage: number;
   totaldata: number;
   data: ITask[];
}

export interface CreateTaskInput
{
   title: string;
   description?: string;
   priority?: TaskPriority;
   deadline?: string | null;
   assignees?: string[];
   checklist?: { text: string }[];
   linkedAssetId?: string | null;
   linkedTicketId?: string | null;
   linkedUamId?: string | null;
}

export type UpdateTaskInput = Partial<CreateTaskInput> & { status?: TaskStatus };
