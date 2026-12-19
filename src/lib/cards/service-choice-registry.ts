export type ServiceChoice = { id: string; label: string; description: string; modules: string[]; sectors?: RegExp };

const choices: ServiceChoice[] = [
  { id: "commerce", label: "Commerce & vente de produits", description: "Catalogue de produits, demandes clients et commandes selon votre activité.", modules: ["company_profile", "product_catalog", "orders", "crm_contacts", "whatsapp"], sectors: /commerce|boutique|vente|ecommerce|e-commerce/ },
  { id: "beauty", label: "Beauté, bien-être & prestations sur rendez-vous", description: "Prestations, tarifs, calendrier et demandes de rendez-vous.", modules: ["company_profile", "service_catalog", "bookings", "availability_calendar", "gallery", "crm_contacts", "whatsapp"], sectors: /beaute|cosmetique|esthetique|spa|hammam|coiffure|onglerie|massage|barber|barbier/ },
  { id: "training", label: "Éducation, cours & formation", description: "Programmes, sessions, galerie et préinscriptions.", modules: ["company_profile", "school_registration", "gallery", "crm_contacts", "whatsapp"], sectors: /education|ecole|formation|enseignement|coaching|cours/ },
  { id: "professional_profile", label: "Profil professionnel & portfolio", description: "Profil, réalisations, galerie, CV et liens professionnels.", modules: ["gallery", "whatsapp"] },
  { id: "service_catalog", label: "Prestations & demandes de devis", description: "Catalogue de services, tarifs, demandes de devis et contacts clients.", modules: ["company_profile", "service_catalog", "quote_requests", "crm_contacts", "whatsapp"] },
  { id: "online_store", label: "Boutique en ligne & commandes", description: "Catalogue produits, panier et réception des commandes.", modules: ["company_profile", "product_catalog", "orders", "crm_contacts", "whatsapp"] },
  { id: "appointments", label: "Rendez-vous & réservations", description: "Services réservables, calendrier et demandes de créneaux.", modules: ["company_profile", "service_catalog", "bookings", "availability_calendar", "crm_contacts", "whatsapp"] },
  { id: "restaurant", label: "Restaurant, café & restauration", description: "Menu, commandes, réservations de tables et horaires.", modules: ["company_profile", "service_catalog", "orders", "bookings", "availability_calendar", "crm_contacts", "whatsapp"], sectors: /restaurant|restauration|cafe|coffee|snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|salon de the|traiteur|pizzeria/ },
  { id: "real_estate", label: "Immobilier & demandes de visite", description: "Présentation des biens, galerie, demandes de visite et devis.", modules: ["company_profile", "product_catalog", "gallery", "quote_requests", "bookings", "crm_contacts", "whatsapp"], sectors: /immobilier|agence immobiliere|promotion immobiliere|location immobiliere/ },
  { id: "accommodation", label: "Hébergement & réservation de chambres", description: "Chambres, capacités, disponibilités et demandes de séjour.", modules: ["company_profile", "room_catalog", "bookings", "availability_calendar", "crm_contacts", "whatsapp"], sectors: /hotel|riad|ryad|dar diafa|dar d.?hotes|maison d.?hotes|chambres? d.?hotes|gite|hebergement|residence touristique|auberge|kasbah/ },
  { id: "veterinary", label: "Clinique vétérinaire & rendez-vous", description: "Soins et tarifs, rendez-vous par créneaux avec la fiche de l’animal, devis chirurgie.", modules: ["company_profile", "service_catalog", "bookings", "availability_calendar", "gallery", "quote_requests", "crm_contacts", "whatsapp"], sectors: /veterinair|veterinary|\bveto\b|animaux|animal/ },
  { id: "medical", label: "Cabinet médical & rendez-vous patients", description: "Services médicaux, créneaux et demandes de consultation privées.", modules: ["company_profile", "gallery", "doctor_appointments", "availability_calendar", "crm_contacts"], sectors: /sante|medical|medecin|dentiste|clinique|cabinet medical|kinesitherapie/ },
  { id: "artisan", label: "Artisan, travaux & dépannage", description: "Interventions et tarifs, photos de chantiers, demandes de devis gratuites.", modules: ["company_profile", "service_catalog", "gallery", "quote_requests", "crm_contacts", "whatsapp"], sectors: /artisan & depannage|artisan du batiment|menuis|plomb|electric|peintre|peinture|macon|carrel|serrur|climatis|renovation|batiment|travaux|depannage|vitrier|aluminium|jardinier|bricol/ },
  { id: "photographer", label: "Photographe & vidéaste", description: "Formules de séances, portfolio, réservation de date (48 h à l’avance) et devis mariage / événement.", modules: ["company_profile", "service_catalog", "bookings", "availability_calendar", "gallery", "quote_requests", "crm_contacts", "whatsapp"], sectors: /photograph|photo ?studio|studio photo|videaste|videograph|cameraman/ },
  { id: "pastry", label: "Pâtisserie & gâteaux", description: "Gâteaux et douceurs à commander 24 h à l’avance (retrait ou livraison), gâteaux personnalisés sur devis.", modules: ["company_profile", "service_catalog", "orders", "quote_requests", "gallery", "crm_contacts", "whatsapp"], sectors: /patisser|gateau|cake ?design|chocolatier|chocolaterie|confiser|boulangerie/ },
  { id: "artist", label: "Artiste (peintre, calligraphe, sculpteur…)", description: "Œuvres et prestations, portfolio, réservation pour un événement (72 h à l’avance) et œuvres sur mesure.", modules: ["company_profile", "service_catalog", "gallery", "bookings", "availability_calendar", "quote_requests", "crm_contacts", "whatsapp"], sectors: /artiste|\bartist\b|calligraph|sculpt|illustrat|galerie d.?art|art plastique|plasticien|tatoueu/ },
  { id: "musician", label: "Musicien, chanteur & DJ", description: "Titres et albums, billetterie des concerts à venir, réservation pour un événement privé.", modules: ["company_profile", "service_catalog", "music", "orders", "bookings", "availability_calendar", "gallery", "quote_requests", "crm_contacts", "whatsapp"], sectors: /musicien|chanteu|\bdj\b|groupe de musique|orchestre|rappeu|\brap\b|chorale|\bmusician\b|compositeu|beatmaker|gnawa|chaabi/ },
  { id: "crafts", label: "Artisanat d’art & fait main", description: "Créations faites main à commander, commandes sur mesure sur devis, livraison ou retrait à l’atelier.", modules: ["company_profile", "service_catalog", "orders", "quote_requests", "gallery", "crm_contacts", "whatsapp"], sectors: /artisanat|artisan d.?art|poterie|ceramiste|ceramique|zellige|tapis|tissage|maroquin|travail du cuir|bijout|bijoux|dinanderie|ebeniste|marqueterie|broderie|vannerie|savon artisanal|caftan|tadelakt|fait main|handmade/ },
  { id: "car_rental", label: "Location de voitures", description: "Flotte de véhicules, tarifs à la journée et demandes de réservation.", modules: ["company_profile", "car_rental", "crm_contacts", "whatsapp"], sectors: /location de voiture|location voiture|location auto|voiture|automobile|vehicule|rent a car|car rental/ },
  { id: "gym", label: "Salle de sport & abonnements", description: "Formules d’abonnement, séances d’essai et inscriptions.", modules: ["company_profile", "gallery", "gym_registration", "crm_contacts", "whatsapp"], sectors: /sport|fitness|gym|musculation|coaching sportif/ },
  { id: "school", label: "École & centre de formation", description: "Programmes, sessions et préinscriptions des élèves.", modules: ["company_profile", "gallery", "school_registration", "crm_contacts", "whatsapp"], sectors: /education|ecole|formation|enseignement|coaching|cours/ },
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function getServiceChoices(sector = "") {
  const normalizedSector = normalize(sector);
  const sectorChoices = choices.filter((choice) => choice.sectors?.test(normalizedSector));
  const generalChoices = choices.filter((choice) => !choice.sectors);
  // Les formules propres au secteur du client passent en premier : ce sont les recommandées.
  return [...sectorChoices, ...generalChoices];
}

/** Formules des autres métiers (absentes de getServiceChoices) : proposées en plus pour la carte E-Business. */
export function getOtherServiceChoices(sector = "") {
  const shown = new Set(getServiceChoices(sector).map((choice) => choice.id));
  return choices.filter((choice) => !shown.has(choice.id));
}

/** Toutes les formules de l'application, celles du secteur en premier. */
export function getAllServiceChoices(sector = "") {
  return [...getServiceChoices(sector), ...getOtherServiceChoices(sector)];
}

/** Formules recommandées pour un secteur (diagnostic automatique dans « Devenir client »). */
export function recommendedServiceIds(sector = "") {
  const normalizedSector = normalize(sector);
  return choices.filter((choice) => choice.sectors?.test(normalizedSector)).map((choice) => choice.id);
}

export function getServiceChoice(id: string) {
  return choices.find((choice) => choice.id === id) ?? null;
}

export function getServiceModules(id: string) {
  return getServiceChoice(id)?.modules ?? [];
}

/**
 * Champs SPÉCIFIQUES à chaque service choisi dans la demande du client.
 * Ils s'ajoutent aux champs classiques (téléphone, adresse, horaires…) et aux modules classiques,
 * et apparaissent dans le profil du client sous une rubrique « Informations spécifiques ».
 */
export type ServiceField = { key: string; label: string; type: "text" | "textarea" | "url"; placeholder?: string };

const f = (key: string, label: string, placeholder = "", type: ServiceField["type"] = "text"): ServiceField => ({ key, label, type, placeholder });

const serviceFields: Record<string, ServiceField[]> = {
  commerce: [f("categories", "Catégories de produits", "Ex. Vêtements, accessoires, chaussures"), f("brands", "Marques proposées"), f("delivery", "Livraison & zones desservies", "Ex. Livraison partout au Maroc sous 48 h"), f("payment", "Modes de paiement acceptés", "Ex. Espèces, carte, virement"), f("returns", "Échanges & retours", "Ex. Échange sous 7 jours avec ticket", "textarea")],
  online_store: [f("categories", "Catégories de produits"), f("delivery", "Livraison & zones desservies"), f("delivery_time", "Délai de livraison", "Ex. 24 à 72 h"), f("payment", "Modes de paiement acceptés"), f("returns", "Échanges & retours", "", "textarea"), f("support_hours", "Horaires du service client")],
  beauty: [f("specialties", "Spécialités & prestations phares", "Ex. Soins visage, coiffure, onglerie"), f("avg_duration", "Durée moyenne d’une prestation", "Ex. 45 min"), f("products", "Marques & produits utilisés"), f("walk_in", "Accueil sans rendez-vous", "Ex. Oui, selon disponibilité"), f("cancellation", "Politique d’annulation", "Ex. Annulation gratuite jusqu’à 24 h avant", "textarea")],
  appointments: [f("bookable_services", "Services réservables", "Ex. Consultation, séance, atelier"), f("avg_duration", "Durée d’un rendez-vous"), f("confirmation_delay", "Délai de confirmation", "Ex. Sous 2 heures"), f("location_mode", "Lieu du rendez-vous", "Ex. Sur place, à domicile, en visio"), f("cancellation", "Politique d’annulation", "", "textarea")],
  training: [f("levels", "Niveaux proposés", "Ex. Débutant, intermédiaire, avancé"), f("programs", "Programmes & matières"), f("mode", "Modalité", "Ex. Présentiel, à distance, mixte"), f("next_session", "Prochaine session"), f("certifications", "Certifications délivrées")],
  school: [f("levels", "Niveaux & cycles", "Ex. Primaire, collège, lycée"), f("programs", "Filières & programmes"), f("diplomas", "Diplômes & certifications délivrés"), f("school_year", "Dates de rentrée / sessions"), f("fees", "Frais d’inscription & scolarité", "Ex. Sur demande"), f("teaching_languages", "Langues d’enseignement")],
  professional_profile: [f("job_title", "Titre professionnel", "Ex. Développeur web freelance"), f("skills", "Compétences clés", "Ex. React, SEO, design UI"), f("experience", "Années d’expérience"), f("availability", "Disponibilité", "Ex. Freelance, disponible sous 2 semaines"), f("work_profile", "Profil Behance / GitHub / Dribbble", "https://", "url"), f("languages", "Langues parlées")],
  service_catalog: [f("expertise", "Domaines d’expertise"), f("service_area", "Zone d’intervention", "Ex. Casablanca et alentours"), f("quote_delay", "Délai de réponse aux devis", "Ex. Sous 24 h"), f("on_site", "Déplacement sur site / à domicile"), f("guarantees", "Garanties & engagements", "", "textarea")],
  restaurant: [f("cuisine", "Type de cuisine", "Ex. Marocaine, italienne, fast-food"), f("signature_dishes", "Spécialités de la maison"), f("seats", "Capacité (couverts)"), f("service_modes", "Modes de service", "Ex. Sur place, à emporter, livraison"), f("avg_budget", "Budget moyen par personne", "Ex. 120 MAD"), f("amenities", "Équipements", "Ex. Terrasse, wifi, parking"), f("menu_link", "Lien du menu (PDF ou page)", "https://", "url")],
  real_estate: [f("property_types", "Types de biens", "Ex. Appartements, villas, terrains, locaux"), f("transactions", "Transactions", "Ex. Vente, location, gestion locative"), f("zones", "Quartiers & villes couverts"), f("fees", "Honoraires / commission"), f("license", "Numéro d’agrément professionnel"), f("virtual_tour", "Lien visite virtuelle", "https://", "url")],
  accommodation: [f("category", "Catégorie / classement", "Ex. Riad 4 étoiles"), f("rooms_count", "Nombre de chambres"), f("check_in", "Heure d’arrivée (check-in)", "Ex. 14:00"), f("check_out", "Heure de départ (check-out)", "Ex. 12:00"), f("amenities", "Équipements & services", "Ex. Piscine, wifi, navette"), f("breakfast", "Petit-déjeuner"), f("cancellation", "Politique d’annulation", "", "textarea")],
  medical: [f("specialty", "Spécialité médicale"), f("languages", "Langues parlées"), f("insurances", "Mutuelles & assurances acceptées"), f("consultation_modes", "Modalités", "Ex. Cabinet, téléconsultation"), f("emergency", "Urgences & garde", "Ex. Joignable en cas d’urgence au…")],
  artisan: [f("trade", "Métier", "Ex. Plomberie, électricité, menuiserie"), f("service_area", "Zone d’intervention", "Ex. Casablanca et environs"), f("emergency", "Urgences", "Ex. Dépannage 7j/7, intervention sous 2 h"), f("free_quote", "Devis", "Ex. Devis gratuit sur place"), f("warranty", "Garantie", "Ex. Travaux garantis 1 an")],
  photographer: [f("specialties", "Spécialités", "Ex. Mariage, portrait, produit, événement, vidéo"), f("service_area", "Zone de déplacement", "Ex. Casablanca, Rabat et environs"), f("delivery_time", "Délai de livraison des photos", "Ex. 2 à 3 semaines"), f("deposit", "Acompte pour bloquer une date", "Ex. 30 % à la réservation"), f("deliverables", "Livrables", "Ex. Galerie en ligne, clé USB, album"), f("usage_rights", "Droits d’utilisation des photos", "", "textarea")],
  pastry: [f("specialties", "Spécialités", "Ex. Fraisier, gâteaux marocains, pièces montées"), f("lead_time", "Délai minimum de commande", "Ex. 24 h (72 h pour un gâteau personnalisé)"), f("reception", "Retrait & livraison", "Ex. Retrait en boutique, livraison à Casablanca"), f("deposit", "Acompte gâteaux sur mesure", "Ex. 50 % à la commande"), f("allergens", "Allergènes & options", "Ex. Sans gluten sur demande, contient fruits à coque")],
  artist: [f("discipline", "Discipline", "Ex. Peinture, calligraphie, musique, DJ"), f("techniques", "Techniques & styles"), f("events", "Prestations événementielles", "Ex. Mariages, soirées d’entreprise, live painting"), f("commission_delay", "Délai pour une œuvre sur mesure", "Ex. 2 à 4 semaines"), f("exhibitions", "Expositions & références", "", "textarea")],
  musician: [f("genre", "Style musical", "Ex. Chaâbi, gnawa, pop, DJ house"), f("formation", "Formation", "Ex. Solo, trio, orchestre 8 musiciens"), f("events", "Prestations", "Ex. Mariages, soirées, festivals"), f("equipment", "Matériel", "Ex. Sonorisation et lumières incluses"), f("streaming", "Profil Spotify / YouTube", "https://", "url")],
  crafts: [f("craft", "Savoir-faire", "Ex. Tapis, poterie, zellige, cuir, bijoux"), f("materials", "Matières utilisées"), f("custom_delay", "Délai de fabrication sur mesure", "Ex. 2 à 6 semaines"), f("shipping", "Livraison", "Ex. Partout au Maroc, international sur demande"), f("workshop_visit", "Visite de l’atelier", "Ex. Sur rendez-vous")],
  veterinary: [f("species", "Animaux soignés", "Ex. Chiens, chats, NAC, chevaux"), f("services", "Services", "Ex. Vaccination, chirurgie, radiologie, toilettage, pension"), f("emergency", "Urgences & garde", "Ex. Urgences 7j/7 au 06…"), f("home_visit", "Visites à domicile", "Ex. Oui, Casablanca"), f("languages", "Langues parlées")],
  car_rental: [f("fleet", "Types de véhicules", "Ex. Citadines, SUV, utilitaires"), f("conditions", "Conditions de location", "Ex. Permis depuis 2 ans, 21 ans minimum"), f("deposit", "Caution", "Ex. 3 000 DH"), f("delivery", "Livraison du véhicule", "Ex. Aéroport Mohammed V, gare, domicile"), f("insurance", "Assurance incluse", "Ex. Tous risques avec franchise")],
  gym: [f("disciplines", "Disciplines proposées", "Ex. Musculation, yoga, boxe, cardio"), f("coaches", "Coachs & encadrement"), f("plans", "Formules d’abonnement (résumé)", "Ex. Mensuel, trimestriel, annuel"), f("facilities", "Équipements & espaces", "Ex. Sauna, vestiaires, parking"), f("trial", "Séance d’essai", "Ex. Première séance offerte"), f("schedule_link", "Planning des cours (lien)", "https://", "url")],
};

/** Champs spécifiques d'un service, prêts à être ajoutés au profil (clés préfixées par le service). */
export function getServiceFields(id: string) {
  const choice = getServiceChoice(id);
  if (!choice) return [];
  return (serviceFields[id] ?? []).map((field) => ({
    key: `s_${id}_${field.key}`.slice(0, 48),
    label: field.label,
    type: field.type,
    placeholder: field.placeholder ?? "",
    section: choice.label,
  }));
}
