import type { Metadata } from "next";
import LandingPage from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "PashuPramaan | Healthy livestock. Safer food.",
  description: "Connect livestock care, veterinary treatment, withdrawal monitoring and food safety verification with PashuPramaan.",
};

export default function Home() {
  return <LandingPage />;
}
