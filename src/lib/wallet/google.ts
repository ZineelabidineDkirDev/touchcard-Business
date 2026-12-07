import { createSign } from "node:crypto";
import { googleWalletConfig, publicSiteUrl, type WalletCard } from "@/lib/wallet/config";

const b64url = (input: string | Buffer) => Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const text = (value: string) => ({ defaultValue: { language: "fr", value } });

/** Lien « Ajouter à Google Wallet » (JWT signé avec le compte de service) pour une carte publiée. */
export function googleWalletSaveUrl(card: WalletCard, siteUrl = publicSiteUrl()) {
  const config = googleWalletConfig();
  if (!config) return null;
  const site = siteUrl;
  const url = site + "/p/" + card.slug;
  const classId = config.issuerId + ".touchcard_business_card";
  const objectId = config.issuerId + "." + ("card_" + card.id).replace(/[^\w.-]/g, "_");
  const logo = card.avatar_url && /^https:\/\//.test(card.avatar_url) ? card.avatar_url : site + "/brand/touchcard-wallet-logo.png";
  const genericObject = {
    id: objectId,
    classId,
    state: "ACTIVE",
    cardTitle: text(card.company_name || "TouchCard"),
    header: text(card.full_name),
    ...(card.job_title ? { subheader: text(card.job_title) } : {}),
    hexBackgroundColor: "#0A0703",
    logo: { sourceUri: { uri: logo }, contentDescription: text("Logo") },
    barcode: { type: "QR_CODE", value: url + "?source=qr", alternateText: "Scannez pour ouvrir ma carte" },
    textModulesData: [
      ...(card.phone ? [{ id: "phone", header: "Téléphone", body: card.phone }] : []),
      ...(card.email ? [{ id: "email", header: "E-mail", body: card.email }] : []),
    ],
    linksModuleData: { uris: [
      { id: "card", uri: url, description: "Ouvrir ma carte digitale" },
      ...(card.phone ? [{ id: "tel", uri: "tel:" + card.phone.replace(/\s+/g, ""), description: "Appeler" }] : []),
      ...(card.email ? [{ id: "mail", uri: "mailto:" + card.email, description: "Envoyer un e-mail" }] : []),
      ...(card.website ? [{ id: "web", uri: card.website, description: "Site web" }] : []),
    ] },
  };
  const claims = {
    iss: config.clientEmail,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins: [site],
    payload: { genericClasses: [{ id: classId }], genericObjects: [genericObject] },
  };
  const unsigned = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64url(JSON.stringify(claims));
  const signature = createSign("RSA-SHA256").update(unsigned).sign(config.privateKey);
  return "https://pay.google.com/gp/v/save/" + unsigned + "." + b64url(signature);
}
