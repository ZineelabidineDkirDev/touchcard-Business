import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://touchcard-three.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function validEmail(value: string) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Une date « locale » sans fuseau (champ datetime-local) est l'heure du Maroc, pas l'heure UTC.
function casablancaLocalToDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!m) return new Date(value);
  const desired = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  let guess = new Date(desired);
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(guess);
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value || 0);
    const observed = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    guess = new Date(guess.getTime() + desired - observed);
  }
  return guess;
}

// Règles de gestion des métiers créatifs : copie de src/lib/cards/sector-rules.ts (garder en phase).
const CRAFT_PATTERNS: [string, RegExp][] = [
  ["photographer", /photograph|photo ?studio|studio photo|videaste|videograph|cameraman/],
  ["pastry", /patisser|\bpastry\b|gateau|cake ?design|chocolatier|chocolaterie|confiser|boulangerie/],
  ["crafts", /artisanat|artisan d.?art|poterie|ceramiste|ceramique|zellige|tapis|tissage|maroquin|travail du cuir|bijout|bijoux|dinanderie|ebeniste|marqueterie|broderie|vannerie|savon artisanal|caftan|tadelakt|fait main|handmade|\bcrafts\b/],
  ["musician", /musicien|chanteu|\bdj\b|groupe de musique|orchestre|rappeu|\brap\b|chorale|\bmusician\b|compositeu|beatmaker|gnawa|chaabi/],
  ["artist", /artiste|\bartist\b|calligraph|sculpt|illustrat|galerie d.?art|art plastique|plasticien|tatoueu/],
];
const CRAFT_LEAD_HOURS: Record<string, { order?: number; booking?: number }> = {
  photographer: { booking: 48 },
  pastry: { order: 24 },
  artist: { booking: 72 },
  musician: { booking: 72 },
  crafts: {},
};
function detectCraft(text: string, selected: string[]) {
  const direct = ["photographer", "pastry", "artist", "musician", "crafts"].find((id) => selected.includes(id));
  if (!direct && /artisan & depannage|artisan du batiment/.test(text)) return null;
  return direct ?? CRAFT_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

// --- Notification WhatsApp automatique (API WhatsApp Cloud de Meta) ---
// Inactive tant que les secrets WHATSAPP_TOKEN et WHATSAPP_PHONE_NUMBER_ID ne sont pas définis.
function whatsappNumber(raw: unknown) {
  let digits = String(raw ?? "").replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (/^0[5-7]\d{8}$/.test(digits)) digits = "212" + digits.slice(1);
  return /^\d{8,15}$/.test(digits) ? digits : "";
}
function templateText(value: string, max = 700) {
  // Meta refuse les retours à la ligne et les longues suites d'espaces dans les variables.
  const clean = value.replace(/\s*\n\s*/g, " · ").replace(/\s{2,}/g, " ").trim();
  return (clean.length > max ? clean.slice(0, max - 1) + "…" : clean) || "—";
}
function formatDisplayDate(raw: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(raw);
  if (!m) return "";
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const day = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return m[4] ? day + " à " + m[4] + ":" + m[5] : day;
}
async function sendWhatsAppNotification(to: string, params: string[]) {
  const token = Deno.env.get("WHATSAPP_TOKEN");
  const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
  if (!token || !phoneNumberId || !to) return false;
  try {
    const response = await fetch("https://graph.facebook.com/v21.0/" + phoneNumberId + "/messages", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: Deno.env.get("WHATSAPP_TEMPLATE") || "nouvelle_demande",
          language: { code: Deno.env.get("WHATSAPP_TEMPLATE_LANG") || "fr" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) console.error("WhatsApp notification failed", response.status, await response.text());
    return response.ok;
  } catch (error) {
    console.error("WhatsApp notification error", error);
    return false;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const rawBody = await req.text();
    if (rawBody.length > 12000) return json({ error: "La demande est trop volumineuse." }, 413);
    const body = JSON.parse(rawBody);
    const requestType = String(body.request_type ?? "");
    if (!["order", "booking", "quote"].includes(requestType)) return json({ error: "Type de demande invalide." }, 400);

    const customerName = String(body.customer_name ?? "").trim().slice(0, 160);
    const customerPhone = String(body.customer_phone ?? "").trim().slice(0, 40);
    const customerEmail = String(body.customer_email ?? "").trim().toLowerCase().slice(0, 254);
    const message = String(body.message ?? "").trim().slice(0, 2000);
    const cardSlug = String(body.card_slug ?? "").trim().slice(0, 80);
    if (customerName.length < 2 || customerPhone.length < 6 || !validEmail(customerEmail) || !cardSlug) {
      return json({ error: "Veuillez renseigner votre nom, un téléphone valide et une adresse e-mail correcte." }, 400);
    }
    if (requestType === "quote" && message.length < 8) return json({ error: "Décrivez brièvement votre besoin pour demander un devis." }, 400);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const forwardedFor = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const clientIp = forwardedFor || req.headers.get("x-real-ip") || "unknown";
    const ipHash = await sha256(clientIp + ":" + (Deno.env.get("SUPABASE_ANON_KEY") ?? ""));
    const { data: allowed, error: rateError } = await admin.rpc("consume_workspace_request_rate_limit", {
      p_ip_hash: ipHash, p_limit: 12, p_window_seconds: 3600,
    });
    if (rateError || allowed !== true) return json({ error: "Trop de demandes ont été envoyées depuis cette connexion. Réessayez plus tard." }, 429);

    const { data: card, error: cardError } = await admin.from("cards")
      .select("id,organization_id,slug,is_published,phone,public_fields")
      .eq("slug", cardSlug).eq("is_published", true).maybeSingle();
    if (cardError || !card) return json({ error: "Cette carte n'est pas disponible." }, 404);

    // Abonnement annuel de l'espace expiré depuis plus de 15 jours : plus de commandes / réservations / devis.
    const { data: subscription } = await admin.from("subscriptions").select("current_period_end")
      .eq("organization_id", card.organization_id).eq("plan_code", "espace").maybeSingle();
    if (subscription?.current_period_end && new Date(subscription.current_period_end).getTime() + 15 * 86_400_000 < Date.now()) {
      return json({ error: "Les demandes en ligne de cet établissement sont momentanément suspendues. Contactez-le directement par téléphone ou WhatsApp." }, 403);
    }

    const { data: organization, error: organizationError } = await admin.from("organizations")
      .select("workspace_config").eq("id", card.organization_id).maybeSingle();
    if (organizationError || !organization) return json({ error: "Espace client introuvable." }, 404);
    const config = (organization.workspace_config ?? {}) as {
      version?: number;
      modules?: string[];
      original_client_choices?: { activity_sector?: string; project_needs?: { selected?: string[] } };
    };
    const modules = Array.isArray(config.modules) ? config.modules : [];
    const requiredModule = requestType === "order" ? "orders" : requestType === "booking" ? "bookings" : "quote_requests";
    const selectedNeeds = config.original_client_choices?.project_needs?.selected ?? [];
    const sectorIntent = [config.original_client_choices?.activity_sector ?? "", ...selectedNeeds].join(" ")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const isBeauty = /beaute|cosmetique|esthetique|spa|hammam|coiffure|onglerie|maquillage|institut de beaute|massage/.test(sectorIntent);
    const sectorBookingAllowed = requestType === "booking" && isBeauty;
    if (config.version && !modules.includes(requiredModule) && !sectorBookingAllowed) return json({ error: "Cette fonctionnalité n'est pas activée pour cette carte." }, 403);

    const industry = String(((card.public_fields ?? {}) as Record<string, unknown>).industry ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const craft = detectCraft(sectorIntent + " " + industry, selectedNeeds.map(String));
    const leadHours = craft ? CRAFT_LEAD_HOURS[craft]?.[requestType === "order" ? "order" : "booking"] : undefined;
    // Pâtisserie : la date de retrait / livraison est obligatoire pour une commande.
    const orderNeedsDate = requestType === "order" && craft === "pastry";

    let requestedAt: string | null = null;
    if (requestType === "booking" || (requestType === "order" && (orderNeedsDate || body.requested_at))) {
      const date = casablancaLocalToDate(String(body.requested_at ?? "").trim());
      if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now() || date.getTime() > Date.now() + 365 * 24 * 60 * 60 * 1000) {
        return json({ error: requestType === "order" ? "Choisissez une date de retrait ou de livraison future valide." : "Choisissez une date de rendez-vous future valide." }, 400);
      }
      // Délai minimum du métier (15 min de tolérance pour le temps passé à remplir la fiche).
      if (leadHours && date.getTime() < Date.now() + (leadHours - 0.25) * 60 * 60 * 1000) {
        return json({ error: requestType === "order"
          ? "Les commandes se passent au moins " + leadHours + " h à l’avance. Choisissez une date plus tardive."
          : "Les réservations se font au moins " + leadHours + " h à l’avance. Choisissez une date plus tardive." }, 400);
      }
      requestedAt = date.toISOString();
    }

    const requestedItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
    let snapshots: { product_id: string; name: string; quantity: number; unit_price: number; line_total: number }[] = [];
    let total = 0;
    if (requestType === "order" || (requestType === "booking" && requestedItems.length > 0)) {
      if (!requestedItems.length) return json({ error: "Ajoutez au moins un élément." }, 400);
      const quantities = new Map<string, number>();
      for (const item of requestedItems) {
        const id = String(item.product_id ?? "");
        const quantity = Number(item.quantity);
        if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return json({ error: "Quantité ou article invalide." }, 400);
        quantities.set(id, Math.min(20, (quantities.get(id) ?? 0) + quantity));
      }
      const ids = [...quantities.keys()];
      const { data: catalogProducts, error: productsError } = await admin.from("products")
        .select("id,name,price,currency").eq("organization_id", card.organization_id).eq("is_active", true).in("id", ids);
      // Plats du menu (restaurants, snacks) et prestations : enregistrés dans business_catalog_items.
      const missing = ids.filter((id) => !(catalogProducts ?? []).some((p) => p.id === id));
      const { data: menuItems, error: menuError } = missing.length
        ? await admin.from("business_catalog_items").select("id,name,price,currency,item_type,capacity,metadata")
          .eq("organization_id", card.organization_id).eq("is_active", true).in("item_type", ["menu", "service", "track", "event"]).in("id", missing)
        : { data: [], error: null };
      // Musique : un album se commande s'il a un prix ; un billet seulement pour un événement à venir,
      // dans la limite des places (billets déjà demandés, hors commandes annulées ou refusées).
      for (const item of menuItems ?? []) {
        if (item.item_type === "track" && !(Number(item.price) > 0)) return json({ error: "Ce titre n'est pas en vente." }, 409);
        if (item.item_type !== "event") continue;
        if (requestType !== "order") return json({ error: "Les billets se prennent avec « Acheter billets ou albums »." }, 400);
        const startsAt = casablancaLocalToDate(String((item.metadata as Record<string, unknown> | null)?.starts_at ?? ""));
        if (!Number.isFinite(startsAt.getTime()) || startsAt.getTime() < Date.now()) return json({ error: "Cet événement est passé : la billetterie est fermée." }, 409);
        if (item.capacity) {
          const { data: sold } = await admin.from("workspace_requests").select("items")
            .eq("card_id", card.id).eq("request_type", "order").not("status", "in", "(cancelled,rejected)");
          const already = (sold ?? []).reduce((sum, row) => sum + (Array.isArray(row.items) ? row.items : [])
            .filter((line: { product_id?: string }) => line?.product_id === item.id)
            .reduce((n: number, line: { quantity?: number }) => n + Number(line?.quantity ?? 0), 0), 0);
          const wanted = quantities.get(item.id) ?? 0;
          if (already + wanted > item.capacity) {
            const left = Math.max(0, item.capacity - already);
            return json({ error: left ? "Il ne reste que " + left + " billet" + (left > 1 ? "s" : "") + " pour « " + item.name + " »." : "« " + item.name + " » est complet." }, 409);
          }
        }
      }
      const products = [...(catalogProducts ?? []), ...(menuItems ?? []).map(({ id, name, price, currency }) => ({ id, name, price, currency }))];
      if (productsError || menuError || products.length !== quantities.size) return json({ error: "Un article sélectionné n'est plus disponible." }, 409);
      snapshots = products.map((product) => {
        const quantity = quantities.get(product.id) ?? 1;
        const unitPrice = Number(product.price);
        const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
        total += lineTotal;
        return { product_id: product.id, name: product.name, quantity, unit_price: unitPrice, line_total: lineTotal };
      });
      total = Math.round(total * 100) / 100;
    }

    const { data: request, error: insertError } = await admin.from("workspace_requests").insert({
      organization_id: card.organization_id,
      card_id: card.id,
      request_type: requestType,
      customer_name: customerName,
      customer_email: customerEmail || null,
      customer_phone: customerPhone,
      message,
      requested_at: requestedAt,
      items: snapshots,
      total,
      currency: "MAD",
      status: "pending",
      source: "public_card",
    }).select("id,created_at").single();
    if (insertError?.code === "23P01") {
      return json({
        ok: false,
        code: "SLOT_UNAVAILABLE",
        error: "Ce créneau vient d’être réservé ou n’est plus disponible. Choisissez une autre date ou un autre horaire.",
      });
    }
    if (insertError || !request) {
      console.error("Public workspace request insert failed", insertError);
      return json({ ok: false, error: "La demande n'a pas pu être enregistrée. Réessayez." }, 500);
    }
    const fields = (card.public_fields ?? {}) as Record<string, unknown>;
    const businessWhatsApp = whatsappNumber(fields.whatsapp || card.phone);
    const isTable = requestType === "booking" && /^Table pour /.test(message);
    const label = requestType === "order" ? "Nouvelle commande" : isTable ? "Nouvelle réservation de table" : requestType === "booking" ? "Nouvelle demande de rendez-vous" : "Nouvelle demande de devis";
    const details = [
      requestType === "booking" || requestedAt ? (requestType === "order" ? "Retrait / livraison : " : "Date : ") + (formatDisplayDate(String(body.requested_at ?? "")) || "à préciser") : "",
      ...snapshots.map((item) => item.quantity + " × " + item.name + " (" + item.line_total + " DH)"),
      snapshots.length ? "Total : " + total + " DH" : "",
    ].filter(Boolean).join("\n");
    const whatsappSent = await sendWhatsAppNotification(businessWhatsApp, [
      label,
      templateText(details || "Voir le message"),
      templateText(customerName, 160),
      templateText(customerPhone, 40),
      templateText(message || "Aucune"),
    ]);
    return json({ ok: true, request_id: request.id, created_at: request.created_at, total, currency: "MAD", whatsapp_sent: whatsappSent });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unexpected error" }, 400);
  }
});
