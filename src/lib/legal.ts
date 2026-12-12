import { WHATSAPP_NUMBER } from "@/lib/contact";

/**
 * Informations légales de TouchCard, utilisées par les mentions légales, les CGV et la politique de confidentialité.
 * À compléter dès l'immatriculation (auto-entrepreneur ou SARL AU) : un champ vide n'est jamais affiché tel quel.
 */
export const LEGAL = {
  brand: "TouchCard Business",
  /** Nom et prénom de l'auto-entrepreneur, ou raison sociale de la société. */
  publisherName: "",
  /** Ex. « Auto-entrepreneur » ou « SARL AU au capital de 10 000 DH ». */
  status: "",
  ice: "",
  identifiantFiscal: "",
  /** Registre du commerce (SARL) ou numéro d'inscription au registre national de l'auto-entrepreneur. */
  registre: "",
  address: "",
  city: "Maroc",
  email: "",
  whatsapp: WHATSAPP_NUMBER,
  /** Numéro de récépissé de la déclaration CNDP, une fois obtenu. */
  cndpReference: "",
  /** Hébergeur de l'application (à mettre à jour en cas de changement d'hébergement). */
  host: { name: "Vercel Inc.", detail: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis", site: "https://vercel.com" },
  database: { name: "Supabase Inc.", detail: "base de données et authentification", site: "https://supabase.com" },
  /** Délai indicatif de fabrication et de livraison de la carte physique, après paiement. */
  deliveryDelay: "5 à 10 jours ouvrés",
  updatedAt: "12 décembre 2026",
};

export const LEGAL_PAGES = [
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/cgv", label: "Conditions générales de vente" },
  { href: "/confidentialite", label: "Politique de confidentialité" },
] as const;

export const whatsappDisplay = (n: string) => `+${n}`;
