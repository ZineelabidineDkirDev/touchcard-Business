/**
 * Cartes Wallet (app « Cartes » d'Apple et Google Wallet).
 * Les secrets sont lus uniquement depuis les variables d'environnement Vercel ; rien n'est stocké dans le code.
 * Les PEM peuvent être collés tels quels (avec \n) ou encodés en base64.
 */
export function readPem(value: string | undefined) {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  if (raw.includes("-----BEGIN")) return raw.replace(/\\n/g, "\n");
  try { return Buffer.from(raw, "base64").toString("utf8"); } catch { return ""; }
}

export function appleWalletConfig() {
  const config = {
    passTypeIdentifier: process.env.APPLE_WALLET_PASS_TYPE_ID?.trim() ?? "",
    teamIdentifier: process.env.APPLE_WALLET_TEAM_ID?.trim() ?? "",
    signerCert: readPem(process.env.APPLE_WALLET_CERT),
    signerKey: readPem(process.env.APPLE_WALLET_KEY),
    signerKeyPassphrase: process.env.APPLE_WALLET_KEY_PASSPHRASE || undefined,
    wwdr: readPem(process.env.APPLE_WALLET_WWDR),
  };
  return config.passTypeIdentifier && config.teamIdentifier && config.signerCert && config.signerKey && config.wwdr ? config : null;
}

export function googleWalletConfig() {
  const config = {
    issuerId: process.env.GOOGLE_WALLET_ISSUER_ID?.trim() ?? "",
    clientEmail: process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL?.trim() ?? "",
    privateKey: readPem(process.env.GOOGLE_WALLET_PRIVATE_KEY),
  };
  return config.issuerId && config.clientEmail && config.privateKey ? config : null;
}

export function publicSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://touchcard-three.vercel.app").replace(/\/$/, "");
}

export type WalletCard = { id: string; slug: string; full_name: string; job_title: string | null; company_name: string | null; email: string | null; phone: string | null; website: string | null; avatar_url: string | null };
