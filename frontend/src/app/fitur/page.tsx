import type { Metadata } from "next";
import FeaturesPage from "@/components/landing/FeaturesPage";

export const metadata: Metadata = {
  title: "Fitur | Tempa",
  description: "CV, lowongan, analisa kemampuan, dan simulasi wawancara berbasis AI di Tempa.",
};

export default function Fitur() {
  return <FeaturesPage />;
}
