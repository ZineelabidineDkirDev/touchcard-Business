/**
 * Métiers des artisans (« Artisan & dépannage ») : chaque artisan choisit son métier
 * et sa carte s'adapte (vocabulaire, bouton principal, règles, exemples de tarifs).
 * Le métier est enregistré dans le secteur : « Artisan & dépannage · Plomberie ».
 */
export type ArtisanTrade = {
  id: string;
  label: string;
  pattern: RegExp;
  /** Dépannage urgent possible (bouton « Urgence » qui appelle directement). */
  emergency: boolean;
  catalogTitle: string;
  kind: string;
  namePlaceholder: string;
  descriptionPlaceholder: string;
  /** Exemples d'interventions et prix de départ, montrés au pro dans son catalogue. */
  examples: string;
  quotePlaceholder: string;
  rules: string[];
};

const t = (id: string, label: string, pattern: RegExp, emergency: boolean, catalogTitle: string, kind: string, namePlaceholder: string, descriptionPlaceholder: string, examples: string, quotePlaceholder: string, rules: string[]): ArtisanTrade =>
  ({ id, label, pattern, emergency, catalogTitle, kind, namePlaceholder, descriptionPlaceholder, examples, quotePlaceholder, rules });

const URGENT = "Urgence : appelez directement, intervention rapide selon disponibilité.";
const FREE_QUOTE = "Devis gratuit avant tout travaux : le prix est validé avec vous avant de commencer.";

export const ARTISAN_TRADES: ArtisanTrade[] = [
  t("plomberie", "Plomberie", /plomb/, true, "Nos interventions", "Intervention", "Ex. Débouchage canalisation", "Délai d’intervention, ce qui est inclus…", "Débouchage dès 250 DH · Réparation de fuite dès 200 DH · Pose chauffe-eau dès 400 DH", "Problème (fuite, bouchon, chauffe-eau…), lieu, urgence, photos possibles sur WhatsApp…", [URGENT, FREE_QUOTE, "Déplacement facturé seulement si annoncé dans le devis."]),
  t("electricite", "Électricité", /electric/, true, "Nos interventions", "Intervention", "Ex. Dépannage panne électrique", "Délai, matériel inclus…", "Dépannage dès 250 DH · Pose prise / interrupteur dès 150 DH · Tableau électrique sur devis", "Panne, installation ou mise aux normes, surface, ville…", [URGENT, FREE_QUOTE, "Travaux réalisés selon les normes de sécurité en vigueur."]),
  t("serrurerie", "Serrurerie", /serrur/, true, "Nos interventions", "Intervention", "Ex. Ouverture de porte claquée", "Délai, type de serrure…", "Ouverture de porte dès 300 DH · Changement de serrure dès 350 DH", "Porte claquée, serrure à changer, blindage, adresse…", [URGENT, FREE_QUOTE]),
  t("climatisation", "Climatisation & froid", /climatis|froid|frigori/, true, "Nos interventions", "Intervention", "Ex. Installation climatiseur 12 000 BTU", "Marque, puissance, ce qui est inclus…", "Installation dès 800 DH · Entretien / recharge gaz dès 350 DH", "Installation, panne ou entretien, nombre d’appareils, ville…", [FREE_QUOTE, "Entretien conseillé avant l’été."]),
  t("menuiserie", "Menuiserie bois", /menuis(?!.*alu)|ebenist(?!e d.?art)|bois/, false, "Nos réalisations & tarifs", "Ouvrage", "Ex. Porte intérieure sur mesure", "Essence de bois, finition, délai de fabrication…", "Porte sur mesure sur devis · Placard / dressing sur devis · Réparation dès 200 DH", "Ouvrage souhaité (porte, cuisine, dressing…), dimensions, bois, délai…", [FREE_QUOTE, "Prise de mesures sur place avant fabrication.", "Acompte à la commande pour le sur mesure."]),
  t("aluminium", "Aluminium & vitrerie", /alumin|vitr|pvc/, false, "Nos réalisations & tarifs", "Ouvrage", "Ex. Fenêtre coulissante aluminium", "Dimensions, vitrage, couleur…", "Fenêtre alu sur devis · Remplacement de vitre dès 250 DH", "Fenêtres, portes, véranda, dimensions, type de vitrage…", [FREE_QUOTE, "Prise de mesures sur place.", "Acompte à la commande pour la fabrication."]),
  t("peinture", "Peinture & décoration", /peint|decorat/, false, "Nos travaux & tarifs", "Prestation", "Ex. Peinture murs et plafonds (au m²)", "Prix au m², préparation des murs, peinture fournie…", "Peinture dès 30 DH / m² · Enduit décoratif sur devis", "Pièces à peindre, surface en m², état des murs, couleurs…", [FREE_QUOTE, "Prix au m² confirmé après visite."]),
  t("maconnerie", "Maçonnerie & gros œuvre", /macon|gros oeuvre|beton/, false, "Nos travaux", "Prestation", "Ex. Construction mur de clôture", "Surface, matériaux, délai…", "Travaux sur devis après visite", "Travaux souhaités, surface, plans ou photos, délai…", [FREE_QUOTE, "Visite du chantier avant devis.", "Paiement échelonné selon l’avancement."]),
  t("carrelage", "Carrelage & revêtement", /carrel|revetement|marbre/, false, "Nos travaux & tarifs", "Prestation", "Ex. Pose carrelage sol (au m²)", "Prix au m², fourniture ou pose seule…", "Pose dès 60 DH / m² · Marbre sur devis", "Pièce, surface en m², type de carreaux, fourniture comprise ou non…", [FREE_QUOTE, "Prix au m² confirmé après visite."]),
  t("zellige", "Zellige & tadelakt", /zellig|tadelakt|gebs|platre traditionnel/, false, "Nos réalisations & tarifs", "Ouvrage", "Ex. Pose zellige (au m²)", "Motif, couleurs, délai…", "Pose zellige dès 350 DH / m² · Fontaine sur devis · Tadelakt salle de bain sur devis", "Ouvrage (sol, mur, fontaine, salle de bain), surface, motif, couleurs…", [FREE_QUOTE, "Choix du motif et des couleurs avec vous avant la pose.", "Acompte à la commande des carreaux."]),
  t("ferronnerie", "Ferronnerie & soudure", /ferron|soud|fer forge|metall/, false, "Nos réalisations", "Ouvrage", "Ex. Portail en fer forgé", "Dimensions, motif, finition…", "Portail / grille sur devis · Réparation soudure dès 200 DH", "Ouvrage (portail, grille, garde-corps), dimensions, motif…", [FREE_QUOTE, "Prise de mesures sur place.", "Acompte à la commande."]),
  t("etancheite", "Étanchéité", /etanch/, false, "Nos travaux & tarifs", "Prestation", "Ex. Étanchéité terrasse (au m²)", "Procédé, garantie…", "Étanchéité terrasse dès 120 DH / m²", "Surface, type de toiture / terrasse, infiltrations constatées…", [FREE_QUOTE, "Travaux garantis selon le procédé utilisé."]),
  t("tapisserie", "Tapisserie & salon marocain", /tapiss|salon marocain|sellerie/, false, "Nos réalisations & tarifs", "Ouvrage", "Ex. Salon marocain sur mesure", "Tissu, mousse, dimensions…", "Salon marocain sur devis · Retapissage dès 400 DH", "Salon ou meuble, dimensions, tissu souhaité…", [FREE_QUOTE, "Choix du tissu avec vous.", "Acompte à la commande."]),
  t("jardinage", "Jardinage & paysagisme", /jardin|paysag|elagage/, false, "Nos prestations & tarifs", "Prestation", "Ex. Entretien de jardin (demi-journée)", "Surface, fréquence…", "Entretien dès 200 DH · Élagage sur devis", "Surface du jardin, travaux (taille, gazon, arrosage), fréquence…", [FREE_QUOTE, "Contrat d’entretien régulier possible."]),
  t("electromenager", "Réparation électroménager", /electromenager|machine a laver|frigo|refrigerateur/, false, "Nos réparations & tarifs", "Réparation", "Ex. Réparation machine à laver", "Diagnostic, pièces, garantie…", "Diagnostic dès 150 DH · Réparation sur devis", "Appareil, marque, panne constatée…", [FREE_QUOTE, "Pièces remplacées garanties."]),
  t("bricolage", "Petits travaux & bricolage", /bricol|homme toutes mains|multi.?service/, false, "Nos prestations & tarifs", "Prestation", "Ex. Montage de meubles", "Durée estimée, ce qui est inclus…", "Montage de meubles dès 150 DH · Fixations murales dès 100 DH", "Travaux à faire, nombre, adresse…", [FREE_QUOTE]),
];

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function getArtisanTrade(id: string) {
  return ARTISAN_TRADES.find((trade) => trade.id === id) ?? null;
}

/** Métier de l'artisan d'après son secteur (« Artisan & dépannage · Plomberie »), son titre ou son entreprise. */
export function detectArtisanTrade(...texts: (string | null | undefined)[]): ArtisanTrade | null {
  const text = normalize(texts.filter(Boolean).join(" "));
  // Le métier choisi (après « · ») passe avant les mots du nom de l'entreprise.
  const chosen = /artisan & depannage · ([^|]+)/.exec(text)?.[1];
  return (chosen ? ARTISAN_TRADES.find((trade) => normalize(trade.label) === chosen.trim()) : undefined)
    ?? ARTISAN_TRADES.find((trade) => trade.pattern.test(text)) ?? null;
}
