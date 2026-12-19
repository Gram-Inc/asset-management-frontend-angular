export interface IBranch {
  _id?: string;
  name: string;
  address1: string;
  address2?: string;
  address3?: string;
  city: string;
  country: string;
  state: string;
  fqdn?: string;
  branchCode: string;
  userCount?: number;
  assetCount?: number;
  isActive?: boolean;
}

export interface IBranchPeopleMetrics {
  total: number;
  joinedThisWeek: number;
  byRole: { level1: number; level2: number; level3: number };
}

export interface IBranchAssetMetrics {
  total: number;
  IN_POOL: number;
  ASSIGNED: number;
  DOWN: number;
  SCRAP: number;
  workingPercent: number;
  totalPurchaseCost: number;
  totalBookValue: number;
  costedAssets: number;
  warrantyExpired: number;
  warrantySoon: number;
  amcExpired: number;
  amcSoon: number;
}

export interface IBranchTicketMetrics {
  total: number;
  open: number;
  criticalOpen: number;
  byStatus: { [status: string]: number };
}

export interface IBranchUamMetrics {
  open: number;
  byStatus: { [status: string]: number };
}

export interface IBranchAuditMetrics {
  open: number;
  inProgress: number;
  lastCompletedAt?: string | Date | null;
}

export interface IBranchSnapshot {
  _id: string;
  name: string;
  branchCode: string;
  city: string;
  state: string;
  country: string;
  isActive: boolean;
  people: IBranchPeopleMetrics;
  assets: IBranchAssetMetrics;
  tickets: IBranchTicketMetrics;
  uam: IBranchUamMetrics;
  audits: IBranchAuditMetrics;
}

export interface IBranchOverview {
  branch: IBranch;
  snapshot: IBranchSnapshot;
}
