import { ALL_APR_NOV_2026, ALL_APR_OCT_2026 } from './seed.service';
import { CANONICAL_DEVOTEES } from './apr-jun-2026';
import { NOV_2026 } from './nov-2026';

function avgRounded(chars: string): number {
  const weights = chars.split('').map((c) => (c === 'P' ? 100 : c === 'L' ? 50 : 0));
  return Math.round(weights.reduce((s, w) => s + w, 0) / weights.length);
}

describe('April-November 2026 daily seed integrity', () => {
  const validNames = new Set(CANONICAL_DEVOTEES.map((d) => d.name));

  it('has valid lengths, symbols, and devotee names for every month Apr-Nov 2026', () => {
    expect(ALL_APR_OCT_2026.map((m) => m.month)).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(ALL_APR_NOV_2026.map((m) => m.month)).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);

    for (const block of ALL_APR_NOV_2026) {
      const seen = new Set<string>();
      for (const dev of block.devotees) {
        expect(validNames.has(dev.name)).toBe(true);
        expect(seen.has(dev.name)).toBe(false);
        seen.add(dev.name);

        for (const raw of dev.progs) {
          const clean = raw.replace(/\s+/g, '');
          expect(clean).toHaveLength(block.days);
          expect(clean).toMatch(/^[PLA.]+$/);
        }
      }
    }
  });

  it('matches all Excel weekly and monthly averages for November 2026', () => {
    // Expected [W1, W2, W3, W4, W5, Monthly] rounded averages from columns AI..AN of November 2026 sheet
    const expected: Record<string, [number, number, number, number, number, number][]> = {
      'HG Dhananjay Jagannath prabhu': [
        [100, 100, 79, 100, 100, 95],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
      ],
      'HG Champak Gaur prabhu': [
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [86, 86, 100, 100, 100, 93],
      ],
      'HG Adbhut Narsimha prabhu': [
        [86, 86, 71, 86, 100, 83],
        [86, 100, 86, 86, 100, 90],
        [71, 100, 86, 86, 100, 87],
        [71, 100, 100, 100, 100, 93],
      ],
      'HG Siddha Gauranga Pr': [
        [71, 100, 100, 86, 100, 90],
        [71, 100, 100, 86, 100, 90],
        [100, 100, 100, 100, 100, 100],
        [100, 86, 100, 100, 100, 97],
      ],
      'HG Ashutosh Hari pr': [
        [93, 71, 86, 86, 100, 85],
        [100, 71, 86, 100, 100, 90],
        [100, 86, 86, 100, 100, 93],
        [100, 86, 86, 100, 100, 93],
      ],
      'HG Krishna Govind pr': [
        [93, 79, 64, 86, 100, 82],
        [86, 100, 100, 86, 100, 93],
        [86, 100, 100, 86, 100, 93],
        [86, 100, 100, 100, 100, 97],
      ],
      'HG Jagannath pr': [
        [93, 100, 100, 100, 75, 97],
        [100, 100, 86, 100, 100, 97],
        [100, 100, 86, 100, 100, 97],
        [100, 100, 86, 100, 100, 97],
      ],
      'HG Radha Madanmohan pr': [
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 86, 100, 100, 100, 97],
        [100, 100, 100, 100, 100, 100],
      ],
      'HG Purna Vrajesh Pr': [
        [100, 100, 100, 100, 100, 100],
        [86, 100, 100, 100, 100, 97],
        [71, 100, 100, 100, 100, 93],
        [71, 86, 86, 86, 100, 83],
      ],
      'HG Raghav Kripa Pr': [
        [100, 93, 100, 100, 100, 98],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [86, 86, 86, 100, 100, 90],
      ],
      'HG Krishna Chaitanya pr': [
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 100, 100, 100],
      ],
      'HG Vamshidhari pr': [
        [71, 64, 86, 71, 50, 72],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
      ],
      'HG Vishwaroop Pr': [
        [86, 100, 100, 86, 100, 93],
        [86, 100, 100, 100, 100, 97],
        [71, 86, 100, 100, 100, 90],
        [86, 86, 86, 100, 100, 90],
      ],
      'HG Anand Gauranga Pr': [
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 86, 100, 97],
        [100, 100, 100, 86, 100, 97],
      ],
      'HG Adi Jagannath Pr': [
        [86, 71, 71, 64, 75, 73],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
      ],
    };

    for (const dev of NOV_2026.devotees) {
      const expRows = expected[dev.name] ?? [
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
        [100, 100, 100, 100, 100, 100],
      ];

      dev.progs.forEach((raw, progIdx) => {
        const clean = raw.replace(/\s+/g, '');
        const actual = [
          ...NOV_2026.weekSlices.map(([s, e]) => avgRounded(clean.slice(s - 1, e))),
          avgRounded(clean),
        ];
        expect(actual).toEqual(expRows[progIdx]);
      });
    }
  });
});
