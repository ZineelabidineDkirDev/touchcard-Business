import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { adminNotifyAddress, sendProspectEmail } from "@/lib/email/new-prospect";
import { currentSiteUrl } from "@/lib/site-url";
import { MAIL_ENV, mailAdminClient, mailTransport, missingMailEnv, serviceKeyProblem } from "@/lib/email/password-reset";

// Test de l'envoi « Mot de passe oublié », réservé au super-administrateur connecté.
// Ouvrir /api/admin/mail-check (facultatif : ?email=adresse pour vérifier qu'un compte existe).
// Ne révèle aucune valeur secrète : seulement présent / absent et le résultat des tests.
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isPlatformSuperAdmin(user.email)) {
    return NextResponse.json({ error: "Réservé à l'administrateur TouchCard connecté." }, { status: 403, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }

  const report: Record<string, unknown> = {
    variables: Object.fromEntries(MAIL_ENV.map((name) => [name, process.env[name]?.trim() ? "présente" : "MANQUANTE"])),
    expediteur: process.env.SMTP_USER?.trim() || null,
    type_de_cle: serviceKeyProblem() ?? "semble correcte",
  };
  const missing = missingMailEnv();

  if (!missing.includes("SUPABASE_SERVICE_ROLE_KEY")) {
    try {
      const admin = mailAdminClient();
      const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      report.cle_supabase = error ? `ERREUR : ${error.status ?? ""} ${error.message}` : "OK";
      const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
      if (email && !error) {
        const { data, error: linkError } = await admin.auth.admin.generateLink({ type: "recovery", email });
        report.compte = linkError ? `introuvable ou erreur : ${linkError.message}` : data?.user ? "existe" : "inconnu";
      }
    } catch (error) {
      report.cle_supabase = `ERREUR : ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  if (!missing.includes("SMTP_USER") && !missing.includes("SMTP_PASS")) {
    try {
      await mailTransport().verify();
      report.gmail = "OK (connexion et mot de passe acceptés)";
    } catch (error) {
      report.gmail = `ERREUR : ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  // ?test=demande : envoie un e-mail « nouvelle demande » d'exemple à l'administrateur.
  if (new URL(request.url).searchParams.get("test") === "demande" && !missing.length) {
    try {
      await sendProspectEmail({ id: "8f3a21c7-0000-4000-8000-000000000000", full_name: "Karim Tazi (exemple)", card_type: "service", quantity: 2, brand_name: "Riad Tazi", activity_sector: "Hébergement", city: "Marrakech", phone: "+212 6 12 34 56 78", email: "karim@riad-tazi.ma", business_address: "14 Derb Sidi Bouloukat, Médina, Marrakech", project_needs: { selected: ["accommodation"], design: { mode: "template", cover_id: "zellige-nuit" } } }, await currentSiteUrl());
      report.test_demande = `envoyé à ${adminNotifyAddress()}`;
    } catch (error) {
      report.test_demande = `ERREUR : ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  report.resultat = missing.length
    ? `Configuration incomplète : ${missing.join(", ")}`
    : report.cle_supabase === "OK" && String(report.gmail).startsWith("OK") ? "Tout est prêt : les liens peuvent partir." : "Un test a échoué (voir ci-dessus).";
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" } });
}
