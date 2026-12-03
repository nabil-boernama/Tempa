import { ApiError, apiFetch } from "./api";

// Sama dengan ProfileData di backend (backend/app/api/profile.py).
export type Profile = {
  name: string;
  campus: string;
  major: string;
  semester: number;
  career_interest: string;
  six_month_goal: string;
};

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
      422: "Lengkapi nama, kampus, jurusan, dan semester (0–20).",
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
