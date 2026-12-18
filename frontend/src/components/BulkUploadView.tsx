import { useState } from 'react';
import { api } from '../api';
import { ExcelImportResult } from '../types';

interface BulkUploadViewProps {
  onImported: () => void;
  onOpenDashboard: () => void;
  onRequireLogin: () => void;
  notify: (msg: string) => void;
}

function fmtPct(v: number | null) {
  return v == null ? '–' : `${v}%`;
}

export function BulkUploadView({
  onImported,
  onOpenDashboard,
  onRequireLogin,
  notify,
}: BulkUploadViewProps) {
  const [file, setFile] = useState<File | null>(null);
  const [monthOverride, setMonthOverride] = useState('');
  const [sheetName, setSheetName] = useState('');
  const [createMissingDevotees, setCreateMissingDevotees] = useState(false);
  const [replaceMonth, setReplaceMonth] = useState(false);

  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExcelImportResult | null>(null);

  const runImport = async (dryRun: boolean, overrideSheet?: string) => {
    if (!file) {
      setError('Please select an Excel file (.xlsx, .xls, or .csv) first.');
      return;
    }

    if (dryRun) setLoading(true);
    else setImporting(true);
    setError(null);

    try {
      const res = await api.importExcel(file, {
        month: monthOverride.trim() || undefined,
        sheetName: (overrideSheet ?? sheetName) || undefined,
        dryRun,
        createMissingDevotees,
        replaceMonth,
      });
      setResult(res);
      setSheetName(res.sheetName);

      if (!dryRun) {
        notify(
          `Imported ${res.dailyRecordsProcessed} daily records for ${res.month}`,
        );
        onImported();
      }
    } catch (err: any) {
      if (err.status === 401) {
        onRequireLogin();
      } else {
        setError(err.message || 'Failed to process Excel file');
      }
    } finally {
      setLoading(false);
      setImporting(false);
    }
  };

  const handleFileChange = async (nextFile: File | null) => {
    setFile(nextFile);
    setResult(null);
    setSheetName('');
    setError(null);

    if (nextFile) {
      setLoading(true);
      try {
        const res = await api.importExcel(nextFile, {
          month: monthOverride.trim() || undefined,
          dryRun: true,
          createMissingDevotees,
          replaceMonth,
        });
        setResult(res);
        setSheetName(res.sheetName);
      } catch (err: any) {
        if (err.status === 401) {
          onRequireLogin();
        } else {
          setError(err.message || 'Failed to preview Excel file');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Bulk Upload Monthly Attendance (Excel)</h2>
        <p className="note" style={{ marginTop: 0 }}>
          Upload your monthly Excel sheet (columns <code>S.N.</code>,{' '}
          <code>Name</code>, <code>Morning Program</code>, and daily columns{' '}
          <code>1..31</code>). Numeric values (<code>100</code>, <code>50</code>,{' '}
          <code>0</code>) and letters (<code>P</code>, <code>L</code>,{' '}
          <code>A</code>) are both supported; blank cells and{' '}
          <code>#DIV/0!</code> are treated as unmarked.
        </p>

        <div className="toolbar" style={{ alignItems: 'flex-end' }}>
          <div className="toolbar-group" style={{ flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="note" style={{ margin: 0 }}>
                Excel file (.xlsx, .xls, .csv)
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span className="note" style={{ margin: 0 }}>
                Target month (optional — auto-detected)
              </span>
              <input
                type="month"
                value={monthOverride}
                onChange={(e) => setMonthOverride(e.target.value)}
              />
            </label>

            {result && result.availableSheets.length > 1 && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span className="note" style={{ margin: 0 }}>
                  Workbook sheet
                </span>
                <select
                  value={sheetName}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSheetName(next);
                    runImport(true, next);
                  }}
                >
                  {result.availableSheets.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="toolbar-group">
            <button
              className="btn btn-sm"
              onClick={() => runImport(true)}
              disabled={!file || loading || importing}
            >
              {loading ? 'Reading sheet...' : 'Preview Sheet'}
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => runImport(false)}
              disabled={!file || loading || importing}
            >
              {importing ? 'Importing...' : 'Import Attendance'}
            </button>
          </div>
        </div>

        <div
          className="toolbar-group"
          style={{ marginTop: 10, gap: 16, flexWrap: 'wrap' }}
        >
          <label
            className="note"
            style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <input
              type="checkbox"
              checked={createMissingDevotees}
              onChange={(e) => setCreateMissingDevotees(e.target.checked)}
            />
            Create missing devotees automatically if not in roster
          </label>

          <label
            className="note"
            style={{ margin: 0, display: 'flex', gap: 6, alignItems: 'center' }}
          >
            <input
              type="checkbox"
              checked={replaceMonth}
              onChange={(e) => setReplaceMonth(e.target.checked)}
            />
            Replace existing attendance for that month before importing
          </label>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      {result && (
        <>
          {!result.dryRun && (
            <div
              className="card"
              style={{
                marginBottom: 12,
                borderColor: 'var(--good)',
                background: 'var(--good-bg)',
              }}
            >
              <div className="toolbar" style={{ marginBottom: 0 }}>
                <div>
                  <strong>
                    Imported {result.dailyRecordsProcessed} daily records for{' '}
                    {result.month}
                  </strong>{' '}
                  <span className="note" style={{ margin: 0 }}>
                    (Sheet: {result.sheetName} · {result.devoteesCreated}{' '}
                    devotees created · {result.dailyUpserted} rows updated)
                  </span>
                </div>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={onOpenDashboard}
                >
                  View in Dashboard
                </button>
              </div>
            </div>
          )}

          <div className="grid kpis">
            <div className="card kpi">
              <b>{result.month}</b>
              <span>Detected month ({result.sheetName})</span>
            </div>
            <div className="card kpi">
              <b>
                {result.daysDetected} / {result.daysInMonth}
              </b>
              <span>Day columns detected</span>
            </div>
            <div className="card kpi">
              <b>
                {result.matchedDevoteesCount} / {result.totalDevoteesInSheet}
              </b>
              <span>Devotees matched in roster</span>
            </div>
            <div className="card kpi">
              <b>{result.totalDailyRecords}</b>
              <span>
                {result.dryRun ? 'Daily records ready' : 'Daily records saved'}
              </span>
            </div>
          </div>

          {result.unmatchedNames.length > 0 && (
            <div
              className="card"
              style={{
                marginBottom: 12,
                borderColor: 'var(--mid)',
                background: 'var(--mid-bg)',
              }}
            >
              <strong>
                {result.unmatchedNames.length} devotee name(s) in the sheet did
                not match your roster:
              </strong>{' '}
              <span>{result.unmatchedNames.join(', ')}</span>
              <p className="note" style={{ margin: '6px 0 0' }}>
                {createMissingDevotees
                  ? 'These devotees will be created automatically when you import.'
                  : 'Check "Create missing devotees automatically" above if you want to add them, or fix their spelling in Devotees / the Excel file.'}
              </p>
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="card" style={{ marginBottom: 12 }}>
              <h2>Parse Warnings ({result.warnings.length})</h2>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                {result.warnings.slice(0, 15).map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
                {result.warnings.length > 15 && (
                  <li>…and {result.warnings.length - 15} more</li>
                )}
              </ul>
            </div>
          )}

          <div className="card">
            <h2>
              {result.dryRun ? 'Sheet Preview' : 'Imported Summary'} (
              {result.devoteePreviews.length} devotees)
            </h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Devotee</th>
                    <th>Roster Match</th>
                    <th>Days Marked</th>
                    <th>Mangala Arti</th>
                    <th>Japa</th>
                    <th>Guru Puja</th>
                    <th>SB Class</th>
                    <th>Overall</th>
                  </tr>
                </thead>
                <tbody>
                  {result.devoteePreviews.map((d, idx) => {
                    const avgCls =
                      d.overallAvg == null
                        ? 'badge-muted'
                        : d.overallAvg >= 90
                          ? 'badge-good'
                          : d.overallAvg >= 75
                            ? 'badge-mid'
                            : 'badge-low';

                    return (
                      <tr key={`${d.name}-${idx}`}>
                        <td>{d.serialNumber ?? '–'}</td>
                        <td>
                          <strong>{d.name}</strong>
                        </td>
                        <td>
                          {d.matched ? (
                            <span className="badge badge-good">Matched</span>
                          ) : createMissingDevotees ? (
                            <span className="badge badge-mid">Will Create</span>
                          ) : (
                            <span className="badge badge-low">Unmatched</span>
                          )}
                        </td>
                        <td>{d.markedDaysCount}</td>
                        <td>{fmtPct(d.programAvgs[0])}</td>
                        <td>{fmtPct(d.programAvgs[1])}</td>
                        <td>{fmtPct(d.programAvgs[2])}</td>
                        <td>{fmtPct(d.programAvgs[3])}</td>
                        <td>
                          <span className={`badge ${avgCls}`}>
                            {fmtPct(d.overallAvg)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
