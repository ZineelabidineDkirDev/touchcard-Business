import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { clientDestination } from "@/lib/auth/client-flow";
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
    .select("status, password_initialized, client_access_enabled, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!request) redirect("/dashboard");
  // Le mot de passe personnel est demandé dès la première connexion (sauf demande refusée).
  const destination = clientDestination(request);
  if (destination !== "/setup-password") redirect(destination);

  const firstName = String(request.full_name || user.user_metadata.full_name || "").trim().split(/\s+/)[0] || undefined;
  return <ActivationView email={user.email ?? undefined} firstName={firstName} />;
}
