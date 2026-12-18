import * as XLSX from 'xlsx';
import {
  NullableAttendanceStatus,
  PROGRAM_KEYS,
  ProgramKey,
  statusToScore,
} from '../common/attendance.constants';
import { averageNumbers } from './dashboard.helper';

export interface ParsedDayPrograms {
  mangalaArti: NullableAttendanceStatus;
  japa: NullableAttendanceStatus;
  guruPuja: NullableAttendanceStatus;
  sbClass: NullableAttendanceStatus;
}

export interface ParsedExcelDevotee {
  serialNumber?: number;
  name: string;
  normalizedName: string;
  /** Map from day-of-month (1..31) to the 4 program statuses */
  days: Map<number, ParsedDayPrograms>;
  markedDaysCount: number;
  programAvgs: (number | null)[];
  overallAvg: number | null;
}

export interface ParsedExcelAttendance {
  sheetName: string;
  availableSheets: string[];
  month: string; // YYYY-MM
  daysInMonth: number;
  dayColumns: { col: number; day: number }[];
  devotees: ParsedExcelDevotee[];
  warnings: string[];
}

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

function formatMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function parseProgramKey(raw: string): ProgramKey | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s.includes('mangala')) return 'mangalaArti';
  if (s.includes('japa')) return 'japa';
  if (s.includes('guru')) return 'guruPuja';
  if (s === 'sb' || s.includes('sb class') || s.includes('bhagavatam')) {
    return 'sbClass';
  }
  return null;
}

function getCellDisplayText(cell: XLSX.CellObject | undefined): string {
  if (!cell) return '';
  if (cell.w != null && String(cell.w).trim() !== '') {
    return String(cell.w).trim();
  }
  if (cell.v != null) {
    return String(cell.v).trim();
  }
  return '';
}

function parseCellStatus(
  cell: XLSX.CellObject | undefined,
): { status: NullableAttendanceStatus; unrecognized?: string } {
  if (!cell || cell.v === undefined || cell.v === null) {
    return { status: null };
  }

  // Formula errors such as #DIV/0! or #N/A are treated as blank
  if (cell.t === 'e') {
    return { status: null };
  }

  const rawVal = cell.v;
  const formatted = cell.w != null ? String(cell.w).trim() : '';

  if (typeof rawVal === 'number') {
    if (formatted.endsWith('%')) {
      const pct = Math.round(rawVal * 100);
      if (pct === 100) return { status: 'P' };
      if (pct === 50) return { status: 'L' };
      if (pct === 0) return { status: 'A' };
    }
    if (rawVal === 100) return { status: 'P' };
    if (rawVal === 50) return { status: 'L' };
    if (rawVal === 0) return { status: 'A' };
    return { status: null, unrecognized: String(rawVal) };
  }

  const text = String(rawVal).trim();
  if (!text || text === '-' || text === '.' || text.startsWith('#')) {
    return { status: null };
  }

  const upper = text.toUpperCase();
  if (upper === 'P' || upper === 'PRESENT' || upper === '100' || upper === '100%') {
    return { status: 'P' };
  }
  if (upper === 'L' || upper === 'LATE' || upper === '50' || upper === '50%') {
    return { status: 'L' };
  }
  if (upper === 'A' || upper === 'ABSENT' || upper === '0' || upper === '0%') {
    return { status: 'A' };
  }
  if (upper === 'O' || upper === 'OUT' || upper === 'OUT OF TEMPLE' || upper === 'LEAVE') {
    return { status: 'O' };
  }
  if (upper === 'X' || upper === 'SICK') {
    return { status: 'X' };
  }

  return { status: null, unrecognized: text };
}

function parseMonthFromText(text: string): { year?: number; month?: number } {
  const trimmed = text.trim();
  if (!trimmed) return {};

  // Match YYYY-MM or YYYY/MM
  const isoMatch = trimmed.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])\b/);
  if (isoMatch) {
    return { year: Number(isoMatch[1]), month: Number(isoMatch[2]) };
  }

  // Match Month name + optional year (e.g. "November 2026", "Nov '26", "Dec-2026")
  const tokens = trimmed.toLowerCase().replace(/['’-]/g, ' ').split(/\s+/);
  let month: number | undefined;
  let year: number | undefined;

  for (const tok of tokens) {
    if (!month && MONTH_NAME_MAP[tok]) {
      month = MONTH_NAME_MAP[tok];
    } else if (!year && /^20\d{2}$/.test(tok)) {
      year = Number(tok);
    } else if (!year && /^\d{2}$/.test(tok)) {
      year = 2000 + Number(tok);
    }
  }

  return { year, month };
}

function parseDayNumberFromHeader(cell: XLSX.CellObject | undefined): number | null {
  if (!cell) return null;

  if (typeof cell.v === 'number' && cell.v >= 1 && cell.v <= 31) {
    return Math.floor(cell.v);
  }

  // Handle Excel date serial formatted as date
  if (cell.v instanceof Date) {
    return cell.v.getUTCDate();
  }

  const text = getCellDisplayText(cell);
  if (!text) return null;

  const leadingNum = text.match(/^(\d{1,2})(?:\b|\s|\*)/);
  if (leadingNum) {
    const day = Number(leadingNum[1]);
    if (day >= 1 && day <= 31) return day;
  }

  return null;
}

function detectMonthKey(params: {
  sheet: XLSX.WorkSheet;
  sheetName: string;
  headerRow: number;
  dayCols: { col: number; day: number }[];
  range: XLSX.Range;
  overrideMonth?: string;
}): string {
  const { sheet, sheetName, headerRow, dayCols, range, overrideMonth } = params;

  if (overrideMonth) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(overrideMonth)) {
      throw new Error('month must be in YYYY-MM format');
    }
    return overrideMonth;
  }

  const fromSheetName = parseMonthFromText(sheetName);
  if (fromSheetName.year && fromSheetName.month) {
    return formatMonthKey(fromSheetName.year, fromSheetName.month);
  }

  // Check DATE(year, month, ...) formulas in the day header cells
  for (const dc of dayCols.slice(0, 3)) {
    const addr = XLSX.utils.encode_cell({ r: headerRow, c: dc.col });
    const cell = sheet[addr] as XLSX.CellObject | undefined;
    if (cell?.f) {
      const m = cell.f.match(/DATE\s*\(\s*(20\d{2})\s*,\s*(\d{1,2})\s*,/i);
      if (m) {
        const yr = Number(m[1]);
        const mo = Number(m[2]);
        if (mo >= 1 && mo <= 12) return formatMonthKey(yr, mo);
      }
    }
  }

  // Fallback: combine month name from sheetName with 4-digit year in top rows (e.g. A1 = 2026)
  if (fromSheetName.month) {
    for (let r = range.s.r; r <= Math.min(headerRow, range.s.r + 2); r++) {
      for (let c = range.s.c; c <= Math.min(range.e.c, range.s.c + 5); c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })] as
          | XLSX.CellObject
          | undefined;
        const val = cell?.v;
        if (typeof val === 'number' && val >= 2000 && val <= 2099) {
          return formatMonthKey(val, fromSheetName.month);
        }
      }
    }
  }

  throw new Error(
    `Could not detect month (YYYY-MM) from sheet "${sheetName}". Please select the target month manually.`,
  );
}

function findHeaderLayout(sheet: XLSX.WorkSheet, range: XLSX.Range) {
  const maxHeaderSearchRow = Math.min(range.e.r, range.s.r + 10);

  for (let r = range.s.r; r <= maxHeaderSearchRow; r++) {
    let progCol = -1;
    let nameCol = -1;
    let snCol = -1;

    for (let c = range.s.c; c <= Math.min(range.e.c, range.s.c + 8); c++) {
      const text = getCellDisplayText(
        sheet[XLSX.utils.encode_cell({ r, c })] as XLSX.CellObject | undefined,
      ).toLowerCase();
      if (!text) continue;

      if (progCol === -1 && (text.includes('morning program') || text === 'program')) {
        progCol = c;
      } else if (nameCol === -1 && (text === 'name' || text.includes('devotee'))) {
        nameCol = c;
      } else if (
        snCol === -1 &&
        (text === 's.n.' || text === 'sn' || text === '#' || text.startsWith('sr'))
      ) {
        snCol = c;
      }
    }

    if (progCol !== -1) {
      if (nameCol === -1 && progCol > range.s.c) nameCol = progCol - 1;
      if (snCol === -1 && nameCol > range.s.c) snCol = nameCol - 1;
      return { headerRow: r, snCol, nameCol, progCol };
    }
  }

  throw new Error(
    'Could not find the header row containing "Morning Program". Please upload a monthly attendance sheet matching the template.',
  );
}

export function parseAttendanceWorkbook(
  buffer: Buffer,
  options?: { sheetName?: string; month?: string },
): ParsedExcelAttendance {
  const workbook = XLSX.read(buffer, {
    type: 'buffer',
    cellDates: true,
    cellFormula: true,
  });

  const availableSheets = workbook.SheetNames ?? [];
  if (!availableSheets.length) {
    throw new Error('The uploaded Excel file contains no sheets.');
  }

  const targetSheetName =
    options?.sheetName && availableSheets.includes(options.sheetName)
      ? options.sheetName
      : availableSheets[0];

  const sheet = workbook.Sheets[targetSheetName];
  if (!sheet || !sheet['!ref']) {
    throw new Error(`Sheet "${targetSheetName}" is empty.`);
  }

  const range = XLSX.utils.decode_range(sheet['!ref']);
  const { headerRow, snCol, nameCol, progCol } = findHeaderLayout(sheet, range);

  if (nameCol < 0) {
    throw new Error('Could not locate the "Name" column in the sheet.');
  }

  // Extract sequential day columns (1..31) starting right of Morning Program
  const dayColumns: { col: number; day: number }[] = [];
  let lastDay = 0;
  for (let c = progCol + 1; c <= range.e.c; c++) {
    const cell = sheet[XLSX.utils.encode_cell({ r: headerRow, c })] as
      | XLSX.CellObject
      | undefined;
    const day = parseDayNumberFromHeader(cell);
    if (day != null && day > lastDay) {
      dayColumns.push({ col: c, day });
      lastDay = day;
    } else if (dayColumns.length > 0) {
      // Stop once we pass the daily block into summary columns (Week 1..5, Monthly Avg)
      const headerText = getCellDisplayText(cell).toLowerCase();
      if (headerText.includes('week') || headerText.includes('avg') || !headerText) {
        if (lastDay >= 28 || headerText.includes('week')) break;
      }
    }
  }

  if (!dayColumns.length) {
    throw new Error(
      'Could not find day columns (1..31) to the right of "Morning Program".',
    );
  }

  const month = detectMonthKey({
    sheet,
    sheetName: targetSheetName,
    headerRow,
    dayCols: dayColumns,
    range,
    overrideMonth: options?.month,
  });

  const daysInMonth = getDaysInMonth(month);
  const warnings: string[] = [];
  const validDayColumns = dayColumns.filter((dc) => {
    if (dc.day > daysInMonth) {
      warnings.push(
        `Ignored column for day ${dc.day} because ${month} only has ${daysInMonth} days.`,
      );
      return false;
    }
    return true;
  });

  const devoteeMap = new Map<string, ParsedExcelDevotee>();
  const devoteeOrder: ParsedExcelDevotee[] = [];

  let currentName = '';
  let currentSerial: number | undefined;

  for (let r = headerRow + 1; r <= range.e.r; r++) {
    const rawName = getCellDisplayText(
      sheet[XLSX.utils.encode_cell({ r, c: nameCol })] as
        | XLSX.CellObject
        | undefined,
    );
    if (rawName) {
      currentName = rawName.replace(/\s+/g, ' ').trim();
      const snText =
        snCol >= 0
          ? getCellDisplayText(
              sheet[XLSX.utils.encode_cell({ r, c: snCol })] as
                | XLSX.CellObject
                | undefined,
            )
          : '';
      const snNum = Number(snText);
      currentSerial = Number.isFinite(snNum) && snNum > 0 ? snNum : undefined;
    }

    const progText = getCellDisplayText(
      sheet[XLSX.utils.encode_cell({ r, c: progCol })] as
        | XLSX.CellObject
        | undefined,
    );
    const progKey = parseProgramKey(progText);
    if (!progKey || !currentName) continue;

    const norm = normalizeName(currentName);
    let dev = devoteeMap.get(norm);
    if (!dev) {
      dev = {
        serialNumber: currentSerial,
        name: currentName,
        normalizedName: norm,
        days: new Map(),
        markedDaysCount: 0,
        programAvgs: [null, null, null, null],
        overallAvg: null,
      };
      devoteeMap.set(norm, dev);
      devoteeOrder.push(dev);
    }

    for (const { col, day } of validDayColumns) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c: col })] as
        | XLSX.CellObject
        | undefined;
      const { status, unrecognized } = parseCellStatus(cell);
      if (unrecognized) {
        warnings.push(
          `Row ${r + 1} (${currentName}, ${progText}, Day ${day}): unrecognized value "${unrecognized}" skipped.`,
        );
      }
      if (!status) continue;

      let entry = dev.days.get(day);
      if (!entry) {
        entry = {
          mangalaArti: null,
          japa: null,
          guruPuja: null,
          sbClass: null,
        };
        dev.days.set(day, entry);
      }
      entry[progKey] = status;
    }
  }

  // Compute preview stats for each devotee
  for (const dev of devoteeOrder) {
    dev.markedDaysCount = dev.days.size;
    const perProgScores: (number | null)[][] = [[], [], [], []];
    for (const entry of dev.days.values()) {
      PROGRAM_KEYS.forEach((k, idx) => {
        const s = statusToScore(entry[k]);
        if (s != null) perProgScores[idx].push(s);
      });
    }
    dev.programAvgs = perProgScores.map((arr) => averageNumbers(arr));
    dev.overallAvg = averageNumbers(dev.programAvgs);
  }

  return {
    sheetName: targetSheetName,
    availableSheets,
    month,
    daysInMonth,
    dayColumns: validDayColumns,
    devotees: devoteeOrder,
    warnings,
  };
}
