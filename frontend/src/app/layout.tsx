import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tempa | Platform Pengembangan Karir",
  description:
    "Tempa membantu mahasiswa siap memasuki dunia kerja lewat analisis keterampilan, rekomendasi lowongan sesuai profil, dan latihan wawancara berbasis AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}