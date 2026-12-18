import {
  PROGRAM_KEYS,
  PROGRAM_LABELS,
  statusToScore,
} from '../common/attendance.constants';
import { shiftDateStr } from '../common/recent-score.helper';
import { DailyAttendanceLean, DevoteeLean } from './dashboard.helper';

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

export function buildDailyHighlights(params: {
  devotees: DevoteeLean[];
  dailyRecords: DailyAttendanceLean[];
  latestDateMarked: string | null;
}): DailyHighlight[] {
  const { devotees, dailyRecords, latestDateMarked } = params;
  if (!latestDateMarked || !dailyRecords.length) return [];

  // Index records: devoteeId -> Map<date, DailyAttendanceLean>
  const byDevDate = new Map<string, Map<string, DailyAttendanceLean>>();
  for (const rec of dailyRecords) {
    const devId = String(rec.devoteeId);
    if (!byDevDate.has(devId)) {
      byDevDate.set(devId, new Map());
    }
    byDevDate.get(devId)!.set(rec.date, rec);
  }

  const programStreaks: {
    devoteeId: string;
    name: string;
    programLabel: string;
    streak: number;
  }[] = [];
  const fullDayStreaks: { devoteeId: string; name: string; streak: number }[] =
    [];
  const comebacks: {
    devoteeId: string;
    name: string;
    delta: number;
    recentAvg: number;
  }[] = [];

  const last7Start = shiftDateStr(latestDateMarked, -6);
  const prev7Start = shiftDateStr(latestDateMarked, -13);
  const prev7End = shiftDateStr(latestDateMarked, -7);

  let weeklyPerfectCount = 0;

  for (const dev of devotees) {
    const devId = String(dev._id);
    const dateMap = byDevDate.get(devId);
    if (!dateMap) continue;

    // 1. Consecutive 'P' streak ending on latestDateMarked for each program
    for (const key of PROGRAM_KEYS) {
      let streak = 0;
      let cursor = latestDateMarked;
      while (true) {
        const rec = dateMap.get(cursor);
        if (rec?.programs?.[key] === 'P') {
          streak += 1;
          cursor = shiftDateStr(cursor, -1);
        } else {
          break;
        }
      }
      if (streak >= 5) {
        programStreaks.push({
          devoteeId: devId,
          name: dev.name,
          programLabel: PROGRAM_LABELS[key],
          streak,
        });
      }
    }

    // 2. Consecutive all-4-programs 'P' streak ending on latestDateMarked
    let fullStreak = 0;
    let cursor = latestDateMarked;
    while (true) {
      const rec = dateMap.get(cursor);
      const allP =
        rec && PROGRAM_KEYS.every((k) => rec.programs?.[k] === 'P');
      if (allP) {
        fullStreak += 1;
        cursor = shiftDateStr(cursor, -1);
      } else {
        break;
      }
    }
    if (fullStreak >= 5) {
      fullDayStreaks.push({
        devoteeId: devId,
        name: dev.name,
        streak: fullStreak,
      });
    }

    // 3. Weekly comeback & 100% Punctuality Club (last 7 days vs prior 7 days)
    const last7Scores: number[] = [];
    const prev7Scores: number[] = [];
    let last7AllOnTime = true;
    let last7HasAny = false;

    for (const [date, rec] of dateMap.entries()) {
      const target =
        date >= last7Start && date <= latestDateMarked
          ? last7Scores
          : date >= prev7Start && date <= prev7End
            ? prev7Scores
            : null;
      if (!target) continue;

      for (const k of PROGRAM_KEYS) {
        const st = rec.programs?.[k] ?? null;
        const sc = statusToScore(st);
        if (sc != null) {
          target.push(sc);
          if (target === last7Scores) {
            last7HasAny = true;
            if (st === 'L' || st === 'A') {
              last7AllOnTime = false;
            }
          }
        }
      }
    }

    if (last7HasAny && last7Scores.length >= 12 && last7AllOnTime) {
      weeklyPerfectCount += 1;
    }

    if (last7Scores.length >= 12 && prev7Scores.length >= 12) {
      const lastAvg =
        last7Scores.reduce((s, v) => s + v, 0) / last7Scores.length;
      const prevAvg =
        prev7Scores.reduce((s, v) => s + v, 0) / prev7Scores.length;
      const delta = Math.round(lastAvg - prevAvg);
      if (delta >= 8) {
        comebacks.push({
          devoteeId: devId,
          name: dev.name,
          delta,
          recentAvg: Math.round(lastAvg),
        });
      }
    }
  }

  const highlights: DailyHighlight[] = [];

  // Prioritize milestone streaks (10, 14, 21, 30, 50, 60, 100...) and highest streaks
  const isMilestone = (n: number) =>
    [5, 7, 10, 14, 15, 21, 30, 45, 50, 60, 75, 90, 100, 108].includes(n);

  fullDayStreaks.sort((a, b) => {
    const mDiff = Number(isMilestone(b.streak)) - Number(isMilestone(a.streak));
    if (mDiff !== 0) return mDiff;
    return b.streak - a.streak;
  });

  for (const item of fullDayStreaks.slice(0, 3)) {
    highlights.push({
      id: `full-${item.devoteeId}`,
      category: 'all_programs',
      emoji: '🔥',
      title: `${item.streak}-Day Full Morning Streak`,
      message: `Bravo! ${item.name} has completed a ${item.streak}-day streak across all 4 morning programs with P!`,
      devoteeId: item.devoteeId,
      devoteeName: item.name,
      streakDays: item.streak,
    });
  }

  // Pick standout program streaks (avoiding duplicating devotees already shown in fullDayStreaks unless different)
  const shownFullIds = new Set(fullDayStreaks.slice(0, 3).map((x) => x.devoteeId));
  programStreaks.sort((a, b) => {
    const mDiff = Number(isMilestone(b.streak)) - Number(isMilestone(a.streak));
    if (mDiff !== 0) return mDiff;
    const unshownDiff =
      Number(!shownFullIds.has(b.devoteeId)) -
      Number(!shownFullIds.has(a.devoteeId));
    if (unshownDiff !== 0) return unshownDiff;
    return b.streak - a.streak;
  });

  const seenProgPair = new Set<string>();
  for (const item of programStreaks) {
    const key = `${item.devoteeId}:${item.programLabel}`;
    if (seenProgPair.has(key)) continue;
    seenProgPair.add(key);
    highlights.push({
      id: `prog-${item.devoteeId}-${item.programLabel}`,
      category: 'streak',
      emoji: '🌟',
      title: `${item.streak}-Day ${item.programLabel} Streak`,
      message: `Bravo! ${item.name} has completed a ${item.streak}-day streak on ${item.programLabel}!`,
      devoteeId: item.devoteeId,
      devoteeName: item.name,
      streakDays: item.streak,
    });
    if (highlights.length >= 7) break;
  }

  comebacks.sort((a, b) => b.delta - a.delta);
  for (const cb of comebacks.slice(0, 2)) {
    highlights.push({
      id: `comeback-${cb.devoteeId}`,
      category: 'comeback',
      emoji: '📈',
      title: `Weekly Comeback (+${cb.delta}%)`,
      message: `Well done! ${cb.name} jumped +${cb.delta}% this week to ${cb.recentAvg}%!`,
      devoteeId: cb.devoteeId,
      devoteeName: cb.name,
    });
  }

  if (weeklyPerfectCount > 0) {
    highlights.push({
      id: 'weekly-perfect-club',
      category: 'club',
      emoji: '🏆',
      title: '100% Punctuality Club',
      message: `Hari Bol! ${weeklyPerfectCount} devotee${weeklyPerfectCount > 1 ? 's' : ''} attended the last 7 days without a single Late or Absent!`,
    });
  }

  return highlights;
}

export function computeLeavePolicyReport(params: {
  devotees: DevoteeLean[];
  dailyRecords: DailyAttendanceLean[];
  anchorDate: string | null;
  windowDays?: number;
  thresholdDays?: number;
}): LeavePolicyReport {
  const windowDays = params.windowDays ?? 30;
  const thresholdDays = params.thresholdDays ?? 5;
  const windowEnd = params.anchorDate;

  if (!windowEnd) {
    return {
      windowStart: null,
      windowEnd: null,
      windowDays,
      thresholdDays,
      flagged: [],
      exempt: [],
      allWithLeaves: [],
    };
  }

  const windowStart = shiftDateStr(windowEnd, -(windowDays - 1));

  const dayMap = new Map<
    string,
    { outDates: Set<string>; sickDates: Set<string>; inDates: Set<string> }
  >();

  for (const rec of params.dailyRecords) {
    if (rec.date < windowStart || rec.date > windowEnd) continue;
    const devId = String(rec.devoteeId);
    if (!dayMap.has(devId)) {
      dayMap.set(devId, {
        outDates: new Set(),
        sickDates: new Set(),
        inDates: new Set(),
      });
    }
    const agg = dayMap.get(devId)!;
    const vals = PROGRAM_KEYS.map((k) => rec.programs?.[k] ?? null);
    if (vals.some((v) => v === 'O')) agg.outDates.add(rec.date);
    if (vals.some((v) => v === 'X')) agg.sickDates.add(rec.date);
    if (vals.some((v) => v === 'P' || v === 'L')) agg.inDates.add(rec.date);
  }

  const stats: LeavePolicyDevoteeStat[] = params.devotees.map((d) => {
    const devId = String(d._id);
    const agg = dayMap.get(devId);
    const outDays = agg?.outDates.size ?? 0;
    const sickDays = agg?.sickDates.size ?? 0;
    const inTempleDays = agg?.inDates.size ?? 0;
    const totalTrackedDays = outDays + sickDays + inTempleDays;
    const outPercentage =
      totalTrackedDays > 0
        ? Math.round((outDays / totalTrackedDays) * 1000) / 10
        : 0;

    return {
      devoteeId: devId,
      name: d.name,
      serialNumber: d.serialNumber,
      exemptFromOutPolicy: Boolean(d.exemptFromOutPolicy),
      outDays,
      sickDays,
      inTempleDays,
      outPercentage,
    };
  });

  const flagged = stats
    .filter((s) => !s.exemptFromOutPolicy && s.outDays > thresholdDays)
    .sort((a, b) => b.outDays - a.outDays || b.outPercentage - a.outPercentage);

  const exempt = stats
    .filter((s) => s.exemptFromOutPolicy)
    .sort((a, b) => b.outDays - a.outDays || a.name.localeCompare(b.name));

  const allWithLeaves = stats
    .filter((s) => s.outDays > 0 || s.sickDays > 0)
    .sort((a, b) => b.outDays + b.sickDays - (a.outDays + a.sickDays));

  return {
    windowStart,
    windowEnd,
    windowDays,
    thresholdDays,
    flagged,
    exempt,
    allWithLeaves,
  };
}
