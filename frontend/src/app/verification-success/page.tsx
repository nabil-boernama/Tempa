import Link from "next/link";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";

// Figma 7 "Verification Success".
export default function VerificationSuccessPage() {
  return (
    <AuthLayout>
      <AuthHeading
        title="Email Berhasil Diverifikasi!"
        description="Akun Tempa kamu sudah siap dipakai."
        icon={
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/auth/circle-check.svg" alt="" width={44} height={44} />
        }
      />

      <Link href="/login" className="auth-submit auth-spaced-action">
        Lanjut ke halaman Masuk
      </Link>
    </AuthLayout>
  );
}
