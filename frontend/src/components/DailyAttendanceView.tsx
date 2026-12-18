import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import {
  AttendanceStatus,
  DailyAttendanceRow,
  DailySheetResponse,
  NullableAttendanceStatus,
  ProgramKey,
} from '../types';

interface DailyAttendanceViewProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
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

function computeRowScore(row: DailyAttendanceRow): number | null {
  const vals = PROGRAMS.map((p) => row.programs[p.key])
    .filter((s): s is AttendanceStatus => s != null)
    .map((s) => SCORE_MAP[s]);
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function DailyAttendanceView({
  selectedDate,
  onChangeDate,
  onSaved,
  onRequireLogin,
  notify,
}: DailyAttendanceViewProps) {
  const [sheet, setSheet] = useState<DailySheetResponse | null>(null);
  const [rows, setRows] = useState<DailyAttendanceRow[]>([]);
  const [markedDates, setMarkedDates] = useState<string[]>([]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSheet = async (date: string, showInactive: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const [res, dates] = await Promise.all([
        api.getDailySheet(date, showInactive),
        api.getMarkedDates(date.slice(0, 7)),
      ]);
      setSheet(res);
      setRows(res.rows);
      setMarkedDates(dates);
      setDirty(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load daily attendance sheet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSheet(selectedDate, includeInactive);
  }, [selectedDate, includeInactive]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, search]);

  const liveSummary = useMemo(() => {
    const programStats = PROGRAMS.map((p) => {
      let P = 0;
      let L = 0;
      let A = 0;
      let O = 0;
      let X = 0;
      let unmarked = 0;
      for (const r of rows) {
        const s = r.programs[p.key];
        if (s === 'P') P += 1;
        else if (s === 'L') L += 1;
        else if (s === 'A') A += 1;
        else if (s === 'O') O += 1;
        else if (s === 'X') X += 1;
        else unmarked += 1;
      }
      return { ...p, P, L, A, O, X, unmarked };
    });

    const rowScores = rows
      .map(computeRowScore)
      .filter((v): v is number => v != null);
    const dayAvg = rowScores.length
      ? Math.round(
          (rowScores.reduce((s, v) => s + v, 0) / rowScores.length) * 10,
        ) / 10
      : null;

    return {
      markedCount: rowScores.length,
      totalCount: rows.length,
      dayAvg,
      programStats,
    };
  }, [rows]);

  const toggleCell = (
    devoteeId: string,
    progKey: ProgramKey,
    status: AttendanceStatus,
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.devoteeId !== devoteeId) return r;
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

  const setRowAll = (devoteeId: string, status: NullableAttendanceStatus) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.devoteeId !== devoteeId) return r;
        return {
          ...r,
          programs: {
            mangalaArti: status,
            japa: status,
            guruPuja: status,
            sbClass: status,
          },
        };
      }),
    );
    setDirty(true);
  };

  const setColumnAll = (progKey: ProgramKey, status: NullableAttendanceStatus) => {
    const visibleIds = new Set(filteredRows.map((r) => r.devoteeId));
    setRows((prev) =>
      prev.map((r) =>
        visibleIds.has(r.devoteeId)
          ? { ...r, programs: { ...r.programs, [progKey]: status } }
          : r,
      ),
    );
    setDirty(true);
  };

  const markAllVisiblePresent = () => {
    const visibleIds = new Set(filteredRows.map((r) => r.devoteeId));
    setRows((prev) =>
      prev.map((r) =>
        visibleIds.has(r.devoteeId)
          ? {
              ...r,
              programs: {
                mangalaArti: 'P',
                japa: 'P',
                guruPuja: 'P',
                sbClass: 'P',
              },
            }
          : r,
      ),
    );
    setDirty(true);
  };

  const clearAllVisible = () => {
    const visibleIds = new Set(filteredRows.map((r) => r.devoteeId));
    setRows((prev) =>
      prev.map((r) =>
        visibleIds.has(r.devoteeId)
          ? {
              ...r,
              programs: {
                mangalaArti: null,
                japa: null,
                guruPuja: null,
                sbClass: null,
              },
              remarks: '',
            }
          : r,
      ),
    );
    setDirty(true);
  };

  const updateRemarks = (devoteeId: string, remarks: string) => {
    setRows((prev) =>
      prev.map((r) => (r.devoteeId === devoteeId ? { ...r, remarks } : r)),
    );
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload = rows.map((r) => ({
        devoteeId: r.devoteeId,
        programs: r.programs,
        remarks: r.remarks,
      }));
      const saved = await api.saveDailyAttendance(selectedDate, payload);
      setSheet(saved);
      setRows(saved.rows);
      setDirty(false);
      notify(`Attendance saved for ${selectedDate}`);
      onSaved();
      const dates = await api.getMarkedDates(selectedDate.slice(0, 7));
      setMarkedDates(dates);
    } catch (err: any) {
      if (err.status === 401) {
        onRequireLogin();
      } else {
        setError(err.message || 'Failed to save attendance');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="card toolbar">
        <div className="toolbar-group">
          <button
            className="btn btn-sm"
            onClick={() => onChangeDate(shiftDate(selectedDate, -1))}
          >
            ◀ Prev
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && onChangeDate(e.target.value)}
            aria-label="Select attendance date"
          />
          <button
            className="btn btn-sm"
            onClick={() => onChangeDate(shiftDate(selectedDate, 1))}
          >
            Next ▶
          </button>
          <button
            className="btn btn-sm"
            onClick={() => onChangeDate(new Date().toISOString().slice(0, 10))}
          >
            Today
          </button>
        </div>

        <div className="toolbar-group">
          <input
            type="text"
            placeholder="Search devotee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label
            className="note"
            style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />
            Show inactive
          </label>
        </div>
      </div>

      {markedDates.length > 0 && (
        <div className="card" style={{ marginBottom: 12, padding: '10px 14px' }}>
          <div className="toolbar-group">
            <span className="note" style={{ margin: 0 }}>
              Marked dates this month:
            </span>
            {markedDates.slice(0, 12).map((d) => (
              <button
                key={d}
                className={`btn btn-sm ${d === selectedDate ? 'btn-primary' : ''}`}
                onClick={() => onChangeDate(d)}
              >
                {d.slice(5)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid kpis">
        <div className="card kpi">
          <b>
            {liveSummary.dayAvg != null ? `${liveSummary.dayAvg}%` : '–'}
          </b>
          <span>Day average ({selectedDate})</span>
        </div>
        <div className="card kpi">
          <b>
            {liveSummary.markedCount} / {liveSummary.totalCount}
          </b>
          <span>Devotees marked</span>
        </div>
        <div className="card kpi">
          <b>
            {liveSummary.programStats
              .map(
                (s) =>
                  `${s.label.split(' ')[0]}: ${s.P}P/${s.L}L/${s.A}A${s.O ? `/${s.O}O` : ''}${s.X ? `/${s.X}X` : ''}`,
              )
              .slice(0, 2)
              .join(' · ')}
          </b>
          <span>Mangala Arti &amp; Japa counts</span>
        </div>
        <div className="card kpi">
          <b>
            {liveSummary.programStats
              .map(
                (s) =>
                  `${s.label.split(' ')[0]}: ${s.P}P/${s.L}L/${s.A}A${s.O ? `/${s.O}O` : ''}${s.X ? `/${s.X}X` : ''}`,
              )
              .slice(2, 4)
              .join(' · ')}
          </b>
          <span>Guru Puja &amp; SB Class counts</span>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <div className="toolbar">
          <div className="toolbar-group">
            <h2 style={{ margin: 0 }}>Daily Roll Call — {selectedDate}</h2>
            <span className="note" style={{ margin: 0 }}>
              P = 100% · L = 50% · A = 0% · O = Out (100%) · X = Sick (100%)
            </span>
          </div>
          <div className="toolbar-group">
            <button
              className="btn btn-sm"
              onClick={markAllVisiblePresent}
              disabled={loading || rows.length === 0}
            >
              Mark All P
            </button>
            <button
              className="btn btn-sm"
              onClick={clearAllVisible}
              disabled={loading || rows.length === 0}
            >
              Clear Visible
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving || loading}
            >
              {saving ? 'Saving...' : dirty ? 'Save Attendance *' : 'Save Attendance'}
            </button>
          </div>
        </div>

        {loading && !sheet ? (
          <p className="note">Loading roll call...</p>
        ) : (
          <div className="table-wrap">
            <table className="att-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Devotee</th>
                  {PROGRAMS.map((p) => (
                    <th key={p.key}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{p.label}</span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ padding: '1px 6px', fontSize: 11 }}
                          title={`Set all visible ${p.label} to Present`}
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
                {filteredRows.map((row, idx) => {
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
                    <tr key={row.devoteeId}>
                      <td>{idx + 1}</td>
                      <td>
                        <strong>{row.name}</strong>
                        {row.recentScore != null && (
                          <span
                            className="note"
                            style={{ marginLeft: 6, fontSize: 11 }}
                          >
                            ({row.recentScore}% · {row.recentDays ?? 0}d)
                          </span>
                        )}
                        {!row.isActive && (
                          <span className="badge badge-muted" style={{ marginLeft: 6 }}>
                            Inactive
                          </span>
                        )}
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
                                      toggleCell(row.devoteeId, p.key, st.key)
                                    }
                                    aria-label={`${row.name} ${p.label} ${st.key}`}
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
                            onClick={() => setRowAll(row.devoteeId, 'P')}
                            title="All 4 programs Present"
                          >
                            All P
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ padding: '2px 7px', fontSize: 11 }}
                            onClick={() => setRowAll(row.devoteeId, 'A')}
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
                            updateRemarks(row.devoteeId, e.target.value)
                          }
                          placeholder="Note..."
                          style={{ width: 130, padding: '4px 8px', fontSize: 12 }}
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
            <span>You have unsaved attendance changes for {selectedDate}.</span>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Attendance Now'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
