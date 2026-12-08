// Numéro WhatsApp de TouchCard (format international, chiffres uniquement).
// La variable NEXT_PUBLIC_WHATSAPP_NUMBER, si elle est définie sur Vercel, a la priorité.
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212624438140").replace(/[^0-9]/g, "");

// Adresse e-mail de l'équipe TouchCard (boutons Gmail / Outlook de « Mot de passe oublié ? »).
// À définir sur Vercel : NEXT_PUBLIC_SUPPORT_EMAIL. Tant qu'elle est vide, les boutons e-mail restent cachés.
export const SUPPORT_EMAIL = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "").trim();
