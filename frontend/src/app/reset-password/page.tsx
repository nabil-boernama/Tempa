import { ResetPasswordForm } from "./reset-password-form";

// Token dibaca dari prop searchParams di Server Component, lalu diteruskan ke form (Client).
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : ""} />;
}
