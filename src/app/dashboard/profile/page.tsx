import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateClientProfile } from "@/app/actions/dashboard-settings";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";
import { PopupDialog } from "@/components/dashboard/popup-dialog";
import Link from "next/link";
import { WHATSAPP_NUMBER } from "@/lib/contact";
import { formatDh } from "@/lib/admin/request-status";
import { STATE_LABELS, formatDay, subscriptionState } from "@/lib/subscription";
import { getPublicPricing } from "@/lib/public-pricing";

const ROLE_LABELS: Record<string, string> = { organization_admin: "Administrateur", manager: "Gestionnaire", staff: "Collaborateur", super_admin: "Super admin" };
const panel = "rounded-3xl border border-slate-200 bg-white p-6 shadow-sm";
function Info({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-t border-[#ECEBE6] py-3 first:border-t-0"><dt className="text-sm text-slate-500">{label}</dt><dd className="min-w-0 break-words text-sm font-semibold text-slate-900">{value}</dd></div>;
}

export default async function ClientProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const query = await searchParams;
  const metadata = user.user_metadata ?? {};
  const { data: membership } = await supabase.from("organization_members").select("organization_id, role").eq("user_id", user.id).limit(1).maybeSingle();
  const organizationId = membership?.organization_id;
  const [{ data: organization }, { data: cards }, { data: subscription }, pricing] = await Promise.all([
    organizationId ? supabase.from("organizations").select("name").eq("id", organizationId).maybeSingle() : Promise.resolve({ data: null }),
    organizationId ? supabase.from("cards").select("id,slug,full_name,is_published").eq("organization_id", organizationId).order("created_at") : Promise.resolve({ data: [] }),
    organizationId ? supabase.from("subscriptions").select("current_period_end").eq("organization_id", organizationId).eq("plan_code", "espace").maybeSingle() : Promise.resolve({ data: null }),
    getPublicPricing(),
  ]);
  const sub = subscription?.current_period_end ? subscriptionState(subscription.current_period_end, null) : null;
  const memberSince = user.created_at ? new Date(user.created_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "Africa/Casablanca" }) : "—";
  const cardList = (cards ?? []) as { id: string; slug: string; full_name: string | null; is_published: boolean | null }[];

  return (
    <div className="max-w-4xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><h1 className="mt-2 text-3xl font-black text-slate-950">Mon profil</h1><p className="mt-2 text-sm text-slate-500">Gérez les informations personnelles associées à votre compte TouchCard.</p></div><PopupDialog title="Modifier mon profil" description="Mettez à jour vos informations et votre photo." triggerLabel="Modifier mon profil"><form action={updateClientProfile} className="space-y-5"><MediaImagePicker organizationId={organizationId || user.id} name="avatar_url" initialUrl={String(metadata.avatar_url || "")} label="Photo de profil"/><label className="block text-sm font-semibold text-slate-700">Nom complet<input required name="full_name" defaultValue={String(metadata.full_name || metadata.name || "")} className="field mt-2"/></label><label className="block text-sm font-semibold text-slate-700">Téléphone<input name="phone" type="tel" defaultValue={String(metadata.phone || "")} className="field mt-2"/></label><label className="block text-sm font-semibold text-slate-700">Fonction / activité<input name="job_title" defaultValue={String(metadata.job_title || "")} className="field mt-2"/></label><button type="submit" className="btn-primary">Enregistrer le profil</button></form></PopupDialog></div>
      {query.saved === "1" && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">Votre profil a été mis à jour.</p>}
      {query.error && <p role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{query.error === "name" ? "Le nom complet est obligatoire." : "Impossible d'enregistrer vos modifications. Réessayez."}</p>}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><div className="flex items-center gap-4"><div className="h-16 w-16 overflow-hidden rounded-2xl bg-indigo-100">{metadata.avatar_url ? <img src={String(metadata.avatar_url)} alt="Photo de profil" className="h-full w-full object-cover"/> : <div className="flex h-full w-full items-center justify-center text-2xl font-black text-indigo-700">{String(metadata.full_name || user.email || "C").slice(0,1).toUpperCase()}</div>}</div><div className="min-w-0"><h2 className="font-bold text-slate-900">{String(metadata.full_name || "Votre nom")}</h2><p className="truncate text-sm text-slate-500">{user.email}</p><p className="mt-1 text-xs text-slate-400">Compte client TouchCard</p></div></div></section>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className={panel}>
          <h2 className="text-lg font-black text-slate-950">Mon compte</h2>
          <dl className="mt-3">
            <Info label="E-mail de connexion" value={user.email ?? "—"} />
            <Info label="Entreprise" value={String(organization?.name ?? "—")} />
            <Info label="Rôle" value={ROLE_LABELS[String(membership?.role ?? "")] ?? "Client"} />
            <Info label="Client depuis" value={memberSince} />
          </dl>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-black text-slate-950">Mon abonnement</h2>
          {sub ? <dl className="mt-3">
            <Info label="Espace business" value={STATE_LABELS[sub.key]} />
            <Info label="Prochaine échéance" value={formatDay(sub.periodEnd)} />
            <Info label="Renouvellement" value={formatDh(pricing.renewalPrice) + " / an"} />
          </dl> : <p className="mt-3 text-sm leading-6 text-slate-500">Votre carte est payée une fois : le profil digital est inclus, sans abonnement à renouveler.</p>}
          {WHATSAPP_NUMBER && <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-semibold text-[#0135B4] hover:underline">Une question sur votre paiement ? Écrivez-nous sur WhatsApp</a>}
        </section>

        <section className={panel}>
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-black text-slate-950">Mes cartes</h2><Link href="/dashboard/cards" className="text-sm font-bold text-[#0135B4] hover:underline">Gérer</Link></div>
          <ul className="mt-3 grid gap-2">
            {cardList.map((card) => <li key={card.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F6F6F2] px-4 py-3">
              <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{card.full_name || card.slug}</span><span className="block text-xs text-slate-500">{card.is_published ? "En ligne" : "Non publiée"}</span></span>
              {card.is_published && <a href={"/p/" + card.slug} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#0A0703] px-3.5 py-2 text-xs font-bold text-[#D7FF08]">Voir ma carte ↗</a>}
            </li>)}
            {!cardList.length && <li className="rounded-2xl bg-[#F6F6F2] px-4 py-5 text-center text-sm text-slate-500">Aucune carte pour l’instant.</li>}
          </ul>
        </section>

        <section className={panel}>
          <h2 className="text-lg font-black text-slate-950">Sécurité</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Choisissez un mot de passe d’au moins 8 caractères, différent de vos autres comptes.</p>
          <Link href="/reset-password/update" className="mt-4 inline-flex h-11 items-center rounded-full border-[1.5px] border-[#0A0703] px-5 text-sm font-bold text-[#0A0703] hover:bg-[#F6F6F2]">Changer mon mot de passe</Link>
        </section>
      </div>
    </div>
  );
}
