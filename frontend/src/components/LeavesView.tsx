import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { Devotee, LeaveApplication, LeavePolicyReport } from '../types';

interface LeavesViewProps {
  devotees: Devotee[];
  onSaved: () => void;
  onRequireLogin: () => void;
  notify: (msg: string) => void;
}

const PURPOSES = [
  'Preaching Camp',
  'Festival',
  'Seminar/Course/Training',
  'Preaching Service',
  'Family Visit',
  'Medical / Sick',
  'Other',
] as const;

function shiftDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

export function LeavesView({
  devotees,
  onSaved,
  onRequireLogin,
  notify,
}: LeavesViewProps) {
  const today = new Date().toISOString().slice(0, 10);

  // Form fields matching Sri Sri Radha Madan Mohan Mandir Leave & Outstation Intimation Form
  const [devoteeSearch, setDevoteeSearch] = useState('');
  const [devoteeId, setDevoteeId] = useState('');
  const [departmentService, setDepartmentService] = useState('');
  const [applicationDate, setApplicationDate] = useState(today);
  const [leaveType, setLeaveType] = useState<'O' | 'X'>('O');
  const [purposeOfVisit, setPurposeOfVisit] = useState<string>('Preaching Camp');
  const [purposeOther, setPurposeOther] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState(today);
  const [departureTime, setDepartureTime] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState(today);
  const [expectedReturnTime, setExpectedReturnTime] = useState('');
  const [markFromDate, setMarkFromDate] = useState(today);
  const [markToDate, setMarkToDate] = useState(today);
  const [customMarkRange, setCustomMarkRange] = useState(false);

  const [accompanyingIds, setAccompanyingIds] = useState<string[]>([]);
  const [accompanyingText, setAccompanyingText] = useState('');
  const [markAccompanying, setMarkAccompanying] = useState(false);
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [serviceArrangements, setServiceArrangements] = useState('');
  const [applicantConfirmed, setApplicantConfirmed] = useState(true);
  const [approvals, setApprovals] = useState({
    sewaAuthority: true,
    ashramInCharge: true,
    vicePresident: false,
    templePresident: false,
  });
  const [status, setStatus] = useState<'approved' | 'pending'>('approved');

  // List & Policy state
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [filterType, setFilterType] = useState('');
  const [filterDevSearch, setFilterDevSearch] = useState('');
  const [policyReport, setPolicyReport] = useState<LeavePolicyReport | null>(
    null,
  );
  const [windowDays, setWindowDays] = useState(30);
  const [thresholdDays, setThresholdDays] = useState(5);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredApplicants = useMemo(() => {
    const q = devoteeSearch.trim().toLowerCase();
    return q
      ? devotees.filter((d) => d.name.toLowerCase().includes(q))
      : devotees;
  }, [devotees, devoteeSearch]);

  useEffect(() => {
    if (!filteredApplicants.length) return;
    if (!filteredApplicants.some((d) => d._id === devoteeId)) {
      setDevoteeId(filteredApplicants[0]._id);
    }
  }, [filteredApplicants, devoteeId]);

  // Auto-calculate attendance marking window from departure/return date & time unless manually edited
  useEffect(() => {
    if (customMarkRange) return;
    const from =
      departureTime && departureTime >= '09:00'
        ? shiftDate(departureDate, 1)
        : departureDate;
    const to =
      expectedReturnTime && expectedReturnTime < '04:00'
        ? shiftDate(expectedReturnDate, -1)
        : expectedReturnDate;
    if (from <= to) {
      setMarkFromDate(from);
      setMarkToDate(to);
    } else {
      setMarkFromDate(departureDate);
      setMarkToDate(expectedReturnDate);
    }
  }, [
    departureDate,
    departureTime,
    expectedReturnDate,
    expectedReturnTime,
    customMarkRange,
  ]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, report] = await Promise.all([
        api.getLeaves({ leaveType: filterType || undefined }),
        api.getLeavePolicyReport({ windowDays, thresholdDays }),
      ]);
      setLeaves(list);
      setPolicyReport(report);
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to load leave applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterType, windowDays, thresholdDays]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!devoteeId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.createLeave({
        devoteeId,
        departmentService,
        applicationDate,
        leaveType,
        purposeOfVisit,
        purposeOther: purposeOfVisit === 'Other' ? purposeOther : '',
        destination,
        departureDate,
        departureTime,
        expectedReturnDate,
        expectedReturnTime,
        markFromDate,
        markToDate,
        accompanyingDevoteeIds: accompanyingIds,
        accompanyingDevoteesText: accompanyingText,
        markAccompanying,
        additionalDetails,
        serviceArrangements,
        applicantConfirmed,
        approvals,
        status,
      });

      notify(
        status === 'approved'
          ? `Leave saved & ${res.daysMarked} day(s) auto-marked as "${leaveType}"`
          : 'Leave application saved as pending',
      );
      setDestination('');
      setPurposeOther('');
      setAdditionalDetails('');
      setServiceArrangements('');
      setAccompanyingIds([]);
      setAccompanyingText('');
      setCustomMarkRange(false);
      await loadData();
      onSaved();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to save leave application');
    } finally {
      setSaving(false);
    }
  };

  const toggleLeaveStatus = async (
    app: LeaveApplication,
    nextStatus: 'approved' | 'cancelled',
  ) => {
    try {
      await api.updateLeave(app.id, { status: nextStatus });
      notify(
        nextStatus === 'approved'
          ? `Approved & marked "${app.leaveType}" for ${app.devoteeName}`
          : `Cancelled leave & reverted auto-marked days`,
      );
      await loadData();
      onSaved();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to update leave');
    }
  };

  const removeLeave = async (app: LeaveApplication) => {
    if (
      !window.confirm(
        `Delete leave application for ${app.devoteeName} (${app.markFromDate} to ${app.markToDate})? Any attendance auto-marked by this form will be reverted.`,
      )
    ) {
      return;
    }
    try {
      await api.deleteLeave(app.id);
      notify('Leave deleted & auto-marked attendance reverted');
      await loadData();
      onSaved();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to delete leave');
    }
  };

  const togglePolicyExempt = async (
    id: string,
    nextExempt: boolean,
    name: string,
  ) => {
    try {
      await api.updateDevotee(id, { exemptFromOutPolicy: nextExempt });
      notify(
        `${name} ${nextExempt ? 'exempted from' : 'subject to'} Out-of-Temple leave policy`,
      );
      await loadData();
      onSaved();
    } catch (err: any) {
      if (err.status === 401) onRequireLogin();
      else setError(err.message || 'Failed to update policy exemption');
    }
  };

  const visibleLeaves = useMemo(() => {
    const q = filterDevSearch.trim().toLowerCase();
    if (!q) return leaves;
    return leaves.filter(
      (l) =>
        l.devoteeName.toLowerCase().includes(q) ||
        l.destination.toLowerCase().includes(q) ||
        l.purposeOfVisit.toLowerCase().includes(q),
    );
  }, [leaves, filterDevSearch]);

  return (
    <div className="grid" style={{ gap: 14 }}>
      {error && <div className="error-box">{error}</div>}

      {/* Policy Monitor Card */}
      <div className="card">
        <div className="toolbar" style={{ marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              Out-of-Temple Leave Policy Monitor
            </h2>
            <p className="note" style={{ margin: '2px 0 0' }}>
              Flags non-exempt devotees exceeding{' '}
              <strong>{thresholdDays}</strong> Out-of-Temple (&ldquo;O&rdquo;)
              days in the last <strong>{windowDays}</strong> days
              {policyReport?.windowStart
                ? ` (${policyReport.windowStart} to ${policyReport.windowEnd})`
                : ''}
              . Exempt traveling preachers stay excluded.
            </p>
          </div>
          <div className="toolbar-group">
            <label className="note" style={{ margin: 0 }}>
              Window (days):{' '}
              <input
                type="number"
                min={7}
                max={365}
                value={windowDays}
                onChange={(e) => setWindowDays(Number(e.target.value) || 30)}
                style={{ width: 70 }}
              />
            </label>
            <label className="note" style={{ margin: 0 }}>
              Max &ldquo;O&rdquo; days:{' '}
              <input
                type="number"
                min={1}
                max={180}
                value={thresholdDays}
                onChange={(e) => setThresholdDays(Number(e.target.value) || 5)}
                style={{ width: 70 }}
              />
            </label>
          </div>
        </div>

        <div className="grid two">
          <div
            style={{
              border: '1px solid var(--line)',
              borderRadius: 10,
              padding: 10,
            }}
          >
            <strong style={{ fontSize: 13 }}>
              Excessive Out-of-Temple Alerts (
              {policyReport?.flagged.length ?? 0})
            </strong>
            {!policyReport?.flagged.length ? (
              <p className="note" style={{ marginBottom: 0 }}>
                No non-exempt devotees exceeded {thresholdDays} days in this
                window.
              </p>
            ) : (
              <div className="table-wrap" style={{ marginTop: 8 }}>
                <table className="att-table">
                  <thead>
                    <tr>
                      <th>Devotee</th>
                      <th>O Days</th>
                      <th>X Days</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {policyReport.flagged.map((f) => (
                      <tr key={f.devoteeId}>
                        <td>
                          <strong>{f.name}</strong>
                        </td>
                        <td>
                          <span className="badge badge-out">
                            {f.outDays}d ({f.outPercentage}%)
                          </span>
                        </td>
                        <td>{f.sickDays}d</td>
                        <td>
                          <button
                            className="btn btn-sm"
                            onClick={() =>
                              togglePolicyExempt(f.devoteeId, true, f.name)
                            }
                          >
                            Exempt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div
            style={{
              border: '1px solid var(--line)',
              borderRadius: 10,
              padding: 10,
            }}
          >
            <strong style={{ fontSize: 13 }}>
              Policy-Exempt Devotees ({policyReport?.exempt.length ?? 0})
            </strong>
            {!policyReport?.exempt.length ? (
              <p className="note" style={{ marginBottom: 0 }}>
                No devotees exempted yet. Click &ldquo;Exempt&rdquo; on any
                traveling preacher or in the Devotees tab.
              </p>
            ) : (
              <div className="table-wrap" style={{ marginTop: 8 }}>
                <table className="att-table">
                  <thead>
                    <tr>
                      <th>Devotee</th>
                      <th>O Days</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {policyReport.exempt.map((ex) => (
                      <tr key={ex.devoteeId}>
                        <td>
                          <strong>{ex.name}</strong>
                        </td>
                        <td>
                          <span className="badge badge-muted">
                            {ex.outDays}d O · {ex.sickDays}d X
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm"
                            onClick={() =>
                              togglePolicyExempt(ex.devoteeId, false, ex.name)
                            }
                          >
                            Remove Exempt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Digitized Hardcopy Form */}
      <form className="card" onSubmit={handleSubmit}>
        <div className="toolbar" style={{ marginBottom: 8 }}>
          <div>
            <h2 style={{ margin: 0 }}>
              Brahmachari Leave &amp; Outstation Intimation Form
            </h2>
            <p className="note" style={{ margin: '2px 0 0' }}>
              Sri Sri Radha Madan Mohan Mandir · Approved forms automatically
              mark all 4 morning programs as <strong>O</strong> (Out of Temple)
              or <strong>X</strong> (Sick), counted as Present (100%).
            </p>
          </div>
          <div className="pla-group">
            <button
              type="button"
              className={`btn btn-sm ${leaveType === 'O' ? 'btn-primary' : ''}`}
              onClick={() => {
                setLeaveType('O');
                if (purposeOfVisit === 'Medical / Sick') {
                  setPurposeOfVisit('Preaching Camp');
                }
              }}
            >
              Outstation / Leave (O)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${leaveType === 'X' ? 'btn-primary' : ''}`}
              onClick={() => {
                setLeaveType('X');
                setPurposeOfVisit('Medical / Sick');
              }}
            >
              Sick Leave (X)
            </button>
          </div>
        </div>

        <strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
          A. Personal Details
        </strong>
        <div className="grid two" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              type="text"
              placeholder="Search applicant name..."
              value={devoteeSearch}
              onChange={(e) => setDevoteeSearch(e.target.value)}
            />
            <select
              value={devoteeId}
              onChange={(e) => setDevoteeId(e.target.value)}
              required
            >
              {filteredApplicants.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input
              type="text"
              placeholder="2. Department / Service"
              value={departmentService}
              onChange={(e) => setDepartmentService(e.target.value)}
            />
            <label className="note" style={{ margin: 0 }}>
              3. Date of Application:{' '}
              <input
                type="date"
                value={applicationDate}
                onChange={(e) => setApplicationDate(e.target.value)}
                required
              />
            </label>
          </div>
        </div>

        <strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
          B. Leave / Travel Details
        </strong>
        <div className="grid two" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="note" style={{ margin: 0 }}>
                4. Purpose of Visit
              </span>
              <select
                value={purposeOfVisit}
                onChange={(e) => setPurposeOfVisit(e.target.value)}
              >
                {PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            {purposeOfVisit === 'Other' && (
              <input
                type="text"
                placeholder="Specify other purpose..."
                value={purposeOther}
                onChange={(e) => setPurposeOther(e.target.value)}
              />
            )}
            <input
              type="text"
              placeholder="5. Destination (or Ward/Room if Sick)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            <input
              type="text"
              placeholder="8. Accompanying Devotees (names)"
              value={accompanyingText}
              onChange={(e) => setAccompanyingText(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="toolbar-group">
              <label style={{ flex: 1 }}>
                <span className="note" style={{ margin: 0, display: 'block' }}>
                  6. Departure Date &amp; Time
                </span>
                <div className="toolbar-group">
                  <input
                    type="date"
                    value={departureDate}
                    onChange={(e) => setDepartureDate(e.target.value)}
                    required
                  />
                  <input
                    type="time"
                    value={departureTime}
                    onChange={(e) => setDepartureTime(e.target.value)}
                  />
                </div>
              </label>
            </div>
            <div className="toolbar-group">
              <label style={{ flex: 1 }}>
                <span className="note" style={{ margin: 0, display: 'block' }}>
                  7. Expected Return Date &amp; Time
                </span>
                <div className="toolbar-group">
                  <input
                    type="date"
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    required
                  />
                  <input
                    type="time"
                    value={expectedReturnTime}
                    onChange={(e) => setExpectedReturnTime(e.target.value)}
                  />
                </div>
              </label>
            </div>

            <div
              style={{
                border: '1px dashed var(--line)',
                borderRadius: 10,
                padding: 8,
              }}
            >
              <span className="note" style={{ margin: 0, display: 'block' }}>
                Attendance Dates to Auto-Mark as{' '}
                <strong>{leaveType === 'O' ? 'O (Out)' : 'X (Sick)'}</strong>:
              </span>
              <div className="toolbar-group" style={{ marginTop: 4 }}>
                <input
                  type="date"
                  value={markFromDate}
                  onChange={(e) => {
                    setCustomMarkRange(true);
                    setMarkFromDate(e.target.value);
                  }}
                  required
                />
                <span>to</span>
                <input
                  type="date"
                  value={markToDate}
                  onChange={(e) => {
                    setCustomMarkRange(true);
                    setMarkToDate(e.target.value);
                  }}
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <strong style={{ fontSize: 13, display: 'block', marginBottom: 6 }}>
          C. Additional Information &amp; D/E. Approvals
        </strong>
        <div className="grid two" style={{ marginBottom: 12 }}>
          <textarea
            rows={2}
            placeholder="10. Any other details..."
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
          />
          <textarea
            rows={2}
            placeholder="11. Service responsibilities requiring prior arrangements?"
            value={serviceArrangements}
            onChange={(e) => setServiceArrangements(e.target.value)}
          />
        </div>

        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-group" style={{ gap: 14 }}>
            <label className="note" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={applicantConfirmed}
                onChange={(e) => setApplicantConfirmed(e.target.checked)}
              />{' '}
              Applicant Signed
            </label>
            <label className="note" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={approvals.sewaAuthority}
                onChange={(e) =>
                  setApprovals((a) => ({ ...a, sewaAuthority: e.target.checked }))
                }
              />{' '}
              Sewa Authority
            </label>
            <label className="note" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={approvals.ashramInCharge}
                onChange={(e) =>
                  setApprovals((a) => ({
                    ...a,
                    ashramInCharge: e.target.checked,
                  }))
                }
              />{' '}
              Ashram In-charge
            </label>
            <label className="note" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={approvals.vicePresident}
                onChange={(e) =>
                  setApprovals((a) => ({ ...a, vicePresident: e.target.checked }))
                }
              />{' '}
              Vice President
            </label>
            <label className="note" style={{ margin: 0 }}>
              <input
                type="checkbox"
                checked={approvals.templePresident}
                onChange={(e) =>
                  setApprovals((a) => ({
                    ...a,
                    templePresident: e.target.checked,
                  }))
                }
              />{' '}
              Temple President
            </label>
          </div>

          <div className="toolbar-group">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              aria-label="Application status"
            >
              <option value="approved">Approved (Auto-mark attendance)</option>
              <option value="pending">Pending (Save form only)</option>
            </select>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || !devoteeId}
            >
              {saving ? 'Saving...' : 'Submit Leave Form'}
            </button>
          </div>
        </div>
      </form>

      {/* Applications History Table */}
      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>
            Leave &amp; Sick Applications ({visibleLeaves.length})
          </h2>
          <div className="toolbar-group">
            <input
              type="text"
              placeholder="Search devotee / destination..."
              value={filterDevSearch}
              onChange={(e) => setFilterDevSearch(e.target.value)}
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="">All types (O &amp; X)</option>
              <option value="O">Out of Temple (O)</option>
              <option value="X">Sick Leave (X)</option>
            </select>
            <button className="btn btn-sm" onClick={loadData}>
              Refresh
            </button>
          </div>
        </div>

        {loading && !leaves.length ? (
          <p className="note">Loading applications...</p>
        ) : visibleLeaves.length === 0 ? (
          <p className="note">No leave applications recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="att-table">
              <thead>
                <tr>
                  <th>Devotee</th>
                  <th>Type</th>
                  <th>Purpose / Destination</th>
                  <th>Travel Dates</th>
                  <th>Auto-Marked Range</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleLeaves.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <strong>{app.devoteeName}</strong>
                      {app.departmentService && (
                        <div className="note" style={{ margin: 0 }}>
                          {app.departmentService}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${app.leaveType === 'O' ? 'badge-out' : 'badge-sick'}`}
                      >
                        {app.leaveType === 'O' ? 'O · Out' : 'X · Sick'}
                      </span>
                    </td>
                    <td>
                      <div>
                        {app.purposeOfVisit === 'Other' && app.purposeOther
                          ? app.purposeOther
                          : app.purposeOfVisit}
                      </div>
                      {app.destination && (
                        <div className="note" style={{ margin: 0 }}>
                          {app.destination}
                        </div>
                      )}
                    </td>
                    <td>
                      {app.departureDate} {app.departureTime} →{' '}
                      {app.expectedReturnDate} {app.expectedReturnTime}
                    </td>
                    <td>
                      {app.markFromDate} to {app.markToDate}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          app.status === 'approved'
                            ? 'badge-good'
                            : app.status === 'pending'
                              ? 'badge-mid'
                              : 'badge-muted'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td>
                      <div className="toolbar-group">
                        {app.status !== 'approved' && (
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => toggleLeaveStatus(app, 'approved')}
                          >
                            Approve
                          </button>
                        )}
                        {app.status === 'approved' && (
                          <button
                            className="btn btn-sm"
                            onClick={() => toggleLeaveStatus(app, 'cancelled')}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          className="btn btn-sm"
                          onClick={() => removeLeave(app)}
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
        )}
      </div>
    </div>
  );
}
