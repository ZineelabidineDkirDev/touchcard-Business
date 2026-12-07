import { PKPass } from "passkit-generator";
import { appleWalletConfig, publicSiteUrl, type WalletCard } from "@/lib/wallet/config";
import { WALLET_IMAGES } from "@/lib/wallet/images";

/** Construit le fichier .pkpass (app « Cartes » d'Apple) d'une carte publiée. */
export function buildApplePass(card: WalletCard, site = publicSiteUrl()) {
  const config = appleWalletConfig();
  if (!config) return null;
  const url = site + "/p/" + card.slug;
  const buffers = Object.fromEntries(Object.entries(WALLET_IMAGES).map(([name, base64]) => [name, Buffer.from(base64, "base64")]));
  const pass = new PKPass(buffers, {
    wwdr: config.wwdr, signerCert: config.signerCert, signerKey: config.signerKey, signerKeyPassphrase: config.signerKeyPassphrase,
  }, {
    passTypeIdentifier: config.passTypeIdentifier,
    teamIdentifier: config.teamIdentifier,
    serialNumber: "touchcard-" + card.id,
    organizationName: card.company_name || card.full_name,
    description: "Carte de visite de " + card.full_name,
    logoText: card.company_name || "TouchCard",
    backgroundColor: "rgb(10,7,3)",
    foregroundColor: "rgb(255,255,255)",
    labelColor: "rgb(215,255,8)",
  });
  pass.type = "generic";
  pass.primaryFields.push({ key: "name", label: card.job_title || "Contact", value: card.full_name });
  if (card.company_name) pass.secondaryFields.push({ key: "company", label: "Entreprise", value: card.company_name });
  if (card.phone) pass.auxiliaryFields.push({ key: "phone", label: "Téléphone", value: card.phone });
  if (card.email) pass.auxiliaryFields.push({ key: "email", label: "E-mail", value: card.email });
  pass.backFields.push(
    { key: "url", label: "Ma carte digitale", value: url, attributedValue: `<a href="${url}">Ouvrir ma carte</a>` },
    ...(card.phone ? [{ key: "backPhone", label: "Téléphone", value: card.phone }] : []),
    ...(card.email ? [{ key: "backEmail", label: "E-mail", value: card.email }] : []),
    ...(card.website ? [{ key: "website", label: "Site web", value: card.website }] : []),
    { key: "powered", label: "Carte NFC", value: "TouchCard" },
  );
  pass.setBarcodes({ message: url + "?source=qr", format: "PKBarcodeFormatQR", messageEncoding: "iso-8859-1", altText: "Scannez pour ouvrir ma carte" });
  return pass.getAsBuffer();
}
