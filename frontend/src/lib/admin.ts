import { ApiError, apiFetch } from "./api";
import type { Role } from "./auth";
import type { EmploymentType, JobWorkMode } from "./jobs";

// Sama dengan JobInput/AdminJob di backend (backend/app/api/admin_jobs.py).
export type JobInput = {
  title: string;
  organization: string;
  unit: string;
  location: string;
  description: string;
  skill_tags: string[];
  skill_basis: "curator" | "posting";
  application_opens: string;
  application_deadline: string;
  source_url: string;
  verified_on: string;
  employment_type: EmploymentType;
  work_mode: JobWorkMode | "";
  active: boolean;
};

export type AdminJob = JobInput & { id: string };

const MESSAGES = {
  401: "Sesi kamu sudah berakhir. Silakan masuk lagi.",
  400: "Kamu tidak bisa mengubah role akunmu sendiri.",
  403: "Akunmu tidak punya akses ke fitur ini.",
  404: "Lowongan tidak ditemukan. Muat ulang halaman.",
  422: "Periksa lagi isian: semua kolom wajib terisi, URL sumber valid, dan tenggat tidak sebelum tanggal dibuka.",
};

function send<T>(token: string, path: string, method = "GET", body?: unknown) {
  return apiFetch<T>(
    path,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    MESSAGES,
  );
}

export function listAdminJobs(token: string) {
  return send<AdminJob[]>(token, "/api/admin/jobs");
}

export function createJob(token: string, job: JobInput) {
  return send<AdminJob>(token, "/api/admin/jobs", "POST", job);
}

export function updateJob(token: string, id: string, job: JobInput) {
  return send<AdminJob>(token, `/api/admin/jobs/${encodeURIComponent(id)}`, "PUT", job);
}

export function setJobActive(token: string, id: string, active: boolean) {
  return send<AdminJob>(
    token,
    `/api/admin/jobs/${encodeURIComponent(id)}/status`,
    "PATCH",
    { active },
  );
}

export const ROLE_LABELS: Record<Role, string> = {
  user: "Pengguna",
  admin: "Admin",
  super_admin: "Super admin",
};

export function isAdmin(role: Role) {
  return role === "admin" || role === "super_admin";
}

// Sama dengan UserRow/AuditEntry di backend (backend/app/api/admin_users.py).
export type UserRow = { id: string; email: string; role: Role };

export type AuditEntry = {
  id: number;
  created_at: string;
  actor_email: string;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
};

export function listUsers(token: string, query: string, role: Role | "") {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (role) params.set("role", role);
  const suffix = params.size ? `?${params}` : "";
  return send<UserRow[]>(token, `/api/admin/users${suffix}`);
}

export function changeRole(token: string, id: string, role: Role) {
  return send<UserRow>(token, `/api/admin/users/${encodeURIComponent(id)}/role`, "PATCH", {
    role,
  });
}

export function listAuditLogs(
  token: string,
  category: "" | "job" | "user",
  limit: number,
  offset: number,
) {
  const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (category) params.set("category", category);
  return send<{ items: AuditEntry[]; total: number }>(token, `/api/admin/audit-logs?${params}`);
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.";
}
