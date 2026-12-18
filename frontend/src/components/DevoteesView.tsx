import { FormEvent, useMemo, useState } from 'react';
import { api } from '../api';
import { Devotee } from '../types';

interface DevoteesViewProps {
  devotees: Devotee[];
  onRefresh: () => void;
  onRequireLogin: () => void;
  notify: (msg: string) => void;
}

export function DevoteesView({
  devotees,
  onRefresh,
  onRequireLogin,
  notify,
}: DevoteesViewProps) {
  const [name, setName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredDevotees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return devotees;
    return devotees.filter((d) => d.name.toLowerCase().includes(q));
  }, [devotees, search]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.createDevotee({
        name: name.trim(),
        serialNumber: serialNumber ? Number(serialNumber) : undefined,
        notes: notes.trim() || undefined,
      });
      setName('');
      setSerialNumber('');
      setNotes('');
      notify('Devotee added');
      onRefresh();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to add devotee');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (d: Devotee) => {
    try {
      await api.updateDevotee(d._id, { isActive: !d.isActive });
      notify(`${d.name} marked ${!d.isActive ? 'active' : 'inactive'}`);
      onRefresh();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to update devotee');
    }
  };

  const toggleExempt = async (d: Devotee) => {
    try {
      await api.updateDevotee(d._id, {
        exemptFromOutPolicy: !d.exemptFromOutPolicy,
      });
      notify(
        `${d.name} ${!d.exemptFromOutPolicy ? 'exempted from' : 'subject to'} Out-of-Temple leave policy`,
      );
      onRefresh();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to update exemption');
    }
  };

  const editName = async (d: Devotee) => {
    const nextName = window.prompt('Update devotee name:', d.name);
    if (!nextName || nextName.trim() === d.name) return;
    try {
      await api.updateDevotee(d._id, { name: nextName.trim() });
      notify('Devotee updated');
      onRefresh();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to update devotee');
    }
  };

  const removeDevotee = async (d: Devotee) => {
    if (!window.confirm(`Delete ${d.name}? Historical scores for them will no longer be linked.`)) {
      return;
    }
    try {
      await api.deleteDevotee(d._id);
      notify('Devotee removed');
      onRefresh();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to delete devotee');
    }
  };

  return (
    <div className="grid" style={{ gap: 12 }}>
      <div className="card">
        <h2>Add Brahmachari / Devotee</h2>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={handleAdd} className="toolbar-group">
          <input
            type="text"
            placeholder="Devotee name (e.g. HG ... Prabhu)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ minWidth: 240, flex: 1 }}
          />
          <input
            type="number"
            placeholder="S.N."
            value={serialNumber}
            onChange={(e) => setSerialNumber(e.target.value)}
            style={{ width: 90 }}
          />
          <input
            type="text"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ minWidth: 180 }}
          />
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Adding...' : 'Add Devotee'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="toolbar" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>
            Devotee Roster ({filteredDevotees.length}
            {search.trim() ? ` of ${devotees.length}` : ''})
          </h2>
          <input
            type="text"
            placeholder="Search devotee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search devotee name"
            style={{ minWidth: 210 }}
          />
        </div>
        <p className="note" style={{ marginTop: 0 }}>
          Active devotees appear on the Daily Roll Call by default. Inactive
          devotees remain preserved in historical dashboard reports.
        </p>
        <div className="table-wrap">
          <table className="att-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Last 1m</th>
                <th>Status</th>
                <th>Out Policy</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDevotees.map((d, idx) => (
                <tr key={d._id}>
                  <td>{idx + 1}</td>
                  <td>
                    <strong>{d.name}</strong>
                  </td>
                  <td>
                    {d.recentScore != null ? (
                      <span
                        className={`badge ${
                          d.recentScore >= 90
                            ? 'badge-good'
                            : d.recentScore >= 75
                              ? 'badge-mid'
                              : 'badge-low'
                        }`}
                      >
                        {d.recentScore}% ({d.recentDays ?? 0}d)
                      </span>
                    ) : (
                      <span className="badge badge-muted">–</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${d.isActive ? 'badge-good' : 'badge-muted'}`}
                    >
                      {d.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      className={`btn btn-sm ${d.exemptFromOutPolicy ? 'btn-primary' : ''}`}
                      onClick={() => toggleExempt(d)}
                      title="Toggle exemption from excessive Out-of-Temple leave alerts"
                    >
                      {d.exemptFromOutPolicy ? 'Exempt' : 'Standard'}
                    </button>
                  </td>
                  <td>{d.notes || '–'}</td>
                  <td>
                    <div className="toolbar-group">
                      <button
                        className="btn btn-sm"
                        onClick={() => toggleActive(d)}
                      >
                        {d.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button className="btn btn-sm" onClick={() => editName(d)}>
                        Rename
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={() => removeDevotee(d)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
