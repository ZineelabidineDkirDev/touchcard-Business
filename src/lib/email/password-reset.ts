import "server-only";
import nodemailer from "nodemailer";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";

/**
 * Envoi du lien « Mot de passe oublié » depuis le site (Vercel) par Gmail, sans le SMTP de Supabase.
 * Variables à saisir dans Vercel (Settings → Environment Variables) :
 *   SUPABASE_SERVICE_ROLE_KEY  clé « service_role » (Supabase → Project Settings → API Keys) — secrète
 *   SMTP_USER                  adresse Gmail d'envoi
 *   SMTP_PASS                  mot de passe d'application Gmail (16 lettres) — secret
 * Facultatif : SMTP_HOST (smtp.gmail.com), SMTP_PORT (465), SMTP_FROM_NAME (TouchCard).
 */
export function vercelMailConfigured() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SMTP_USER && process.env.SMTP_PASS);
}

// Anti-abus simple : une demande par adresse et par minute (par instance serveur).
const lastSent = new Map<string, number>();

export async function sendPasswordResetEmail(email: string, origin: string): Promise<"sent" | "throttled"> {
  const now = Date.now();
  if (now - (lastSent.get(email) ?? 0) < 60_000) return "throttled";
  lastSent.set(email, now);

  const admin = createSupabaseAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) {
    // Adresse inconnue : on ne dit rien (même réponse que si l'e-mail était parti).
    if (error.status === 404 || error.code === "user_not_found" || /not found/i.test(error.message)) return "sent";
    lastSent.delete(email);
    throw new Error(`Supabase ${error.status ?? ""} ${error.code ?? ""} ${error.message}`.replace(/\s+/g, " ").trim());
  }
  if (!data?.properties?.hashed_token) {
    lastSent.delete(email);
    throw new Error("Supabase n'a pas renvoyé de lien de réinitialisation");
  }

  const link = `${origin}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=/reset-password/update`;
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: String(process.env.SMTP_PASS).replace(/\s+/g, "") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    await transport.sendMail({
    from: { name: process.env.SMTP_FROM_NAME || "TouchCard", address: process.env.SMTP_USER! },
    to: email,
    subject: "Réinitialiser votre mot de passe TouchCard",
    text: `Bonjour,\n\nVous avez demandé à changer le mot de passe de votre espace TouchCard Business.\n\nChoisissez un nouveau mot de passe ici (lien valable 1 heure) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.\n\nL'équipe TouchCard`,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0A0703">
  <p style="font-size:22px;font-weight:700;margin:0 0 16px">Réinitialiser votre mot de passe</p>
  <p style="font-size:15px;line-height:1.6;margin:0 0 12px">Bonjour,</p>
  <p style="font-size:15px;line-height:1.6;margin:0 0 24px">Vous avez demandé à changer le mot de passe de votre espace TouchCard Business.</p>
  <p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#0A0703;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px;border-radius:999px">Choisir un nouveau mot de passe</a></p>
  <p style="font-size:13px;line-height:1.6;color:#6F6B63;margin:0 0 8px">Ce lien est valable 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p>
  <p style="font-size:13px;color:#6F6B63;margin:0">L'équipe TouchCard</p>
</div>`,
    });
  } catch (error) {
    lastSent.delete(email);
    throw new Error(`Gmail : ${error instanceof Error ? error.message : String(error)}`);
  }
  return "sent";
}
