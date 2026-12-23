import type { Metadata } from "next";
import LegalPage, { legalMetadata } from "@/components/site/LegalPage";

export async function generateMetadata(): Promise<Metadata> {
  return legalMetadata("privacy");
}

export default function PrivacyPolicyPage() {
  return <LegalPage kind="privacy" />;
}
