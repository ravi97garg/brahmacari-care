import { useCallback, useEffect, useState } from 'react';
import { api, setStoredToken } from './api';
import { BulkUploadView } from './components/BulkUploadView';
import { DailyAttendanceView } from './components/DailyAttendanceView';
import { DashboardView } from './components/DashboardView';
import { DevoteesView } from './components/DevoteesView';
import { HistoryView } from './components/HistoryView';
import { LeavesView } from './components/LeavesView';
import { LoginModal, SignInForm } from './components/LoginModal';
import { PersonMonthlyView } from './components/PersonMonthlyView';
import {
  AuthStatus,
  DashboardPayload,
  DashboardStatusFilter,
  Devotee,
} from './types';

type Tab =
  | 'dashboard'
  | 'mark'
  | 'person-month'
  | 'leaves'
  | 'upload'
  | 'history'
  | 'devotees';
type ThemeMode = 'system' | 'light' | 'dark';

export function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [theme, setTheme] = useState<ThemeMode>('system');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10),
  );

  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);
  const [fromMonth, setFromMonth] = useState('');
  const [toMonth, setToMonth] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<DashboardStatusFilter>('all');

  const [devotees, setDevotees] = useState<Devotee[]>([]);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    authRequired: false,
    authenticated: true,
  });
  const [showLogin, setShowLogin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);

  const loadAuth = useCallback(async () => {
    try {
      const st = await api.getAuthStatus();
      setAuthStatus(st);
    } catch {
      // ignore if backend not reachable yet
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    setDashLoading(true);
    setDashError(null);
    try {
      const data = await api.getDashboard({
        fromMonth: fromMonth.trim() || undefined,
        toMonth: toMonth.trim() || undefined,
        includeHistorical: false,
        statusFilter,
      });
      setDashboard(data);
    } catch (err: any) {
      setDashError(err.message || 'Could not fetch dashboard');
    } finally {
      setDashLoading(false);
    }
  }, [fromMonth, toMonth, statusFilter]);

  const loadDevotees = useCallback(async () => {
    try {
      const list = await api.getDevotees(false);
      setDevotees(list);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadAuth();
    loadDevotees();
  }, [loadAuth, loadDevotees]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = () => {
    setStoredToken(null);
    loadAuth();
    notify('Signed out');
  };

  const handleAuthSuccess = (username: string) => {
    setShowLogin(false);
    setAuthStatus({
      authRequired: true,
      authenticated: true,
      username,
    });
    loadDevotees();
    notify(`Signed in as ${username}`);
  };

  const needsSignIn = authStatus.authRequired && !authStatus.authenticated;
  const cycleTheme = () => {
    setTheme((prev) =>
      prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system',
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <h1>Brahmachari Morning Report</h1>
          <p>
            Hare Krishna · Dynamic Daily Attendance (P/O/X: 100%, L: 50%, A: 0%)
          </p>
        </div>

        <div className="topbar-actions">
          <button className="btn btn-sm" onClick={cycleTheme}>
            Theme: {theme}
          </button>
          {authStatus.authRequired && (
            authStatus.authenticated ? (
              <button className="btn btn-sm" onClick={handleLogout}>
                Sign out ({authStatus.username})
              </button>
            ) : (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setShowLogin(true)}
              >
                Admin Sign In
              </button>
            )
          )}
        </div>
      </header>

      <nav className="nav-tabs" aria-label="Main navigation">
        <button
          className={tab === 'dashboard' ? 'active' : ''}
          onClick={() => setTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={tab === 'mark' ? 'active' : ''}
          onClick={() => setTab('mark')}
        >
          Mark Daily Attendance
        </button>
        <button
          className={tab === 'person-month' ? 'active' : ''}
          onClick={() => setTab('person-month')}
        >
          Person-wise Monthly
        </button>
        <button
          className={tab === 'leaves' ? 'active' : ''}
          onClick={() => setTab('leaves')}
        >
          Leave &amp; Outstation
        </button>
        <button
          className={tab === 'upload' ? 'active' : ''}
          onClick={() => setTab('upload')}
        >
          Bulk Excel Upload
        </button>
        <button
          className={tab === 'history' ? 'active' : ''}
          onClick={() => setTab('history')}
        >
          Daily Log
        </button>
        <button
          className={tab === 'devotees' ? 'active' : ''}
          onClick={() => setTab('devotees')}
        >
          Devotees ({devotees.length})
        </button>
      </nav>

      {tab === 'dashboard' && (
        <DashboardView
          data={dashboard}
          loading={dashLoading}
          error={dashError}
          fromMonth={fromMonth}
          toMonth={toMonth}
          statusFilter={statusFilter}
          onChangeFromMonth={setFromMonth}
          onChangeToMonth={setToMonth}
          onChangeStatusFilter={setStatusFilter}
          onRefresh={loadDashboard}
          themeKey={theme}
        />
      )}

      {tab !== 'dashboard' && needsSignIn && (
        <div className="card" style={{ maxWidth: 440, margin: '24px auto' }}>
          <h2 style={{ marginTop: 0 }}>Admin Sign In Required</h2>
          <p className="note" style={{ marginTop: 0 }}>
            The Morning Report Dashboard is public, while marking daily
            attendance, viewing daily logs, and managing devotees require admin
            sign-in.
          </p>
          <SignInForm onSuccess={handleAuthSuccess} />
        </div>
      )}

      {tab === 'mark' && !needsSignIn && (
        <DailyAttendanceView
          selectedDate={selectedDate}
          onChangeDate={setSelectedDate}
          onSaved={loadDashboard}
          onRequireLogin={() => setShowLogin(true)}
          notify={notify}
        />
      )}

      {tab === 'person-month' && !needsSignIn && (
        <PersonMonthlyView
          devotees={devotees}
          onSaved={loadDashboard}
          onRequireLogin={() => setShowLogin(true)}
          notify={notify}
        />
      )}

      {tab === 'leaves' && !needsSignIn && (
        <LeavesView
          devotees={devotees}
          onSaved={() => {
            loadDashboard();
            loadDevotees();
          }}
          onRequireLogin={() => setShowLogin(true)}
          notify={notify}
        />
      )}

      {tab === 'upload' && !needsSignIn && (
        <BulkUploadView
          onImported={() => {
            loadDashboard();
            loadDevotees();
          }}
          onOpenDashboard={() => setTab('dashboard')}
          onRequireLogin={() => setShowLogin(true)}
          notify={notify}
        />
      )}

      {tab === 'history' && !needsSignIn && (
        <HistoryView
          devotees={devotees}
          onEditDate={(date) => {
            setSelectedDate(date);
            setTab('mark');
          }}
        />
      )}

      {tab === 'devotees' && !needsSignIn && (
        <DevoteesView
          devotees={devotees}
          onRefresh={() => {
            loadDevotees();
            loadDashboard();
          }}
          onRequireLogin={() => setShowLogin(true)}
          notify={notify}
        />
      )}

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default App;
