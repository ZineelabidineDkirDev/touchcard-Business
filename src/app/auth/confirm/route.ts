import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Lien des e-mails Supabase (modèle « Reset password ») :
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password/update
// Contrairement au lien par défaut, il fonctionne même ouvert dans un autre navigateur
// (application Gmail ou Outlook sur iPhone) que celui où la demande a été faite.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const requestedNext = url.searchParams.get("next") ?? "/dashboard";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
  const failure = type === "recovery" ? "/forgot-password?expired=1" : "/login?error=invitation";

  if (!tokenHash || !type) return NextResponse.redirect(new URL(failure, url.origin));
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  return NextResponse.redirect(new URL(error ? failure : next, url.origin));
}
