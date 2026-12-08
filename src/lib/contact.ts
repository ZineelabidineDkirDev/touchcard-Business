// Numéro WhatsApp de TouchCard (format international, chiffres uniquement).
// La variable NEXT_PUBLIC_WHATSAPP_NUMBER, si elle est définie sur Vercel, a la priorité.
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212624438140").replace(/[^0-9]/g, "");

