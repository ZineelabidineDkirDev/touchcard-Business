/** Couvertures prêtes pour la carte Personnalisée (physique + en-tête digital). */
export type CardCover = {
  id: string;
  name: { fr: string; en: string; ar: string };
  /** Motif ou effet de la finition. */
  effect: { fr: string; en: string; ar: string };
  /** Couleur du texte posé sur la couverture. */
  fg: string;
  /** Accent repris sur la carte digitale. */
  accent: string;
};

export const CARD_COVERS: CardCover[] = [
  { id: "noir-mat", name: { fr: "Noir satin", en: "Black satin", ar: "أسود ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#FFFFFF", accent: "#C9C9CC" },
  { id: "platine", name: { fr: "Argent satin", en: "Silver satin", ar: "فضي ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#1C1E22", accent: "#8A9099" },
  { id: "or", name: { fr: "Or satin", en: "Gold satin", ar: "ذهبي ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#2A1E08", accent: "#B88D3E" },
  { id: "bleu-saphir", name: { fr: "Bleu satin", en: "Blue satin", ar: "أزرق ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#FFFFFF", accent: "#1E4FD0" },
  { id: "vert-emeraude", name: { fr: "Vert satin", en: "Green satin", ar: "أخضر ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#FFFFFF", accent: "#1F7A5A" },
  { id: "bordeaux", name: { fr: "Rouge satin", en: "Red satin", ar: "أحمر ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#FFFFFF", accent: "#8E2335" },
  { id: "or-rose", name: { fr: "Or rose satin", en: "Rose gold satin", ar: "ذهبي وردي ساتان" }, effect: { fr: "Drapé satiné", en: "Satin drape", ar: "طيات ساتان" }, fg: "#3A1F17", accent: "#C08672" },
  { id: "carbone", name: { fr: "Noir graphite", en: "Graphite black", ar: "أسود غرافيت" }, effect: { fr: "Vagues lumineuses", en: "Light waves", ar: "أمواج مضيئة" }, fg: "#FFFFFF", accent: "#5B5F66" },
  { id: "nacre", name: { fr: "Blanc perle", en: "Pearl white", ar: "أبيض لؤلؤي" }, effect: { fr: "Vagues lumineuses", en: "Light waves", ar: "أمواج مضيئة" }, fg: "#1C1E22", accent: "#8A8578" },
  { id: "marbre-noir", name: { fr: "Noir & or", en: "Black & gold", ar: "أسود وذهبي" }, effect: { fr: "Vagues dorées", en: "Golden waves", ar: "أمواج ذهبية" }, fg: "#FFFFFF", accent: "#C8A24A" },
  { id: "zellige-nuit", name: { fr: "Bleu nuit & or", en: "Midnight & gold", ar: "أزرق ليلي وذهبي" }, effect: { fr: "Drapé doré", en: "Golden drape", ar: "طيات ذهبية" }, fg: "#FFFFFF", accent: "#C8A24A" },
  { id: "titane", name: { fr: "Bleu nuit", en: "Midnight blue", ar: "أزرق ليلي" }, effect: { fr: "Vagues lumineuses", en: "Light waves", ar: "أمواج مضيئة" }, fg: "#FFFFFF", accent: "#5B5F66" },
];

export function getCardCover(id: string | null | undefined): CardCover | null {
  if (!id) return null;
  return CARD_COVERS.find((c) => c.id === id) ?? null;
}

export function coverSrc(id: string) {
  return `/covers/${id}.svg`;
}
