import { Component, Input, OnChanges } from "@angular/core";
import { AllocationStatus, ITimeline, TimelineEventType } from "src/app/core/asset/asset.types";
import { OwTimelineItem, TimelineKind } from "src/app/modules/shared/ui/recipes.components";

@Component({
  selector: "app-asset-timeline",
  templateUrl: "./asset-timeline.component.html",
})
export class AssetTimelineComponent implements OnChanges {
  @Input() data: ITimeline[] = [];

  items: OwTimelineItem[] = [];

  ngOnChanges(): void {
    this.items = (this.data || []).map((activity) => this.toItem(activity));
  }

  private toItem(activity: ITimeline): OwTimelineItem {
    const ts = activity.timestamp || activity.startDate || (activity.y?.[0] ? new Date(activity.y[0]) : null);
    const captionParts: string[] = [];
    if (ts) captionParts.push(this.formatWhen(ts));
    const user = this.getUserName(activity);
    if (user) captionParts.push(`User: ${user}`);
    const duration = this.formatDuration(
      activity.durationInDays || 0,
      activity.durationInHours || 0,
      activity.durationInMinutes || 0
    );
    if (activity.duration && activity.duration > 0) {
      captionParts.push(`Duration: ${duration}`);
    }
    if (activity.x === AllocationStatus.IN_POOL && (activity.durationInDays || 0) > 0) {
      captionParts.push(`In pool for ${duration}`);
    }

    const link =
      activity.eventType === TimelineEventType.TICKET_CREATED && activity.ticketId
        ? `/ticket/${activity.ticketId}`
        : undefined;

    return {
      kind: this.timelineKind(activity),
      title: this.getEventTitle(activity),
      caption: captionParts.join(" · "),
      meta: activity.ticketSubject && link ? `Ticket: ${activity.ticketSubject}` : undefined,
      link,
    };
  }

  private timelineKind(activity: ITimeline): TimelineKind {
    if (activity.eventType === TimelineEventType.TICKET_CREATED) return "ticket";
    const status = activity.x || activity.eventType;
    switch (status) {
      case AllocationStatus.IN_POOL:
      case TimelineEventType.RETURNED_TO_POOL:
        return "pool";
      case AllocationStatus.ASSIGNED:
      case TimelineEventType.ASSIGNED_TO_USER:
        return "assigned";
      case AllocationStatus.DOWN:
      case TimelineEventType.MOVED_TO_REPAIR:
        return "repair";
      case AllocationStatus.SCRAP:
        return "retired";
      default:
        if (activity.eventType === TimelineEventType.ASSET_CREATED) return "pool";
        return "neutral";
    }
  }

  private getEventTitle(activity: ITimeline): string {
    if (activity.description) return activity.description;
    if (activity.eventType === TimelineEventType.ASSET_CREATED) return "Asset created";
    if (activity.eventType === TimelineEventType.TICKET_CREATED) {
      return activity.ticketSubject || "Ticket created";
    }
    if (activity.eventType === TimelineEventType.ASSIGNED_TO_USER) {
      const user = this.getUserName(activity);
      return user ? `Assigned to ${user}` : "Assigned to user";
    }
    if (activity.eventType === TimelineEventType.RETURNED_TO_POOL) return "Returned to pool";
    if (activity.eventType === TimelineEventType.MOVED_TO_REPAIR) return "Moved to repair";
    if (activity.eventType) return String(activity.eventType).replace(/_/g, " ").toLowerCase();
    if (activity.x) return String(activity.x).replace(/_/g, " ").toLowerCase();
    return "Event";
  }

  private formatWhen(value: string | Date | number): string {
    const d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  private getUserName(activity: ITimeline): string {
    if (activity.firstName && activity.lastName) {
      if (activity.firstName.toUpperCase() === activity.lastName.toUpperCase()) return activity.firstName;
      return `${activity.firstName} ${activity.lastName}`;
    }
    return "";
  }

  private formatDuration(days: number, hours: number, minutes: number): string {
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} day${days > 1 ? "s" : ""}`);
    if (hours > 0) parts.push(`${hours} hour${hours > 1 ? "s" : ""}`);
    if (minutes > 0 && days === 0) parts.push(`${minutes} minute${minutes > 1 ? "s" : ""}`);
    return parts.length > 0 ? parts.join(", ") : "Less than a minute";
  }
}