/** Une adresse postale ne doit jamais être un lien (Instagram, site, Google Maps…). */
export function looksLikeUrl(value: string | null | undefined) {
  const v = String(value ?? "").trim();
  return /^(https?:\/\/|www\.)/i.test(v) || /^[\w-]+(\.[\w-]+)*\.(com|ma|fr|net|org|io|me|co|app|link|ly|gl)(\/\S*)?$/i.test(v);
}

const SOCIAL_KINDS: [RegExp, string, string][] = [
  [/instagram\.com/i, "instagram", "Instagram"], [/facebook\.com|fb\.com/i, "facebook", "Facebook"], [/tiktok\.com/i, "tiktok", "TikTok"],
  [/linkedin\.com/i, "linkedin", "LinkedIn"], [/youtube\.com|youtu\.be/i, "youtube", "YouTube"], [/wa\.me|whatsapp\.com/i, "whatsapp", "WhatsApp"],
];

/** Réseau social reconnu dans un lien saisi par erreur à la place d'une adresse. */
export function socialFromUrl(value: string) {
  const hit = SOCIAL_KINDS.find(([re]) => re.test(value));
  if (!hit) return null;
  const url = /^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`;
  return { kind: hit[1], label: hit[2], url };
}
