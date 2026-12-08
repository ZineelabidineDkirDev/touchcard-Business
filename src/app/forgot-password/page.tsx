import { Suspense } from "react";
import { ForgotPasswordView } from "@/components/auth/auth-pages";

async function WithNotice({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return <ForgotPasswordView expired={expired === "1"} />;
}

export default function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  return <Suspense fallback={<ForgotPasswordView />}><WithNotice searchParams={searchParams} /></Suspense>;
}
