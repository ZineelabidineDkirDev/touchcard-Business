"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { notifyPublicWorkspaceRequest } from "@/app/actions/public-business-modules";
import { onAccentColor } from "@/components/cards/public-card-ui";

type RequestType = "order" | "booking" | "quote";
type CatalogItem = { id: string; name: string; description?: string | null; image_url?: string | null; price: number; currency: string };
export type AvailabilityRule = { day_of_week: number | null; specific_date: string | null; starts_at: string; ends_at: string; slot_minutes: number; capacity: number; is_available: boolean };
type SlotDay = { date: string; label: string; slots: { value: string; time: string; left: number; capacity: number }[] };

/** Heure locale du Maroc « AAAA-MM-JJTHH:MM » d'un instant. */
function casablancaLocal(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Casablanca", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date).replace(" ", "T");
}
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");

/** Créneaux libres des 14 prochains jours : horaires du pro moins les créneaux déjà demandés. */
function buildSlotDays(rules: AvailabilityRule[], booked: { slot: string; taken: number }[], leadHours: number): SlotDay[] {
  if (!rules.length) return [];
  const taken = new Map(booked.map((row) => [casablancaLocal(new Date(row.slot)), row.taken]));
  const earliest = casablancaLocal(new Date(Date.now() + leadHours * 3600000));
  const days: SlotDay[] = [];
  for (let offset = 0; offset < 14; offset++) {
    const date = casablancaLocal(new Date(Date.now() + offset * 86400000)).slice(0, 10);
    const dow = new Date(date + "T12:00:00Z").getUTCDay();
    const dated = rules.filter((rule) => rule.specific_date === date);
    const applicable = (dated.length ? dated : rules.filter((rule) => rule.specific_date === null && rule.day_of_week === dow)).filter((rule) => rule.is_available);
    const slots: SlotDay["slots"] = [];
    for (const rule of applicable) {
      const step = Math.max(5, rule.slot_minutes || 30);
      for (let m = toMinutes(rule.starts_at); m + step <= toMinutes(rule.ends_at); m += step) {
        const value = date + "T" + toTime(m);
        if (value < earliest || slots.some((slot) => slot.value === value)) continue;
        const capacity = Math.max(1, rule.capacity || 1);
        slots.push({ value, time: toTime(m), left: capacity - (taken.get(value) ?? 0), capacity });
      }
    }
    slots.sort((a, b) => a.value.localeCompare(b.value));
    if (slots.length) days.push({ date, label: new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }), slots });
  }
  return days;
}

export type CraftFormRules = {
  rules: string[];
  orderLabel?: string; orderHint?: string;
  orderDateLabel?: string; orderLeadHours?: number; orderReceptionModes?: string[]; orderNotePlaceholder?: string;
  bookingLeadHours?: number; bookingPlaceLabel?: string; bookingPlacePlaceholder?: string; bookingPlaceRequired?: boolean; bookingItemLabel?: string;
  quoteLabel: string; quoteHint: string; quotePlaceholder: string;
};
type Props = {
  cardSlug: string;
  accent?: string;
  products: CatalogItem[];
  allowOrders: boolean;
  allowBookings: boolean;
  allowQuotes: boolean;
  shopMode?: boolean;
  bookingLabel?: string;
  bookingHint?: string;
  bookingDateMode?: "datetime" | "stay";
  bookingStartLabel?: string;
  bookingEndLabel?: string;
  stayRequiresItem?: boolean;
  serviceMode?: boolean;
  tableMode?: boolean;
  /** Horaires réservables du pro + créneaux déjà pris : réservation par créneaux (coiffure, beauté…). */
  availability?: { rules: AvailabilityRule[]; booked: { slot: string; taken: number }[] } | null;
  /** Règles métier (photographe, pâtisserie, artiste, artisanat d'art) : voir lib/cards/sector-rules. */
  craft?: CraftFormRules | null;
  whatsappPhone?: string;
  /** Chambres de l'établissement (catalogue des chambres) : choisies dans la fiche de séjour. */
  rooms?: { id: string; name: string; price: number; currency: string; capacity: number | null }[];
};

function RequestIcon({ type }: { type: RequestType }) {
  const paths: Record<RequestType, React.ReactNode> = {
    order: <><path d="M3 3h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L22 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></>,
    booking: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18M8 14h3" /></>,
    quote: <><path d="M4 4h16v16H4zM8 9h8M8 13h5M8 17h3" /><path d="m16 16 2 2 4-5" /></>,
  };
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

export function PublicWorkspaceRequestForms({ cardSlug, accent = "#D7FF08", products, allowOrders, allowBookings, allowQuotes, shopMode = false, bookingLabel = "Réserver", bookingHint = "Choisir une date", bookingDateMode = "datetime", bookingStartLabel = "Date d'arrivée", bookingEndLabel = "Date de départ", stayRequiresItem = true, serviceMode = false, tableMode = false, availability = null, craft = null, whatsappPhone = "", rooms = [] }: Props) {
  const types = useMemo(() => [
    ...(allowOrders ? [{ id: "order" as const, label: craft?.orderLabel ?? "Commander", hint: craft?.orderHint ?? "Passer une commande" }] : []),
    ...(allowBookings ? [{ id: "booking" as const, label: bookingLabel, hint: bookingHint }] : []),
    ...(allowQuotes ? [{ id: "quote" as const, label: craft?.quoteLabel ?? "Demander un devis", hint: craft?.quoteHint ?? "Décrire votre besoin" }] : []),
  ], [allowOrders, allowBookings, allowQuotes, bookingLabel, bookingHint, craft]);
  const [type, setType] = useState<RequestType>(types[0]?.id ?? "quote");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [requestedAt, setRequestedAt] = useState("");
  const [checkoutDate, setCheckoutDate] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedService, setSelectedService] = useState("");
  const [guests, setGuests] = useState("2");
  const [reception, setReception] = useState(craft?.orderReceptionModes?.[0] ?? "");
  const [place, setPlace] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Un bouton ailleurs sur la carte (ex. « Demander un devis » sur un projet immobilier) ouvre la fiche déjà remplie.
  useEffect(() => {
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<{ type?: RequestType; message?: string; roomId?: string; addItemId?: string; serviceId?: string }>).detail ?? {};
      if (detail.roomId) setSelectedRoom(detail.roomId);
      if (detail.serviceId) setSelectedService(detail.serviceId);
      if (detail.addItemId) { const id = detail.addItemId; setQuantities((current) => ({ ...current, [id]: Math.min(20, (current[id] ?? 0) + 1) })); }
      const next = types.find((item) => item.id === detail.type)?.id ?? types[0]?.id;
      if (!next) return;
      setType(next); setFeedback(null); setWhatsappUrl(""); if (!detail.addItemId) setMessage(detail.message ?? ""); setOpen(true);
    };
    // Lien « #devis » (bouton principal de la carte) : ouvre directement la demande de devis.
    const onHash = () => {
      if (window.location.hash !== "#devis") return;
      window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "quote" } }));
      history.replaceState(null, "", window.location.pathname + window.location.search);
    };
    window.addEventListener("touchcard:request", onRequest);
    window.addEventListener("hashchange", onHash);
    onHash();
    return () => { window.removeEventListener("touchcard:request", onRequest); window.removeEventListener("hashchange", onHash); };
  }, [types]);

  const hasWhatsApp = whatsappPhone.replace(/[^\d]/g, "").length >= 8;
  const onAccent = /^#[0-9a-fA-F]{6}$/.test(accent) ? onAccentColor(accent) : "#FFFFFF";
  if (!types.length && !shopMode) return null;
  const roomMode = bookingDateMode === "stay" && rooms.length > 0;
  const room = rooms.find((item) => item.id === selectedRoom);
  const nights = requestedAt && checkoutDate ? Math.round((Date.parse(checkoutDate) - Date.parse(requestedAt)) / 86400000) : 0;
  const selectedItems = roomMode && type === "booking" ? [] : serviceMode && type === "booking" ? (selectedService ? [{ product_id: selectedService, quantity: 1 }] : []) : Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([product_id, quantity]) => ({ product_id, quantity }));

  // Heure locale du visiteur (le champ datetime-local ne connaît pas l'UTC), au plus tôt dans 1 h.
  const minLocalTime = (hours: number) => new Date(new Date().getTime() + hours * 60 * 60 * 1000 - new Date().getTimezoneOffset() * 60 * 1000).toISOString().slice(0, 16);
  const minBookingTime = minLocalTime(craft?.bookingLeadHours ?? 1);
  const minOrderTime = minLocalTime(craft?.orderLeadHours ?? 1);
  const slotDays = type === "booking" && serviceMode && !tableMode && bookingDateMode === "datetime" && availability ? buildSlotDays(availability.rules, availability.booked, craft?.bookingLeadHours ?? 1) : [];
  const slotDay = slotDays.find((day) => day.date === requestedAt.slice(0, 10)) ?? slotDays[0];
  const orderNeedsDate = type === "order" && Boolean(craft?.orderDateLabel);
  const cartCount = Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
  const cartTotal = products.reduce((sum, item) => sum + item.price * (quantities[item.id] ?? 0), 0);
  const cartCurrency = products.find((item) => (quantities[item.id] ?? 0) > 0)?.currency ?? products[0]?.currency ?? "MAD";
  const setQuantity = (id: string, quantity: number) => setQuantities((current) => ({ ...current, [id]: Math.max(0, Math.min(20, quantity)) }));
  const openRequest = (next: RequestType) => { setType(next); setFeedback(null); setWhatsappUrl(""); setOpen(true); };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke("create-public-workspace-request", {
        body: {
          card_slug: cardSlug,
          request_type: type,
          customer_name: name,
          customer_phone: phone,
          customer_email: email,
          message: type === "booking" && bookingDateMode === "stay" ? [room ? "Chambre : " + room.name + (nights > 0 ? " (" + nights + " nuit" + (nights > 1 ? "s" : "") + ", ≈ " + formatPrice(nights * room.price, room.currency) + ")" : "") : "", message, bookingStartLabel + " : " + requestedAt, bookingEndLabel + " : " + checkoutDate].filter(Boolean).join("\n") : craft && type === "order" ? [reception ? "Réception : " + reception : "", message].filter(Boolean).join("\n") : craft && type === "booking" && place.trim() ? [(craft.bookingPlaceLabel ?? "Lieu") + " : " + place.trim(), message].filter(Boolean).join("\n") : type === "booking" && tableMode ? ["Table pour " + guests + " personne" + (Number(guests) > 1 ? "s" : ""), message].filter(Boolean).join("\n") : message,
          requested_at: type === "booking" ? (bookingDateMode === "stay" ? new Date(requestedAt + "T15:00:00").toISOString() : requestedAt) : orderNeedsDate ? requestedAt : null,
          items: type === "quote" ? [] : selectedItems,
        },
      });
      if (data?.code === "SLOT_UNAVAILABLE") {
        setFeedback({ ok: false, text: data.error || "Ce créneau vient d’être réservé. Choisissez une autre date ou un autre horaire. Vos informations sont conservées." });
        return;
      }
      if (error || !data?.ok) throw new Error(data?.error || error?.message || "La demande n'a pas pu être envoyée.");
      // Prévient le professionnel par e-mail (n'empêche jamais la confirmation au visiteur).
      notifyPublicWorkspaceRequest(cardSlug).catch(() => {});
      const chosenService = products.find((item) => item.id === selectedService);
      const isTable = tableMode && type === "booking";
      const orderLines = type === "order" || isTable ? selectedItems.map(({ product_id, quantity }) => { const item = products.find((product) => product.id === product_id); return item ? "• " + quantity + " × " + item.name + " — " + formatPrice(item.price * quantity, item.currency) : ""; }).filter(Boolean) : [];
      const prettyDate = requestedAt ? (() => { const d = new Date(requestedAt); return isNaN(d.getTime()) ? requestedAt.replace("T", " à ") : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " à " + requestedAt.slice(11, 16); })() : "";
      const whatsappMessage = (isTable ? [
        "Bonjour, je souhaite réserver une table depuis votre carte TouchCard.",
        prettyDate ? "Date : " + prettyDate : "",
        "Nombre de personnes : " + guests,
        orderLines.length ? "Plats pré-commandés :" : "",
        ...orderLines,
        orderLines.length ? "Total : " + formatPrice(cartTotal, cartCurrency) : "",
        "Nom : " + name,
        "Téléphone : " + phone,
        message ? "Précisions : " + message : "",
      ] : type === "order" ? [
        "Bonjour, je viens de passer une commande depuis votre carte TouchCard.",
        ...orderLines,
        orderNeedsDate && prettyDate ? (craft?.orderDateLabel ?? "Pour le") + " : " + prettyDate : "",
        craft && reception ? "Réception : " + reception : "",
        cartCount > 0 ? "Total : " + formatPrice(cartTotal, cartCurrency) : "",
        "Nom : " + name,
        "Téléphone : " + phone,
        message ? "Adresse / précisions : " + message : "",
      ] : [
        "Bonjour, je souhaite confirmer une demande de rendez-vous.",
        chosenService ? "Prestation : " + chosenService.name + " (" + formatPrice(chosenService.price, chosenService.currency) + ")" : "",
        requestedAt ? "Date et heure souhaitées : " + (prettyDate || requestedAt.replace("T", " à ")) : "",
        craft && place.trim() ? (craft.bookingPlaceLabel ?? "Lieu") + " : " + place.trim() : "",
        "Nom : " + name,
        "Téléphone : " + phone,
        email ? "E-mail : " + email : "",
        message ? "Précisions : " + message : "",
      ]).filter(Boolean).join("\n");
      const cleanWhatsApp = serviceMode || isTable || type === "order" || (Boolean(craft) && type === "booking") ? whatsappPhone.replace(/[^+\d]/g, "").replace(/^\+/, "") : "";
      const autoSent = data?.whatsapp_sent === true;
      const nextWhatsappUrl = cleanWhatsApp && !autoSent ? "https://wa.me/" + cleanWhatsApp + "?text=" + encodeURIComponent(whatsappMessage) : "";
      setWhatsappUrl(nextWhatsappUrl);
      // La commande est enregistrée ; on ouvre WhatsApp avec le récapitulatif (le bouton reste affiché en secours).
      if ((type === "order" || isTable) && nextWhatsappUrl) window.location.assign(nextWhatsappUrl);
      setFeedback({ ok: true, text: autoSent ? (isTable ? "Réservation envoyée ✓ L’établissement l’a reçue sur WhatsApp et vous contactera pour la confirmer." : type === "order" ? "Commande envoyée ✓ L’établissement l’a reçue sur WhatsApp et vous contactera pour la confirmer." : "Demande envoyée ✓ L’établissement l’a reçue sur WhatsApp et vous contactera.") : isTable ? (cleanWhatsApp ? "Réservation enregistrée ✓ WhatsApp s’ouvre avec le récapitulatif — envoyez le message pour confirmer." : "Réservation envoyée ✓ L’établissement vous contactera pour la confirmer.") : type === "order" ? (cleanWhatsApp ? "Commande enregistrée ✓ WhatsApp s’ouvre avec le récapitulatif — envoyez le message pour confirmer." : "Commande envoyée ✓ L’établissement vous contactera pour la confirmer.") : cleanWhatsApp ? "Votre demande a été enregistrée. Terminez la confirmation avec WhatsApp." : "Votre demande a été enregistrée. Contactez directement l’établissement pour confirmer le rendez-vous." });
      setName(""); setPhone(""); setEmail(""); setMessage(""); setRequestedAt(""); setCheckoutDate(""); setQuantities({}); setSelectedService(""); setSelectedRoom(""); setGuests("2"); setPlace(""); setReception(craft?.orderReceptionModes?.[0] ?? "");
    } catch (error) {
      setFeedback({ ok: false, text: error instanceof Error ? error.message : "Une erreur est survenue." });
    } finally {
      setLoading(false);
    }
  }

  const activeLabel = types.find((item) => item.id === type)?.label ?? "Votre demande";
  // En mode boutique, la commande passe par le panier : on ne la répète pas dans « Autres demandes ».
  const requestTypes = shopMode && allowOrders ? types.filter((item) => item.id !== "order") : types;
  const orderProducts = products.filter((item) => (quantities[item.id] ?? 0) > 0);
  const input = "w-full rounded-[14px] border-[1.5px] border-[#ECEBE6] bg-[#F4F3EE] px-3.5 py-3 text-sm font-medium text-[#0A0703] outline-none transition placeholder:font-normal placeholder:text-[#9A968C] focus:shadow-[0_0_0_4px_rgba(215,255,8,.55)]";
  const stepper = (product: CatalogItem, size: "sm" | "md" = "sm") => {
    const quantity = quantities[product.id] ?? 0;
    const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
    return <div className="flex items-center gap-1 rounded-full bg-[#F4F3EE] p-0.5">
      <button type="button" onClick={() => setQuantity(product.id, quantity - 1)} aria-label={"Retirer un " + product.name} className={box + " flex items-center justify-center rounded-full bg-white text-base font-semibold text-[#0A0703]"}>−</button>
      <span className="min-w-6 text-center text-[13px] font-semibold tabular-nums" aria-live="polite">{quantity}</span>
      <button type="button" onClick={() => setQuantity(product.id, quantity + 1)} aria-label={"Ajouter un " + product.name} className={box + " flex items-center justify-center rounded-full bg-[#0A0703] text-base font-semibold text-white"}>+</button>
    </div>;
  };
  return <>
    {shopMode && <section id="shop" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px]">
      <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0A0703]">Boutique</h2><span className="text-[11px] font-bold uppercase tracking-[.14em] text-[#6F6B63]">{products.length > 1 ? products.length + " articles" : products.length + " article"}</span></div>
      {products.length ? <div className="mt-3 grid grid-cols-2 gap-2.5">{products.map((product) => { const quantity = quantities[product.id] ?? 0; return <article key={product.id} className="overflow-hidden rounded-[20px] border border-[#ECEBE6] bg-[#F4F3EE] transition hover:-translate-y-[3px]">
        <div className="relative aspect-[1/1.05] bg-[#E9E7DF]">
          {product.image_url ? <img src={product.image_url} alt={product.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-3xl text-[#B9B5AA]">◇</div>}
        </div>
        <div className="p-2.5"><h3 className="truncate text-[13px] font-semibold text-[#0A0703]">{product.name}</h3>
          <div className="mt-1.5 flex items-center justify-between gap-2"><p className="text-[14px] font-bold text-[#0A0703]">{formatPrice(product.price, product.currency)}</p>
            {allowOrders && <button type="button" onClick={() => setQuantity(product.id, quantity + 1)} aria-label={"Ajouter " + product.name + " au panier" + (quantity ? " (" + quantity + " dans le panier)" : "")} className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full px-1.5 text-[13px] font-bold transition active:scale-90" style={quantity ? { backgroundColor: accent, color: onAccent } : { backgroundColor: "#0A0703", color: "#FFFFFF" }}>{quantity ? "×" + quantity : "+"}</button>}
          </div>
        </div>
      </article>; })}</div> : <p className="mt-3 rounded-[16px] bg-[#F4F3EE] px-4 py-6 text-center text-xs text-[#6F6B63]">La boutique sera bientôt disponible.</p>}
    </section>}
    {requestTypes.length > 0 && <section id="demandes" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px]">
      <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#0A0703]">{shopMode ? "Autres demandes" : "Comment pouvons-nous vous aider ?"}</h2>
      <div className="mt-3 flex flex-col gap-2">
        {requestTypes.map((item, index) => <button key={item.id} type="button" onClick={() => openRequest(item.id)} className={"flex min-h-[64px] w-full items-center gap-3 rounded-[18px] px-3.5 py-3 text-left transition active:scale-[.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D7FF08] " + (index === 0 && !shopMode ? "bg-[#0A0703] text-white" : "bg-[#F4F3EE] text-[#0A0703]")}>
          <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] " + (index === 0 && !shopMode ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white text-[#0A0703]")}><RequestIcon type={item.id}/></span>
          <span className="min-w-0"><span className="block text-[14px] font-semibold">{item.label}</span><span className={"mt-0.5 block text-xs " + (index === 0 && !shopMode ? "text-white/60" : "text-[#6F6B63]")}>{item.hint}</span></span>
          <span className="ml-auto text-lg opacity-60" aria-hidden="true">→</span>
        </button>)}
      </div>
    </section>}
    {shopMode && allowOrders && cartCount > 0 && !open && <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex justify-center px-3.5 pb-[max(12px,env(safe-area-inset-bottom))]">
      <button type="button" onClick={() => openRequest("order")} className="tc-sheet pointer-events-auto flex h-14 w-full max-w-[412px] items-center justify-between rounded-full bg-[#0A0703] pl-5 pr-2 text-[14px] font-semibold text-white shadow-[0_18px_36px_-18px_rgba(10,7,3,.8)] transition active:scale-[.97]">
        <span className="flex items-center gap-2.5"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" /></svg>{cartCount > 1 ? cartCount + " articles" : "1 article"}</span>
        <span className="inline-flex h-[42px] items-center rounded-full px-4" style={{ backgroundColor: accent, color: onAccent }}>{formatPrice(cartTotal, cartCurrency)} · Commander</span>
      </button>
    </div>}
    {open && <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0A0703]/55 backdrop-blur-[2px] sm:items-center sm:p-5" onClick={() => !loading && setOpen(false)}>
      <section role="dialog" aria-modal="true" aria-labelledby="public-request-title" className="tc-sheet max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-t-[28px] bg-white px-[18px] pb-6 pt-2.5 text-[#0A0703] sm:rounded-[28px]" onClick={(event) => event.stopPropagation()}>
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-[#E2E0D8] sm:hidden" />
        <div className="flex items-start justify-between gap-4"><div><h2 id="public-request-title" className="text-[19px] font-semibold tracking-[-0.02em]">{type === "order" ? "Ma commande" : activeLabel}</h2>{type !== "order" && <p className="mt-0.5 text-[13px] text-[#6F6B63]">Remplissez ces informations pour contacter l’établissement.</p>}</div><button type="button" onClick={() => setOpen(false)} disabled={loading} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F3EE] text-lg">×</button></div>
        <form onSubmit={submit} className="mt-4 space-y-2.5">
          {craft && craft.rules.length > 0 && <ul className="space-y-1 rounded-[16px] bg-[#F7FFD0] px-3.5 py-3 text-[12.5px] leading-[1.45] text-[#3D3A34] shadow-[inset_0_0_0_1.5px_#D7FF08]">{craft.rules.map((rule) => <li key={rule} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A0703]" />{rule}</li>)}</ul>}
          {type === "order" && products.length > 0 && <div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5">{/* Boutique : on revoit son panier. Menu (snack, restaurant) : tous les plats restent visibles pour en ajouter d'autres. */}
            {(shopMode && orderProducts.length ? orderProducts : products).map((product) => { const quantity = quantities[product.id] ?? 0; return <div key={product.id} className={"flex items-center gap-3 rounded-[16px] p-1.5 transition-colors " + (quantity > 0 && !shopMode ? "bg-[#F7FFD0] shadow-[inset_0_0_0_1.5px_#D7FF08]" : "")}>
              {product.image_url ? <img src={product.image_url} alt="" className="h-[52px] w-[52px] shrink-0 rounded-[14px] object-cover" /> : <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[#E9E7DF] text-[#B9B5AA]">◇</span>}
              <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold">{product.name}</p><div className="mt-1 flex items-center gap-1.5 text-xs text-[#6F6B63]"><button type="button" onClick={() => setQuantity(product.id, quantity - 1)} aria-label={"Retirer un " + product.name} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F4F3EE] text-[#0A0703]">−</button><span className="min-w-12 text-center">Qté {quantity}</span><button type="button" onClick={() => setQuantity(product.id, quantity + 1)} aria-label={"Ajouter un " + product.name} className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F4F3EE] text-[#0A0703]">+</button></div></div>
              <span className="shrink-0 text-[14px] font-bold">{formatPrice(product.price * Math.max(quantity, 1), product.currency)}</span>
            </div>; })}</div>
            <div className="mt-4 flex justify-between border-t border-[#ECEBE6] pt-3.5 text-[18px] font-bold"><span>Total</span><span>{formatPrice(cartTotal, cartCurrency)}</span></div>
          </div>}
          {type === "order" && craft && (craft.orderReceptionModes?.length || craft.orderDateLabel) && <div className="grid gap-2.5">
            {craft.orderReceptionModes && craft.orderReceptionModes.length > 1 && <div role="radiogroup" aria-label="Mode de réception" className="grid grid-cols-2 gap-2">{craft.orderReceptionModes.map((mode) => <button key={mode} type="button" role="radio" aria-checked={reception === mode} onClick={() => setReception(mode)} className={"h-11 rounded-full text-[13px] font-semibold transition " + (reception === mode ? "bg-[#0A0703] text-white" : "bg-[#F4F3EE] text-[#0A0703]")}>{mode}</button>)}</div>}
            {craft.orderDateLabel && <label className="block text-xs font-medium text-[#6F6B63]">{craft.orderDateLabel}<input required type="datetime-local" value={requestedAt} onChange={(event) => setRequestedAt(event.target.value)} min={minOrderTime} className={input + " mt-1"}/></label>}
          </div>}
          {type === "booking" && roomMode && <div className="space-y-1.5 rounded-[18px] bg-[#F4F3EE] p-2"><p className="px-1.5 pt-1 text-xs font-semibold text-[#3D3A34]">Choisissez votre chambre</p>
            {rooms.map((item) => <label key={item.id} className={"flex cursor-pointer items-center gap-3 rounded-[14px] border-2 bg-white p-2.5 transition " + (selectedRoom === item.id ? "border-[#0A0703]" : "border-transparent")}><input type="radio" name="selected_room" checked={selectedRoom === item.id} onChange={() => setSelectedRoom(item.id)} className="sr-only"/><span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">{item.name}</span>{item.capacity ? <span className="block text-xs text-[#6F6B63]">{item.capacity} personne{item.capacity > 1 ? "s" : ""}</span> : null}</span><span className="shrink-0 text-[13px] font-semibold">{formatPrice(item.price, item.currency)}<span className="font-normal text-[#6F6B63]"> / nuit</span></span><span className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 " + (selectedRoom === item.id ? "border-[#0A0703] bg-[#D7FF08]" : "border-[#E2E0D8]")}>{selectedRoom === item.id && <span className="h-2 w-2 rounded-full bg-[#0A0703]" />}</span></label>)}
          </div>}
          {type === "booking" && tableMode && <div className="space-y-2.5"><label className="block text-xs font-medium text-[#6F6B63]">Date et heure souhaitées<input required type="datetime-local" value={requestedAt} onChange={(event) => setRequestedAt(event.target.value)} min={minBookingTime} className={input + " mt-1"}/></label><label className="block text-xs font-medium text-[#6F6B63]">Nombre de personnes<select required value={guests} onChange={(event) => setGuests(event.target.value)} className={input + " mt-1"}>{Array.from({ length: 20 }, (_, i) => String(i + 1)).map((n) => <option key={n} value={n}>{n} personne{n === "1" ? "" : "s"}</option>)}</select></label></div>}
          {type === "booking" && !roomMode && products.length > 0 && <div className="space-y-1.5 rounded-[18px] bg-[#F4F3EE] p-2"><p className="px-1.5 pt-1 text-xs font-semibold text-[#3D3A34]">{serviceMode ? (craft ? craft.bookingItemLabel ?? "Choisissez votre formule" : "Choisissez votre prestation") : tableMode ? "Pré-commander des plats (facultatif)" : bookingDateMode === "stay" ? "Choisissez votre chambre" : "Choisissez une prestation (facultatif)"}</p>
            {products.map((product) => serviceMode ? <label key={product.id} className={"flex cursor-pointer items-center gap-3 rounded-[14px] border-2 bg-white p-2 transition " + (selectedService === product.id ? "border-[#0A0703]" : "border-transparent")}><input type="radio" name="selected_service" checked={selectedService === product.id} onChange={() => setSelectedService(product.id)} className="sr-only"/>{product.image_url ? <img src={product.image_url} alt="" className="h-12 w-12 shrink-0 rounded-[10px] object-cover"/> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#F4F3EE] text-[#B9B5AA]">✦</span>}<span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">{product.name}</span>{product.description && <span className="block line-clamp-1 text-xs text-[#6F6B63]">{product.description}</span>}</span><span className="shrink-0 text-[13px] font-semibold">{formatPrice(product.price, product.currency)}</span><span className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 " + (selectedService === product.id ? "border-[#0A0703] bg-[#D7FF08]" : "border-[#E2E0D8]")}>{selectedService === product.id && <span className="h-2 w-2 rounded-full bg-[#0A0703]" />}</span></label> : <div key={product.id} className="flex items-center gap-3 rounded-[14px] bg-white p-2"><div className="min-w-0 flex-1 pl-1"><p className="truncate text-[13.5px] font-semibold">{product.name}</p><p className="text-xs text-[#6F6B63]">{formatPrice(product.price, product.currency)}</p></div>{stepper(product)}</div>)}
            {tableMode && cartCount > 0 && <div className="flex items-center justify-between px-2 pb-1 pt-1.5 text-[13px]"><span className="text-[#6F6B63]">{cartCount} plat{cartCount > 1 ? "s" : ""}</span><strong className="text-[15px] font-semibold">{formatPrice(cartTotal, cartCurrency)}</strong></div>}
          </div>}
          {type === "booking" && !tableMode && (bookingDateMode === "stay" ? <div className="grid grid-cols-2 gap-2.5"><label className="block text-xs font-medium text-[#6F6B63]">{bookingStartLabel}<input required type="date" value={requestedAt} onChange={(event) => setRequestedAt(event.target.value)} min={new Date().toISOString().slice(0, 10)} className={input + " mt-1"}/></label><label className="block text-xs font-medium text-[#6F6B63]">{bookingEndLabel}<input required type="date" value={checkoutDate} onChange={(event) => setCheckoutDate(event.target.value)} min={requestedAt || new Date().toISOString().slice(0, 10)} className={input + " mt-1"}/></label></div> : slotDays.length ? <div className="space-y-2 rounded-[18px] bg-[#F4F3EE] p-2.5">
            <p className="px-0.5 text-xs font-semibold text-[#3D3A34]">Choisissez votre créneau</p>
            <div className="-mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 pb-0.5">{slotDays.map((day) => <button key={day.date} type="button" onClick={() => setRequestedAt(day.date)} className={"shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold capitalize transition " + (slotDay?.date === day.date ? "bg-[#0A0703] text-white" : "bg-white text-[#0A0703]")}>{day.label}</button>)}</div>
            {slotDay && <div className="grid grid-cols-4 gap-1.5">{slotDay.slots.map((slot) => <button key={slot.value} type="button" disabled={slot.left <= 0} onClick={() => setRequestedAt(slot.value)} aria-pressed={requestedAt === slot.value} className={"rounded-[12px] py-2 text-[13px] font-semibold tabular-nums transition disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[#B9B5AA] disabled:line-through " + (requestedAt === slot.value ? "bg-[#D7FF08] text-[#0A0703] shadow-[inset_0_0_0_1.5px_#0A0703]" : "bg-white text-[#0A0703]")}>{slot.time}{slot.capacity > 1 && slot.left > 0 && <span className="block text-[9.5px] font-medium text-[#6F6B63]">{slot.left} place{slot.left > 1 ? "s" : ""}</span>}</button>)}</div>}
            {requestedAt.length < 16 && <p className="px-0.5 text-[11.5px] text-[#6F6B63]">Touchez une heure pour la sélectionner.</p>}
          </div>
          : <label className="block text-xs font-medium text-[#6F6B63]">Date et heure souhaitées<input required type="datetime-local" value={requestedAt} onChange={(event) => setRequestedAt(event.target.value)} min={minBookingTime} className={input + " mt-1"}/></label>)}
          {type === "booking" && craft?.bookingPlaceLabel && <input maxLength={160} value={place} onChange={(event) => setPlace(event.target.value)} required={Boolean(craft.bookingPlaceRequired)} minLength={craft.bookingPlaceRequired ? 2 : undefined} placeholder={craft.bookingPlacePlaceholder ?? craft.bookingPlaceLabel + " (ville, adresse)"} className={input}/>}
          {type === "booking" && roomMode && room && nights > 0 && <div className="flex items-center justify-between rounded-[14px] bg-[#F4F3EE] px-3.5 py-3 text-[13px]"><span className="text-[#6F6B63]">{nights} nuit{nights > 1 ? "s" : ""} × {formatPrice(room.price, room.currency)}</span><strong className="text-[15px] font-semibold">≈ {formatPrice(nights * room.price, room.currency)}</strong></div>}
          <input required minLength={2} maxLength={160} value={name} onChange={(event) => setName(event.target.value)} placeholder="Votre nom complet" autoComplete="name" className={input}/>
          <input required minLength={6} maxLength={40} value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Téléphone" type="tel" autoComplete="tel" className={input}/>
          {type !== "order" && <input type="email" maxLength={254} required={type === "booking" && bookingDateMode === "stay"} value={email} onChange={(event) => setEmail(event.target.value)} placeholder={type === "booking" && bookingDateMode === "stay" ? "E-mail (obligatoire)" : "E-mail (facultatif)"} autoComplete="email" className={input}/>}
          <textarea maxLength={2000} rows={type === "quote" ? 4 : 2} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={type === "quote" ? (craft?.quotePlaceholder ?? "Décrivez votre besoin pour recevoir un devis…") : type === "order" ? (craft?.orderNotePlaceholder ?? "Adresse de livraison, précisions…") : "Message ou précision (facultatif)"} className={input + " resize-none"}/>
          <button type="submit" disabled={loading || (type === "order" && selectedItems.length === 0) || (orderNeedsDate && !requestedAt) || (type === "booking" && bookingDateMode === "stay" && (!requestedAt || !checkoutDate || checkoutDate <= requestedAt || (roomMode ? !selectedRoom : stayRequiresItem && selectedItems.length === 0))) || (serviceMode && type === "booking" && (!selectedService || requestedAt.length < 16))} className="flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40" style={{ backgroundColor: accent, color: onAccent }}>{type === "order" && hasWhatsApp && !loading && <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21l1.7-5A9 9 0 1 1 8 19.4L3 21z" /></svg>}{loading ? "Envoi en cours…" : type === "order" ? (cartCount === 0 ? "Ajoutez au moins un article" : hasWhatsApp ? "Commander sur WhatsApp" : "Envoyer la commande") : type === "booking" ? (serviceMode ? "Envoyer ma demande de rendez-vous" : "Envoyer ma demande de réservation") : "Envoyer ma demande de devis"}</button>
        </form>
        {feedback && <div role="status" className={"mt-3 rounded-[16px] p-3.5 text-[13.5px] " + (feedback.ok ? "bg-[#F4F3EE] text-[#0A0703]" : "bg-[#FDECEA] text-[#B42318]")}>{feedback.text}{whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-semibold text-white">{type === "order" ? "Envoyer le récapitulatif sur WhatsApp" : "Confirmer sur WhatsApp"} ↗</a>}</div>}
        <p className="mt-3 text-center text-[11px] leading-5 text-[#9A968C]">Une commande ou réservation n’est confirmée qu’après validation par l’établissement.</p>
      </section>
    </div>}
  </>;
}

function formatPrice(value: number, currency: string) {
  return Number(value).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " " + (currency === "MAD" ? "DH" : currency);
}
