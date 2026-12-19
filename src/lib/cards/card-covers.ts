/** Couvertures prêtes pour la carte Personnalisée (physique + en-tête digital). */
export type CardCover = {
  id: string;
  name: { fr: string; en: string; ar: string };
  /** Couleur du texte posé sur la couverture. */
  fg: string;
  /** Accent repris sur la carte digitale. */
  accent: string;
};

export const CARD_COVERS: CardCover[] = [
  { id: "noir-lime", name: { fr: "Noir & Lime", en: "Black & Lime", ar: "أسود وليموني" }, fg: "#FFFFFF", accent: "#D7FF08" },
  { id: "blanc-epure", name: { fr: "Blanc épuré", en: "Clean white", ar: "أبيض بسيط" }, fg: "#0A0703", accent: "#0A0703" },
  { id: "lime-vif", name: { fr: "Lime vif", en: "Bright lime", ar: "ليموني ساطع" }, fg: "#0A0703", accent: "#0A0703" },
  { id: "bleu-nuit", name: { fr: "Bleu nuit", en: "Night blue", ar: "أزرق ليلي" }, fg: "#FFFFFF", accent: "#0135B4" },
  { id: "marbre-blanc", name: { fr: "Marbre blanc", en: "White marble", ar: "رخام أبيض" }, fg: "#0A0703", accent: "#6B6B6B" },
  { id: "bois-chaud", name: { fr: "Bois chaud", en: "Warm wood", ar: "خشب دافئ" }, fg: "#FFF8EE", accent: "#A36B40" },
  { id: "zellige-terracotta", name: { fr: "Zellige terracotta", en: "Terracotta zellige", ar: "زليج طيني" }, fg: "#FFF8EE", accent: "#B5532E" },
  { id: "noir-or", name: { fr: "Noir & Or", en: "Black & Gold", ar: "أسود وذهبي" }, fg: "#F3E6C4", accent: "#C8A24A" },
];

export function getCardCover(id: string | null | undefined): CardCover | null {
  if (!id) return null;
  return CARD_COVERS.find((c) => c.id === id) ?? null;
}

export function coverSrc(id: string) {
  return `/covers/${id}.svg`;
}
