import { headers } from "next/headers";

const FALLBACK_SITE_URL = "https://touchcard-three.vercel.app";

/**
 * Adresse du site qui sert la requête en cours (domaine réellement utilisé par le visiteur).
 * Les liens de carte, QR codes et puces NFC pointent ainsi vers le même site que le web,
 * et non vers un ancien déploiement. NEXT_PUBLIC_SITE_URL ne sert qu'en secours.
 */
export async function currentSiteUrl() {
  try {
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
    if (host) {
      const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
      const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() || (local ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch { /* hors requête */ }
  return (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_SITE_URL).replace(/\/$/, "");
}
