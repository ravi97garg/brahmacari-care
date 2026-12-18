export const ATTENDANCE_STATUSES = ['P', 'L', 'A', 'O', 'X'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];
export type NullableAttendanceStatus = AttendanceStatus | null;

export const STATUS_WEIGHT: Record<AttendanceStatus, number> = {
  P: 100,
  L: 50,
  A: 0,
  O: 100,
  X: 100,
};

export type DashboardStatusFilter =
  | 'all'
  | 'in_temple'
  | 'exclude_out'
  | 'exclude_sick'
  | 'out_as_zero'
  | 'sick_as_zero';

export const PROGRAM_KEYS = [
  'mangalaArti',
  'japa',
  'guruPuja',
  'sbClass',
] as const;
export type ProgramKey = (typeof PROGRAM_KEYS)[number];

export const PROGRAM_LABELS: Record<ProgramKey, string> = {
  mangalaArti: 'Mangala Arti',
  japa: 'Japa',
  guruPuja: 'Guru Puja',
  sbClass: 'SB Class',
};

export const PROGRAM_LIST = PROGRAM_KEYS.map((key) => ({
  key,
  label: PROGRAM_LABELS[key],
}));

export const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function statusToScore(
  status: NullableAttendanceStatus | undefined,
  filter: DashboardStatusFilter = 'all',
): number | null {
  if (!status) return null;
  if (filter === 'in_temple' && (status === 'O' || status === 'X')) return null;
  if (filter === 'exclude_out' && status === 'O') return null;
  if (filter === 'exclude_sick' && status === 'X') return null;
  if (filter === 'out_as_zero' && status === 'O') return 0;
  if (filter === 'sick_as_zero' && status === 'X') return 0;
  return STATUS_WEIGHT[status] ?? null;
}

export interface WeekBucket {
  year: number;
  month: number; // 1-12
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g. "Dec 2026" or "May"
  weekNumber: number; // 1-6 (Mon-Sun calendar week within month)
  weekLabel: string; // e.g. "Dec W3"
  weekOrder: number; // YYYYMMWW
}

/**
 * Computes Monday-to-Sunday calendar week index within the date's month (1..6).
 * Matches the standalone sheet's week partitioning (e.g. May 2026: 5 weeks, Aug 2026: 6 weeks).
 */
export function getWeekBucket(dateStr: string): WeekBucket {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  // Day of week for the 1st of the month in UTC, converted so Monday=0 .. Sunday=6
  const firstDayUtc = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const mondayFirstOffset = (firstDayUtc + 6) % 7;
  const weekNumber = Math.floor((day - 1 + mondayFirstOffset) / 7) + 1;

  const shortMonth = SHORT_MONTHS[month - 1] ?? mStr;
  const monthKey = `${yStr}-${mStr}`;
  const monthLabel = `${shortMonth} ${year}`;
  const weekLabel = `${shortMonth} '${yStr.slice(-2)} W${weekNumber}`;
  const weekOrder = year * 10000 + month * 100 + weekNumber;

  return {
    year,
    month,
    monthKey,
    monthLabel,
    weekNumber,
    weekLabel,
    weekOrder,
  };
}
