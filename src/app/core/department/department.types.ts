export interface IDepartment {
  _id?: string;
  isActive?: boolean;
  name?: string;
}

export interface IDepartmentSnapshot {
  _id: string;
  name: string;
  isActive: boolean;
  people: {
    total: number;
    joinedThisWeek: number;
    byRole: { level1: number; level2: number; level3: number };
  };
  assets: {
    total: number;
    IN_POOL: number;
    ASSIGNED: number;
    DOWN: number;
    SCRAP: number;
    workingPercent: number;
  };
  tickets: {
    total: number;
    open: number;
    criticalOpen: number;
    byStatus: { [status: string]: number };
  };
  uam: { open: number; byStatus: { [status: string]: number } };
  audits: { open: number; inProgress: number; lastCompletedAt?: string | Date | null };
}

export interface IDepartmentOverview {
  department: IDepartment;
  snapshot: IDepartmentSnapshot;
}
