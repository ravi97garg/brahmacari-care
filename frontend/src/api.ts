import {
  AuthStatus,
  DailyRangeRecord,
  DailySheetResponse,
  DashboardPayload,
  Devotee,
  ExcelImportResult,
  MonthlyDevoteeSheetResponse,
  ProgramStatuses,
} from './types';

const TOKEN_KEY = 'brahmachari_att_token';
const API_BASE = (import.meta.env.VITE_API_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.message) {
        message = Array.isArray(data.message)
          ? data.message.join(', ')
          : data.message;
      }
    } catch {
      // ignore parse error
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export const api = {
  getAuthStatus: () => request<AuthStatus>('/auth/status'),
  login: (username: string, password: string) =>
    request<{ accessToken: string; username: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getDashboard: (params?: {
    fromMonth?: string;
    toMonth?: string;
    includeHistorical?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.fromMonth) qs.set('fromMonth', params.fromMonth);
    if (params?.toMonth) qs.set('toMonth', params.toMonth);
    if (params?.includeHistorical === false) {
      qs.set('includeHistorical', 'false');
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<DashboardPayload>(`/attendance/dashboard${suffix}`);
  },

  getDailySheet: (date: string, includeInactive = false) =>
    request<DailySheetResponse>(
      `/attendance/daily?date=${encodeURIComponent(date)}&includeInactive=${includeInactive}`,
    ),

  saveDailyAttendance: (
    date: string,
    entries: {
      devoteeId: string;
      programs: ProgramStatuses;
      remarks?: string;
    }[],
  ) =>
    request<DailySheetResponse>('/attendance/daily', {
      method: 'PUT',
      body: JSON.stringify({ date, entries }),
    }),

  getMarkedDates: (month?: string) =>
    request<string[]>(
      `/attendance/daily/dates${month ? `?month=${encodeURIComponent(month)}` : ''}`,
    ),

  getDailyRange: (params?: {
    from?: string;
    to?: string;
    devoteeId?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.from) qs.set('from', params.from);
    if (params?.to) qs.set('to', params.to);
    if (params?.devoteeId) qs.set('devoteeId', params.devoteeId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<DailyRangeRecord[]>(`/attendance/daily/range${suffix}`);
  },

  getDevotees: (activeOnly = false) =>
    request<Devotee[]>(`/devotees?activeOnly=${activeOnly}`),

  createDevotee: (data: {
    name: string;
    serialNumber?: number;
    isActive?: boolean;
    notes?: string;
  }) =>
    request<Devotee>('/devotees', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateDevotee: (
    id: string,
    data: Partial<Pick<Devotee, 'name' | 'serialNumber' | 'isActive' | 'notes'>>,
  ) =>
    request<Devotee>(`/devotees/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteDevotee: (id: string) =>
    request<{ deleted: boolean }>(`/devotees/${id}`, {
      method: 'DELETE',
    }),

  importExcel: (
    file: File,
    options?: {
      month?: string;
      sheetName?: string;
      dryRun?: boolean;
      createMissingDevotees?: boolean;
      replaceMonth?: boolean;
    },
  ) => {
    const form = new FormData();
    form.append('file', file);
    if (options?.month) form.append('month', options.month);
    if (options?.sheetName) form.append('sheetName', options.sheetName);
    if (options?.dryRun !== undefined) {
      form.append('dryRun', String(options.dryRun));
    }
    if (options?.createMissingDevotees !== undefined) {
      form.append('createMissingDevotees', String(options.createMissingDevotees));
    }
    if (options?.replaceMonth !== undefined) {
      form.append('replaceMonth', String(options.replaceMonth));
    }
    return request<ExcelImportResult>('/attendance/import-excel', {
      method: 'POST',
      body: form,
    });
  },

  getMonthlyDevoteeSheet: (devoteeId: string, month: string) =>
    request<MonthlyDevoteeSheetResponse>(
      `/attendance/monthly-devotee?devoteeId=${encodeURIComponent(devoteeId)}&month=${encodeURIComponent(month)}`,
    ),

  saveMonthlyDevoteeAttendance: (
    devoteeId: string,
    month: string,
    entries: {
      date: string;
      programs: ProgramStatuses;
      remarks?: string;
    }[],
  ) =>
    request<MonthlyDevoteeSheetResponse>('/attendance/monthly-devotee', {
      method: 'PUT',
      body: JSON.stringify({ devoteeId, month, entries }),
    }),
};
