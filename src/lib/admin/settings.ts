import { CARD_PRICES, EXTRA_CARD_PRICE } from "@/lib/admin/request-status";
import { DEFAULT_RENEWAL_PRICE } from "@/lib/subscription";

/** Réglages de l'espace admin (maquette « Préférences »), stockés dans public.platform_settings. */
export type AdminSettings = {
  notify: { req: boolean; pay: boolean; design: boolean; daily: boolean; wa: boolean };
  whatsappNumber: string;
  remindAfterHours: number; // 0 = jamais
  messageTemplate: string;
  prices: Record<string, number>;
  /** Chaque carte supplémentaire d'une même commande, en DH. */
  extraCardPrice: number;
  creationDelayHours: number;
  /** Renouvellement annuel de l'espace business (E-Business, Personnalisée), en DH. */
  renewalPrice: number;
};

export const DEFAULT_MESSAGE =
  "Bonjour {prénom}, merci pour votre demande TouchCard n° {numéro}. Montant à régler : {montant}. Payez ici : {lien}. Votre espace est créé dès réception du paiement.";

export const DEFAULT_SETTINGS: AdminSettings = {
  notify: { req: true, pay: true, design: true, daily: false, wa: true },
  whatsappNumber: "",
  remindAfterHours: 48,
  messageTemplate: DEFAULT_MESSAGE,
  prices: { ...CARD_PRICES },
  extraCardPrice: EXTRA_CARD_PRICE,
  creationDelayHours: 48,
  renewalPrice: DEFAULT_RENEWAL_PRICE,
};

export const REMIND_OPTIONS = [24, 48, 72, 0];
export const DELAY_OPTIONS = [24, 48, 72];

function num(value: unknown, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function normalizeSettings(raw: unknown): AdminSettings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<AdminSettings> & { notify?: Partial<AdminSettings["notify"]>; prices?: Record<string, unknown> };
  const prices = { ...DEFAULT_SETTINGS.prices };
  for (const key of Object.keys(prices)) prices[key] = num(s.prices?.[key], prices[key]);
  return {
    notify: { ...DEFAULT_SETTINGS.notify, ...(s.notify ?? {}) },
    whatsappNumber: typeof s.whatsappNumber === "string" ? s.whatsappNumber : "",
    remindAfterHours: REMIND_OPTIONS.includes(Number(s.remindAfterHours)) ? Number(s.remindAfterHours) : DEFAULT_SETTINGS.remindAfterHours,
    messageTemplate: typeof s.messageTemplate === "string" && s.messageTemplate.trim() ? s.messageTemplate : DEFAULT_MESSAGE,
    prices,
    extraCardPrice: s.extraCardPrice !== undefined && s.extraCardPrice !== null && Number(s.extraCardPrice) >= 0 && Number(s.extraCardPrice) < 10_000 ? Math.round(Number(s.extraCardPrice)) : EXTRA_CARD_PRICE,
    creationDelayHours: DELAY_OPTIONS.includes(Number(s.creationDelayHours)) ? Number(s.creationDelayHours) : DEFAULT_SETTINGS.creationDelayHours,
    renewalPrice: Number(s.renewalPrice) > 0 && Number(s.renewalPrice) < 100_000 ? Math.round(Number(s.renewalPrice)) : DEFAULT_RENEWAL_PRICE,
  };
}

type SupabaseLike = { from: (table: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Lit les réglages ; renvoie les valeurs par défaut si la migration n'est pas encore appliquée. */
export async function getAdminSettings(supabase: SupabaseLike): Promise<AdminSettings & { stored: boolean }> {
  const { data, error } = await supabase.from("platform_settings").select("settings").eq("id", 1).maybeSingle();
  if (error || !data) return { ...DEFAULT_SETTINGS, stored: !error };
  return { ...normalizeSettings(data.settings), stored: true };
}

/** Remplit le message type avec les variables {prénom}, {numéro}, {montant}, {lien}. */
export function fillTemplate(template: string, vars: { first: string; ref: string; amount: string; link: string }) {
  return template
    .replaceAll("{prénom}", vars.first)
    .replaceAll("{numéro}", vars.ref)
    .replaceAll("{montant}", vars.amount)
    .replaceAll("{lien}", vars.link);
}

export function waLink(phone: string, text: string) {
  let digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "212" + digits.slice(1);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function delayLabel(hours: number) {
  return `${hours} h`;
}
