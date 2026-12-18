import { ALL_APR_OCT_2026 } from './seed.service';
import { CANONICAL_DEVOTEES } from './apr-jun-2026';

describe('April-October 2026 daily seed integrity', () => {
  const validNames = new Set(CANONICAL_DEVOTEES.map((d) => d.name));

  it('has valid lengths, symbols, and devotee names for every month Apr-Oct 2026', () => {
    expect(ALL_APR_OCT_2026.map((m) => m.month)).toEqual([4, 5, 6, 7, 8, 9, 10]);

    for (const block of ALL_APR_OCT_2026) {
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
});
