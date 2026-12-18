import {
  getWeekBucket,
  statusToScore,
} from '../common/attendance.constants';
import { buildDashboardPayload } from './dashboard.helper';

describe('Attendance weightage and dashboard aggregation', () => {
  it('maps P -> 100, L -> 50, A -> 0, null -> null', () => {
    expect(statusToScore('P')).toBe(100);
    expect(statusToScore('L')).toBe(50);
    expect(statusToScore('A')).toBe(0);
    expect(statusToScore(null)).toBeNull();
    expect(statusToScore(undefined)).toBeNull();
  });

  it('computes calendar week buckets matching May-Nov 2026 sheet structure', () => {
    expect(getWeekBucket('2026-05-01').weekNumber).toBe(1);
    expect(getWeekBucket('2026-05-31').weekNumber).toBe(5);
    expect(getWeekBucket('2026-08-01').weekNumber).toBe(1);
    expect(getWeekBucket('2026-08-31').weekNumber).toBe(6);
    expect(getWeekBucket('2026-12-17').monthKey).toBe('2026-12');
  });

  it('merges historical weekly scores with daily P/L/A attendance dynamically', () => {
    const dev1 = {
      _id: 'd1',
      name: 'HG Test Prabhu',
      serialNumber: 1,
      isActive: true,
    };
    const dev2 = {
      _id: 'd2',
      name: 'HG Missing Prabhu',
      serialNumber: 2,
      isActive: false,
    };

    const payload = buildDashboardPayload({
      devotees: [dev1, dev2],
      historicalWeeks: [
        {
          year: 2026,
          month: 11,
          monthKey: '2026-11',
          monthLabel: 'Nov 2026',
          weekNumber: 5,
          weekLabel: "Nov '26 W5",
          weekOrder: 20261105,
          devoteeId: 'd1',
          scores: [100, 100, 100, 100],
        },
      ],
      dailyRecords: [
        {
          date: '2026-12-14', // W3 of Dec 2026
          devoteeId: 'd1',
          programs: {
            mangalaArti: 'P', // 100
            japa: 'L', // 50
            guruPuja: 'A', // 0
            sbClass: null, // excluded
          },
        },
        {
          date: '2026-12-15', // W3 of Dec 2026
          devoteeId: 'd1',
          programs: {
            mangalaArti: 'L', // 50 -> week avg 75
            japa: 'P', // 100 -> week avg 75
            guruPuja: 'P', // 100 -> week avg 50
            sbClass: 'P', // 100 -> week avg 100
          },
        },
      ],
    });

    expect(payload.months.map((m) => m.key)).toEqual(['2026-11', '2026-12']);
    expect(payload.weeks).toHaveLength(2);
    expect(payload.weeks[1].source).toBe('daily');

    const row1 = payload.devs.find((d) => d.id === 'd1')!;
    expect(row1.v[0]).toEqual([100, 100, 100, 100]);
    expect(row1.v[1]).toEqual([75, 75, 50, 100]);
    // 8 program-week cells: (100+100+100+100 + 75+75+50+100)/8 = 700/8 = 87.5
    expect(row1.overallAvg).toBe(87.5);
    expect(row1.dailyDaysCount).toBe(2);

    const row2 = payload.devs.find((d) => d.id === 'd2')!;
    expect(row2.overallAvg).toBeNull();
    expect(payload.summary.trackedDevotees).toBe(1);
    expect(payload.summary.missingCount).toBe(1);
    expect(payload.summary.latestDateMarked).toBe('2026-12-15');
  });
});
