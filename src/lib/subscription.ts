/** Abonnement annuel de l'espace business (cartes E-Business et Personnalisée). */
export const GRACE_DAYS = 15;
export const DEFAULT_RENEWAL_PRICE = 299;
const DAY = 86_400_000;

export type SubscriptionRow = { organization_id: string; current_period_end: string | null; reminders?: Record<string, string> | null };
export type SubscriptionStateKey = "ok" | "soon" | "due" | "grace" | "expired";
export type ReminderStep = "j30" | "j7" | "j0" | "grace";

export type SubscriptionState = {
  key: SubscriptionStateKey;
  /** Jours avant l'échéance (négatif une fois passée). */
  daysLeft: number;
  periodEnd: Date;
  graceEnd: Date;
  /** Rappel à envoyer maintenant (null si rien à faire ou déjà envoyé). */
  reminder: ReminderStep | null;
};

export function subscriptionState(periodEnd: string | Date, reminders: Record<string, string> | null | undefined, now = new Date()): SubscriptionState {
  const end = new Date(periodEnd);
  const graceEnd = new Date(end.getTime() + GRACE_DAYS * DAY);
  const daysLeft = Math.ceil((end.getTime() - now.getTime()) / DAY);
  const key: SubscriptionStateKey = now > graceEnd ? "expired" : now >= end ? "grace" : daysLeft <= 7 ? "due" : daysLeft <= 30 ? "soon" : "ok";
  const step: ReminderStep | null = key === "grace" || key === "expired" ? "grace" : daysLeft <= 1 ? "j0" : daysLeft <= 7 ? "j7" : daysLeft <= 30 ? "j30" : null;
  const sent = reminders ?? {};
  // Un rappel plus tardif déjà envoyé couvre les précédents.
  const order: ReminderStep[] = ["j30", "j7", "j0", "grace"];
  const done = step ? order.slice(order.indexOf(step)).some((s) => sent[s]) : true;
  return { key, daysLeft, periodEnd: end, graceEnd, reminder: step && !done ? step : null };
}

export const STATE_LABELS: Record<SubscriptionStateKey, string> = {
  ok: "À jour", soon: "Échéance < 30 j", due: "Échéance < 7 j", grace: "En grâce", expired: "Suspendu",
};

export const REMINDER_LABELS: Record<ReminderStep, string> = { j30: "Rappel J-30", j7: "Rappel J-7", j0: "Rappel échéance", grace: "Relance (grâce)" };

export function formatDay(date: Date) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
}

/** Message WhatsApp envoyé au client pour chaque étape. */
export function reminderMessage(step: ReminderStep, vars: { first: string; name: string; price: string; end: Date; graceEnd: Date }) {
  const end = formatDay(vars.end);
  switch (step) {
    case "j30": return `Bonjour ${vars.first}, votre espace TouchCard Business « ${vars.name} » arrive à échéance le ${end}. Renouvellement : ${vars.price} pour un an. Répondez à ce message pour recevoir les informations de paiement.`;
    case "j7": return `Bonjour ${vars.first}, petit rappel : l'abonnement de votre espace TouchCard « ${vars.name} » se termine le ${end} (${vars.price} / an). Pensez à le renouveler pour garder vos commandes et réservations en ligne.`;
    case "j0": return `Bonjour ${vars.first}, l'abonnement de votre espace TouchCard « ${vars.name} » arrive à échéance aujourd'hui. Vous avez jusqu'au ${formatDay(vars.graceEnd)} pour le renouveler (${vars.price}) avant la suspension des commandes et réservations en ligne.`;
    case "grace": return `Bonjour ${vars.first}, l'abonnement de votre espace TouchCard « ${vars.name} » a expiré le ${end}. Sans renouvellement (${vars.price}), les commandes et réservations en ligne sont suspendues${new Date() < vars.graceEnd ? ` le ${formatDay(vars.graceEnd)}` : ""}. Votre carte de contact reste visible.`;
  }
}
