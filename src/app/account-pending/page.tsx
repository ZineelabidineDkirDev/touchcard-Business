import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PendingView } from "@/components/auth/auth-pages";
import { PendingStatusRefresh } from "@/components/prospects/pending-status-refresh";

export default function AccountPendingPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-white" />}>
      <AccountPendingContent />
    </Suspense>
  );
}

async function AccountPendingContent() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: request } = await supabase
    .from("prospect_requests")
    .select("id, full_name, status, admin_notes, password_initialized, client_access_enabled, card_type")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!request) redirect("/dashboard");
  const accessBlocked = ["rejected", "cancelled"].includes(request.status);
  if (!accessBlocked && !request.password_initialized) redirect("/setup-password");
  if (!accessBlocked && request.client_access_enabled) redirect("/dashboard");

  const displayName = String(request.full_name || user.user_metadata.full_name || "cher client").trim();

  return (
    <>
      <PendingStatusRefresh />
      <PendingView data={{ name: displayName, requestId: String(request.id), status: String(request.status), adminNotes: request.admin_notes ?? null, cardType: request.card_type ?? null, blocked: accessBlocked }} />
    </>
  );
}
