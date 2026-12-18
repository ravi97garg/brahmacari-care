import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import {
  AttendanceStatus,
  Devotee,
  MonthlyDevoteeDayRow,
  MonthlyDevoteeSheetResponse,
  NullableAttendanceStatus,
  ProgramKey,
} from '../types';

interface PersonMonthlyViewProps {
  devotees: Devotee[];
  onSaved: () => void;
  onRequireLogin: () => void;
  notify: (msg: string) => void;
}

const PROGRAMS: { key: ProgramKey; label: string }[] = [
  { key: 'mangalaArti', label: 'Mangala Arti' },
  { key: 'japa', label: 'Japa' },
  { key: 'guruPuja', label: 'Guru Puja' },
  { key: 'sbClass', label: 'SB Class' },
];

const SCORE_MAP: Record<AttendanceStatus, number> = {
  P: 100,
  L: 50,
  A: 0,
  O: 100,
  X: 100,
};

const STATUS_BUTTONS: {
  key: AttendanceStatus;
  cls: string;
  title: string;
}[] = [
  { key: 'P', cls: 'p-on', title: 'Present (100%)' },
  { key: 'L', cls: 'l-on', title: 'Late (50%)' },
  { key: 'A', cls: 'a-on', title: 'Absent (0%)' },
  { key: 'O', cls: 'o-on', title: 'Out of Temple / Leave (100%)' },
  { key: 'X', cls: 'x-on', title: 'Sick Leave (100%)' },
];

function computeRowScore(row: MonthlyDevoteeDayRow): number | null {
  const vals = PROGRAMS.map((p) => row.programs[p.key])
    .filter((s): s is AttendanceStatus => s != null)
    .map((s) => SCORE_MAP[s]);
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

function shiftMonth(monthStr: string, deltaMonths: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return dt.toISOString().slice(0, 7);
}

export function PersonMonthlyView({
  devotees,
  onSaved,
  onRequireLogin,
  notify,
}: PersonMonthlyViewProps) {
  const [search, setSearch] = useState('');
  const [selectedDevoteeId, setSelectedDevoteeId] = useState('');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const [sheet, setSheet] = useState<MonthlyDevoteeSheetResponse | null>(null);
  const [rows, setRows] = useState<MonthlyDevoteeDayRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredDevotees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return devotees;
    return devotees.filter((d) => d.name.toLowerCase().includes(q));
  }, [devotees, search]);

  useEffect(() => {
    if (!filteredDevotees.length) return;
    if (!filteredDevotees.some((d) => d._id === selectedDevoteeId)) {
      setSelectedDevoteeId(filteredDevotees[0]._id);
    }
  }, [filteredDevotees, selectedDevoteeId]);

  const loadMonthSheet = async (devId: string, targetMonth: string) => {
    if (!devId || !targetMonth) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMonthlyDevoteeSheet(devId, targetMonth);
      setSheet(res);
      setRows(res.rows);
      setDirty(false);
    } catch (err: any) {
      if (err.status === 401) {
        onRequireLogin();
      } else {
        setError(err.message || 'Failed to load monthly sheet');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDevoteeId && month) {
      loadMonthSheet(selectedDevoteeId, month);
    }
  }, [selectedDevoteeId, month]);

  const liveSummary = useMemo(() => {
    const programAvgs = PROGRAMS.map((p) => {
      const scores = rows
        .map((r) => r.programs[p.key])
        .filter((s): s is AttendanceStatus => s != null)
        .map((s) => SCORE_MAP[s]);
      if (!scores.length) return null;
      return (
        Math.round(
          (scores.reduce((sum, v) => sum + v, 0) / scores.length) * 10,
        ) / 10
      );
    });

    const validProgs = programAvgs.filter((v): v is number => v != null);
    const overallAvg = validProgs.length
      ? Math.round(
          (validProgs.reduce((sum, v) => sum + v, 0) / validProgs.length) * 10,
        ) / 10
      : null;

    const markedDaysCount = rows.filter((r) =>
      PROGRAMS.some((p) => r.programs[p.key] !== null),
    ).length;

    return {
      markedDaysCount,
      totalDays: rows.length,
      programAvgs,
      overallAvg,
    };
  }, [rows]);

  const toggleCell = (
    date: string,
    progKey: ProgramKey,
    status: AttendanceStatus,
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.date !== date) return r;
        const nextVal: NullableAttendanceStatus =
          r.programs[progKey] === status ? null : status;
        return {
          ...r,
          programs: { ...r.programs, [progKey]: nextVal },
        };
      }),
    );
    setDirty(true);
  };

  const setDayAll = (date: string, status: NullableAttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) =>
        r.date === date
          ? {
              ...r,
              programs: {
                mangalaArti: status,
                japa: status,
                guruPuja: status,
                sbClass: status,
              },
            }
          : r,
      ),
    );
    setDirty(true);
  };

  const setColumnAll = (progKey: ProgramKey, status: NullableAttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        programs: { ...r.programs, [progKey]: status },
      })),
    );
    setDirty(true);
  };

  const setMonthAll = (status: NullableAttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        programs: {
          mangalaArti: status,
          japa: status,
          guruPuja: status,
          sbClass: status,
        },
        ...(status === null ? { remarks: '' } : {}),
      })),
    );
    setDirty(true);
  };

  const updateRemarks = (date: string, remarks: string) => {
    setRows((prev) =>
      prev.map((r) => (r.date === date ? { ...r, remarks } : r)),
    );
    setDirty(true);
  };

  const handleSave = async () => {
    if (!selectedDevoteeId) return;
    setSaving(true);
    setError(null);
    try {
      const payload = rows.map((r) => ({
        date: r.date,
        programs: r.programs,
        remarks: r.remarks,
      }));
      const saved = await api.saveMonthlyDevoteeAttendance(
        selectedDevoteeId,
        month,
        payload,
      );
      setSheet(saved);
      setRows(saved.rows);
      setDirty(false);
      notify(`Saved ${month} attendance for ${saved.devotee.name}`);
      onSaved();
    } catch (err: any) {
      if (err.status === 401) {
        onRequireLogin();
      } else {
        setError(err.message || 'Failed to save monthly attendance');
      }
    } finally {
      setSaving(false);
    }
  };

  const fmtAvg = (v: number | null) => (v == null ? '–' : `${v}%`);

  return (
    <div>
      <div className="card toolbar">
        <div className="toolbar-group" style={{ flex: 1, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search devotee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search devotee name"
            style={{ minWidth: 190 }}
          />
          <select
            value={selectedDevoteeId}
            onChange={(e) => setSelectedDevoteeId(e.target.value)}
            aria-label="Select devotee"
            style={{ minWidth: 230, flex: 1 }}
          >
            {filteredDevotees.length === 0 ? (
              <option value="">No devotees match &ldquo;{search}&rdquo;</option>
            ) : (
              filteredDevotees.map((d, idx) => (
                <option key={d._id} value={d._id}>
                  #{idx + 1} · {d.name}
                  {d.recentScore != null
                    ? ` (${d.recentScore}% · ${d.recentDays ?? 0}d)`
                    : ''}
                  {d.isActive ? '' : ' [Inactive]'}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="toolbar-group">
          <button
            className="btn btn-sm"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            ◀ Prev
          </button>
          <input
            type="month"
            value={month}
            onChange={(e) => e.target.value && setMonth(e.target.value)}
            aria-label="Select month"
          />
          <button
            className="btn btn-sm"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
          >
            Next ▶
          </button>
          <button
            className="btn btn-sm"
            onClick={() => setMonth(new Date().toISOString().slice(0, 7))}
          >
            This Month
          </button>
        </div>
      </div>

      <div className="grid kpis">
        <div className="card kpi">
          <b>{fmtAvg(liveSummary.overallAvg)}</b>
          <span>Monthly average ({month})</span>
        </div>
        <div className="card kpi">
          <b>
            {liveSummary.markedDaysCount} / {liveSummary.totalDays}
          </b>
          <span>Days marked</span>
        </div>
        <div className="card kpi">
          <b>
            MA: {fmtAvg(liveSummary.programAvgs[0])} · Japa:{' '}
            {fmtAvg(liveSummary.programAvgs[1])}
          </b>
          <span>Mangala Arti &amp; Japa</span>
        </div>
        <div className="card kpi">
          <b>
            GP: {fmtAvg(liveSummary.programAvgs[2])} · SB:{' '}
            {fmtAvg(liveSummary.programAvgs[3])}
          </b>
          <span>Guru Puja &amp; SB Class</span>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group">
            <h2 style={{ margin: 0 }}>
              {sheet?.devotee.name || 'Person-wise Monthly Sheet'} — {month}
            </h2>
            <span className="note" style={{ margin: 0 }}>
              P = 100% · L = 50% · A = 0% · O = Out (100%) · X = Sick (100%)
            </span>
          </div>
          <div className="toolbar-group">
            <button
              className="btn btn-sm"
              onClick={() => setMonthAll('P')}
              disabled={loading || rows.length === 0}
            >
              Mark Month P
            </button>
            <button
              className="btn btn-sm"
              onClick={() => setMonthAll(null)}
              disabled={loading || rows.length === 0}
            >
              Clear Month
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving || loading || !selectedDevoteeId}
            >
              {saving
                ? 'Saving...'
                : dirty
                  ? 'Save Month *'
                  : 'Save Month'}
            </button>
          </div>
        </div>

        {loading && !sheet ? (
          <p className="note">Loading monthly attendance sheet...</p>
        ) : (
          <div className="table-wrap">
            <table className="att-table">
              <thead>
                <tr>
                  <th>Date</th>
                  {PROGRAMS.map((p) => (
                    <th key={p.key}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span>{p.label}</span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '1px 6px', fontSize: 11 }}
                          title={`Set all days of ${p.label} to Present`}
                          onClick={() => setColumnAll(p.key, 'P')}
                        >
                          All P
                        </button>
                      </div>
                    </th>
                  ))}
                  <th>Day Score</th>
                  <th>Quick</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const score = computeRowScore(row);
                  const badgeCls =
                    score == null
                      ? 'badge-muted'
                      : score >= 90
                        ? 'badge-good'
                        : score >= 75
                          ? 'badge-mid'
                          : 'badge-low';

                  return (
                    <tr key={row.date}>
                      <td>
                        <strong>
                          {String(row.day).padStart(2, '0')} {row.weekday}
                        </strong>
                        <div className="note" style={{ margin: 0, fontSize: 11 }}>
                          {row.date}
                        </div>
                      </td>
                      {PROGRAMS.map((p) => {
                        const val = row.programs[p.key];
                        return (
                          <td key={p.key}>
                            <div className="pla-group">
                              {STATUS_BUTTONS.map((st) => {
                                const activeCls = val === st.key ? st.cls : '';
                                return (
                                  <button
                                    key={st.key}
                                    type="button"
                                    className={`pla-btn ${activeCls}`}
                                    title={st.title}
                                    onClick={() =>
                                      toggleCell(row.date, p.key, st.key)
                                    }
                                    aria-label={`${row.date} ${p.label} ${st.key}`}
                                  >
                                    {st.key}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        );
                      })}
                      <td>
                        <span className={`badge ${badgeCls}`}>
                          {score != null ? `${score}%` : '–'}
                        </span>
                      </td>
                      <td>
                        <div className="pla-group">
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ padding: '2px 7px', fontSize: 11 }}
                            onClick={() => setDayAll(row.date, 'P')}
                            title="All 4 programs Present"
                          >
                            All P
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ padding: '2px 7px', fontSize: 11 }}
                            onClick={() => setDayAll(row.date, 'A')}
                            title="All 4 programs Absent"
                          >
                            All A
                          </button>
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          value={row.remarks}
                          onChange={(e) =>
                            updateRemarks(row.date, e.target.value)
                          }
                          placeholder="Note..."
                          style={{
                            width: 130,
                            padding: '4px 8px',
                            fontSize: 12,
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {dirty && (
          <div className="sticky-save">
            <span>
              You have unsaved monthly attendance changes for{' '}
              {sheet?.devotee.name} ({month}).
            </span>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Month Attendance Now'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
