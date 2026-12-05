import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { LoginView } from "@/components/auth/auth-pages";
import { createClient } from "@/lib/supabase/server";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; password_updated?: string }>;
}) {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; password_updated?: string }>;
}) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const notice = params.registered === "1" ? "registered" : params.password_updated === "1" ? "password_updated" : undefined;
  return <LoginView notice={notice} />;
}

function LoginLoading() {
  return <main className="min-h-screen bg-white" aria-label="Chargement de la connexion" />;
}
