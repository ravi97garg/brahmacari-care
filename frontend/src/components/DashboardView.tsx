import { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { DashboardPayload, DashboardStatusFilter } from '../types';
import { ChartCanvas } from './ChartCanvas';

interface DashboardViewProps {
  data: DashboardPayload | null;
  loading: boolean;
  error: string | null;
  fromMonth: string;
  toMonth: string;
  statusFilter: DashboardStatusFilter;
  onChangeFromMonth: (val: string) => void;
  onChangeToMonth: (val: string) => void;
  onChangeStatusFilter: (val: DashboardStatusFilter) => void;
  onRefresh: () => void;
  themeKey: string;
}

const PC = ['#d97706', '#0f766e', '#7c3aed', '#2563eb'];

function avg(arr: (number | null | undefined)[]): number | null {
  const valid = arr.filter((x): x is number => x != null && !Number.isNaN(x));
  if (!valid.length) return null;
  return valid.reduce((s, x) => s + x, 0) / valid.length;
}

function fmt(x: number | null | undefined): string {
  return x == null ? '–' : `${Math.round(x)}%`;
}

function shortName(n: string): string {
  return n
    .replace(/^(HG|Bh\.)\s+/i, '')
    .replace(/\s+(prabhu|parbhu|pr)$/i, '');
}

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function DashboardView({
  data,
  loading,
  error,
  fromMonth,
  toMonth,
  statusFilter,
  onChangeFromMonth,
  onChangeToMonth,
  onChangeStatusFilter,
  onRefresh,
  themeKey,
}: DashboardViewProps) {
  const [selectedDevId, setSelectedDevId] = useState<string>('');
  const [devSearch, setDevSearch] = useState('');
  const [leaveCategoryFilter, setLeaveCategoryFilter] = useState<
    'all' | 'has_o' | 'has_x' | 'pure_in_temple'
  >('all');

  const { activeList, missingList, allSorted, filteredDevs, curDev } =
    useMemo(() => {
      if (!data) {
        return {
          activeList: [],
          missingList: [],
          allSorted: [],
          filteredDevs: [],
          curDev: null,
        };
      }
      const categoryFiltered = data.devs.filter((d) => {
        if (leaveCategoryFilter === 'has_o') return d.statusCounts.O > 0;
        if (leaveCategoryFilter === 'has_x') return d.statusCounts.X > 0;
        if (leaveCategoryFilter === 'pure_in_temple') {
          return (
            d.statusCounts.P + d.statusCounts.L + d.statusCounts.A > 0 &&
            d.statusCounts.O === 0 &&
            d.statusCounts.X === 0
          );
        }
        return true;
      });
      const act = categoryFiltered
        .filter((d) => d.overallAvg != null)
        .sort((a, b) => (b.overallAvg ?? 0) - (a.overallAvg ?? 0));
      const miss = categoryFiltered.filter((d) => d.overallAvg == null);
      const combined = act.concat(miss);
      const q = devSearch.trim().toLowerCase();
      const filtered = q
        ? combined.filter((d) => d.name.toLowerCase().includes(q))
        : combined;
      const pool = filtered.length ? filtered : combined;
      const found =
        pool.find((d) => d.id === selectedDevId) ?? pool[0] ?? null;
      return {
        activeList: act,
        missingList: miss,
        allSorted: combined,
        filteredDevs: filtered,
        curDev: found,
      };
    }, [data, selectedDevId, devSearch, leaveCategoryFilter]);

  const weekGroupAvgs = useMemo(() => {
    if (!data) return [];
    return data.weeks.map((_, wIdx) =>
      avg(activeList.map((d) => (d.v[wIdx] ? avg(d.v[wIdx]) : null))),
    );
  }, [data, activeList]);

  const monthAvgForDev = (
    dev: DashboardPayload['devs'][number],
    mIdx: number,
    pIdx?: number,
  ): number | null => {
    if (!data) return null;
    const indices = data.weeks
      .map((w, i) => (w.monthIndex === mIdx ? i : -1))
      .filter((i) => i >= 0);
    return avg(
      indices.map((i) => {
        const row = dev.v[i];
        if (!row) return null;
        return pIdx == null ? avg(row) : row[pIdx];
      }),
    );
  };

  const c1Config = useMemo<ChartConfiguration | null>(() => {
    if (!data || !curDev || curDev.overallAvg == null || !data.weeks.length) {
      return null;
    }
    const acc = cssVar('--acc') || '#c2410c';
    const muted = cssVar('--muted') || '#6b645a';
    return {
      type: 'line',
      data: {
        labels: data.weeks.map((w) => w.label),
        datasets: [
          {
            label: curDev.name,
            data: data.weeks.map((_, i) =>
              curDev.v[i] ? avg(curDev.v[i]) : null,
            ),
            borderColor: acc,
            backgroundColor: acc,
            tension: 0.25,
            pointRadius: 2.5,
            borderWidth: 2,
          },
          {
            label: 'Group average',
            data: weekGroupAvgs,
            borderColor: muted,
            borderDash: [5, 4],
            pointRadius: 0,
            borderWidth: 1.5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            ticks: { callback: (v) => `${v}%` },
          },
          x: {
            ticks: { maxTicksLimit: 8, maxRotation: 0 },
          },
        },
        plugins: { legend: { labels: { boxWidth: 10 } } },
      },
    };
  }, [data, curDev, weekGroupAvgs, themeKey]);

  const c2Config = useMemo<ChartConfiguration | null>(() => {
    if (!data || !curDev || curDev.overallAvg == null || !data.months.length) {
      return null;
    }
    return {
      type: 'bar',
      data: {
        labels: data.months.map((m) => m.shortLabel),
        datasets: data.progs.map((prog, j) => ({
          label: prog,
          data: data.months.map((_, mIdx) => monthAvgForDev(curDev, mIdx, j)),
          backgroundColor: PC[j],
          borderRadius: 3,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            ticks: { callback: (v) => `${v}%` },
          },
        },
        plugins: { legend: { labels: { boxWidth: 10 } } },
      },
    };
  }, [data, curDev, themeKey]);

  const c4Config = useMemo<ChartConfiguration | null>(() => {
    if (!data || !curDev || curDev.overallAvg == null || !data.months.length) {
      return null;
    }
    return {
      type: 'line',
      data: {
        labels: data.months.map((m) => m.shortLabel),
        datasets: data.progs.map((prog, j) => ({
          label: prog,
          data: data.months.map((_, mIdx) => monthAvgForDev(curDev, mIdx, j)),
          borderColor: PC[j],
          backgroundColor: PC[j],
          tension: 0.25,
          pointRadius: 4,
          borderWidth: 2,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            ticks: { callback: (v) => `${v}%` },
          },
        },
        plugins: { legend: { labels: { boxWidth: 10 } } },
      },
    };
  }, [data, curDev, themeKey]);

  const c3Config = useMemo<ChartConfiguration | null>(() => {
    if (!data || !allSorted.length) return null;
    const good = cssVar('--good') || '#16a34a';
    const mid = cssVar('--mid') || '#d97706';
    const low = cssVar('--low') || '#dc2626';
    const text = cssVar('--text') || '#1f1b16';
    const muted = cssVar('--muted') || '#6b645a';

    const bandColor = (x: number | null) =>
      x == null ? 'transparent' : x >= 90 ? good : x >= 75 ? mid : low;

    return {
      type: 'bar',
      data: {
        labels: allSorted.map((d) => shortName(d.name)),
        datasets: [
          {
            data: allSorted.map((d) => d.overallAvg),
            backgroundColor: allSorted.map((d) => bandColor(d.overallAvg)),
            borderColor: allSorted.map((d) =>
              curDev && d.id === curDev.id ? text : 'transparent',
            ),
            borderWidth: 2,
            borderRadius: 3,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            min: 0,
            max: 100,
            ticks: { callback: (v) => `${v}%` },
          },
          y: {
            ticks: { autoSkip: false, font: { size: 11 } },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => fmt(ctx.parsed.x),
            },
          },
        },
        onClick: (_e, els) => {
          if (els.length) {
            const target = allSorted[els[0].index];
            if (target) {
              setSelectedDevId(target.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        },
      },
      plugins: [
        {
          id: 'missingLabelPlugin',
          afterDatasetsDraw(chart) {
            const x = chart.scales.x.getPixelForValue(0) + 6;
            const ctx = chart.ctx;
            ctx.save();
            ctx.fillStyle = muted;
            ctx.font = 'italic 11px system-ui, sans-serif';
            ctx.textBaseline = 'middle';
            allSorted.forEach((d, i) => {
              if (d.overallAvg == null) {
                ctx.fillText(
                  'Missing data',
                  x,
                  chart.scales.y.getPixelForValue(i),
                );
              }
            });
            ctx.restore();
          },
        },
      ],
    };
  }, [data, allSorted, curDev, themeKey]);

  const exportCsv = () => {
    if (!data) return;
    const headers = [
      'Rank',
      'Serial',
      'Name',
      'Overall Avg (%)',
      ...data.progs.map((p) => `${p} (%)`),
      'P Marks',
      'L Marks',
      'A Marks',
      'O (Out) Marks',
      'X (Sick) Marks',
      'Recorded Weeks',
      'Daily Records',
    ];
    const lines = [headers.join(',')];
    allSorted.forEach((d) => {
      const rank =
        d.overallAvg != null ? activeList.findIndex((a) => a.id === d.id) + 1 : '';
      const row = [
        rank,
        d.serialNumber,
        `"${d.name.replace(/"/g, '""')}"`,
        d.overallAvg ?? '',
        ...d.programAvgs.map((p) => p ?? ''),
        d.statusCounts.P,
        d.statusCounts.L,
        d.statusCounts.A,
        d.statusCounts.O,
        d.statusCounts.X,
        d.recordedWeeksCount,
        d.dailyDaysCount,
      ];
      lines.push(row.join(','));
    });
    const blob = new Blob([lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brahmachari-attendance-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className="error-box">
        Could not load dashboard: {error}{' '}
        <button className="btn btn-sm" onClick={onRefresh}>
          Retry
        </button>
      </div>
    );
  }

  if (loading && !data) {
    return <div className="card">Loading live dashboard from MongoDB...</div>;
  }

  if (!data) return null;

  const periodText = data.months.length
    ? `${data.months[0].label} – ${data.months[data.months.length - 1].label}`
    : 'No attendance recorded yet';

  let individualKpis = null;
  if (curDev) {
    if (curDev.overallAvg == null) {
      individualKpis = (
        <div className="card kpi" style={{ gridColumn: '1 / -1' }}>
          <b>Missing data</b>
          <span>
            No attendance has been recorded for {curDev.name} in the selected
            period.
          </span>
        </div>
      );
    } else {
      const rank = activeList.findIndex((d) => d.id === curDev.id) + 1;
      const progPairs = data.progs
        .map((p, idx) => ({ name: p, val: curDev.programAvgs[idx] }))
        .filter((x) => x.val != null)
        .sort((a, b) => (a.val ?? 0) - (b.val ?? 0));
      const lowestProg = progPairs[0];

      const latestMonthIdx = [...data.months.keys()]
        .reverse()
        .find((mIdx) => monthAvgForDev(curDev, mIdx) != null);

      individualKpis = (
        <>
          <div className="card kpi">
            <b>{fmt(curDev.overallAvg)}</b>
            <span>Overall average</span>
          </div>
          <div className="card kpi">
            <b>
              #{rank} of {activeList.length}
            </b>
            <span>Rank</span>
          </div>
          <div className="card kpi">
            <b>
              {latestMonthIdx != null
                ? fmt(monthAvgForDev(curDev, latestMonthIdx))
                : '–'}
            </b>
            <span>
              Latest month (
              {latestMonthIdx != null
                ? data.months[latestMonthIdx].shortLabel
                : '–'}
              )
            </span>
          </div>
          <div className="card kpi">
            <b>{lowestProg ? lowestProg.name : '–'}</b>
            <span>
              Lowest program ({lowestProg ? fmt(lowestProg.val) : '–'})
            </span>
          </div>
        </>
      );
    }
  }

  return (
    <div>
      <div className="card toolbar">
        <div className="toolbar-group">
          <span className="note" style={{ margin: 0 }}>
            Morning programs · {periodText} · {data.summary.totalDevotees}{' '}
            devotees ({data.summary.trackedDevotees} tracked)
            {data.summary.latestDateMarked
              ? ` · Latest daily entry: ${data.summary.latestDateMarked}`
              : ''}
          </span>
        </div>
        <div className="toolbar-group">
          <input
            type="text"
            placeholder="From YYYY-MM"
            value={fromMonth}
            onChange={(e) => onChangeFromMonth(e.target.value)}
            style={{ width: 120 }}
            aria-label="From month (YYYY-MM)"
          />
          <input
            type="text"
            placeholder="To YYYY-MM"
            value={toMonth}
            onChange={(e) => onChangeToMonth(e.target.value)}
            style={{ width: 120 }}
            aria-label="To month (YYYY-MM)"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              onChangeStatusFilter(e.target.value as DashboardStatusFilter)
            }
            aria-label="Attendance scoring filter"
            title="Control how Out of Temple (O) and Sick (X) marks are treated"
          >
            <option value="all">All (O &amp; X = Present)</option>
            <option value="in_temple">In-Temple Only (exclude O &amp; X)</option>
            <option value="exclude_out">Exclude Out of Temple (O)</option>
            <option value="exclude_sick">Exclude Sick (X)</option>
            <option value="out_as_zero">Count Out (O) as 0%</option>
            <option value="sick_as_zero">Count Sick (X) as 0%</option>
          </select>
          <select
            value={leaveCategoryFilter}
            onChange={(e) => setLeaveCategoryFilter(e.target.value as any)}
            aria-label="Filter devotees by O/X presence"
          >
            <option value="all">All Devotees</option>
            <option value="has_o">Has Out of Temple (O)</option>
            <option value="has_x">Has Sick (X)</option>
            <option value="pure_in_temple">In-Temple Only (No O/X)</option>
          </select>
          <button className="btn btn-sm" onClick={onRefresh}>
            Refresh
          </button>
          <button className="btn btn-sm" onClick={exportCsv}>
            Export CSV
          </button>
        </div>
      </div>

      {data.highlights.length > 0 && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div className="toolbar" style={{ marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>Daily Highlights &amp; Streaks</h2>
            <span className="note" style={{ margin: 0 }}>
              Based on consecutive &ldquo;P&rdquo; attendance up to{' '}
              {data.summary.latestDateMarked}
            </span>
          </div>
          <div className="highlight-grid">
            {data.highlights.map((h) => (
              <div key={h.id} className="highlight-card">
                <span className="highlight-emoji" aria-hidden="true">
                  {h.emoji}
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: 13 }}>
                    {h.title}
                  </strong>
                  <span style={{ fontSize: 13 }}>{h.message}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.leavePolicy.flagged.length > 0 && (
        <div
          className="card"
          style={{
            marginBottom: 12,
            borderColor: 'var(--mid)',
            background: 'var(--mid-bg)',
          }}
        >
          <div className="toolbar" style={{ marginBottom: 4 }}>
            <strong>
              Out-of-Temple Leave Alert ({data.leavePolicy.flagged.length}{' '}
              devotee{data.leavePolicy.flagged.length > 1 ? 's' : ''} &gt;{' '}
              {data.leavePolicy.thresholdDays} days in last{' '}
              {data.leavePolicy.windowDays} days)
            </strong>
            <span className="note" style={{ margin: 0 }}>
              Manage exemptions in &ldquo;Leave &amp; Outstation&rdquo; or
              &ldquo;Devotees&rdquo;
            </span>
          </div>
          <div className="toolbar-group">
            {data.leavePolicy.flagged.map((f) => (
              <span key={f.devoteeId} className="badge badge-out">
                {f.name}: {f.outDays}d O ({f.outPercentage}%)
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid kpis">
        <div className="card kpi">
          <b>{fmt(data.summary.groupAvg)}</b>
          <span>Group average</span>
        </div>
        <div className="card kpi">
          <b>{data.summary.trackedDevotees}</b>
          <span>Devotees tracked (of {data.summary.totalDevotees})</span>
        </div>
        <div className="card kpi">
          <b>{data.summary.above90Count}</b>
          <span>At 90% or above</span>
        </div>
        <div className="card kpi">
          <b>{data.summary.below75Count}</b>
          <span>Below 75%</span>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="toolbar" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Individual performance</h2>
          <input
            type="text"
            placeholder="Search devotee name..."
            value={devSearch}
            onChange={(e) => setDevSearch(e.target.value)}
            aria-label="Search devotee name"
            style={{ minWidth: 210 }}
          />
        </div>
        <select
          className="full-width"
          value={curDev?.id ?? ''}
          onChange={(e) => setSelectedDevId(e.target.value)}
          aria-label="Choose devotee"
        >
          {filteredDevs.length === 0 ? (
            <option value="">
              No devotees match &ldquo;{devSearch}&rdquo;
            </option>
          ) : (
            filteredDevs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} (
                {d.overallAvg == null ? 'missing data' : fmt(d.overallAvg)})
              </option>
            ))
          )}
        </select>
        <div className="grid kpis" style={{ margin: '12px 0 0' }}>
          {individualKpis}
        </div>
        {curDev && (
          <div className="toolbar-group" style={{ marginTop: 10 }}>
            <span className="badge badge-good">P: {curDev.statusCounts.P}</span>
            <span className="badge badge-mid">L: {curDev.statusCounts.L}</span>
            <span className="badge badge-low">A: {curDev.statusCounts.A}</span>
            <span className="badge badge-out">
              O (Out): {curDev.statusCounts.O}
            </span>
            <span className="badge badge-sick">
              X (Sick): {curDev.statusCounts.X}
            </span>
          </div>
        )}
      </div>

      {curDev && curDev.overallAvg != null && data.weeks.length > 0 && (
        <>
          <div className="grid two" style={{ marginBottom: 12 }}>
            <div className="card">
              <h2>Weekly attendance vs group average</h2>
              <div className="cw">
                <ChartCanvas config={c1Config} themeKey={themeKey} />
              </div>
            </div>
            <div className="card">
              <h2>Monthly average by program</h2>
              <div className="cw">
                <ChartCanvas config={c2Config} themeKey={themeKey} />
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 12 }}>
            <h2>Program-wise monthly trend</h2>
            <div className="cw">
              <ChartCanvas config={c4Config} themeKey={themeKey} />
            </div>
            <p className="note">
              Scoring weightage: Present (P) = 100%, Out of Temple (O) = 100%,
              Sick (X) = 100%, Late (L) = 50%, Absent (A) = 0%. Unmarked
              days/programs are left out, not counted as zero.
            </p>
          </div>
        </>
      )}

      <div className="card">
        <h2>All devotees: overall average</h2>
        <div className="lg">
          <span>
            <i style={{ background: 'var(--good)' }} />
            90% and above
          </span>
          <span>
            <i style={{ background: 'var(--mid)' }} />
            75–89%
          </span>
          <span>
            <i style={{ background: 'var(--low)' }} />
            Below 75%
          </span>
        </div>
        <div className="lb">
          <div
            style={{
              position: 'relative',
              height: `${Math.max(180, allSorted.length * 24 + 30)}px`,
            }}
          >
            <ChartCanvas config={c3Config} themeKey={themeKey} />
          </div>
        </div>
        {missingList.length > 0 && (
          <p className="note">
            <b>Not charted, reason: missing data</b>:{' '}
            {missingList.map((d) => shortName(d.name)).join(', ')}.
          </p>
        )}
        <p className="note">
          Tap any bar to focus that devotee above. Daily attendance entries
          marked in the &ldquo;Mark Daily Attendance&rdquo; tab automatically
          aggregate into weekly and monthly averages here.
        </p>
      </div>
    </div>
  );
}
