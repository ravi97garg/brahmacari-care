import * as XLSX from 'xlsx';
import { parseAttendanceWorkbook } from './excel-import.helper';

function buildSampleMonthBuffer(params: {
  sheetName: string;
  includeFormulaMonth?: boolean;
}) {
  const days = Array.from({ length: 31 }, (_, i) => `${i + 1} Day`);
  const rows: any[][] = [
    [2026, 12, '', 'Week 1'],
    ['S.N.', 'Name', 'Morning Program', ...days, 'Week 1', 'Monthly Avg'],
    [1, 'HG Adikarta prabhu', 'Mangala Arti', ...Array(31).fill(100), 100, 100],
    ['', '', 'Japa', ...Array(31).fill(100), 100, 100],
    ['', '', 'Guru Puja', ...Array(31).fill(100), 100, 100],
    ['', '', 'SB Class', ...Array(31).fill('P'), 100, 100],
    [
      2,
      'HG Vamshidhari pr',
      'Mangala Arti',
      100,
      50,
      0,
      ...Array(28).fill(''),
      50,
      50,
    ],
    ['', '', 'Japa', 'P', 'L', 'A', ...Array(28).fill('')],
    ['', '', 'Guru Puja', 100, 100, 100, ...Array(28).fill('')],
    ['', '', 'SB Class', 100, 100, 100, ...Array(28).fill('')],
    [3, 'HG Blank Devotee', 'Mangala Arti', ...Array(31).fill('')],
    ['', '', 'Japa', ...Array(31).fill('')],
    ['', '', 'Guru Puja', ...Array(31).fill('')],
    ['', '', 'SB Class', ...Array(31).fill('')],
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  if (params.includeFormulaMonth) {
    sheet['D2'] = {
      t: 's',
      v: '1 Tue',
      f: 'TEXT(DATE(2026,12,COLUMN(A1)),"d ddd")',
    };
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, params.sheetName);
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

describe('parseAttendanceWorkbook', () => {
  it('parses devotees, numeric 100/50/0 & P/L/A values, and detects month from sheet name', () => {
    const buf = buildSampleMonthBuffer({ sheetName: 'December 2026' });
    const parsed = parseAttendanceWorkbook(buf);

    expect(parsed.month).toBe('2026-12');
    expect(parsed.daysInMonth).toBe(31);
    expect(parsed.dayColumns).toHaveLength(31);
    expect(parsed.devotees).toHaveLength(3);

    const adikarta = parsed.devotees[0];
    expect(adikarta.name).toBe('HG Adikarta prabhu');
    expect(adikarta.markedDaysCount).toBe(31);
    expect(adikarta.overallAvg).toBe(100);
    expect(adikarta.days.get(1)).toEqual({
      mangalaArti: 'P',
      japa: 'P',
      guruPuja: 'P',
      sbClass: 'P',
    });

    const vamshi = parsed.devotees[1];
    expect(vamshi.markedDaysCount).toBe(3);
    expect(vamshi.days.get(1)).toEqual({
      mangalaArti: 'P',
      japa: 'P',
      guruPuja: 'P',
      sbClass: 'P',
    });
    expect(vamshi.days.get(2)).toEqual({
      mangalaArti: 'L',
      japa: 'L',
      guruPuja: 'P',
      sbClass: 'P',
    });
    expect(vamshi.days.get(3)).toEqual({
      mangalaArti: 'A',
      japa: 'A',
      guruPuja: 'P',
      sbClass: 'P',
    });

    const blank = parsed.devotees[2];
    expect(blank.markedDaysCount).toBe(0);
    expect(blank.overallAvg).toBeNull();
  });

  it('detects month from header DATE formula when sheet name is generic', () => {
    const buf = buildSampleMonthBuffer({
      sheetName: 'Sheet1',
      includeFormulaMonth: true,
    });
    const parsed = parseAttendanceWorkbook(buf);
    expect(parsed.month).toBe('2026-12');
  });

  it('supports explicit month override and warns on extra day columns in 30-day months', () => {
    const buf = buildSampleMonthBuffer({ sheetName: 'Sheet1' });
    const parsed = parseAttendanceWorkbook(buf, { month: '2026-11' });

    expect(parsed.month).toBe('2026-11');
    expect(parsed.daysInMonth).toBe(30);
    expect(parsed.dayColumns).toHaveLength(30);
    expect(parsed.warnings.some((w) => w.includes('day 31'))).toBe(true);
  });
});
