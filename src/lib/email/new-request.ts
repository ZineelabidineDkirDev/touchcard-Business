import "server-only";
import { mailAdminClient, mailTransport, serviceKeyProblem, vercelMailConfigured } from "@/lib/email/password-reset";

/**
 * Prévient par e-mail le client TouchCard (administrateurs de l'espace) qu'une demande vient d'arriver
 * depuis sa carte publique. Silencieux si l'envoi Gmail n'est pas configuré dans Vercel.
 * Ne bloque jamais l'envoi du formulaire du visiteur : à appeler dans `after()`.
 */
export type NewRequestNotice = {
  organizationId: string;
  kind: string;          // « Nouvelle commande », « Nouveau rendez-vous »…
  customerName: string;
  details?: string[];    // lignes courtes : date, véhicule, montant…
  path?: string;         // page de l'espace où traiter la demande
  origin: string;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Anti-doublon par instance serveur (une même demande ne déclenche qu'un e-mail).
const sentKeys = new Map<string, number>();

export async function notifyNewRequest(notice: NewRequestNotice, dedupeKey?: string) {
  try {
    if (!vercelMailConfigured() || serviceKeyProblem()) return;
    const now = Date.now();
    for (const [k, t] of sentKeys) if (now - t > 3_600_000) sentKeys.delete(k);
    if (dedupeKey) { if (sentKeys.has(dedupeKey)) return; sentKeys.set(dedupeKey, now); }

    const admin = mailAdminClient();
    const [{ data: members }, { data: org }] = await Promise.all([
      admin.from("organization_members").select("user_id,role").eq("organization_id", notice.organizationId),
      admin.from("organizations").select("name").eq("id", notice.organizationId).maybeSingle(),
    ]);
    const owners = (members ?? []).filter((m) => ["organization_admin", "manager"].includes(String(m.role)));
    const ids = (owners.length ? owners : members ?? []).slice(0, 3).map((m) => m.user_id as string);
    const emails = (await Promise.all(ids.map(async (id) => (await admin.auth.admin.getUserById(id)).data.user?.email)))
      .filter((e): e is string => Boolean(e));
    if (!emails.length) return;

    const link = `${notice.origin}${notice.path ?? "/dashboard/requests"}`;
    const orgName = String(org?.name ?? "votre espace");
    const details = (notice.details ?? []).filter(Boolean).slice(0, 5);
    const subject = `${notice.kind} de ${notice.customerName}`;
    await mailTransport().sendMail({
      from: { name: process.env.SMTP_FROM_NAME || "TouchCard", address: process.env.SMTP_USER!.trim() },
      to: emails,
      subject,
      text: `${notice.kind} sur la carte ${orgName}.\n\nClient : ${notice.customerName}\n${details.join("\n")}\n\nRépondez vite depuis votre espace :\n${link}\n\nL'équipe TouchCard`,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0A0703">
  <p style="display:inline-block;background:#D7FF08;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;margin:0 0 14px">${esc(orgName)}</p>
  <p style="font-size:22px;font-weight:700;margin:0 0 6px">${esc(notice.kind)}</p>
  <p style="font-size:16px;margin:0 0 16px">de <strong>${esc(notice.customerName)}</strong></p>
  ${details.length ? `<div style="background:#F4F3EE;border-radius:16px;padding:14px 16px;margin:0 0 22px;font-size:14px;line-height:1.7">${details.map(esc).join("<br>")}</div>` : ""}
  <p style="margin:0 0 22px"><a href="${link}" style="display:inline-block;background:#0A0703;color:#D7FF08;text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px;border-radius:999px">Voir la demande</a></p>
  <p style="font-size:13px;line-height:1.6;color:#6F6B63;margin:0">Un client qui reçoit une réponse rapide commande plus souvent. L'équipe TouchCard</p>
</div>`,
    });
  } catch (error) {
    console.error("Notification e-mail nouvelle demande", error instanceof Error ? error.message : error);
  }
}

const TYPE_LABEL: Record<string, string> = { order: "Nouvelle commande", booking: "Nouvelle réservation", quote: "Nouvelle demande de devis" };

/**
 * Commandes, réservations et devis sont créés par la fonction Supabase « create-public-workspace-request ».
 * Le formulaire appelle ensuite cette notification : on retrouve la demande réellement enregistrée
 * (créée il y a moins de 2 minutes sur cette carte), jamais un contenu fourni par le visiteur.
 */
export async function notifyLatestWorkspaceRequest(slug: string, origin: string) {
  try {
    if (!vercelMailConfigured() || serviceKeyProblem() || !/^[a-z0-9-]{2,100}$/i.test(slug)) return;
    const admin = mailAdminClient();
    const { data: card } = await admin.from("cards").select("id,organization_id").eq("slug", slug).eq("is_published", true).maybeSingle();
    if (!card) return;
    const { data: req } = await admin.from("workspace_requests")
      .select("id,request_type,customer_name,customer_phone,requested_at,total,currency,items,created_at")
      .eq("card_id", card.id).eq("source", "public_card").gte("created_at", new Date(Date.now() - 120_000).toISOString())
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!req) return;
    const items = Array.isArray(req.items) ? (req.items as { name?: string; quantity?: number }[]) : [];
    const total = Number(req.total) || 0;
    const details = [
      items.length ? items.slice(0, 4).map((i) => `${i.quantity ?? 1} × ${i.name ?? "article"}`).join(", ") : "",
      total ? `Total : ${new Intl.NumberFormat("fr-FR").format(total).replace(/ | /g, " ")} DH` : "",
      req.requested_at ? `Pour le ${new Date(req.requested_at).toLocaleString("fr-FR", { timeZone: "Africa/Casablanca", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : "",
      `Tél. ${req.customer_phone}`,
    ];
    await notifyNewRequest({
      organizationId: card.organization_id, kind: TYPE_LABEL[req.request_type] ?? "Nouvelle demande",
      customerName: req.customer_name, details, path: "/dashboard/requests", origin,
    }, `wr:${req.id}`);
  } catch (error) {
    console.error("Notification e-mail demande carte", error instanceof Error ? error.message : error);
  }
}
