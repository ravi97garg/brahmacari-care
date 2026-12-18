import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { DailyRangeRecord, Devotee } from '../types';

interface HistoryViewProps {
  devotees: Devotee[];
  onEditDate: (date: string) => void;
}

export function HistoryView({ devotees, onEditDate }: HistoryViewProps) {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const [devoteeId, setDevoteeId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [nameSearch, setNameSearch] = useState('');
  const [records, setRecords] = useState<DailyRangeRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDailyRange({
        from: from || undefined,
        to: to || undefined,
        devoteeId: devoteeId || undefined,
        status: statusFilter || undefined,
      });
      setRecords(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load daily history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [from, to, devoteeId, statusFilter]);

  const filteredRecords = useMemo(() => {
    const q = nameSearch.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => r.devoteeName.toLowerCase().includes(q));
  }, [records, nameSearch]);

  const statusBadge = (val: string | null | undefined) => {
    if (!val) return <span className="badge badge-muted">–</span>;
    const cls =
      val === 'P'
        ? 'badge-good'
        : val === 'L'
          ? 'badge-mid'
          : val === 'O'
            ? 'badge-out'
            : val === 'X'
              ? 'badge-sick'
              : 'badge-low';
    return <span className={`badge ${cls}`}>{val}</span>;
  };

  return (
    <div className="card">
      <div className="toolbar">
        <h2 style={{ margin: 0 }}>Daily Attendance Log</h2>
        <div className="toolbar-group">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="From date"
          />
          <span>to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To date"
          />
          <input
            type="text"
            placeholder="Search devotee name..."
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
            aria-label="Search devotee name"
          />
          <select
            value={devoteeId}
            onChange={(e) => setDevoteeId(e.target.value)}
            aria-label="Filter by devotee"
          >
            <option value="">All devotees</option>
            {devotees.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="P">Present (P)</option>
            <option value="L">Late (L)</option>
            <option value="A">Absent (A)</option>
            <option value="O">Out of Temple (O)</option>
            <option value="X">Sick (X)</option>
            <option value="in_temple">In-Temple Only (P / L / A)</option>
          </select>
          <button className="btn btn-sm" onClick={fetchHistory}>
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <p className="note">Loading records...</p>
      ) : filteredRecords.length === 0 ? (
        <p className="note">
          No daily attendance entries found for this filter. Go to &ldquo;Mark
          Daily Attendance&rdquo; to record attendance.
        </p>
      ) : (
        <div className="table-wrap">
          <table className="att-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Devotee</th>
                <th>Mangala Arti</th>
                <th>Japa</th>
                <th>Guru Puja</th>
                <th>SB Class</th>
                <th>Day Score</th>
                <th>Remarks</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((rec) => (
                <tr key={rec.id}>
                  <td>{rec.date}</td>
                  <td>{rec.devoteeName}</td>
                  <td>{statusBadge(rec.programs?.mangalaArti)}</td>
                  <td>{statusBadge(rec.programs?.japa)}</td>
                  <td>{statusBadge(rec.programs?.guruPuja)}</td>
                  <td>{statusBadge(rec.programs?.sbClass)}</td>
                  <td>
                    <strong>
                      {rec.dayScore != null ? `${rec.dayScore}%` : '–'}
                    </strong>
                  </td>
                  <td>{rec.remarks || '–'}</td>
                  <td>
                    <button
                      className="btn btn-sm"
                      onClick={() => onEditDate(rec.date)}
                    >
                      Edit Date
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
