/**
 * Recettes de service : pour chaque formule choisie dans « Devenir client », les rubriques que la
 * carte publique affichera, et où le client les remplit dans son espace. Une seule source de vérité,
 * utilisée par le formulaire (aperçu) et par le tableau de bord (rubriques à compléter).
 */
import { getServiceModules } from "@/lib/cards/service-choice-registry";

export type Rubrique = {
  key: string;
  /** Nom de la rubrique telle que les visiteurs la voient. */
  label: string;
  /** Ce que le client doit y mettre. */
  todo: string;
  /** Page de l'espace client où la remplir. */
  href: string;
  /** Table à compter pour savoir si la rubrique est prête (absente : prête d'office). */
  table?: string;
};

function catalogLabel(serviceId: string, modules: string[]) {
  if (modules.includes("room_catalog")) return "Chambres & tarifs";
  if (serviceId === "restaurant") return "Menu";
  if (serviceId === "appointments") return "Services réservables";
  return "Prestations & tarifs";
}

/** Rubriques publiques d'un espace, d'après ses modules (et la formule pour les intitulés). */
export function rubriquesFor(modules: string[], serviceId = ""): Rubrique[] {
  const has = (id: string) => modules.includes(id);
  const health = has("doctor_appointments");
  const list: Rubrique[] = [
    { key: "profile", label: "À propos & infos pratiques", todo: "Photo ou logo, présentation, adresse et horaires.", href: "/dashboard/cards" },
  ];
  if (has("product_catalog")) list.push({ key: "products", label: "Catalogue produits", todo: "Ajoutez vos produits avec photo et prix.", href: "/dashboard/cards", table: "products" });
  if (has("service_catalog") || has("room_catalog")) list.push({ key: "catalog", label: catalogLabel(serviceId, modules), todo: serviceId === "restaurant" ? "Ajoutez vos plats avec photo et prix." : "Ajoutez vos éléments avec prix et durée.", href: "/dashboard/modules", table: "business_catalog_items" });
  if (has("orders")) list.push({ key: "orders", label: "Commander", todo: "Les visiteurs commandent depuis la carte ; vous recevez la commande ici.", href: "/dashboard/requests" });
  if (has("bookings")) list.push({ key: "bookings", label: serviceId === "restaurant" ? "Réserver une table" : has("room_catalog") ? "Réserver une chambre" : "Réserver", todo: "Les visiteurs envoient une demande de réservation.", href: "/dashboard/modules" });
  if (health) list.push({ key: "health", label: "Prendre rendez-vous", todo: "Ajoutez au moins un praticien (et vos prestations).", href: "/dashboard/healthcare", table: "healthcare_practitioners" });
  if (has("availability_calendar") || health) list.push({ key: "hours", label: "Horaires & disponibilités", todo: "Indiquez vos jours et heures d’ouverture.", href: health ? "/dashboard/healthcare" : "/dashboard/calendar", table: health ? "healthcare_availability_rules" : "business_availability_rules" });
  if (has("car_rental")) list.push({ key: "rental", label: "Véhicules à louer", todo: "Ajoutez et publiez vos véhicules.", href: "/dashboard/rentals", table: "rental_vehicles" });
  if (has("gym_registration")) list.push({ key: "gym", label: "Abonnements", todo: "Ajoutez vos formules d’abonnement.", href: "/dashboard/modules", table: "gym_membership_plans" });
  if (has("school_registration")) list.push({ key: "school", label: "Programmes & préinscriptions", todo: "Ajoutez vos programmes ou sessions.", href: "/dashboard/modules", table: "school_programs" });
  if (has("quote_requests")) list.push({ key: "quotes", label: "Demander un devis", todo: "Les visiteurs vous envoient une demande de devis.", href: "/dashboard/requests" });
  if (has("gallery")) list.push({ key: "gallery", label: "Galerie photos", todo: "Ajoutez quelques photos de votre activité.", href: "/dashboard/cards" });
  if (has("whatsapp")) list.push({ key: "whatsapp", label: "Bouton WhatsApp", todo: "Votre numéro WhatsApp, renseigné dans vos coordonnées.", href: "/dashboard/cards" });
  return list;
}

/** Aperçu pour le formulaire « Devenir client » : rubriques créées pour une formule. */
export function rubriquesForService(serviceId: string): Rubrique[] {
  return rubriquesFor(getServiceModules(serviceId), serviceId);
}
