/**
 * Règles de gestion des métiers « créatifs & fait main » :
 * photographes, pâtisseries, artistes et artisans d'art.
 *
 * Une seule source de vérité pour :
 *  - la carte publique (libellés, champs obligatoires, délais minimum) ;
 *  - le catalogue du tableau de bord (vocabulaire) ;
 *  - la fonction serveur create-public-workspace-request, qui applique les mêmes délais
 *    (copie de LEAD_HOURS côté Deno : garder les deux en phase).
 */
export type CraftSector = "photographer" | "pastry" | "artist" | "musician" | "crafts" | "veterinary";

const PATTERNS: [CraftSector, RegExp][] = [
  ["veterinary", /veterinair|veterinary|\bveto\b|soins? (des |aux )?animaux|sante animale/],
  ["photographer", /photograph|photo ?studio|studio photo|videaste|videograph|cameraman/],
  ["pastry", /patisser|gateau|\bpastry\b|cake ?design|chocolatier|chocolaterie|confiser|boulangerie/],
  ["crafts", /artisanat|artisan d.?art|poterie|ceramiste|ceramique|zellige|tapis|tissage|maroquin|travail du cuir|bijout|bijoux|dinanderie|ebeniste|marqueterie|broderie|vannerie|savon artisanal|caftan|tadelakt|fait main|handmade|\bcrafts\b/],
  ["musician", /musicien|chanteu|\bdj\b|groupe de musique|orchestre|rappeu|\brap\b|chorale|\bmusician\b|compositeu|beatmaker|gnawa|chaabi/],
  ["artist", /artiste|\bartist\b|calligraph|sculpt|illustrat|galerie d.?art|art plastique|plasticien|tatoueu/],
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Métier créatif déduit du secteur / du besoin / de l'identité de la carte (null sinon). */
export function detectCraftSector(...texts: (string | null | undefined)[]): CraftSector | null {
  const text = normalize(texts.filter(Boolean).join(" "));
  // Artisan du bâtiment (ex. « Artisan & dépannage · Zellige & tadelakt ») : règles des artisans, pas de l'artisanat d'art.
  if (/artisan & depannage|artisan du batiment/.test(text)) return null;
  return PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

/** Délais minimum (heures) imposés côté carte ET côté serveur. */
export const LEAD_HOURS: Record<CraftSector, { order?: number; booking?: number }> = {
  photographer: { booking: 48 },
  pastry: { order: 24 },
  artist: { booking: 72 },
  musician: { booking: 72 },
  crafts: {},
  veterinary: {},
};

export type CraftRules = {
  label: string;
  /** Rappel des règles affiché en haut du formulaire. */
  rules: string[];
  /** Carte publique */
  primaryLabel: string;
  primaryTarget: "demandes" | "devis";
  allowOrders: boolean;
  allowBookings: boolean;
  orderLabel?: string;
  orderHint?: string;
  /** Commande : date de retrait / livraison obligatoire. */
  orderDateLabel?: string;
  /** Commande : mode de réception proposé (retrait / livraison). */
  orderReceptionModes?: string[];
  /** Commande : aide du champ « précisions ». */
  orderNotePlaceholder?: string;
  bookingLabel?: string;
  bookingHint?: string;
  /** Réservation : il faut choisir une formule. */
  bookingRequiresItem?: boolean;
  /** Réservation : lieu demandé (séance, événement) ou autre information obligatoire (animal…). */
  bookingPlaceLabel?: string;
  /** Texte du champ ci-dessus (sinon « libellé (ville, adresse) »). */
  bookingPlacePlaceholder?: string;
  /** Le champ ci-dessus est obligatoire. */
  bookingPlaceRequired?: boolean;
  /** Titre de la liste à choisir (sinon « Choisissez votre formule »). */
  bookingItemLabel?: string;
  quoteLabel: string;
  quoteHint: string;
  quotePlaceholder: string;
  /** Tableau de bord : vocabulaire du catalogue */
  catalog: { title: string; intro: string; itemLabel: string; kind: string; kindPlural: string; namePlaceholder: string; descriptionPlaceholder: string; photoLabel: string; addLabel: string; empty: string; orderable: boolean; showDuration: boolean; durationPlaceholder: string; zeroPrice: string; pricePrefix?: string };
};

export const CRAFT_RULES: Record<CraftSector, CraftRules> = {
  photographer: {
    label: "Photographe & vidéaste",
    rules: [
      "Réservation au moins 48 h à l’avance.",
      "Choisissez une formule : la date est bloquée à la confirmation du photographe.",
      "Un acompte peut être demandé pour confirmer la date ; le solde est réglé à la livraison des photos.",
    ],
    primaryLabel: "Réserver une séance photo",
    primaryTarget: "demandes",
    allowOrders: false,
    allowBookings: true,
    bookingLabel: "Réserver une séance",
    bookingHint: "Choisir une formule et une date",
    bookingRequiresItem: true,
    bookingPlaceLabel: "Lieu de la séance",
    quoteLabel: "Devis mariage / événement",
    quoteHint: "Mariage, entreprise, événement",
    quotePlaceholder: "Type d’événement, date, lieu, nombre d’heures de couverture, photo et/ou vidéo…",
    catalog: {
      title: "Vos formules & séances", intro: "Présentez vos formules (portrait, mariage, produit, événement…) avec leur durée et leur prix : vos clients en choisissent une pour réserver une séance.",
      itemLabel: "Formule / séance", kind: "Formule", kindPlural: "formules", namePlaceholder: "Ex. Séance portrait 1 h – 20 photos retouchées", descriptionPlaceholder: "Durée, nombre de photos livrées, délai de livraison, déplacement…",
      photoLabel: "Photo d’exemple", addLabel: "Ajouter la formule", empty: "Aucune formule pour l’instant. Ajoutez votre première séance ci-dessus.",
      orderable: false, showDuration: true, durationPlaceholder: "Durée (min)", zeroPrice: "Sur devis", pricePrefix: "dès",
    },
  },
  pastry: {
    label: "Pâtisserie & gâteaux",
    rules: [
      "Commande au moins 24 h avant le retrait ou la livraison.",
      "Gâteau personnalisé (thème, inscription, nombre de parts) : demande de devis, 72 h à l’avance de préférence.",
      "Commande confirmée par la pâtisserie ; un acompte peut être demandé pour les pièces sur mesure.",
    ],
    primaryLabel: "Commander un gâteau",
    primaryTarget: "demandes",
    allowOrders: true,
    allowBookings: false,
    orderLabel: "Commander",
    orderHint: "Retrait ou livraison",
    orderDateLabel: "Retrait ou livraison le",
    orderReceptionModes: ["Retrait en boutique", "Livraison"],
    orderNotePlaceholder: "Précisions : inscription sur le gâteau, parfum, allergies… (adresse si livraison)",
    quoteLabel: "Gâteau personnalisé",
    quoteHint: "Anniversaire, mariage, événement",
    quotePlaceholder: "Occasion, date souhaitée, nombre de parts, parfums, thème ou inscription…",
    catalog: {
      title: "Vos gâteaux & douceurs", intro: "Ajoutez vos gâteaux, viennoiseries et douceurs avec une photo et le prix en DH : vos clients les commandent depuis la carte (au moins 24 h à l’avance).",
      itemLabel: "Gâteau / douceur", kind: "Gâteau", kindPlural: "gâteaux", namePlaceholder: "Ex. Fraisier 8 parts", descriptionPlaceholder: "Parfums, taille, nombre de parts, allergènes…",
      photoLabel: "Photo du gâteau", addLabel: "Ajouter au catalogue", empty: "Aucun gâteau pour l’instant. Ajoutez le premier ci-dessus.",
      orderable: true, showDuration: false, durationPlaceholder: "Durée (min)", zeroPrice: "Prix sur demande",
    },
  },
  artist: {
    label: "Artiste",
    rules: [
      "Réservation pour un événement au moins 72 h à l’avance.",
      "Œuvres uniques et commandes sur mesure : demande de devis (format, technique, délai).",
      "La date ou la commande n’est confirmée qu’après accord de l’artiste.",
    ],
    primaryLabel: "Réserver ou commander une œuvre",
    primaryTarget: "demandes",
    allowOrders: false,
    allowBookings: true,
    bookingLabel: "Réserver pour un événement",
    bookingHint: "Concert, animation, atelier, live painting",
    bookingRequiresItem: false,
    bookingPlaceLabel: "Lieu de l’événement",
    quoteLabel: "Œuvre sur mesure",
    quoteHint: "Portrait, tableau, calligraphie…",
    quotePlaceholder: "Type d’œuvre, format, technique, couleurs, délai souhaité, budget…",
    catalog: {
      title: "Vos œuvres & prestations", intro: "Présentez vos œuvres (prix indicatif) et vos prestations (concert, animation, atelier). Vos clients réservent une date ou demandent une œuvre sur mesure.",
      itemLabel: "Œuvre / prestation", kind: "Œuvre", kindPlural: "œuvres", namePlaceholder: "Ex. Toile 60×80 – acrylique", descriptionPlaceholder: "Technique, format, durée de la prestation…",
      photoLabel: "Photo de l’œuvre", addLabel: "Ajouter", empty: "Aucune œuvre pour l’instant. Ajoutez la première ci-dessus.",
      orderable: false, showDuration: true, durationPlaceholder: "Durée prestation (min)", zeroPrice: "Prix sur demande",
    },
  },
  musician: {
    label: "Musicien, chanteur & DJ",
    rules: [
      "Billets : vendus jusqu’à épuisement des places, confirmés par l’artiste.",
      "Albums : commande confirmée par l’artiste (livraison ou remise en main propre).",
      "Prestation privée (mariage, soirée) au moins 72 h à l’avance ; un acompte peut être demandé.",
    ],
    primaryLabel: "Billets, albums & réservations",
    primaryTarget: "demandes",
    allowOrders: true,
    allowBookings: true,
    orderLabel: "Acheter billets ou albums",
    orderHint: "Concerts à venir, albums",
    orderReceptionModes: ["Billet électronique (WhatsApp)", "Retrait sur place"],
    orderNotePlaceholder: "Précisions : noms sur les billets, adresse pour un album…",
    bookingLabel: "Réserver pour un événement privé",
    bookingHint: "Mariage, soirée, entreprise",
    bookingRequiresItem: false,
    bookingPlaceLabel: "Lieu de l’événement",
    quoteLabel: "Devis prestation",
    quoteHint: "Durée, matériel, formation",
    quotePlaceholder: "Type d’événement, date, lieu, durée, nombre d’invités, sonorisation…",
    catalog: {
      title: "Vos prestations", intro: "Vos formules de prestation (mariage, soirée, DJ set…). Vos titres, albums et concerts se gèrent dans « Musique » et « Billetterie » plus bas.",
      itemLabel: "Prestation", kind: "Prestation", kindPlural: "prestations", namePlaceholder: "Ex. DJ set 4 h – mariage", descriptionPlaceholder: "Durée, matériel inclus, nombre de musiciens…",
      photoLabel: "Photo", addLabel: "Ajouter la prestation", empty: "Aucune prestation pour l’instant.",
      orderable: false, showDuration: true, durationPlaceholder: "Durée (min)", zeroPrice: "Sur devis",
    },
  },
  crafts: {
    label: "Artisanat d’art",
    rules: [
      "Pièces disponibles : commande directe, confirmée par l’artisan.",
      "Sur mesure (dimensions, couleurs, motifs) : demande de devis, délai de fabrication annoncé par l’artisan.",
      "Livraison partout au Maroc ou retrait à l’atelier ; un acompte peut être demandé pour le sur mesure.",
    ],
    primaryLabel: "Commander une pièce",
    primaryTarget: "demandes",
    allowOrders: true,
    allowBookings: false,
    orderLabel: "Commander",
    orderHint: "Pièces disponibles",
    orderReceptionModes: ["Livraison", "Retrait à l’atelier"],
    orderNotePlaceholder: "Adresse de livraison, couleur, taille…",
    quoteLabel: "Commande sur mesure",
    quoteHint: "Dimensions, couleurs, motifs",
    quotePlaceholder: "Pièce souhaitée, dimensions, couleurs, matières, quantité, délai, ville de livraison…",
    catalog: {
      title: "Vos créations", intro: "Ajoutez vos pièces faites main avec une photo et le prix en DH : vos clients les commandent depuis la carte ou demandent une création sur mesure.",
      itemLabel: "Création / pièce", kind: "Création", kindPlural: "créations", namePlaceholder: "Ex. Tapis berbère 2×3 m", descriptionPlaceholder: "Matière, dimensions, couleurs, délai de fabrication…",
      photoLabel: "Photo de la pièce", addLabel: "Ajouter la création", empty: "Aucune création pour l’instant. Ajoutez la première ci-dessus.",
      orderable: true, showDuration: false, durationPlaceholder: "Durée (min)", zeroPrice: "Sur devis",
    },
  },
  veterinary: {
    label: "Vétérinaire",
    rules: [
      "Choisissez le soin puis un créneau libre : le rendez-vous est confirmé par la clinique.",
      "Indiquez l’espèce, le nom et l’âge de votre animal (et son carnet de vaccination si vous l’avez).",
      "Urgence : appelez directement la clinique au lieu de réserver en ligne.",
    ],
    primaryLabel: "Prendre rendez-vous",
    primaryTarget: "demandes",
    allowOrders: false,
    allowBookings: true,
    bookingLabel: "Prendre rendez-vous",
    bookingHint: "Consultation, vaccin, toilettage…",
    bookingRequiresItem: true,
    bookingPlaceLabel: "Animal",
    bookingPlacePlaceholder: "Votre animal : espèce, nom, âge (ex. Chat, Mimi, 3 ans)",
    bookingPlaceRequired: true,
    bookingItemLabel: "Choisissez le soin",
    quoteLabel: "Chirurgie & devis",
    quoteHint: "Stérilisation, chirurgie, hospitalisation",
    quotePlaceholder: "Animal (espèce, race, âge, poids), intervention souhaitée, antécédents…",
    catalog: {
      title: "Vos soins & tarifs", intro: "Ajoutez vos actes (consultation, vaccination, stérilisation, toilettage…) avec leur durée et leur prix en DH : vos clients en choisissent un et réservent un créneau libre.",
      itemLabel: "Soin / acte", kind: "Soin", kindPlural: "soins", namePlaceholder: "Ex. Consultation générale", descriptionPlaceholder: "Durée, ce qui est inclus, animaux concernés…",
      photoLabel: "Photo", addLabel: "Ajouter le soin", empty: "Aucun soin pour l’instant. Ajoutez votre première consultation ci-dessus.",
      orderable: false, showDuration: true, durationPlaceholder: "Durée (min)", zeroPrice: "Sur devis", pricePrefix: "dès",
    },
  },
};
