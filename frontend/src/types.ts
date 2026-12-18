export type AttendanceStatus = 'P' | 'L' | 'A' | 'O' | 'X';
export type NullableAttendanceStatus = AttendanceStatus | null;

export type DashboardStatusFilter =
  | 'all'
  | 'in_temple'
  | 'exclude_out'
  | 'exclude_sick'
  | 'out_as_zero'
  | 'sick_as_zero';

export type ProgramKey = 'mangalaArti' | 'japa' | 'guruPuja' | 'sbClass';

export interface StatusCounts {
  P: number;
  L: number;
  A: number;
  O: number;
  X: number;
}

export interface ProgramStatuses {
  mangalaArti: NullableAttendanceStatus;
  japa: NullableAttendanceStatus;
  guruPuja: NullableAttendanceStatus;
  sbClass: NullableAttendanceStatus;
}

export interface Devotee {
  _id: string;
  name: string;
  serialNumber: number;
  isActive: boolean;
  notes?: string;
  exemptFromOutPolicy?: boolean;
  recentScore?: number | null;
  recentDays?: number;
}

export interface DailyAttendanceRow {
  devoteeId: string;
  name: string;
  serialNumber: number;
  isActive: boolean;
  recentScore?: number | null;
  recentDays?: number;
  programs: ProgramStatuses;
  dayScore: number | null;
  remarks: string;
  markedBy: string;
}

export interface DailySheetResponse {
  date: string;
  rows: DailyAttendanceRow[];
  summary: {
    totalDevotees: number;
    markedCount: number;
    overallDayAvg: number | null;
    programStats: {
      key: ProgramKey;
      P: number;
      L: number;
      A: number;
      O: number;
      X: number;
      unmarked: number;
      avgScore: number | null;
    }[];
  };
}

export interface DailyHighlight {
  id: string;
  category: 'streak' | 'all_programs' | 'comeback' | 'club';
  emoji: string;
  title: string;
  message: string;
  devoteeId?: string;
  devoteeName?: string;
  streakDays?: number;
}

export interface LeavePolicyDevoteeStat {
  devoteeId: string;
  name: string;
  serialNumber: number;
  exemptFromOutPolicy: boolean;
  outDays: number;
  sickDays: number;
  inTempleDays: number;
  outPercentage: number;
}

export interface LeavePolicyReport {
  windowStart: string | null;
  windowEnd: string | null;
  windowDays: number;
  thresholdDays: number;
  flagged: LeavePolicyDevoteeStat[];
  exempt: LeavePolicyDevoteeStat[];
  allWithLeaves: LeavePolicyDevoteeStat[];
}

export interface DashboardPayload {
  months: { key: string; label: string; shortLabel: string }[];
  weeks: {
    label: string;
    weekOrder: number;
    monthIndex: number;
    monthKey: string;
    source: 'daily' | 'historical' | 'mixed';
  }[];
  progs: string[];
  progKeys: ProgramKey[];
  statusFilter: DashboardStatusFilter;
  highlights: DailyHighlight[];
  leavePolicy: LeavePolicyReport;
  devs: {
    id: string;
    name: string;
    serialNumber: number;
    isActive: boolean;
    exemptFromOutPolicy: boolean;
    v: ((number | null)[] | null)[];
    overallAvg: number | null;
    programAvgs: (number | null)[];
    recordedWeeksCount: number;
    dailyDaysCount: number;
    statusCounts: StatusCounts;
  }[];
  summary: {
    groupAvg: number | null;
    totalDevotees: number;
    trackedDevotees: number;
    above90Count: number;
    between75And89Count: number;
    below75Count: number;
    missingCount: number;
    latestDateMarked: string | null;
    totalDailyRecords: number;
    statusCounts: StatusCounts;
  };
}

export interface DailyRangeRecord {
  id: string;
  date: string;
  devoteeId: string;
  devoteeName: string;
  programs: ProgramStatuses;
  dayScore: number | null;
  remarks: string;
  markedBy: string;
}

export interface AuthStatus {
  authRequired: boolean;
  authenticated: boolean;
  username?: string;
}

export interface MonthlyDevoteeDayRow {
  day: number;
  date: string;
  weekday: string;
  programs: ProgramStatuses;
  dayScore: number | null;
  remarks: string;
  markedBy: string;
}

export interface MonthlyDevoteeSheetResponse {
  devotee: {
    id: string;
    name: string;
    serialNumber: number;
    isActive: boolean;
  };
  month: string;
  daysInMonth: number;
  rows: MonthlyDevoteeDayRow[];
  summary: {
    markedDaysCount: number;
    programAvgs: (number | null)[];
    overallAvg: number | null;
  };
}

export interface ExcelImportDevoteePreview {
  serialNumber: number | null;
  name: string;
  matched: boolean;
  devoteeId: string | null;
  markedDaysCount: number;
  programAvgs: (number | null)[];
  overallAvg: number | null;
}

export interface ExcelImportResult {
  dryRun: boolean;
  sheetName: string;
  availableSheets: string[];
  month: string;
  daysInMonth: number;
  daysDetected: number;
  totalDevoteesInSheet: number;
  matchedDevoteesCount: number;
  unmatchedNames: string[];
  totalDailyRecords: number;
  warnings: string[];
  devoteePreviews: ExcelImportDevoteePreview[];
  devoteesCreated: number;
  dailyRecordsProcessed: number;
  dailyUpserted: number;
  deletedExistingCount: number;
}

export interface LeaveApplication {
  id: string;
  devoteeId: string;
  devoteeName: string;
  exemptFromOutPolicy: boolean;
  departmentService: string;
  applicationDate: string;
  leaveType: 'O' | 'X';
  purposeOfVisit: string;
  purposeOther: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  expectedReturnDate: string;
  expectedReturnTime: string;
  markFromDate: string;
  markToDate: string;
  accompanyingDevotees: { id: string; name: string }[];
  accompanyingDevoteesText: string;
  markAccompanying: boolean;
  additionalDetails: string;
  serviceArrangements: string;
  applicantConfirmed: boolean;
  approvals: {
    sewaAuthority: boolean;
    ashramInCharge: boolean;
    vicePresident: boolean;
    templePresident: boolean;
  };
  status: 'approved' | 'pending' | 'cancelled';
  createdBy: string;
  createdAt: string;
}
