export type AttendanceStatus = 'P' | 'L' | 'A';
export type NullableAttendanceStatus = AttendanceStatus | null;

export type ProgramKey = 'mangalaArti' | 'japa' | 'guruPuja' | 'sbClass';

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
      unmarked: number;
      avgScore: number | null;
    }[];
  };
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
  devs: {
    id: string;
    name: string;
    serialNumber: number;
    isActive: boolean;
    v: ((number | null)[] | null)[];
    overallAvg: number | null;
    programAvgs: (number | null)[];
    recordedWeeksCount: number;
    dailyDaysCount: number;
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
