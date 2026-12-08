export interface ITicket
{
   _id?: string;
   callesAttenedByUser?: Partial<ICallesAttenedByUser[]>;
   description?: string;
   requestFromUserId?: string | Partial<{ _id?: string; firstName?: string; lastName?: string }>;
   assignedToUserId?: string | Partial<{ _id?: string; firstName?: string; lastName?: string }>;
   callMedium?: string;
   department?: string;
   natureOfCall?: string;
   email?: string;
   category?: string;
   subCategory?: string;
   callStatus?: TicketStatus;
   priority?: TicketPriority;
   createdAt?: string;
   updatedAt?: string;
   closingDescription?: string;
   assetId?: string | Partial<{ _id?: string; assetCode?: string; name?: string; category?: string }>;
   subject?: string;
}
export interface ICallesAttenedByUser
{
   userId?: string;
   from?: string;
   _id?: string;
}
export enum TicketPriority
{
   Low = "Low",
   Medium = "Medium",
   High = "High",
   Critical = "Critical"
}
export enum TicketStatus
{
   Assigned = "Assigned",
   Closed = "Closed",
   Hold = "Hold",
   InProgress = "In Progress",
   Open = "Open",
   VendorDependency = "Vendor Dependency"
}

export enum TicketNatureOfCall
{
   Incident = "Incident",
   Request = "Request"
}

export interface ITicketChat
{
   _id: string;
   mentionedUsers: [],
   chatBy: string;
   message: string;
   ticket: string;
   messageByUser: {
      _id: string;
      lastName: string;
      firstName: string;
   },
   createdAt: string;
   updatedAt: string;
}
