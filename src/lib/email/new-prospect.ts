import "server-only";
import { PLATFORM_SUPER_ADMIN_EMAIL } from "@/lib/auth/platform-admin";
import { CARD_LABELS, formatDh, orderAmount } from "@/lib/admin/request-status";
import { getAdminSettings } from "@/lib/admin/settings";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import { getCardCover } from "@/lib/cards/card-covers";
import { prospectEmailHtml, prospectEmailSubject, prospectEmailText } from "@/lib/email/prospect-email-template";
import { mailAdminClient, mailTransport, serviceKeyProblem, vercelMailConfigured } from "@/lib/email/password-reset";

const sent = new Map<string, number>();

/**
 * Adresse de l'administrateur pour les notifications. L'expéditeur Gmail étant souvent la même adresse,
 * on ajoute « +touchcard » : sinon Gmail range l'e-mail dans « Envoyés » et jamais dans la boîte de réception.
 */
export function adminNotifyAddress() {
  const custom = process.env.ADMIN_NOTIFY_EMAIL?.trim();
  if (custom) return custom;
  const [user, domain] = PLATFORM_SUPER_ADMIN_EMAIL.split("@");
  return `${user}+touchcard@${domain}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- ligne brute de prospect_requests
type ProspectRow = Record<string, any> & { id: string };

/**
 * Prévient l'administrateur TouchCard par e-mail qu'une demande « Devenir client » vient d'arriver.
 * On relit la demande réellement enregistrée (moins de 10 minutes), jamais un contenu fourni par le visiteur.
 * Silencieux si l'envoi Gmail n'est pas configuré dans Vercel. À appeler dans `after()`.
 */
export async function notifyAdminNewProspect(requestId: string, origin: string) {
  try {
    if (!vercelMailConfigured() || serviceKeyProblem()) return;
    const now = Date.now();
    for (const [k, t] of sent) if (now - t > 3_600_000) sent.delete(k);
    if (sent.has(requestId)) return;

    const admin = mailAdminClient();
    const { data: p } = await admin.from("prospect_requests").select("*").eq("id", requestId)
      .gte("created_at", new Date(now - 10 * 60_000).toISOString()).maybeSingle();
    if (!p) return;
    sent.set(requestId, now);
    await sendProspectEmail(p as ProspectRow, origin);
  } catch (error) {
    console.error("Notification e-mail nouvelle demande client", error instanceof Error ? error.message : error);
  }
}

/** Construit et envoie l'e-mail (aussi utilisé par le test de /api/admin/mail-check). */
export async function sendProspectEmail(p: ProspectRow, origin: string) {
    const card = CARD_LABELS[p.card_type] ?? String(p.card_type);
    const qty = Math.max(1, Number(p.quantity ?? 1) || 1);
    const needs = (p.project_needs ?? {}) as { selected?: string[]; design?: { mode?: string; cover_id?: string | null; files?: string[] } | null };
    const formula = needs.selected?.[0] ? getServiceChoice(needs.selected[0])?.label ?? needs.selected[0] : "";
    const cover = needs.design?.mode === "template" ? getCardCover(needs.design.cover_id) : null;
    const design = cover ? `Modèle « ${cover.name.fr} »` : needs.design?.mode === "upload" ? `Design fourni (${needs.design.files?.length ?? 0} fichier(s))` : "";
    const ref = `TC-${String(p.id).slice(0, 8).toUpperCase()}`;
    // Total d'après les tarifs réglés dans l'admin (prix de la carte + cartes supplémentaires).
    const settings = await getAdminSettings(mailAdminClient()).catch(() => null);
    const unit = settings?.prices?.[p.card_type];
    const total = unit ? formatDh(orderAmount(unit, qty, settings?.extraCardPrice)) : "À confirmer";
    const totalDetail = unit && qty > 1 ? `${formatDh(unit)} + ${qty - 1} × ${formatDh(settings?.extraCardPrice ?? 0)}` : "";
    const emailData = {
      ref, name: String(p.full_name ?? "Client"), card, quantity: qty,
      service: formula || (["contact", "google-review"].includes(p.card_type) ? "Non applicable" : "À définir"),
      design, brand: String(p.brand_name ?? ""), sector: String(p.activity_sector ?? ""), city: String(p.city ?? ""),
      phone: String(p.phone ?? ""), email: String(p.email ?? ""), address: String(p.business_address ?? ""),
      total, totalDetail,
      receivedAt: new Date(p.created_at ?? Date.now()).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }),
      link: `${origin}/dashboard/prospects?sel=${p.id}`, origin,
    };
    await mailTransport().sendMail({
      from: { name: process.env.SMTP_FROM_NAME || "TouchCard", address: process.env.SMTP_USER!.trim() },
      to: adminNotifyAddress(),
      subject: prospectEmailSubject(emailData.name),
      text: prospectEmailText(emailData),
      html: prospectEmailHtml(emailData),
    });
}
