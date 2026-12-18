import {
  fetchRecentMonthWindow,
  shiftDateStr,
  sortDevoteesByRecentScore,
} from './recent-score.helper';

function makeMockDailyModel(dates: string[]) {
  const docs = dates.map((date) => ({
    devoteeId: '1',
    date,
    programs: { mangalaArti: 'P', japa: 'P', guruPuja: 'P', sbClass: 'P' },
  }));

  const makeChain = (rows: any[]) => ({
    sort: (spec: Record<string, 1 | -1>) => {
      const sorted = [...rows].sort((a, b) =>
        spec.date === -1
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date),
      );
      return makeChain(sorted);
    },
    select: () => makeChain(rows),
    lean: async () => rows,
  });

  return {
    findOne: (filter?: any) => {
      const lte = filter?.date?.$lte;
      const filtered = lte ? docs.filter((d) => d.date <= lte) : docs;
      const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date));
      return {
        sort: () => ({
          select: () => ({
            lean: async () => sorted[0] ?? null,
          }),
        }),
      };
    },
    find: (filter?: any) => {
      const gte = filter?.date?.$gte;
      const lte = filter?.date?.$lte;
      const filtered = docs.filter(
        (d) => (!gte || d.date >= gte) && (!lte || d.date <= lte),
      );
      return makeChain(filtered);
    },
  } as any;
}

describe('sortDevoteesByRecentScore', () => {
  it('computes 30-day window bounds accurately', () => {
    expect(shiftDateStr('2026-11-30', -29)).toBe('2026-11-01');
    expect(shiftDateStr('2026-12-18', -29)).toBe('2026-11-19');
  });

  it('anchors the 1-month window to the selected attendance date', async () => {
    const model = makeMockDailyModel(['2026-07-10', '2026-08-10', '2026-11-25']);
    const augWindow = await fetchRecentMonthWindow(model, '2026-08-15');
    expect(augWindow.windowStart).toBe('2026-07-17');
    expect(augWindow.windowEnd).toBe('2026-08-15');
    expect(augWindow.records.map((r) => r.date)).toEqual(['2026-08-10']);

    const decFallback = await fetchRecentMonthWindow(model, '2027-02-10');
    expect(decFallback.windowEnd).toBe('2026-11-25');
    expect(decFallback.records.map((r) => r.date)).toEqual(['2026-11-25']);
  });

  it('orders frequent high-scoring devotees first, then less frequent, then unrecorded', () => {
    const devs = [
      { _id: '1', name: 'HG Unrecorded', isActive: true },
      { _id: '2', name: 'HG Rare 100%', isActive: true },
      { _id: '3', name: 'HG Frequent 90%', isActive: true },
      { _id: '4', name: 'HG Frequent 100%', isActive: true },
      { _id: '5', name: 'HG Inactive', isActive: false },
    ];

    const records = [
      // Frequent 100%: 3 days x 4 programs = 1200 points
      ...['2026-11-28', '2026-11-29', '2026-11-30'].map((date) => ({
        devoteeId: '4',
        date,
        programs: { mangalaArti: 'P', japa: 'P', guruPuja: 'P', sbClass: 'P' },
      })),
      // Frequent 90%: 3 days, 11 P + 1 A = 1100 points
      ...['2026-11-28', '2026-11-29'].map((date) => ({
        devoteeId: '3',
        date,
        programs: { mangalaArti: 'P', japa: 'P', guruPuja: 'P', sbClass: 'P' },
      })),
      {
        devoteeId: '3',
        date: '2026-11-30',
        programs: { mangalaArti: 'A', japa: 'P', guruPuja: 'P', sbClass: 'P' },
      },
      // Rare 100%: 1 day x 4 programs = 400 points
      {
        devoteeId: '2',
        date: '2026-11-30',
        programs: { mangalaArti: 'P', japa: 'P', guruPuja: 'P', sbClass: 'P' },
      },
    ];

    const sorted = sortDevoteesByRecentScore(devs, records);
    expect(sorted.map((d) => d._id)).toEqual(['4', '3', '2', '1', '5']);
    expect(sorted[0].recentScore).toBe(100);
    expect(sorted[0].recentDays).toBe(3);
    expect(sorted[2].recentDays).toBe(1);
    expect(sorted[3].recentScore).toBeNull();
  });
});
