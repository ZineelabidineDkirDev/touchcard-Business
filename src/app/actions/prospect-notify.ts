"use server";

import { after } from "next/server";
import { currentSiteUrl } from "@/lib/site-url";
import { notifyAdminNewProspect } from "@/lib/email/new-prospect";

/** Appelée par le formulaire « Devenir client » après l'enregistrement : e-mail à l'administrateur TouchCard. */
export async function notifyNewProspectRequest(requestId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId)) return;
  const origin = await currentSiteUrl();
  after(() => notifyAdminNewProspect(requestId, origin));
}
