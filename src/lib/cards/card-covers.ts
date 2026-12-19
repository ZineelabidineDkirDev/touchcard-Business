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
  { id: "noir-mat", name: { fr: "Noir mat", en: "Matte black", ar: "أسود مطفأ" }, fg: "#FFFFFF", accent: "#C9C9CC" },
  { id: "platine", name: { fr: "Platine", en: "Platinum", ar: "بلاتيني" }, fg: "#1C1E22", accent: "#8A9099" },
  { id: "or", name: { fr: "Or brossé", en: "Brushed gold", ar: "ذهبي مصقول" }, fg: "#2A1E08", accent: "#B88D3E" },
  { id: "bleu-saphir", name: { fr: "Bleu saphir", en: "Sapphire blue", ar: "أزرق ياقوتي" }, fg: "#FFFFFF", accent: "#1E4FD0" },
  { id: "vert-emeraude", name: { fr: "Vert émeraude", en: "Emerald green", ar: "أخضر زمردي" }, fg: "#FFFFFF", accent: "#1F7A5A" },
  { id: "bordeaux", name: { fr: "Bordeaux", en: "Burgundy", ar: "عنابي" }, fg: "#FFFFFF", accent: "#8E2335" },
  { id: "or-rose", name: { fr: "Or rose", en: "Rose gold", ar: "ذهبي وردي" }, fg: "#3A1F17", accent: "#C08672" },
  { id: "carbone", name: { fr: "Carbone", en: "Carbon", ar: "كربون" }, fg: "#FFFFFF", accent: "#5B5F66" },
  { id: "nacre", name: { fr: "Nacre", en: "Pearl", ar: "لؤلؤي" }, fg: "#1C1E22", accent: "#8A8578" },
  { id: "marbre-noir", name: { fr: "Marbre noir", en: "Black marble", ar: "رخام أسود وذهبي" }, fg: "#F3E6C4", accent: "#C8A24A" },
  { id: "zellige-nuit", name: { fr: "Zellige nuit", en: "Night zellige", ar: "زليج ليلي" }, fg: "#F3E6C4", accent: "#C8A24A" },
  { id: "titane", name: { fr: "Titane", en: "Titanium", ar: "تيتانيوم" }, fg: "#FFFFFF", accent: "#5B5F66" },
];

export function getCardCover(id: string | null | undefined): CardCover | null {
  if (!id) return null;
  return CARD_COVERS.find((c) => c.id === id) ?? null;
}

export function coverSrc(id: string) {
  return `/covers/${id}.svg`;
}
