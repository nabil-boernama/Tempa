"use client";

import { useHashToken } from "@/components/auth-email/use-hash-token";
import { ResetPasswordForm } from "./reset-password-form";

// Tautan di email berbentuk /reset-password#token=...; fragment hanya terbaca di browser.
export default function ResetPasswordPage() {
  return <ResetPasswordForm token={useHashToken()} />;
}
