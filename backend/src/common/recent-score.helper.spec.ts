import { shiftDateStr, sortDevoteesByRecentScore } from './recent-score.helper';

describe('sortDevoteesByRecentScore', () => {
  it('computes 30-day window bounds accurately', () => {
    expect(shiftDateStr('2026-11-30', -29)).toBe('2026-11-01');
    expect(shiftDateStr('2026-12-18', -29)).toBe('2026-11-19');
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
