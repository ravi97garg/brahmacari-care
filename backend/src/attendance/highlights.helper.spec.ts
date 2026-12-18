import { shiftDateStr } from '../common/recent-score.helper';
import { buildDashboardPayload } from './dashboard.helper';
import {
  buildDailyHighlights,
  computeLeavePolicyReport,
} from './highlights.helper';

describe('Duolingo highlights, O/X scoring, and leave policy report', () => {
  it('generates 10-day P-only Mangala Arti streak and does not count O/X/L as P streak', () => {
    const devotees = [
      {
        _id: 'd1',
        name: 'HG Krishna Govind prabhu',
        serialNumber: 1,
        isActive: true,
      },
      {
        _id: 'd2',
        name: 'HG Out Devotee',
        serialNumber: 2,
        isActive: true,
      },
    ];

    const dailyRecords: any[] = [];
    const endDate = '2026-12-10';
    for (let i = 9; i >= 0; i--) {
      const date = shiftDateStr(endDate, -i);
      dailyRecords.push({
        date,
        devoteeId: 'd1',
        programs: {
          mangalaArti: 'P',
          japa: i === 5 ? 'L' : 'P',
          guruPuja: 'P',
          sbClass: 'P',
        },
      });
      dailyRecords.push({
        date,
        devoteeId: 'd2',
        programs: {
          mangalaArti: i === 0 ? 'O' : 'P',
          japa: 'P',
          guruPuja: 'P',
          sbClass: 'P',
        },
      });
    }

    const highlights = buildDailyHighlights({
      devotees,
      dailyRecords,
      latestDateMarked: endDate,
    });

    const maStreak = highlights.find(
      (h) =>
        h.devoteeId === 'd1' &&
        h.category === 'streak' &&
        h.message.includes('Mangala Arti'),
    );
    expect(maStreak).toBeDefined();
    expect(maStreak?.streakDays).toBe(10);
    expect(maStreak?.message).toContain(
      'Bravo! HG Krishna Govind prabhu has completed a 10-day streak on Mangala Arti!',
    );

    // d2 had 'O' on Mangala Arti on the latest day, so no Mangala Arti or Full Morning P-streak
    const d2MaOrFull = highlights.filter(
      (h) =>
        h.devoteeId === 'd2' &&
        (h.category === 'all_programs' || h.message.includes('Mangala Arti')),
    );
    expect(d2MaOrFull).toHaveLength(0);
  });

  it('counts O and X as 100% by default and filters them out in in_temple mode', () => {
    const devotees = [
      { _id: 'd1', name: 'HG Test', serialNumber: 1, isActive: true },
    ];
    const dailyRecords: any[] = [
      {
        date: '2026-12-14',
        devoteeId: 'd1',
        programs: { mangalaArti: 'O', japa: 'O', guruPuja: 'O', sbClass: 'O' },
      },
      {
        date: '2026-12-15',
        devoteeId: 'd1',
        programs: { mangalaArti: 'X', japa: 'X', guruPuja: 'X', sbClass: 'X' },
      },
      {
        date: '2026-12-16',
        devoteeId: 'd1',
        programs: { mangalaArti: 'L', japa: 'P', guruPuja: 'P', sbClass: 'A' },
      },
    ];

    const allMode = buildDashboardPayload({
      devotees,
      dailyRecords,
      historicalWeeks: [],
      statusFilter: 'all',
    });
    expect(allMode.devs[0].statusCounts).toEqual({ P: 2, L: 1, A: 1, O: 4, X: 4 });
    // Total marks: 4 O (400) + 4 X (400) + 2 P (200) + 1 L (50) + 1 A (0) = 1050 / 12 = 87.5%
    expect(allMode.devs[0].overallAvg).toBe(87.5);

    const inTempleMode = buildDashboardPayload({
      devotees,
      dailyRecords,
      historicalWeeks: [],
      statusFilter: 'in_temple',
    });
    // Only 2 P (200) + 1 L (50) + 1 A (0) = 250 / 4 = 62.5%
    expect(inTempleMode.devs[0].overallAvg).toBe(62.5);
  });

  it('flags non-exempt devotees exceeding Out-of-Temple threshold and skips exempt devotees', () => {
    const devotees = [
      {
        _id: 'd1',
        name: 'HG Frequent Traveler',
        serialNumber: 1,
        isActive: true,
        exemptFromOutPolicy: true,
      },
      {
        _id: 'd2',
        name: 'HG Too Many Leaves',
        serialNumber: 2,
        isActive: true,
        exemptFromOutPolicy: false,
      },
      {
        _id: 'd3',
        name: 'HG Normal Leave',
        serialNumber: 3,
        isActive: true,
        exemptFromOutPolicy: false,
      },
    ];

    const dailyRecords: any[] = [];
    for (let day = 1; day <= 8; day++) {
      const date = `2026-12-${String(day).padStart(2, '0')}`;
      dailyRecords.push({
        date,
        devoteeId: 'd1',
        programs: { mangalaArti: 'O', japa: 'O', guruPuja: 'O', sbClass: 'O' },
      });
      if (day <= 6) {
        dailyRecords.push({
          date,
          devoteeId: 'd2',
          programs: { mangalaArti: 'O', japa: 'O', guruPuja: 'O', sbClass: 'O' },
        });
      }
      if (day <= 2) {
        dailyRecords.push({
          date,
          devoteeId: 'd3',
          programs: { mangalaArti: 'O', japa: 'O', guruPuja: 'O', sbClass: 'O' },
        });
      }
    }

    const report = computeLeavePolicyReport({
      devotees,
      dailyRecords,
      anchorDate: '2026-12-08',
      windowDays: 30,
      thresholdDays: 5,
    });

    expect(report.flagged.map((f) => f.devoteeId)).toEqual(['d2']);
    expect(report.flagged[0].outDays).toBe(6);
    expect(report.exempt.map((e) => e.devoteeId)).toEqual(['d1']);
    expect(report.exempt[0].outDays).toBe(8);
  });
});
