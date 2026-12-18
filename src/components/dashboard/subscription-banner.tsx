import { WHATSAPP_NUMBER } from "@/lib/contact";
import { formatDay, type SubscriptionState } from "@/lib/subscription";

/** Bandeau d'échéance de l'abonnement annuel, affiché dans l'espace client à partir de J-30. */
export function SubscriptionBanner({ state, price, name }: { state: SubscriptionState; price: string; name: string }) {
  if (state.key === "ok") return null;
  const end = formatDay(state.periodEnd);
  const text = state.key === "expired"
    ? { title: "Abonnement expiré : commandes et réservations en ligne suspendues", body: `Votre carte de contact reste visible. Renouvelez (${price} / an) pour réactiver les commandes, réservations et devis.` }
    : state.key === "grace"
    ? { title: `Abonnement expiré le ${end}`, body: `Vous avez jusqu’au ${formatDay(state.graceEnd)} pour le renouveler (${price} / an). Ensuite, commandes et réservations en ligne seront suspendues.` }
    : { title: `Votre abonnement arrive à échéance le ${end}`, body: `Renouvellement : ${price} pour un an. Il reste ${state.daysLeft} jour${state.daysLeft > 1 ? "s" : ""}.` };
  const dark = state.key === "grace" || state.key === "expired";
  const message = `Bonjour, je souhaite renouveler l’abonnement de mon espace TouchCard « ${name} ».`;
  return (
    <div role="status" className={`mb-4 flex flex-wrap items-center gap-3 rounded-[24px] p-4 sm:p-5 ${dark ? "bg-[#0A0703] text-white" : "bg-[#D7FF08] text-[#0A0703]"}`}>
      <div className="min-w-0 flex-[1_1_260px]">
        <div className="text-[15px] font-semibold">{text.title}</div>
        <p className={`mt-0.5 text-sm ${dark ? "text-white/75" : "text-[#0A0703]/75"}`}>{text.body}</p>
      </div>
      <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
        className={`inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold ${dark ? "bg-[#D7FF08] text-[#0A0703]" : "bg-[#0A0703] text-white"}`}>Renouveler sur WhatsApp</a>
    </div>
  );
}
