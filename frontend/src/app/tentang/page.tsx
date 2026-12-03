import type { Metadata } from "next";
import AboutPage from "@/components/landing/AboutPage";

export const metadata: Metadata = {
  title: "Tentang | Tempa",
  description: "Tentang Tempa, platform persiapan karier dari Kelompok 16 Senior Project TI UGM.",
};

export default function Tentang() {
  return <AboutPage />;
}
