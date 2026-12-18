const BASE = process.env.NEXT_PUBLIC_API_URL;
const SESSION_KEY = "leave-session";

export type Session = {
  token: string;
  employeeId: number;
  employeeCode: string;
  name: string;
  role: string;
  department: string;
};

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
}

export type Employee = {
  id: number;
  employeeCode: string;
  name: string;
  email: string;
  role: string;
  department: string;
  manager: string | null;
  employeeType: string;
  joiningDate: string;
  lastWorkingDate: string | null;
  active: boolean;
  remarks: { id: number; label: string }[];
  offboardReason: string | null;
  remarksSubmitted: boolean;
};

export type LeaveType = {
  id: number;
  name: string;
  yearlyQuota: number | null;
};

export type Balance = {
  leaveType: string;
  quota: number | null;
  used: number;
  remaining: number | null;
};

export type ReasonItem = {
  id: number;
  kind: string;
  category: string | null;
  label: string;
  archived: boolean;
};

export type Leave = {
  id: number;
  employeeCode: string;
  employeeName: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: string;
  decisionReason: string | null;
  managerReason: string | null;
  stage: "WAITING_MANAGER" | "WAITING_HR" | null;
};

export type ApplyLeave = {
  employeeId: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  reason: string;
};

export type HolidayItem = {
  id: number;
  name: string;
  date: string;
  choice: "AVAIL" | "NOT_AVAIL" | null;
  submitted: boolean;
};

export type ImportResult = {
  imported: number;
  errors: { row: number; message: string }[];
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const session = getSession();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (session) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const res = await fetch(BASE + path, { ...options, headers });
  const body = await res.json().catch(() => null);

  if (res.status === 401 && path !== "/api/auth/login") {
    clearSession();
    window.location.href = "/login";
    throw new Error("Your session has expired. Please sign in again.");
  }
  if (res.status === 403) {
    throw new Error(body?.message || "You are not allowed to do this.");
  }
  if (!res.ok) {
    throw new Error(body?.message || "Request failed");
  }
  return body as T;
}

export const api = {
    resetPassword: (data: {
    employeeCode: string;
    email: string;
    
    newPassword: string;
  }) =>
    request<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  login: (employeeCode: string, password: string) =>
    request<Session>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ employeeCode, password }),
    }),
  employees: (status: "active" | "offboarded" | "all" = "active") =>
    request<Employee[]>(`/api/employees?status=${status}`),
  setRemarks: (id: number, optionIds: number[]) =>
    request<Employee>(`/api/employees/${id}/remarks`, {
      method: "PUT",
      body: JSON.stringify({ optionIds }),
    }),

    reasons: () => request<ReasonItem[]>("/api/reasons"),
      offboard: (id: number, lastWorkingDate: string, reason: string) =>
    request<Employee>(`/api/employees/${id}/offboard`, {
      method: "POST",
      body: JSON.stringify({ lastWorkingDate, reason }),
    }),
  allReasons: () => request<ReasonItem[]>("/api/reasons/all"),
  addReason: (kind: string, label: string, category?: string) =>
    request<ReasonItem>("/api/reasons", {
      method: "POST",
      body: JSON.stringify({ kind, label, category: category ?? null }),
    }),
  archiveReason: (id: number) =>
    request<ReasonItem>(`/api/reasons/${id}/archive`, { method: "PUT" }),
  restoreReason: (id: number) =>
    request<ReasonItem>(`/api/reasons/${id}/restore`, { method: "PUT" }),
  leaveTypes: () => request<LeaveType[]>("/api/leave-types"),
  balance: (employeeId: number | string) =>
    request<Balance[]>(`/api/leaves/balance/${employeeId}`),
  myLeaves: (employeeId: number | string, year?: number) =>
    request<Leave[]>(
      `/api/leaves/employee/${employeeId}${year ? `?year=${year}` : ""}`
    ),
  allLeaves: (year: number, q: string) =>
    request<Leave[]>(`/api/leaves/all?year=${year}&q=${encodeURIComponent(q)}`),
  pendingHr: () => request<Leave[]>("/api/leaves/pending/hr"),
    pendingAdmin: () => request<Leave[]>("/api/leaves/pending/admin"),
  hrUsers: () => request<Employee[]>("/api/admin/hr-users"),
  createHr: (data: { name: string; email: string; department: string; password: string }) =>
    request<Employee>("/api/admin/hr-users", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  pending: (managerId: number | string) =>
    request<Leave[]>(`/api/leaves/pending?managerId=${managerId}`),
  apply: (data: ApplyLeave) =>
    request<Leave>("/api/leaves", { method: "POST", body: JSON.stringify(data) }),
  approve: (id: number, reason: string) =>
    request<Leave>(`/api/leaves/${id}/approve`, {
      method: "PUT",
      body: JSON.stringify({ reason }),
    }),
  reject: (id: number, reason: string) =>
    request<Leave>(`/api/leaves/${id}/reject`, {
      method: "PUT",
      body: JSON.stringify({ reason }),
    }),
  holidays: (year: number) => request<HolidayItem[]>(`/api/holidays?year=${year}`),
  submitHoliday: (id: number) =>
    request<HolidayItem>(`/api/holidays/${id}/submit`, { method: "PUT" }),
  availHoliday: (id: number) =>
    request<HolidayItem>(`/api/holidays/${id}/avail`, { method: "PUT" }),
  notAvailHoliday: (id: number) =>
    request<HolidayItem>(`/api/holidays/${id}/not-avail`, { method: "PUT" }),
};

export async function importLeaves(file: File): Promise<ImportResult> {
  const session = getSession();
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(BASE + "/api/leaves/import", {
    method: "POST",
    headers: session ? { Authorization: `Bearer ${session.token}` } : {},
    body: form,
  });
  const body = await res.json().catch(() => null);

  if (res.status === 401) {
    clearSession();
    window.location.href = "/login";
    throw new Error("Your session has expired. Please sign in again.");
  }
  if (res.status === 403) {
    throw new Error("Only HR can import leave records.");
  }
  if (!res.ok) {
    throw new Error(body?.message || "Upload failed");
  }
  return body as ImportResult;
}


export type EmployeeImportResult = {
  imported: number;
  created: { employeeCode: string; name: string }[];
  errors: { row: number; message: string }[];
};

async function upload<T>(path: string, file: File): Promise<T> {
  const session = getSession();
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(BASE + path, {
    method: "POST",
    headers: session ? { Authorization: `Bearer ${session.token}` } : {},
    body: form,
  });
  const body = await res.json().catch(() => null);

  if (res.status === 401) {
    clearSession();
    window.location.href = "/login";
    throw new Error("Your session has expired. Please sign in again.");
  }
  if (res.status === 403) {
    throw new Error("Only HR can use the import.");
  }
  if (!res.ok) {
    throw new Error(body?.message || "Upload failed");
  }
  return body as T;
}

export const importOnboard = (file: File) =>
  upload<EmployeeImportResult>("/api/employees/import/onboard", file);

export const importOffboard = (file: File) =>
  upload<EmployeeImportResult>("/api/employees/import/offboard", file);

export const importHolidays = (file: File) =>
  upload<ImportResult>("/api/holidays/import", file);