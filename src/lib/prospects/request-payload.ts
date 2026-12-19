export type ProspectInput = {
  fullName: string;
  city: string;
  sector: string;
  sectorOther: string;
  /** Métier précis d'un artisan (« Plomberie », « Zellige & tadelakt »…). */
  trade?: string;
  email: string;
  phone: string;
  cardType: string;
  /** Nombre de cartes commandées (1 à 10). */
  quantity?: number;
  reason: string;
  customRequested: boolean;
  brandName: string;
  logoUrl: string;
  businessAddress: string;
  businessPhone: string;
  socialLinks: { platform: string; url: string }[];
  projectNeeds: string[];
  reservationMode: string;
  reservationChannels: string[];
  managementNeeds: string[];
  /** Carte Personnalisée : modèle prêt ou design fourni par le client. */
  designMode?: "template" | "upload" | "";
  coverId?: string;
  /** URLs publiques des fichiers recto / verso (remplies à l'envoi). */
  designFiles?: string[];
};

export type ProspectRequestBody = { request_id: string; prospect: Record<string, unknown> };

/** Vérifie et normalise la demande avant l'appel à la fonction create-prospect-account. */
export function buildProspectRequest(input: ProspectInput, requestId: string):
  | { ok: true; body: ProspectRequestBody; email: string }
  | { ok: false; error: string } {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const isBusinessCard = ["e-business", "service"].includes(input.cardType);
  const isContactOrReviewCard = ["contact", "google-review"].includes(input.cardType);
  const activitySector = isContactOrReviewCard ? input.sector.trim() || (input.cardType === "contact" ? "Personnel" : "Avis Google") : input.sector === "Autre" ? input.sectorOther.trim() || "Autre" : input.sector.trim() + (input.sector === "Artisan & dépannage" && input.trade?.trim() ? " · " + input.trade.trim() : "");
  const brandName = input.brandName.trim() || (isContactOrReviewCard ? fullName : "");
  const selectedProjectNeeds = isBusinessCard ? (input.projectNeeds ?? []).slice(0, 1) : [];

  if (!fullName || !input.city || (isBusinessCard && (!activitySector || !brandName)) || (isContactOrReviewCard && !input.businessAddress.trim()) || !email || !phone || !input.cardType) {
    return { ok: false, error: "Veuillez compléter tous les champs obligatoires." };
  }
  if (input.sector.includes("|")) {
    return { ok: false, error: "Un seul domaine professionnel peut être sélectionné." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Veuillez saisir une adresse e-mail valide." };
  }

  return {
    ok: true,
    email,
    body: {
      request_id: requestId,
      prospect: {
        full_name: fullName,
        city: input.city.trim(),
        activity_sector: activitySector,
        email,
        phone,
        card_type: input.cardType,
        quantity: Math.min(10, Math.max(1, Math.round(Number(input.quantity ?? 1)) || 1)),
        reason: input.reason.trim() || null,
        customization_requested: input.cardType === "service" || input.customRequested,
        brand_name: brandName || null,
        logo_url: input.cardType === "service" || input.customRequested ? input.logoUrl.trim() || null : null,
        business_address: input.businessAddress.trim() || null,
        business_phone: input.businessPhone.trim() || null,
        social_links: (input.socialLinks ?? []).filter((item) => item.url.trim()).map((item) => ({ platform: item.platform, url: item.url.trim() })),
        project_needs: { selected: selectedProjectNeeds, reservation_mode: selectedProjectNeeds.length ? input.reservationMode || null : null, reservation_channels: selectedProjectNeeds.length ? (input.reservationChannels ?? []).slice(0, 10) : [], management_needs: selectedProjectNeeds.length ? (input.managementNeeds ?? []).slice(0, 20) : [], design: input.cardType === "service" && input.designMode ? { mode: input.designMode, cover_id: input.designMode === "template" ? input.coverId || null : null, files: input.designMode === "upload" ? (input.designFiles ?? []).slice(0, 2) : [] } : null },
      },
    },
  };
}

const GENERIC_ERROR = "La création du compte et l'enregistrement de la demande ont échoué. Veuillez réessayer.";

/** Lit le message renvoyé par la fonction, y compris sur une réponse non-2xx (data est alors null). */
export async function readFunctionFailure(data: unknown, error: unknown): Promise<{ code?: string; message: string; status?: number }> {
  let details = (data ?? null) as { code?: string; error?: string; message?: string } | null;
  const context = (error as { context?: unknown } | null)?.context;
  const status = context instanceof Response ? context.status : undefined;
  if (!details && context instanceof Response) {
    details = await context.clone().json().catch(() => null);
  }
  if (details?.code === "EMAIL_ALREADY_REGISTERED") {
    return { code: details.code, status, message: "Cette adresse possède déjà un compte TouchCard. Connectez-vous avec ce compte avant de déposer une nouvelle demande." };
  }
  if (details?.error) return { code: details.code, status, message: details.error };
  if (details?.message) return { code: details.code, status, message: GENERIC_ERROR + " (réf. " + [status, details.message].filter(Boolean).join(" · ") + ")" };
  // Requête bloquée avant d'atteindre la fonction (site non autorisé par la fonction, réseau, pare-feu).
  if ((error as { name?: string } | null)?.name === "FunctionsFetchError") {
    return { code: "FETCH_FAILED", message: "Impossible de joindre le service d'inscription depuis cette adresse du site. Vérifiez votre connexion ou réessayez depuis le site officiel. (réf. FunctionsFetchError)" };
  }
  // Erreur de la plateforme (fonction absente, démarrage impossible, réseau) : message générique + référence.
  const ref = details?.code || (status ? "HTTP " + status : (error as { name?: string } | null)?.name);
  return { code: details?.code, status, message: ref ? GENERIC_ERROR + " (réf. " + ref + ")" : GENERIC_ERROR };
}
