import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ActivationView } from "@/components/auth/auth-pages";

export default function SetupPasswordPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-white" />}>
      <SetupPasswordContent />
    </Suspense>
  );
}

async function SetupPasswordContent() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: request } = await supabase
    .from("prospect_requests")
    .select("status, password_initialized, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (request && ["rejected", "cancelled"].includes(request.status)) redirect("/account-pending?blocked=1");
  if (!request) redirect("/dashboard");
  if (request.password_initialized) redirect("/account-pending");

  const firstName = String(request.full_name || user.user_metadata.full_name || "").trim().split(/\s+/)[0] || undefined;
  return <ActivationView email={user.email ?? undefined} firstName={firstName} />;
}
