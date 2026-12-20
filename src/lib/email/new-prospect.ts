import "server-only";
import { PLATFORM_SUPER_ADMIN_EMAIL } from "@/lib/auth/platform-admin";
import { CARD_LABELS } from "@/lib/admin/request-status";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import { getCardCover } from "@/lib/cards/card-covers";
import { mailAdminClient, mailTransport, serviceKeyProblem, vercelMailConfigured } from "@/lib/email/password-reset";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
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
    const rows: [string, string][] = ([
      ["Carte", qty > 1 ? `${card} × ${qty}` : card],
      ["Activité", [p.brand_name, p.activity_sector].filter(Boolean).join(" · ")],
      ["Ville", p.city ?? ""],
      ["Téléphone", p.phone ?? ""],
      ["E-mail", p.email ?? ""],
      ["Formule", formula],
      ["Design", design],
      ["Adresse", p.business_address ?? ""],
    ] as [string, string][]).filter(([, v]) => v);
    const link = `${origin}/dashboard/prospects?sel=${p.id}`;
    const name = String(p.full_name ?? "Client");

    await mailTransport().sendMail({
      from: { name: process.env.SMTP_FROM_NAME || "TouchCard", address: process.env.SMTP_USER!.trim() },
      to: adminNotifyAddress(),
      subject: `Nouvelle demande ${card} : ${name} (${ref})`,
      text: `Nouvelle demande client ${ref}\n\nClient : ${name}\n${rows.map(([k, v]) => `${k} : ${v}`).join("\n")}\n\nOuvrir dans l'espace admin :\n${link}`,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0A0703">
  <p style="display:inline-block;background:#D7FF08;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;margin:0 0 14px">${esc(ref)}</p>
  <p style="font-size:22px;font-weight:700;margin:0 0 6px">Nouvelle demande ${esc(card)}</p>
  <p style="font-size:16px;margin:0 0 16px">de <strong>${esc(name)}</strong></p>
  <table style="width:100%;background:#F4F3EE;border-radius:16px;padding:10px 14px;margin:0 0 22px;font-size:14px;line-height:1.6;border-collapse:separate">
    ${rows.map(([k, v]) => `<tr><td style="color:#6F6B63;padding:3px 10px 3px 0;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="font-weight:600">${esc(v)}</td></tr>`).join("")}
  </table>
  <p style="margin:0 0 22px"><a href="${link}" style="display:inline-block;background:#0A0703;color:#D7FF08;text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px;border-radius:999px">Ouvrir la demande</a></p>
  <p style="font-size:13px;color:#6F6B63;margin:0">TouchCard · espace admin</p>
</div>`,
    });
}
