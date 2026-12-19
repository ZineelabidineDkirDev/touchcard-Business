import { DEFAULT_SETTINGS } from "@/lib/admin/settings";

/** Tarifs réglés dans l'admin (Préférences), lisibles par les visiteurs : accueil, « Devenir client », CGV. */
export type PublicPricing = {
  prices: Record<string, number>;
  extraCardPrice: number;
  renewalPrice: number;
  creationDelayHours: number;
};

export const DEFAULT_PUBLIC_PRICING: PublicPricing = {
  prices: DEFAULT_SETTINGS.prices,
  extraCardPrice: DEFAULT_SETTINGS.extraCardPrice,
  renewalPrice: DEFAULT_SETTINGS.renewalPrice,
  creationDelayHours: DEFAULT_SETTINGS.creationDelayHours,
};

/** Remplace {contact}, {review}, {business}, {custom}, {renewal}, {extra} dans tous les textes d'un objet. */
export function fillPrices<T>(value: T, pricing: PublicPricing, unit = "DH"): T {
  const fmt = (n: number) => `${new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ")} ${unit}`;
  const tokens: Record<string, string> = {
    contact: fmt(pricing.prices.contact), review: fmt(pricing.prices["google-review"]),
    business: fmt(pricing.prices["e-business"]), custom: fmt(pricing.prices.service),
    renewal: fmt(pricing.renewalPrice), extra: fmt(pricing.extraCardPrice),
  };
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return v.replace(/\{(contact|review|business|custom|renewal|extra)\}/g, (_, k: string) => tokens[k]);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value) as T;
}
