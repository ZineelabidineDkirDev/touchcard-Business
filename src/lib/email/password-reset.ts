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
export const MAIL_ENV = ["SUPABASE_SERVICE_ROLE_KEY", "SMTP_USER", "SMTP_PASS"] as const;
export function missingMailEnv() {
  return MAIL_ENV.filter((name) => !process.env[name]?.trim());
}
/** Repère une clé publique collée à la place de la clé secrète (sans jamais afficher la clé). */
export function serviceKeyProblem(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  if (!key) return null;
  if (key.startsWith("sb_publishable_")) return "c'est la clé « publishable » (publique) : il faut la clé « secret » (sb_secret_…)";
  if (key.startsWith("eyJ")) {
    try {
      const role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
      if (role && role !== "service_role") return `c'est la clé « ${role} » (publique) : il faut la clé « service_role »`;
    } catch { return "la clé est incomplète (mal copiée)"; }
  }
  return null;
}
export function vercelMailConfigured() {
  return missingMailEnv().length === 0;
}
export function mailAdminClient() {
  return createSupabaseAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export function mailTransport() {
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER?.trim(), pass: String(process.env.SMTP_PASS).replace(/\s+/g, "") },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

// Anti-abus simple : une demande par adresse et par minute (par instance serveur).
const lastSent = new Map<string, number>();

export async function sendPasswordResetEmail(email: string, origin: string): Promise<"sent" | "throttled" | "no_account"> {
  const now = Date.now();
  if (now - (lastSent.get(email) ?? 0) < 60_000) return "throttled";
  lastSent.set(email, now);

  const keyProblem = serviceKeyProblem();
  if (keyProblem) { lastSent.delete(email); throw new Error(`Supabase : SUPABASE_SERVICE_ROLE_KEY incorrecte, ${keyProblem}`); }
  const admin = mailAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (error) {
    if (error.status === 404 || error.code === "user_not_found" || /not found/i.test(error.message)) { lastSent.delete(email); return "no_account"; }
    lastSent.delete(email);
    if (error.code === "not_admin" || error.status === 403 || error.status === 401) {
      throw new Error("Supabase : SUPABASE_SERVICE_ROLE_KEY refusée, ce n'est pas la clé secrète (sb_secret_… ou service_role)");
    }
    throw new Error(`Supabase ${error.status ?? ""} ${error.code ?? ""} ${error.message}`.replace(/\s+/g, " ").trim());
  }
  if (!data?.properties?.hashed_token) {
    lastSent.delete(email);
    throw new Error("Supabase n'a pas renvoyé de lien de réinitialisation");
  }

  const link = `${origin}/auth/confirm?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=recovery&next=/reset-password/update`;
  const transport = mailTransport();

  try {
    await transport.sendMail({
    from: { name: process.env.SMTP_FROM_NAME || "TouchCard", address: process.env.SMTP_USER!.trim() },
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
