import { IBranchSnapshot } from "../branch/branch.types";

export interface IDashboard {
  assets?: IAssetDashboard;
  ticket?: ITicketDashboard;
  users?: IUserDashboard;
  itUserSpecificDetails?: IITUserSpecificDetailDashboard;
  branches?: IBranchSnapshot[];
}
export interface IAssetDashboard {
  assetStatusCount?: {
    IN_POOL?: number;
    ASSIGNED?: number;
    SCRAP?: number;
    DOWN?: number;
  };
  assetsCountWithUpcommingExpireingInDays?: {
    WARRANTY?: number;
    AMC?: number;
  };
  assetsCountExpired?: {
    WARRANTY?: number;
    AMC?: number;
  };
  warrantyCoverageItems?: IWarrantyCoverageItem[];
  registeredAssets?: number;
  /** Sum of purchase cost over every asset with a cost recorded */
  totalPurchaseCost?: number;
  /** Straight-line book value today of costed assets that are not retired */
  totalBookValue?: number;
  /** Number of assets with a purchase cost recorded */
  costedAssets?: number;
  lastTenCreatedAssetsDetails?: {
    _id?: string;
    serialNo?: string;
    hostName?: string;
    type?: string;
    createdAt?: string;
  }[];
  branchWiseOverallAssets?: {
    _id?: string;
    count?: number;
    branchCode?: string;
    name?: string;
    IN_POOL?: number;
    ASSIGNED?: number;
    SCRAP?: number;
    DOWN?: number;
  }[];
  branchWiseAssetAllocationAssets?: [
    {
      _id?: string;
      branchCode?: string;
      name?: string;
      IN_POOL?: number;
      ASSIGNED?: number;
      SCRAP?: number;
      DOWN?: number;
    }
  ];
}
export interface IWarrantyCoverageItem {
  assetId?: string;
  assetCode?: string;
  name?: string;
  type?: string;
  branchName?: string;
  endAt?: string;
  coverageType?: "WARRANTY" | "AMC";
  status?: "expired" | "soon";
}
export interface ITicketDashboard {
  ticketStatusCount?: {
    Assigned?: number;
    Closed?: number;
    Hold?: number;
    "In Progress"?: number;
    Open?: number;
    "Vendor Dependency"?: number;
  };
}
export interface IITUserSpecificDetailDashboard {
  assignedTickets?: number;
  todaysCompletedTickets?: number;
  ongoingTickets?: number;
}
export interface IUserDashboard {
  totalUsers?: number;
  thisWeekNewJoinees?: INewJoineeDashboard[];
  branchWiseUsers?: {
    _id?: string;
    count?: number;
    branchCode?: string;
    name?: string;
  }[];
}

export interface INewJoineeDashboard {
  _id?: string;
  firstName?: string;
  lastName?: string;
  isAssetAllocated?: boolean;
  totalAssetsAllocated?: number;
  createdAt?: string;
}

export interface INamedCount {
  key: string;
  label: string;
  count: number;
}

export interface IMoneySlice {
  key: string;
  label: string;
  count: number;
  purchaseCost: number;
  bookValue: number;
}

export interface ICoverageBuckets {
  expired: number;
  d30: number;
  d60: number;
  d90: number;
}

export interface IDashboardInsights {
  snapshot?: {
    fleetTotal?: number;
    workingPercent?: number;
    down?: number;
    downPercent?: number;
    scrap?: number;
    openTickets?: number;
    criticalOpen?: number;
    people?: number;
    joinersWithoutDevice?: number;
    coverageAtRisk?: number;
    openUam?: number;
    missingAssets?: number;
    overdueTasks?: number;
    purchaseCost?: number;
    bookValue?: number;
    costedAssets?: number;
    costCoveragePercent?: number;
    utilizationPercent?: number;
  };
  money?: {
    purchaseCost?: number;
    bookValue?: number;
    depreciated?: number;
    costedAssets?: number;
    uncostedAssets?: number;
    costCoveragePercent?: number;
    byOffice?: IMoneySlice[];
    byType?: IMoneySlice[];
  };
  fleet?: {
    status?: { IN_POOL?: number; ASSIGNED?: number; DOWN?: number; SCRAP?: number };
    utilizationPercent?: number;
    typeMix?: INamedCount[];
    idlePoolByType?: INamedCount[];
    ageBuckets?: INamedCount[];
    refreshDue12Months?: number;
  };
  coverage?: {
    warranty?: ICoverageBuckets;
    amc?: ICoverageBuckets;
    uncovered?: number;
  };
  desk?: {
    byStatus?: { [status: string]: number };
    aging?: INamedCount[];
    categoryMix?: INamedCount[];
    mttrDays?: number | null;
    closedLast90?: number;
    officeRanking?: {
      id: string;
      name: string;
      open: number;
      criticalOpen: number;
      per100People: number;
    }[];
  };
  access?: {
    open?: number;
    funnel?: INamedCount[];
    overdueDeactivations?: number;
    overdueItems?: {
      id: string;
      uamNumber: string;
      date: string;
      kind: "temporary" | "ad-deactivation" | "ad-deletion";
    }[];
  };
  audit?: {
    missingAssets?: number;
    missingValue?: number;
    missingCosted?: number;
    offices?: {
      id: string;
      name: string;
      lastCompletedAt?: string | null;
      daysSinceLastAudit?: number | null;
    }[];
  };
  offices?: IOfficeScore[];
  dataQuality?: {
    missingCost?: number;
    missingPurchaseDate?: number;
    missingWarranty?: number;
    missingSerial?: number;
    ticketsMissingCategory?: number;
    ticketsUnassignedOpen?: number;
    usersMissingOffice?: number;
    usersMissingDepartment?: number;
    costedPercent?: number;
  };
}

export interface IOfficeScore {
  id: string;
  name: string;
  branchCode: string;
  people: number;
  assets: number;
  openTickets: number;
  ticketsPer100: number;
  workingPercent: number;
  bookValue: number;
  healthScore: number;
  rank: number;
}
