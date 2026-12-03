import { ApiError, apiFetch } from "./api";

// Sama dengan ProfileData di backend (backend/app/api/profile.py).
export type WorkMode = "Office" | "Hybrid" | "Remote";
export const WORK_MODES: WorkMode[] = ["Office", "Hybrid", "Remote"];

export type Profile = {
  name: string;
  campus: string;
  major: string;
  semester: number;
  /** Ditampilkan sebagai "Posisi Pekerjaan yang Diinginkan". */
  career_interest: string;
  six_month_goal: string;
  phone: string;
  birth_date: string | null;
  location: string;
  job_type: string;
  industry: string;
  preferred_location: string;
  work_modes: WorkMode[];
};

export type ProfileSection = "personal" | "academic" | "career";

// Status "Lengkap/Belum Lengkap" per kartu di Profil Saya (Figma).
export function sectionComplete(
  profile: Profile | null,
  section: ProfileSection,
  email = "",
): boolean {
  if (!profile) return false;
  if (section === "personal")
    return Boolean(
      profile.name && email && profile.phone && profile.birth_date && profile.location,
    );
  if (section === "academic") return Boolean(profile.campus && profile.major && profile.semester);
  return Boolean(
    profile.career_interest &&
    profile.job_type &&
    profile.industry &&
    profile.preferred_location &&
    profile.work_modes.length,
  );
}

const SESSION_EXPIRED = "Sesi kamu sudah berakhir. Silakan masuk lagi.";

// Profil yang belum pernah diisi dibalas 404 oleh backend; di sini jadi null.
export async function fetchProfile(token: string): Promise<Profile | null> {
  try {
    return await apiFetch<Profile>(
      "/api/profile",
      { headers: { Authorization: `Bearer ${token}` } },
      { 401: SESSION_EXPIRED },
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function saveProfile(token: string, profile: Profile) {
  return apiFetch<Profile>(
    "/api/profile",
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profile),
    },
    {
      401: SESSION_EXPIRED,
      422: "Periksa isian: nama, kampus, jurusan, semester (0–20), nomor telepon, dan tanggal lahir.",
    },
  );
}

// Backend menyimpan minat karier sebagai satu teks; di UI dipisah per koma.
export function splitInterests(text: string): string[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
