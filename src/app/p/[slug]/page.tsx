import { Suspense } from "react";
import { coverSrc, getCardCover } from "@/lib/cards/card-covers";
import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { createClient as createPublicClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadPublicCardConfig } from "@/lib/cards/public-config";
import { getServiceChoice } from "@/lib/cards/service-choice-registry";
import { PublicCardTracker, TrackedPublicLink } from "@/components/cards/public-card-tracker";
import { PublicWorkspaceRequestForms, type AvailabilityRule } from "@/components/cards/public-workspace-request-forms";
import { bookingUiFromSections, sanitizeSectionBlocks } from "@/lib/cards/section-blocks";
import { PublicBusinessModules } from "@/components/cards/public-business-modules";
import { PublicCreativeShowcase, type CreativeItem } from "@/components/cards/public-creative-showcase";
import { CRAFT_RULES, LEAD_HOURS, detectCraftSector, type CraftSector } from "@/lib/cards/sector-rules";
import { detectArtisanTrade } from "@/lib/cards/artisan-trades";
import { PublicIndustryModules } from "@/components/cards/public-industry-modules";
import { PublicRealEstateProjects } from "@/components/cards/public-real-estate";
import { PublicCardShare } from "@/components/cards/public-card-share";
import { PublicWalletButtons } from "@/components/cards/public-wallet-buttons";
import { appleWalletConfig, googleWalletConfig } from "@/lib/wallet/config";
import { PublicIcon, PublicSection, SocialGlyph, onAccentColor, openingStatus, type PublicIconName } from "@/components/cards/public-card-ui";
import { currentSiteUrl } from "@/lib/site-url";
import { loadPublicCardContact } from "@/lib/cards/public-contact";
import { looksLikeUrl, socialFromUrl } from "@/lib/cards/address";

type PublicFields = { nfc_display_code?: string; tagline?: string; location?: string; hours?: string; whatsapp?: string; company_phone?: string; company_email?: string; company_address?: string; industry?: string; custom_fields?: { key: string; label: string; value: string; visible: boolean }[] };
type PublicLink = { id: string; label: string; url: string; kind: string };
type PublicCatalogItem = { id: string; name: string; description: string | null; price: number; currency: string; image_url: string | null };
type PublicRentalVehicle = { id: string; brand: string; model: string; category: string; model_year: number | null; seats: number; transmission: string; fuel_type: string; daily_rate: number; currency: string; description: string | null; image_url: string | null; base_location_id: string | null };
type PublicIndustryLocation = { id: string; name: string; city: string | null; address: string | null };
type PublicPractitioner = { id: string; full_name: string; professional_title: string | null; specialty: string | null; biography: string | null; avatar_url: string | null; languages: string[] };
type PublicHealthcareService = { id: string; name: string; specialty: string | null; description: string | null; duration_minutes: number; price: number | null; currency: string; consultation_mode: string; image_url: string | null; practitioner_id: string | null };
type PublicHealthcareAvailability = { id: string; practitioner_id: string; day_of_week: number | null; specific_date: string | null; starts_at: string; ends_at: string; slot_minutes: number };

// Aperçu du lien (WhatsApp, Messenger, SMS…) : nom, métier et photo du titulaire de la carte.
async function cardPreview(slug: string) {
  "use cache";
  cacheLife("minutes");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const { data } = await createPublicClient(url, key, { auth: { persistSession: false } })
    .from("cards").select("full_name,job_title,company_name,bio,avatar_url,cover_url")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const card = await cardPreview(slug);
  // Carte inconnue : vraie erreur 404 (les métadonnées sont calculées avant la page pour Google et les aperçus de lien).
  if (!card) notFound();
  const role = [card.job_title, card.company_name].filter(Boolean).join(" · ");
  const title = role ? `${card.full_name} — ${role}` : card.full_name;
  const description = (card.bio?.trim() || `Carte de visite digitale de ${card.full_name}. Enregistrez le contact, appelez ou écrivez en un geste.`).slice(0, 180);
  const image = card.avatar_url || card.cover_url || undefined;
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "profile", siteName: "TouchCard Business", images: image ? [{ url: image }] : undefined },
    twitter: { card: image ? "summary" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default function PublicCardPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  return <Suspense fallback={<PublicCardLoading />}><PublicCardContent params={params} searchParams={searchParams} /></Suspense>;
}

async function PublicCardContent({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  await connection();
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: cardRow } = await supabase.from("cards")
    .select("id,organization_id,slug,full_name,job_title,company_name,bio,website,avatar_url,cover_url,theme,public_fields,public_settings")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  if (!cardRow) notFound();
  const card = { ...cardRow, ...(await loadPublicCardContact(supabase, slug)) };

  const { data: links } = await supabase.from("card_links")
    .select("id,label,url,kind").eq("card_id", card.id).order("position");
  const theme = (card.theme ?? {}) as Record<string, unknown>;
  const template = String(theme.template ?? "contact");
  const accent = typeof theme.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(theme.accent) ? theme.accent : "#D7FF08";
  const themeCover = getCardCover(typeof theme.cover_id === "string" ? theme.cover_id : null);
  const headerCover = card.cover_url || (themeCover ? coverSrc(themeCover.id) : null);
  const textColor = typeof theme.text_color === "string" && /^#[0-9a-fA-F]{6}$/.test(theme.text_color) ? theme.text_color : "#0A0703";
  const workspaceConfig = (await loadPublicCardConfig(supabase, card)) as {
    version?: number;
    modules?: string[];
    ai_suggestions?: { profile_draft?: { categories?: string[]; suggested_buttons?: { kind: string; label: string; enabled: boolean }[] } | null } | null;
    module_settings?: Record<string, Record<string, string | boolean>>;
    original_client_choices?: { project_needs?: { selected?: string[]; management_needs?: string[]; reservation_mode?: string | null; reservation_channels?: string[] } | null; activity_sector?: string; city?: string };
  };
  // Modules : configuration de l'espace, sinon copie enregistrée sur la carte (lisible par tous les visiteurs).
  const themeModules = Array.isArray(theme.modules) ? (theme.modules as unknown[]).map(String) : null;
  const modules: string[] = Array.isArray(workspaceConfig.modules) ? [...workspaceConfig.modules] : themeModules ? [...themeModules] : [];
  if (!Array.isArray(workspaceConfig.modules) && themeModules) workspaceConfig.version = workspaceConfig.version ?? 1;
  // Visiteur non connecté sans accès à la configuration de l'espace : on déduit les modules métier
  // des données publiées. La RLS ne rend ces lignes visibles que si le module est actif sur une carte publiée.
  if (!Array.isArray(workspaceConfig.modules) && !themeModules) {
    const head = { count: "exact" as const, head: true };
    const [health, availability, rental] = await Promise.all([
      supabase.from("healthcare_practitioners").select("id", head).eq("organization_id", card.organization_id),
      supabase.from("healthcare_availability_rules").select("id", head).eq("organization_id", card.organization_id),
      supabase.from("rental_vehicles").select("id", head).eq("organization_id", card.organization_id),
    ]);
    if ((health.count ?? 0) > 0 || (availability.count ?? 0) > 0) modules.push("doctor_appointments");
    if ((rental.count ?? 0) > 0) modules.push("car_rental");
  }
  // Carte E-Contact : uniquement les coordonnées. Les modules métier de l'entreprise
  // (prestations, réservations, catalogue, portfolio…) restent sur ses cartes business.
  if (template === "contact") modules.length = 0;
  const moduleSettings = workspaceConfig.module_settings ?? {};
  const moduleEnabled = (id: string) => modules.includes(id);
  const activitySector = String(workspaceConfig.original_client_choices?.activity_sector ?? (card.public_fields as { industry?: string } | null)?.industry ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const selectedNeed = (workspaceConfig.original_client_choices?.project_needs?.selected ?? []).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Photographe, pâtisserie, artiste, artisanat d'art : règles de gestion dédiées (lib/cards/sector-rules).
  const selectedIds = (workspaceConfig.original_client_choices?.project_needs?.selected ?? []).map(String);
  const craft: CraftSector | null = (["photographer", "pastry", "artist", "musician", "crafts", "veterinary"] as const).find((id) => selectedIds.includes(id))
    ?? detectCraftSector(activitySector, card.job_title, card.company_name);
  const craftRules = craft ? CRAFT_RULES[craft] : null;
  // Abonnement annuel expiré (après 15 jours de grâce) : la carte reste visible, mais plus de commandes / réservations / devis.
  const { data: businessOpenRaw } = await supabase.rpc("touchcard_public_business_open", { p_slug: card.slug });
  const businessOpen = businessOpenRaw !== false;
  // Un photographe qui a choisi sa formule métier (réservations / devis) n'est plus un simple portfolio.
  const isCreativeProfile = /designer|design graphique|graphiste|photographe|photography/.test(activitySector)
    && !(craft === "photographer" && (modules.includes("bookings") || modules.includes("quote_requests")));
  const isEcommerce = template === "e-business" && (
    /e.?commerce|commerce en ligne|boutique en ligne|vente en ligne/.test(activitySector)
    || /boutique en ligne|vente en ligne|e.?commerce|commerce en ligne|catalogue de produits|commande de produits/.test(selectedNeed)
  );
  const isTraining = /formation|centre de formation|ecole|enseignement|coaching|cours/.test(activitySector);
  const isHealth = /sante|medical|medecin|dentiste|clinique|cabinet medical|kinesitherapie|bien.?etre/.test(activitySector) && !/beaute|coiffure|barb|esthetique|spa|onglerie/.test(activitySector);
  const isHospitality = /hotel|riad|ryad|dar diafa|dar d.?hotes|maison d.?hotes|chambres? d.?hotes|gite|hebergement|residence touristique|auberge|kasbah/.test(activitySector) || /accommodation/.test(selectedNeed) || modules.includes("room_catalog");
  const isRealEstate = /immobilier|agence immobiliere|promotion immobiliere|location immobiliere/.test(activitySector) || /real_estate/.test(selectedNeed);
  const supportsBusinessCatalog = ["service", "e-business"].includes(template);
  const isBeauty = supportsBusinessCatalog && /beaute|cosmetique?s?|cosmetics?|esthetique|spa|hammam|salon de coiffure|coiffure|onglerie|maquillage|institut de beaute|massage|barber|barbier|barbershop/.test(activitySector + " " + selectedNeed);
  const cardIdentity = [card.job_title, card.company_name, card.full_name].filter(Boolean).join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const isBarber = /barber|barbier|barbershop/.test(activitySector + " " + selectedNeed + " " + cardIdentity);
  // Centre de formation (adultes) plutôt qu'école : pas d'élève mineur ni de parent à demander.
  const isAdultTraining = /formation|training|coaching|cours|academy|academie/.test(activitySector + " " + selectedNeed + " " + cardIdentity) && !/ecole|scolaire|primaire|college|lycee|creche|maternelle|school/.test(activitySector + " " + selectedNeed + " " + cardIdentity);
  const isArtisan = /artisan & depannage|artisan du batiment|menuis|plomb|electric|peintre|peinture|macon|carrel|serrur|climatis|renovation|batiment|travaux|depannage|vitrier|aluminium|bricol|\bartisan\b/.test(activitySector + " " + selectedNeed + " " + cardIdentity) && !craft;
  // Artisan : son métier (plomberie, zellige, menuiserie…) adapte la carte.
  const artisanTrade = isArtisan ? detectArtisanTrade(activitySector, card.job_title, card.company_name) : null;
  const isRestaurant = supportsBusinessCatalog && /restaurant|restauration|cafe|coffee shop|snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|salon de the|traiteur|pizzeria|boulangerie|patisserie/.test(activitySector + " " + selectedNeed) && !craft;
  const hasRoomCatalog = modules.includes("room_catalog");
  const profileDraft = workspaceConfig.ai_suggestions?.profile_draft;
  const originalNeeds = workspaceConfig.original_client_choices?.project_needs;
  const selectedServices = Array.isArray(originalNeeds?.selected)
    ? originalNeeds.selected.map((value) => { const id = String(value).trim(); return getServiceChoice(id)?.label ?? id; }).filter(Boolean).slice(0, 12)
    : [];
  const profileCategories = Array.isArray(profileDraft?.categories)
    ? profileDraft.categories.map((value) => String(value).trim()).filter(Boolean).slice(0, 8)
    : [];
  const showCatalog = !isCreativeProfile && supportsBusinessCatalog && (!workspaceConfig.version ? (["service", "e-business"].includes(template) || isBeauty || isRestaurant || isRealEstate) : (moduleEnabled("service_catalog") || moduleEnabled("room_catalog") || moduleEnabled("product_catalog")));
  const visibilitySettings = (card.public_settings ?? {}) as Record<string, boolean>;
  const galleryEnabled = template !== "contact" && (isCreativeProfile || !workspaceConfig.version || moduleEnabled("gallery"));
  // Immobilier : on ne « commande » pas un bien. Le bouton Commander reste réservé aux vraies boutiques.
  const allowOrders = businessOpen && !isCreativeProfile && template !== "contact" && !(isRealEstate && !isEcommerce) && (workspaceConfig.version ? moduleEnabled("orders") : template === "e-business" && isEcommerce && moduleEnabled("orders")) && visibilitySettings.show_orders !== false && (craftRules ? craftRules.allowOrders : true);
  const allowBookings = businessOpen && !isCreativeProfile && template !== "contact" && (moduleEnabled("bookings") || (!workspaceConfig.version && isBeauty)) && visibilitySettings.show_bookings !== false && (craftRules ? craftRules.allowBookings : true);
  const allowQuotes = businessOpen && !isCreativeProfile && template !== "contact" && moduleEnabled("quote_requests") && visibilitySettings.show_quotes !== false;
  const { data: catalogItems } = showCatalog
    ? await supabase.from("products").select("id,name,description,price,currency,image_url")
      .eq("organization_id", card.organization_id).eq("is_active", true).order("created_at", { ascending: false }).limit(24)
    : { data: [] as PublicCatalogItem[] };
  const { data: catalogDocument } = showCatalog
    ? await supabase.from("organization_catalog_documents").select("file_url,file_name")
      .eq("organization_id", card.organization_id).maybeSingle()
    : { data: null as { file_url: string; file_name: string } | null };
  const { data: businessModuleCatalog } = (moduleEnabled("service_catalog") || moduleEnabled("room_catalog"))
    ? await supabase.from("business_catalog_items").select("id,item_type,name,description,price,currency,duration_minutes,capacity,image_url")
      .eq("organization_id", card.organization_id).eq("is_active", true).in("item_type", ["service", "menu", "room"]).order("display_order").limit(40)
    : { data: [] as { id: string; item_type: string; name: string; description: string | null; price: number; currency: string; duration_minutes: number | null; capacity: number | null }[] };
  // Portfolio (projets) et musique (titres, albums, événements) : éléments « project / track / event » du catalogue.
  const creativeTypes = [...(moduleEnabled("gallery") ? ["project"] : []), ...(moduleEnabled("music") ? ["track", "event"] : [])];
  const { data: creativeRows } = creativeTypes.length
    ? await supabase.from("business_catalog_items").select("id,item_type,name,description,price,currency,capacity,image_url,metadata")
      .eq("organization_id", card.organization_id).eq("is_active", true).in("item_type", creativeTypes).order("display_order").order("created_at", { ascending: false }).limit(60)
    : { data: [] as CreativeItem[] };
  const { data: ticketsSold } = moduleEnabled("music")
    ? await supabase.rpc("touchcard_public_tickets_sold", { p_slug: card.slug })
    : { data: [] as { item_id: string; sold: number }[] };
  const nowLocal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()).replace(" ", "T");
  const creativeItems: CreativeItem[] = ((creativeRows ?? []) as CreativeItem[])
    .filter((item) => item.item_type !== "event" || String(item.metadata?.starts_at ?? "") >= nowLocal)
    .map((item) => ({ ...item, price: Number(item.price), sold: (Array.isArray(ticketsSold) ? ticketsSold : []).find((row: { item_id: string }) => row.item_id === item.id)?.sold ?? 0 }))
    .sort((a, b) => a.item_type === "event" && b.item_type === "event" ? String(a.metadata?.starts_at).localeCompare(String(b.metadata?.starts_at)) : 0);
  // Réservation par créneaux (coiffure, beauté, séances) : horaires du pro et créneaux déjà demandés.
  const slotBooking = (isBeauty || Boolean(craftRules?.bookingRequiresItem)) && moduleEnabled("bookings") && moduleEnabled("availability_calendar");
  const { data: availabilityRules } = slotBooking
    ? await supabase.from("business_availability_rules").select("day_of_week,specific_date,starts_at,ends_at,slot_minutes,capacity,is_available")
      .eq("organization_id", card.organization_id).limit(80)
    : { data: [] as AvailabilityRule[] };
  const { data: bookedSlots } = slotBooking && (availabilityRules ?? []).length
    ? await supabase.rpc("touchcard_public_booked_slots", { p_slug: card.slug, p_from: new Date().toISOString(), p_to: new Date(new Date().getTime() + 15 * 86400000).toISOString() })
    : { data: [] as { slot: string; taken: number }[] };
  const { data: gymPlans } = moduleEnabled("gym_registration")
    ? await supabase.from("gym_membership_plans").select("id,name,description,price,currency,duration_days,benefits")
      .eq("organization_id", card.organization_id).eq("is_active", true).order("display_order").limit(20)
    : { data: [] as { id: string; name: string; description: string | null; price: number; currency: string; duration_days: number; benefits: string[] }[] };
  const { data: schoolPrograms } = moduleEnabled("school_registration")
    ? await supabase.from("school_programs").select("id,title,description,duration_label,price,currency,start_date,end_date")
      .eq("organization_id", card.organization_id).eq("is_active", true).order("display_order").limit(20)
    : { data: [] as { id: string; title: string; description: string | null; duration_label: string | null; price: number | null; currency: string; start_date: string | null; end_date: string | null }[] };

  const { data: rentalVehicles } = moduleEnabled("car_rental")
    ? await supabase.from("rental_vehicles").select("id,brand,model,category,model_year,seats,transmission,fuel_type,daily_rate,currency,description,image_url,base_location_id")
      .eq("organization_id", card.organization_id).eq("is_active", true).eq("is_published", true).limit(20)
    : { data: [] as PublicRentalVehicle[] };
  const { data: rentalLocations } = moduleEnabled("car_rental")
    ? await supabase.from("rental_locations").select("id,name,city,address")
      .eq("organization_id", card.organization_id).eq("is_active", true).eq("is_public", true).limit(20)
    : { data: [] as PublicIndustryLocation[] };
  const { data: healthcarePractitioners } = moduleEnabled("doctor_appointments")
    ? await supabase.from("healthcare_practitioners").select("id,full_name,professional_title,specialty,biography,avatar_url,languages")
      .eq("organization_id", card.organization_id).eq("is_active", true).eq("is_public", true).limit(30)
    : { data: [] as PublicPractitioner[] };
  // Santé : pas de liste de prestations sur la carte, le patient demande simplement un rendez-vous.
  const healthcareServices: PublicHealthcareService[] = [];
  const { data: healthcareLocations } = moduleEnabled("doctor_appointments")
    ? await supabase.from("healthcare_locations").select("id,name,city,address")
      .eq("organization_id", card.organization_id).eq("is_active", true).eq("is_public", true).limit(20)
    : { data: [] as PublicIndustryLocation[] };
  const { data: healthcareAvailability } = moduleEnabled("doctor_appointments")
    ? await supabase.from("healthcare_availability_rules").select("id,practitioner_id,day_of_week,specific_date,starts_at,ends_at,slot_minutes")
      .eq("organization_id", card.organization_id).eq("is_available", true).order("day_of_week").limit(40)
    : { data: [] as PublicHealthcareAvailability[] };
  const rawFields = (card.public_fields ?? {}) as PublicFields & { google_review_url?: string };
  // Lien saisi à la place de l'adresse : on ne l'affiche pas comme adresse (ni sur le plan) ;
  // si c'est un réseau social absent des liens de la carte, il rejoint les réseaux sociaux.
  const misplacedSocial = [rawFields.company_address, rawFields.location].filter(looksLikeUrl).map((v) => socialFromUrl(String(v))).find(Boolean) ?? null;
  const fields = {
    ...rawFields,
    location: looksLikeUrl(rawFields.location) ? "" : rawFields.location,
    company_address: looksLikeUrl(rawFields.company_address) ? "" : rawFields.company_address,
  };
  const sections = template === "contact" ? [] : sanitizeSectionBlocks((card.public_fields as Record<string, unknown> | null)?.sections).filter((section) => section.enabled);
  const bookingUi = bookingUiFromSections(sections);
  const settings = (card.public_settings ?? {}) as Record<string, boolean>;
  const source = query.source === "nfc" ? "nfc_scan" : query.source === "qr" ? "qr_scan" : "view";
  const publicSiteUrl = await currentSiteUrl();
  const whatsapp = String(fields.whatsapp ?? "").replace(/[^+\d]/g, "").replace(/^\+/, "");
  const vcardUrl = "/api/cards/" + encodeURIComponent(slug) + "/vcard";
  // The map must point to the exact address entered for this card. Never fall back to a city or company name.
  const exactAddress = (fields.company_address || fields.location || "").trim();
  const mapEmbedUrl = exactAddress ? "https://www.google.com/maps?q=" + encodeURIComponent(exactAddress) + "&output=embed" : null;
  const mapDirectionsUrl = exactAddress ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(exactAddress) : null;
  const cardLinks = [...(links ?? []), ...(misplacedSocial && !(links ?? []).some((l) => l.kind === misplacedSocial.kind) ? [{ id: "address-social", ...misplacedSocial }] : [])];
  const socialLinks = cardLinks.filter((link) => ["instagram", "facebook", "linkedin", "tiktok", "youtube", "x", "pinterest", "whatsapp", "telegram"].includes(link.kind));
  const videoLinks = (links ?? []).filter((link) => link.kind === "youtube");
  const featuredLinks = (links ?? []).filter((link) => template === "contact" ? ["website", "other"].includes(link.kind) : ["calendly", "store", "website", "other"].includes(link.kind));
  const faqFields = (fields.custom_fields ?? []).filter((field) => field.visible && /^(faq|question|q\d)/i.test(field.key + " " + field.label) && field.label && field.value);
  const galleryFields = galleryEnabled && visibilitySettings.show_gallery !== false
    ? (fields.custom_fields ?? []).filter((field) => field.visible && /^(photo|image|galerie|gallery|portfolio)/i.test(field.label.trim()) && /^https?:\/\//i.test(field.value.trim()))
    : [];
  // Le CV est un document indépendant de la galerie : son affichage public ne doit pas dépendre du module "gallery".
  const cvField = visibilitySettings.show_cv !== false
    ? (fields.custom_fields ?? []).find((field) => field.visible && /cv professionnel|^cv$/i.test(field.label.trim()) && /^https?:\/\//i.test(field.value.trim()))
    : null;
  // Le CV est rendu comme un bouton dédié dans "À propos", jamais comme une URL brute dans "Informations".
  const infoFields = (fields.custom_fields ?? []).filter((field) => field.visible && field !== cvField && !/cv professionnel|^cv$/i.test((field.label ?? "").trim()) && !faqFields.includes(field) && !galleryFields.includes(field) && field.label && field.value);

  const cardCode = fields.nfc_display_code?.trim() || `TC-${card.id.slice(0, 8).toUpperCase()}`;
  const cardUrl = publicSiteUrl + "/p/" + card.slug;
  const qrSrc = "https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=0&data=" + encodeURIComponent(cardUrl + "?source=qr");
  const onAccent = onAccentColor(accent);
  // Petite marque d’accent (point du logo, icône contact) : lime quand l’accent est noir.
  const accentMark = accent.toUpperCase() === "#0A0703" ? "#D7FF08" : accent;
  // Icônes réseaux à côté du logo : rond noir + icône lime (ou l’accent clair choisi) ; avec un accent foncé, rond à l’accent + icône blanche.
  const socialBadge = onAccent === "#0A0703" || accent.toUpperCase() === "#0A0703" ? { backgroundColor: "#0A0703", color: accentMark } : { backgroundColor: accent, color: "#FFFFFF" };
  // Les modules métiers posent du texte blanc sur l’accent : avec un accent clair (lime), on leur passe le noir de la charte.
  const moduleAccent = onAccent === "#FFFFFF" ? accent : "#0A0703";
  const status = fields.hours ? openingStatus(fields.hours) : null;
  const displayName = card.company_name || card.full_name;
  const showPhone = settings.show_phone !== false && Boolean(card.phone);
  const showEmail = settings.show_email !== false && Boolean(card.email);
  const showWebsite = settings.show_website !== false && Boolean(card.website);
  const showRequests = businessOpen && !isCreativeProfile && settings.show_request_forms !== false && (allowOrders || allowBookings || allowQuotes || (isEcommerce && showCatalog) || (hasRoomCatalog && allowBookings));
  const bookingLabel = String(bookingUi?.label || craftRules?.bookingLabel || moduleSettings.bookings?.section_title || (isRealEstate ? "Planifier une visite" : isTraining ? "S'inscrire" : isHealth ? "Prendre rendez-vous" : isHospitality ? "Réserver une chambre" : isRestaurant ? "Réserver une table" : isBeauty || isBarber ? "Prendre rendez-vous" : "Réserver"));
  const realEstateProjects = isRealEstate && settings.show_catalog !== false && showCatalog ? (catalogItems ?? []) : [];
  const hasRooms = (businessModuleCatalog ?? []).some((item) => item.item_type === "room");
  // Snack, café, fast-food : on vient pour commander, pas pour réserver une table.
  const isSnack = isRestaurant && /snack|cafeteria|fast.?food|tacos|sandwich|creperie|glacier|coffee|\bcafe\b|salon de the/.test(activitySector + " " + cardIdentity);
  const hasMenu = (businessModuleCatalog ?? []).some((item) => item.item_type === "menu");
  const primary = craftRules && showRequests && (allowOrders || allowBookings || allowQuotes)
    ? { href: allowOrders || allowBookings ? "#demandes" : "#devis", label: allowOrders || allowBookings ? craftRules.primaryLabel : craftRules.quoteLabel, icon: (allowOrders ? "bag" : "calendar") as "bag" | "calendar", external: false }
    : isSnack && hasMenu
    ? { href: "#menu", label: "Voir le menu & commander", icon: "bag" as const, external: false }
    : isHospitality && hasRooms && showRequests && allowBookings
    ? { href: "#chambres", label: "Voir les chambres & réserver", icon: "calendar" as const, external: false }
    : artisanTrade?.emergency && (showPhone || whatsapp)
    ? showPhone
      ? { href: "tel:" + card.phone, label: "Dépannage urgent · Appeler", icon: "phone" as const, external: true }
      : { href: "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent("Bonjour, j’ai besoin d’un dépannage urgent (" + artisanTrade.label.toLowerCase() + ")."), label: "Dépannage urgent · WhatsApp", icon: "whatsapp" as const, external: true }
    : isArtisan && showRequests && allowQuotes
    ? { href: "#devis", label: "Demander un devis gratuit", icon: "file" as const, external: false }
    : realEstateProjects.length > 0
    ? { href: "#projets", label: "Voir nos projets & prix", icon: "calendar" as const, external: false }
    : showRequests && isEcommerce
    ? { href: "#shop", label: "Voir la boutique & commander", icon: "bag" as const, external: false }
    : showRequests && allowBookings
      ? { href: "#demandes", label: bookingLabel, icon: "calendar" as const, external: false }
      : settings.show_request_forms !== false && settings.show_car_rental !== false && !isCreativeProfile && moduleEnabled("car_rental") && (rentalVehicles ?? []).length > 0
        ? { href: "#vehicules", label: "Réserver une voiture", icon: "calendar" as const, external: false }
      : settings.show_request_forms !== false && !isCreativeProfile && moduleEnabled("gym_registration")
        ? { href: "#abonnements", label: "Je m’inscris", icon: "calendar" as const, external: false }
      : settings.show_request_forms !== false && !isCreativeProfile && moduleEnabled("school_registration")
        ? { href: "#programmes", label: isAdultTraining ? "Je m’inscris à une formation" : "Préinscription", icon: "calendar" as const, external: false }
      : whatsapp
        ? { href: "https://wa.me/" + whatsapp, label: "Écrire sur WhatsApp", icon: "whatsapp" as const, external: true }
        : showPhone
          ? { href: "tel:" + card.phone, label: "Appeler", icon: "phone" as const, external: true }
          : null;
  const quickActions = [
    showPhone && { key: "call", href: "tel:" + card.phone, label: "Appeler", icon: "phone" as const },
    whatsapp && { key: "wa", href: "https://wa.me/" + whatsapp, label: "WhatsApp", icon: "whatsapp" as const },
    showEmail && { key: "mail", href: "mailto:" + card.email, label: "E-mail", icon: "mail" as const },
    mapDirectionsUrl && { key: "map", href: mapDirectionsUrl, label: "Itinéraire", icon: "pin" as const },
  ].filter(Boolean) as { key: string; href: string; label: string; icon: PublicIconName }[];
  const contactRows = [
    settings.show_location !== false && exactAddress && { key: "address", icon: "pin" as const, label: "Adresse", value: exactAddress, href: mapDirectionsUrl ?? undefined },
    settings.show_about !== false && fields.hours && { key: "hours", icon: "clock" as const, label: "Horaires", value: fields.hours },
    settings.show_contact !== false && showPhone && { key: "phone", icon: "phone" as const, label: "Téléphone", value: card.phone as string, href: "tel:" + card.phone },
    settings.show_contact !== false && whatsapp && { key: "wa", icon: "whatsapp" as const, label: "WhatsApp", value: fields.whatsapp as string, href: "https://wa.me/" + whatsapp },
    settings.show_contact !== false && showEmail && { key: "email", icon: "mail" as const, label: "E-mail", value: card.email as string, href: "mailto:" + card.email },
    settings.show_contact !== false && showWebsite && { key: "web", icon: "globe" as const, label: "Site web", value: (card.website as string).replace(/^https?:\/\//, "").replace(/\/$/, ""), href: card.website as string },
    ...(settings.show_company_info !== false && (moduleEnabled("contact_profile") || moduleEnabled("company_profile")) ? [
      fields.company_phone && fields.company_phone !== card.phone && { key: "cphone", icon: "phone" as const, label: "Téléphone de l’entreprise", value: fields.company_phone, href: "tel:" + fields.company_phone },
      fields.company_email && fields.company_email !== card.email && { key: "cmail", icon: "mail" as const, label: "E-mail de l’entreprise", value: fields.company_email, href: "mailto:" + fields.company_email },
      fields.industry && { key: "industry", icon: "building" as const, label: "Secteur d’activité", value: fields.industry },
    ] : []),
  ].filter(Boolean) as { key: string; icon: PublicIconName; label: string; value: string; href?: string }[];
  const socialMeta: Record<string, { color: string; glyph: string; name: string }> = {
    instagram: { color: "#0A0703", glyph: "IG", name: "Instagram" }, facebook: { color: "#0135B4", glyph: "f", name: "Facebook" }, linkedin: { color: "#0A66C2", glyph: "in", name: "LinkedIn" },
    tiktok: { color: "#0A0703", glyph: "♪", name: "TikTok" }, youtube: { color: "#FF0000", glyph: "▶", name: "YouTube" }, x: { color: "#0A0703", glyph: "𝕏", name: "X" },
    pinterest: { color: "#BD081C", glyph: "P", name: "Pinterest" }, whatsapp: { color: "#25D366", glyph: "W", name: "WhatsApp" }, telegram: { color: "#229ED9", glyph: "➤", name: "Telegram" },
  };
  const rowClass = "flex items-center gap-3 py-[11px]";
  const iconBox = "flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#F4F3EE] text-[#0A0703]";

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#0A0703] sm:py-8"><style>{`.touchcard-public{--card-accent:${accent};--card-text:${textColor}}.touchcard-public h1,.touchcard-public h2,.touchcard-public h3{color:var(--card-text)}.touchcard-public .text-indigo-950,.touchcard-public .text-indigo-800,.touchcard-public .text-indigo-700,.touchcard-public .text-indigo-600{color:var(--card-accent)!important}.touchcard-public .bg-indigo-600{background-color:var(--card-accent)!important}.touchcard-public .bg-indigo-50{background-color:color-mix(in srgb,var(--card-accent) 9%,white)!important}.touchcard-public .border-indigo-100{border-color:color-mix(in srgb,var(--card-accent) 25%,white)!important}`}</style>
      <PublicCardTracker cardId={card.id} eventType={source} />
      <article className="touchcard-public mx-auto w-full max-w-[440px] overflow-hidden bg-[#F4F3EE] sm:rounded-[32px] sm:shadow-[0_28px_80px_rgba(10,7,3,.14)]">
        <header className="relative h-[196px] overflow-hidden" style={{ background: "radial-gradient(120% 120% at 100% 0%, #3A2E1F 0%, #0A0703 65%)" }}>
          {headerCover
            ? <><img src={headerCover} alt="" className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/30" /></>
            : <><div aria-hidden="true" className="absolute -right-10 top-10 h-[200px] w-[200px] rounded-full blur-[30px]" style={{ backgroundColor: onAccent === "#FFFFFF" ? accent + "66" : accent === "#0A0703" ? "rgba(215,255,8,.35)" : accent + "66" }} /><div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.14) 1px, transparent 1px)", backgroundSize: "16px 16px" }} /></>}
          <div className="absolute inset-x-3.5 top-4 flex items-center justify-between gap-2">
            {status
              ? <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/[.12] px-3 text-xs font-semibold text-white backdrop-blur-md"><span className={"h-[7px] w-[7px] rounded-full " + (status.open ? "bg-[#22C55E]" : "bg-[#FF8A65]")} />{status.label}</span>
              : <span />}
            <PublicCardShare variant="cover" url={cardUrl} code={cardCode} name={displayName} qrSrc={qrSrc} />
          </div>
        </header>

        <div className={"space-y-3 " + (showRequests && isEcommerce ? "pb-28" : "pb-7")}>
          <section className="relative z-10 mx-3.5 -mt-[54px] rounded-[26px] border border-[#ECEBE6] bg-white p-[18px] shadow-[0_24px_40px_-30px_rgba(10,7,3,.5)]">
            <div className="-mt-[52px] flex items-end justify-between">
              {card.avatar_url
                ? <img src={card.avatar_url} alt={card.full_name} className="h-[84px] w-[84px] rounded-[26px] border-4 border-white bg-white object-cover" />
                : themeCover
                ? <img src="/brand/touchcard-mark.svg" alt="TouchCard" className="h-[84px] w-[84px] rounded-[26px] border-4 border-white bg-white object-contain p-2" />
                : <span className="inline-flex h-[84px] w-[84px] items-center justify-center rounded-[26px] border-4 border-white text-[30px] font-bold tracking-[-0.04em] text-white" style={{ background: "linear-gradient(150deg, #1F1A14, #0A0703)" }}>{(card.company_name || card.full_name).slice(0, 1).toUpperCase()}<span style={{ color: accentMark }}>.</span></span>}
              {settings.show_social_links !== false && socialLinks.length > 0 && <div className="mb-1 flex flex-wrap justify-end gap-1.5" aria-label="Réseaux sociaux">
                {socialLinks.slice(0, 4).map((link: PublicLink) => <TrackedPublicLink key={link.id} cardId={card.id} linkId={link.id} href={link.url} className="inline-flex h-9 w-9 items-center justify-center rounded-full transition active:scale-90" style={socialBadge}><span className="sr-only">{socialMeta[link.kind]?.name ?? link.kind}</span><SocialGlyph kind={link.kind} fallback={socialMeta[link.kind]?.glyph ?? "↗"} /></TrackedPublicLink>)}
              </div>}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <h1 className="break-words text-[28px] font-semibold leading-[1.1] tracking-[-0.035em]">{card.full_name}</h1>
              <span title="Profil vérifié" aria-label="Profil vérifié" className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: accent, color: onAccent }}><PublicIcon name="check" className="h-3 w-3" strokeWidth={3} /></span>
            </div>
            {(card.job_title || card.company_name) && <p className="mt-0.5 text-[14px] text-[#6F6B63]">{[card.job_title, card.company_name].filter(Boolean).join(" · ")}</p>}
            {fields.tagline && <p className="mt-2.5 text-[14px] leading-[1.55]">{fields.tagline}</p>}
            {settings.show_about !== false && (fields.location || fields.hours) && <div className="mt-3 flex flex-wrap gap-1.5">
              {fields.location && <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#F4F3EE] px-2.5 text-xs font-semibold"><PublicIcon name="pin" className="h-3.5 w-3.5" />{fields.location}</span>}
              {fields.hours && <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-[#F4F3EE] px-2.5 text-xs font-semibold"><PublicIcon name="clock" className="h-3.5 w-3.5" />{fields.hours}</span>}
            </div>}
          </section>

          <div className="mx-3.5 grid gap-2">
            {primary && <a href={primary.href} {...(primary.external && primary.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex h-[54px] items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition active:scale-[.97]" style={{ backgroundColor: accent, color: onAccent }}><PublicIcon name={primary.icon} />{primary.label}</a>}
            {quickActions.length > 0 && <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${quickActions.length}, minmax(0, 1fr))` }}>
              {quickActions.map((action) => <TrackedPublicLink key={action.key} cardId={card.id} href={action.href} className="flex h-16 flex-col items-center justify-center gap-1 rounded-[20px] border border-[#ECEBE6] bg-white text-[11px] font-semibold text-[#0A0703] transition active:scale-[.97]"><PublicIcon name={action.icon} className="h-[19px] w-[19px]" />{action.label}</TrackedPublicLink>)}
            </div>}
            <div className="grid grid-cols-2 gap-2">
              <TrackedPublicLink cardId={card.id} href={vcardUrl} eventType="contact_save" className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#0A0703] px-2 text-center text-[13px] font-semibold leading-tight text-white transition active:scale-[.97]"><span style={{ color: accentMark }}><PublicIcon name="user" className="h-4 w-4" /></span>Enregistrer le contact</TrackedPublicLink>
              <PublicCardShare variant="action" url={cardUrl} code={cardCode} name={displayName} qrSrc={qrSrc} />
            </div>
            <PublicWalletButtons slug={card.slug} cardId={card.id} apple={Boolean(appleWalletConfig())} google={Boolean(googleWalletConfig())} autoOpen={query.source === "nfc"} />
          </div>

          <div className="space-y-3 px-3.5">
          {realEstateProjects.length > 0 && <PublicRealEstateProjects
            projects={realEstateProjects.map((item) => ({ ...item, price: Number(item.price) }))}
            mark={accentMark}
            priceOnRequest={["hidden", "on_request"].includes(String(moduleSettings.product_catalog?.price_display ?? ""))}
            allowQuotes={showRequests && allowQuotes}
            allowBookings={showRequests && allowBookings}
          />}

          <PublicCreativeShowcase items={creativeItems} mark={onAccent === "#0A0703" ? accent : "#D7FF08"} allowOrders={showRequests && allowOrders}
            projectsTitle={craft === "photographer" ? "Portfolio · nos projets" : isArtisan ? "Nos réalisations" : craft === "crafts" ? "Réalisations sur mesure" : craft === "veterinary" ? "Notre clinique" : "Portfolio"}
            countUnit={craft === "veterinary" ? ["album photo", "albums photo"] : undefined} />

          {showRequests && <PublicWorkspaceRequestForms
            cardSlug={card.slug}
            tableMode={isRestaurant}
            accent={accent}
            products={[
              ...(catalogItems ?? []).map((item) => ({ id: item.id, name: item.name, description: item.description, image_url: item.image_url, price: Number(item.price), currency: item.currency })),
              // Restaurants et snacks : les plats du menu se commandent aussi.
              // Photographe / artiste : les formules et prestations se choisissent à la réservation.
              // Coiffure, beauté : les prestations du catalogue se choisissent à la réservation.
              ...(allowBookings && (isBeauty || (craftRules && !allowOrders)) ? (businessModuleCatalog ?? []).filter((item) => item.item_type === "service").map((item) => ({ id: item.id, name: item.name, description: item.description, image_url: ("image_url" in item ? item.image_url : null) as string | null, price: Number(item.price), currency: item.currency })) : []),
              // Musicien : albums en vente et billets des événements à venir (places restantes contrôlées par le serveur).
              ...(allowOrders ? creativeItems.filter((item) => item.price > 0 && (item.item_type === "event" ? !item.metadata?.ticket_url && !(item.capacity && (item.sold ?? 0) >= item.capacity) : item.item_type === "track")).map((item) => ({ id: item.id, name: item.item_type === "event" ? "Billet · " + item.name : item.name, description: item.description, image_url: item.image_url, price: item.price, currency: item.currency })) : []),
              ...(allowOrders ? (businessModuleCatalog ?? []).filter((item) => item.item_type === "menu").map((item) => ({ id: item.id, name: item.name, description: item.description, image_url: ("image_url" in item ? item.image_url : null) as string | null, price: Number(item.price), currency: item.currency })) : []),
            ]}
            allowOrders={allowOrders}
            allowBookings={allowBookings}
            allowQuotes={allowQuotes}
            shopMode={isEcommerce}
            bookingLabel={bookingLabel}
            bookingHint={String(bookingUi?.hint || craftRules?.bookingHint || moduleSettings.bookings?.confirmation_message || (isRealEstate ? "Choisir une date de visite" : isTraining ? "Demander une inscription à une formation" : isHealth ? "Choisir une date de consultation" : isHospitality ? "Choisir les dates de votre séjour" : "Choisir une date"))}
            bookingDateMode={bookingUi?.dateMode ?? (isHospitality ? "stay" : "datetime")}
            bookingStartLabel={bookingUi?.startLabel}
            bookingEndLabel={bookingUi?.endLabel}
            stayRequiresItem={!(bookingUi?.dateMode === "stay" && !hasRoomCatalog)}
            serviceMode={isBeauty || Boolean(craftRules?.bookingRequiresItem)}
            availability={slotBooking && (availabilityRules ?? []).length ? { rules: (availabilityRules ?? []) as AvailabilityRule[], booked: (Array.isArray(bookedSlots) ? bookedSlots : []) as { slot: string; taken: number }[] } : null}
            craft={!craftRules && artisanTrade ? {
              rules: artisanTrade.rules,
              quoteLabel: "Demander un devis gratuit", quoteHint: artisanTrade.label, quotePlaceholder: artisanTrade.quotePlaceholder,
            } : craftRules ? {
              rules: craftRules.rules,
              orderLabel: craftRules.orderLabel, orderHint: craftRules.orderHint,
              orderDateLabel: craftRules.orderDateLabel, orderNotePlaceholder: craftRules.orderNotePlaceholder, orderLeadHours: LEAD_HOURS[craft as CraftSector].order, orderReceptionModes: craftRules.orderReceptionModes,
              bookingLeadHours: LEAD_HOURS[craft as CraftSector].booking, bookingPlaceLabel: craftRules.bookingPlaceLabel, bookingPlacePlaceholder: craftRules.bookingPlacePlaceholder, bookingPlaceRequired: craftRules.bookingPlaceRequired, bookingItemLabel: craftRules.bookingItemLabel,
              quoteLabel: craftRules.quoteLabel, quoteHint: craftRules.quoteHint, quotePlaceholder: craftRules.quotePlaceholder,
            } : null}
            rooms={(businessModuleCatalog ?? []).filter((item) => item.item_type === "room").map((item) => ({ id: item.id, name: item.name, price: Number(item.price), currency: item.currency, capacity: item.capacity }))}
            whatsappPhone={fields.whatsapp || card.phone || ""}
          />}

          {((settings.show_about !== false && card.bio) || cvField) && (() => { const bio = (card.bio ?? "").trim(); const words = [...bio.matchAll(/\S+/g)]; const isLong = words.length > 50; const cutIndex = isLong ? (words[49].index ?? 0) + words[49][0].length : bio.length; const shortBio = bio.slice(0, cutIndex).trim(); const remainingBio = bio.slice(cutIndex).trim(); return <PublicSection title="À propos">
            {settings.show_about !== false && bio && (isLong ? <details className="group mt-2"><summary className="cursor-pointer list-none text-[14px] leading-[1.65] text-[#3D3A34] marker:hidden"><span className="whitespace-pre-line">{shortBio}… </span><span className="text-[13px] font-semibold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4"><span className="group-open:hidden">Lire plus</span><span className="hidden group-open:inline">Lire moins</span></span></summary><p className="mt-2 whitespace-pre-line text-[14px] leading-[1.65] text-[#3D3A34]">{remainingBio}</p></details> : <p className="mt-2 whitespace-pre-line text-[14px] leading-[1.65] text-[#3D3A34]">{bio}</p>)}
            {cvField && <a role="button" aria-label="Télécharger le CV professionnel au format PDF" download="CV-professionnel.pdf" href={cvField.value + (cvField.value.includes("?") ? "&" : "?") + "download=CV-professionnel.pdf"} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0A0703] text-sm font-semibold text-white no-underline transition active:scale-[.98]"><span className="text-[#D7FF08]"><PublicIcon name="download" className="h-4 w-4" /></span>Télécharger mon CV</a>}
          </PublicSection>; })()}

          {galleryFields.length > 0 && <PublicSection title={String(moduleSettings.gallery?.section_title || (isArtisan ? "Nos réalisations" : "Portfolio & galerie"))}><div className="mt-3 grid grid-cols-2 gap-2">{galleryFields.map((field) => <a key={field.key} href={field.value} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-[18px] bg-[#F4F3EE]"><img src={field.value} alt={field.label} loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-[1.03]" /></a>)}</div></PublicSection>}

          {settings.show_categories !== false && (profileCategories.length > 0 || selectedServices.length > 0) && <PublicSection title={template === "service" ? "Nos domaines de service" : template === "e-business" ? "Univers & spécialités" : template === "google-review" ? "Notre activité" : "Expertises"}>
            <div className="mt-3 flex flex-wrap gap-2">{[...profileCategories, ...selectedServices.filter((service) => !profileCategories.includes(service))].map((label) => <span key={label} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F4F3EE] px-3 text-xs font-medium text-[#0A0703]"><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />{label}</span>)}</div>
          </PublicSection>}

          {!isCreativeProfile && settings.show_catalog_pdf !== false && showCatalog && catalogDocument?.file_url && <a href={catalogDocument.file_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-[24px] bg-[#0A0703] p-4 text-white transition active:scale-[.99]"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#D7FF08] text-[#0A0703]"><PublicIcon name="file" /></span><span className="min-w-0 flex-1"><strong className="block text-sm font-semibold">Consulter notre catalogue PDF</strong><span className="mt-0.5 block truncate text-xs text-white/60">{catalogDocument.file_name || "Voir les prestations et tarifs"}</span></span><PublicIcon name="arrow" className="h-4 w-4 text-white/70" /></a>}

          {!isRealEstate && settings.show_catalog !== false && showCatalog && (catalogItems?.length ?? 0) > 0 && (!isEcommerce || template !== "e-business") && <PublicSection title={String(moduleSettings.room_catalog?.section_title || moduleSettings.service_catalog?.section_title || moduleSettings.product_catalog?.section_title || (hasRoomCatalog ? "Nos chambres" : isBarber ? "Nos prestations barber" : isBeauty ? "Nos prestations beauté" : isRestaurant ? "Notre menu" : template === "service" ? "Prestations" : isRealEstate ? "Nos projets" : "Notre catalogue"))} aside={(catalogItems?.length ?? 0) > 0 ? <span className="text-xs text-[#6F6B63]">{catalogItems?.length} élément(s)</span> : undefined}>
            {(catalogItems?.length ?? 0) > 0 ? <div className="mt-3 grid grid-cols-2 gap-2.5">
              {(catalogItems ?? []).map((item) => <article key={item.id} className="overflow-hidden rounded-[18px] border border-[#ECEBE6] bg-white">
                {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center bg-[#F4F3EE] text-[#B9B5AA]"><PublicIcon name="star" className="h-6 w-6" /></div>}
                <div className="p-3"><h3 className="text-[13.5px] font-semibold leading-snug">{item.name}</h3>{item.description && <p className="mt-1 line-clamp-2 text-xs leading-[1.45] text-[#6F6B63]">{item.description}</p>}<p className="mt-2 text-[13.5px] font-semibold">{(moduleSettings.service_catalog?.price_display ?? moduleSettings.product_catalog?.price_display) === "hidden" || (moduleSettings.service_catalog?.price_display ?? moduleSettings.product_catalog?.price_display) === "on_request" ? "Prix sur demande" : Number(item.price).toLocaleString("fr-MA") + " " + item.currency}</p></div>
              </article>)}
            </div> : <p className="mt-3 rounded-[16px] bg-[#F4F3EE] px-4 py-6 text-center text-xs text-[#6F6B63]">Aucun élément publié pour le moment.</p>}
          </PublicSection>}

          {sections.filter((section) => section.type !== "action").map((section) => {
            const items = (section.items ?? []).filter((item) => item.title);
            const filled = (section.fields ?? []).filter((field) => field.value);
            if (section.type === "list" && !items.length) return null;
            if (section.type === "fields" && !filled.length) return null;
            return <PublicSection key={section.id} title={section.title}>
              {section.type === "list" ? <div className="mt-3 space-y-2">{items.map((item) => <article key={item.id} className="rounded-[16px] bg-[#F4F3EE] p-3.5">
                <div className="flex items-start justify-between gap-3"><h3 className="text-[14px] font-semibold">{item.title}</h3>{item.price && <span className="shrink-0 text-[13.5px] font-semibold">{item.price}</span>}</div>
                {item.description && <p className="mt-1 text-[13px] leading-[1.5] text-[#6F6B63]">{item.description}</p>}
                {item.date && <p className="mt-1.5 text-xs font-medium text-[#6F6B63]">{new Date(item.date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>}
                {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#0A0703] underline decoration-[#D7FF08] decoration-2 underline-offset-4">Voir le détail</a>}
              </article>)}</div> : <dl className="mt-3 divide-y divide-[#ECEBE6]">{filled.map((field) => <div key={field.key} className="flex items-baseline justify-between gap-4 py-2.5"><dt className="text-[13px] text-[#6F6B63]">{field.label}</dt><dd className="text-right text-[13.5px] font-medium">{field.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(field.value) ? new Date(field.value + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : field.type === "url" ? <a href={field.value} target="_blank" rel="noopener noreferrer" className="underline decoration-[#D7FF08] decoration-2 underline-offset-4">{field.value.replace(/^https?:\/\//, "")}</a> : field.value}</dd></div>)}</dl>}
            </PublicSection>;
          })}

          {!isCreativeProfile && (moduleEnabled("car_rental") || moduleEnabled("doctor_appointments")) && (Boolean(settings.show_catalog ?? true) || Boolean(settings.show_request_forms ?? true)) && <PublicIndustryModules
            slug={card.slug}
            accent={moduleAccent}
            vehicles={(rentalVehicles ?? []) as PublicRentalVehicle[]}
            rentalLocations={(rentalLocations ?? []) as PublicIndustryLocation[]}
            practitioners={(healthcarePractitioners ?? []) as PublicPractitioner[]}
            services={(healthcareServices ?? []) as PublicHealthcareService[]}
            healthLocations={(healthcareLocations ?? []) as PublicIndustryLocation[]}
            availability={(healthcareAvailability ?? []) as PublicHealthcareAvailability[]}
            showCatalog={Boolean(settings.show_catalog ?? true)}
            showRequests={Boolean(settings.show_request_forms ?? true)}
            showRental={settings.show_car_rental !== false}
            showHealthcare={settings.show_healthcare !== false}
          />}

          {!isCreativeProfile && (Boolean(settings.show_catalog ?? true) || Boolean(settings.show_request_forms ?? true)) && <PublicBusinessModules
            slug={card.slug}
            modules={modules}
            catalog={(businessModuleCatalog ?? []) as any[]}
            plans={(gymPlans ?? []) as any[]}
            programs={(schoolPrograms ?? []) as any[]}
            adultTraining={isAdultTraining}
            quoteMode={isArtisan && allowQuotes}
            catalogLabels={artisanTrade ? { title: artisanTrade.catalogTitle, one: artisanTrade.kind.toLowerCase(), many: artisanTrade.kind.toLowerCase() + "s", food: false } : isBeauty && !craftRules ? { title: /coiffure|coiffeu|barber|barbier|hair/.test(activitySector + " " + cardIdentity) ? "Nos coupes & tarifs" : "Nos soins & tarifs", one: "prestation", many: "prestations", food: false } : craftRules ? { title: craftRules.catalog.title.replace(/^Vos /, "Nos "), one: craftRules.catalog.kind.toLowerCase(), many: craftRules.catalog.kindPlural, food: craft === "pastry" } : undefined}
            tradeHint={[card.job_title, activitySector, card.company_name].filter(Boolean).join(" ")}
            accent={moduleAccent}
            whatsappPhone={fields.whatsapp || card.phone || ""}
            bookHref={showRequests && allowBookings ? "#demandes" : undefined}
            showCatalog={Boolean(settings.show_catalog ?? true)}
            showRequests={Boolean(settings.show_request_forms ?? true)}
          />}

          {(contactRows.length > 0 || (settings.show_location !== false && mapEmbedUrl)) && <PublicSection title="Infos pratiques" id="infos">
            {contactRows.length > 0 && <div className="mt-1.5 divide-y divide-[#ECEBE6]">{contactRows.map((row) => {
              const body = <><span className={iconBox}><PublicIcon name={row.icon} className="h-[17px] w-[17px]" /></span><span className="min-w-0 flex-1"><span className="block text-xs text-[#6F6B63]">{row.label}</span><span className="block break-words text-[14px] font-semibold leading-snug">{row.value}</span></span>{row.href && <PublicIcon name="arrow" className="h-4 w-4 text-[#B9B5AA]" />}</>;
              return row.href ? <TrackedPublicLink key={row.key} cardId={card.id} href={row.href} className={rowClass}>{body}</TrackedPublicLink> : <div key={row.key} className={rowClass}>{body}</div>;
            })}</div>}
            {settings.show_location !== false && mapEmbedUrl && <div className="relative mt-3 overflow-hidden rounded-[18px] bg-[#F4F3EE]">
              <iframe title={"Localisation de " + displayName} src={mapEmbedUrl} className="h-[150px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              {mapDirectionsUrl && <a href={mapDirectionsUrl} target="_blank" rel="noopener noreferrer" className="absolute bottom-2.5 right-2.5 inline-flex h-[34px] items-center gap-1 rounded-full bg-white px-3 text-xs font-semibold text-[#0A0703] shadow-sm">Itinéraire <PublicIcon name="arrow" className="h-[13px] w-[13px]" /></a>}
            </div>}
          </PublicSection>}

          {settings.show_google_reviews !== false && (template === "google-review" || template === "e-business") && fields.google_review_url && <section className="flex items-center gap-3.5 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px]">
            <div className="min-w-0 flex-1"><div className="flex gap-0.5 text-[#E8A400]">{[0, 1, 2, 3, 4].map((i) => <PublicIcon key={i} name="star" className="h-[15px] w-[15px]" />)}</div><div className="mt-1.5 text-[15px] font-semibold tracking-[-0.01em]">Votre avis compte</div><div className="mt-0.5 text-xs text-[#6F6B63]">Avis Google</div></div>
            <TrackedPublicLink cardId={card.id} href={fields.google_review_url} className="inline-flex h-[42px] shrink-0 items-center rounded-full border-[1.5px] border-[#ECEBE6] px-4 text-[13px] font-semibold text-[#0A0703]">Laisser un avis</TrackedPublicLink>
          </section>}

          {settings.show_info_fields !== false && infoFields.length > 0 && <PublicSection title="Informations"><dl className="mt-2 divide-y divide-[#ECEBE6]">{infoFields.map((field) => <div key={field.key} className="py-2.5"><dt className="text-[11.5px] text-[#6F6B63]">{field.label}</dt><dd className="mt-0.5 whitespace-pre-line text-[14px] font-medium">{field.value}</dd></div>)}</dl></PublicSection>}

          {settings.show_social_links !== false && socialLinks.length > 0 && <PublicSection title={"Suivez " + displayName}><div className="mt-3 grid gap-2">{socialLinks.map((link: PublicLink) => { const meta = socialMeta[link.kind] ?? { color: "#6F6B63", glyph: "↗", name: link.kind }; const handle = link.label && link.label !== meta.name ? link.label : link.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); return <TrackedPublicLink key={link.id} cardId={card.id} linkId={link.id} href={link.url} className="flex items-center gap-3 rounded-[18px] bg-[#F4F3EE] px-3 py-2.5 text-[#0A0703] transition active:scale-[.98]"><span className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[12px] text-white" style={{ backgroundColor: meta.color }}><SocialGlyph kind={link.kind} fallback={meta.glyph} /></span><span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{meta.name}</span><span className="block truncate text-xs text-[#6F6B63]">{handle}</span></span><span className="text-[#6F6B63]"><PublicIcon name="arrow" className="h-4 w-4" /></span></TrackedPublicLink>; })}</div></PublicSection>}

          {settings.show_featured_links !== false && featuredLinks.length > 0 && <PublicSection title="Liens utiles"><div className="mt-3 grid grid-cols-2 gap-2">{featuredLinks.map((link) => <TrackedPublicLink key={link.id} cardId={card.id} linkId={link.id} href={link.url} className="flex min-h-[88px] flex-col justify-between rounded-[18px] bg-[#F4F3EE] p-3.5 text-[13.5px] font-semibold"><PublicIcon name="arrow" className="h-4 w-4 self-end text-[#6F6B63]" /><span className="line-clamp-2">{link.label}</span></TrackedPublicLink>)}</div></PublicSection>}

          {settings.show_faq !== false && faqFields.length > 0 && <PublicSection title="Questions fréquentes"><div className="mt-2 divide-y divide-[#ECEBE6]">{faqFields.map((field) => <details key={field.key} className="group py-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-medium">{field.label.replace(/^(FAQ|Question|Q\d+)\s*[:.-]?\s*/i, "")}<span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4F3EE] text-base transition group-open:rotate-45">+</span></summary><p className="mt-2 whitespace-pre-line text-[13.5px] leading-[1.6] text-[#6F6B63]">{field.value}</p></details>)}</div></PublicSection>}

          {settings.show_videos !== false && videoLinks.length > 0 && <PublicSection title="Vidéos"><div className="-mx-1 mt-3 flex gap-2.5 overflow-x-auto px-1 pb-1">{videoLinks.map((link) => <a key={link.id} href={link.url} target="_blank" rel="noopener noreferrer" className="w-[220px] shrink-0 overflow-hidden rounded-[18px] bg-[#F4F3EE]"><div className="flex h-28 items-center justify-center bg-[#0A0703]"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D7FF08] pl-0.5 text-[#0A0703]">▶</span></div><p className="p-3 text-[12.5px] font-medium leading-snug">{link.label}</p></a>)}</div></PublicSection>}

          <footer className="flex flex-col items-center gap-1.5 pt-[22px] text-center text-xs text-[#6F6B63]">
            <span className="inline-flex items-center gap-1.5"><img src="/brand/touchcard-mark.svg" alt="" className="h-4 w-4" />Carte NFC TouchCard</span>
            <a href="/demande" className="font-semibold text-[#0A0703] underline underline-offset-[3px]">Créer ma carte</a>
          </footer>
          </div>
        </div>
      </article>
    </main>
  );
}

function PublicCardLoading() {
  return <main className="flex min-h-screen justify-center bg-[#F4F3EE]"><div aria-label="Chargement de la carte digitale" className="w-full max-w-[440px] animate-pulse"><div className="h-[196px] bg-[#0A0703]/90" /><div className="relative -mt-[54px] mx-3 rounded-[28px] bg-white p-[18px]"><div className="-mt-[60px] h-[84px] w-[84px] rounded-[26px] border-4 border-white bg-[#ECEBE6]" /><div className="mt-4 h-7 w-2/3 rounded-full bg-[#ECEBE6]" /><div className="mt-3 h-4 w-1/2 rounded-full bg-[#ECEBE6]" /><div className="mt-6 h-[54px] rounded-full bg-[#ECEBE6]" /><div className="mt-3 grid grid-cols-4 gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[72px] rounded-[18px] bg-[#F4F3EE]" />)}</div></div></div></main>;
}
