"use client";

import { useState } from "react";
import { FoodIllustration } from "@/components/cards/food-illustrations";
import {
  submitPublicGymRegistration, submitPublicSchoolEnrollment,
} from "@/app/actions/public-business-modules";

type CatalogItem = { id: string; item_type: string; name: string; description: string | null; price: number; currency: string; duration_minutes: number | null; capacity: number | null; image_url?: string | null };
type GymPlan = { id: string; name: string; description: string | null; price: number; currency: string; duration_days: number; benefits: string[] };
type SchoolProgram = { id: string; title: string; description: string | null; duration_label: string | null; price: number | null; currency: string; start_date: string | null; end_date: string | null };

function isDark(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return true;
  const n = parseInt(m[1], 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 90;
}

export function PublicBusinessModules({ slug, modules, catalog, plans, programs, accent, whatsappPhone, bookHref, adultTraining = false, quoteMode = false, catalogLabels, tradeHint = "", showCatalog: showCatalogEnabled = true, showRequests: showRequestsEnabled = true }: {
  slug: string; modules: string[]; catalog: CatalogItem[]; plans: GymPlan[]; programs: SchoolProgram[]; accent: string; whatsappPhone?: string; bookHref?: string; adultTraining?: boolean; quoteMode?: boolean; catalogLabels?: { title: string; one: string; many: string; food?: boolean }; tradeHint?: string; showCatalog?: boolean; showRequests?: boolean;
}) {
  const enabled = (id: string) => modules.includes(id);
  const services = catalog.filter((item) => item.item_type !== "room");
  const rooms = catalog.filter((item) => item.item_type === "room");
  if (!services.length && !rooms.length && !enabled("gym_registration") && !enabled("school_registration")) return null;
  const buttonStyle = { backgroundColor: accent };
  const whatsapp = (whatsappPhone || "").replace(/\D/g, "");
  const hasMenu = services.some((item) => item.item_type === "menu");
  const showCatalog = showCatalogEnabled !== false;
  const showRequests = showRequestsEnabled !== false;
  // Couleur des boutons noirs : l'accent de la carte, ou le lime si l'accent est trop sombre.
  const mark = isDark(accent) ? "#D7FF08" : accent;
  const price = (item: CatalogItem) => `${Number(item.price).toLocaleString("fr-FR")} ${item.currency === "MAD" ? "DH" : item.currency}`;

  return <div className="space-y-3">
    {(showCatalog && enabled("service_catalog") && services.length > 0) && <section id={hasMenu ? "menu" : "prestations"} className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
      <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">{catalogLabels ? catalogLabels.title : hasMenu ? "Notre menu" : quoteMode ? "Nos interventions" : "Nos prestations"}</h2><span className="text-xs text-[#6F6B63]">{services.length} {catalogLabels ? (services.length > 1 ? catalogLabels.many : catalogLabels.one) : hasMenu ? (services.length > 1 ? "plats" : "plat") : quoteMode ? (services.length > 1 ? "interventions" : "intervention") : (services.length > 1 ? "prestations" : "prestation")}</span></div>
      {quoteMode && !hasMenu && <p className="mt-1 text-[13px] text-[#6F6B63]">Tarifs indicatifs. Le prix exact est fixé après le devis gratuit.</p>}
      {hasMenu
        ? <MenuGrid items={services} mark={mark} renderItem={(item) => {
          const order = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour, je souhaite commander : ${item.name} (${price(item)}).`)}` : "";
          // Pâtisserie, artisanat d'art : « + » ajoute l'article à la fiche de commande (délai, retrait/livraison).
          const plus = showRequests && catalogLabels ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "order", addItemId: item.id } }))} aria-label={`Ajouter ${item.name} à ma commande`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A0703] text-lg font-semibold leading-none transition active:scale-90" style={{ color: mark }}>+</button> : showRequests && order ? <a href={order} target="_blank" rel="noopener noreferrer" aria-label={`Commander ${item.name} sur WhatsApp`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0A0703] text-lg font-semibold leading-none transition active:scale-90" style={{ color: mark }}>+</a> : null;
          return <article key={item.id} className="flex flex-col overflow-hidden rounded-[18px] bg-[#F4F3EE]">
            {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="aspect-[1/0.9] w-full object-cover" /> : (catalogLabels && !catalogLabels.food ? <div className="flex aspect-[1/0.9] w-full items-center justify-center bg-[#E9E7DF] text-3xl text-[#B9B5AA]" aria-hidden="true">◇</div> : <FoodIllustration name={item.name} description={item.description} />)}
            <div className="flex flex-1 flex-col p-3">
              <h3 className="text-[13.5px] font-semibold leading-snug">{item.name}</h3>
              {item.description && <p className="mt-1 line-clamp-2 text-[11.5px] leading-[1.45] text-[#6F6B63]">{item.description}</p>}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
                <strong className="text-[14px] font-semibold">{price(item)}</strong>
                {plus}
              </div>
            </div>
          </article>;
        }} />
        : quoteMode ? <ArtisanServices services={services} tradeHint={tradeHint} mark={mark} showRequests={showRequests} price={price} />
        : <div className="mt-2 divide-y divide-[#ECEBE6]">{services.map((item) => {
          const ask = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Bonjour, je souhaite réserver : ${item.name} (${price(item)}).`)}` : "";
          const href = bookHref || ask;
          return <article key={item.id} className="flex items-center gap-3 py-3">
            {item.image_url && <img src={item.image_url} alt={item.name} loading="lazy" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" />}
            <div className="min-w-0 flex-1">
              <h3 className="text-[14px] font-semibold leading-snug">{item.name}</h3>
              {item.description && <p className="mt-0.5 truncate text-xs text-[#6F6B63]">{item.description}</p>}
              <p className="mt-1 flex items-center gap-2 text-xs"><strong className="text-[13.5px] font-semibold">{price(item)}</strong>{item.duration_minutes ? <span className="rounded-full bg-[#F4F3EE] px-2 py-0.5 font-medium text-[#5E5A52]">{item.duration_minutes} min</span> : null}</p>
            </div>
            {/* Réservation sur la carte : « Réserver » ouvre la fiche avec cette prestation déjà choisie. */}
            {showRequests && href === "#demandes" ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "booking", serviceId: item.id } }))} className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0A0703] px-3.5 text-xs font-semibold transition active:scale-95" style={{ color: mark }}>Réserver</button>
              : showRequests && href && <a href={href} {...(href.startsWith("#") ? {} : { target: "_blank", rel: "noopener noreferrer" })} className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0A0703] px-3.5 text-xs font-semibold transition active:scale-95" style={{ color: mark }}>Réserver</a>}
          </article>;
        })}</div>}
    </section>}
    {(showCatalog && enabled("room_catalog") && rooms.length > 0) && <section id="chambres" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
      <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">Nos chambres</h2><span className="text-xs text-[#6F6B63]">{rooms.length} {rooms.length > 1 ? "chambres" : "chambre"}</span></div>
      <div className="mt-3.5 grid gap-3">{rooms.map((item) => <article key={item.id} className="overflow-hidden rounded-[20px] border border-[#ECEBE6]">
        <div className="relative">
          {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="aspect-[16/10] w-full object-cover" /> : <RoomIllustration seed={item.id + item.name} />}
          <span className="absolute left-3 top-3 rounded-full bg-[#0A0703] px-3 py-1.5 text-[12.5px] font-semibold text-white"><span style={{ color: mark }}>{price(item)}</span> / nuit</span>
        </div>
        <div className="p-4">
          <h3 className="text-[16px] font-semibold leading-5">{item.name}</h3>
          {item.description && (item.description.includes(" · ")
            ? <div className="mt-2.5 flex flex-wrap gap-1.5">{item.capacity ? <span className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11.5px] font-medium text-[#3D3A34]">{item.capacity} personne{item.capacity > 1 ? "s" : ""}</span> : null}{item.description.split(" · ").slice(0, 5).map((chip) => <span key={chip} className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11.5px] font-medium text-[#3D3A34]">{chip}</span>)}</div>
            : <><p className="mt-1.5 text-[13px] leading-5 text-[#6F6B63]">{item.description}</p>{item.capacity ? <p className="mt-1.5 text-xs font-medium text-[#5E5A52]">{item.capacity} personne{item.capacity > 1 ? "s" : ""}</p> : null}</>)}
          {!item.description && item.capacity ? <p className="mt-1.5 text-xs font-medium text-[#5E5A52]">{item.capacity} personne{item.capacity > 1 ? "s" : ""}</p> : null}
          {showRequests && bookHref && <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "booking", roomId: item.id } }))} className="mt-3.5 flex h-11 w-full items-center justify-center rounded-full bg-[#0A0703] text-[13px] font-semibold transition active:scale-[.98]" style={{ color: mark }}>Réserver cette chambre</button>}
        </div>
      </article>)}</div>
    </section>}
    {showRequests && enabled("gym_registration") && <GymSignup slug={slug} plans={plans} mark={mark} />}
    {showRequests && enabled("school_registration") && <SchoolSignup slug={slug} programs={programs} mark={mark} adult={adultTraining} />}
  </div>;
}

/**
 * Icône d'une intervention d'artisan : d'abord d'après le nom de l'intervention,
 * sinon d'après le métier écrit sur la carte (fonction, secteur), sinon une clé.
 */
const TRADE_ICONS: { test: RegExp; path: string }[] = [
  { test: /salle de bain|sanitaire|douche italienne|baignoire/, path: "M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 20l-1 2M17 20l1 2" },
  { test: /chauffe.?eau|chauffag|chaudi|radiateur|gaz/, path: "M12 22a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6z" },
  { test: /fuite|plomb|debouch|wc|evier|robinet|canalis|tuyau|lavabo/, path: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" },
  { test: /electri|prise|tableau|eclairage|cabl|interrupteur|disjonct/, path: "M13 2 4 14h7l-1 8 9-12h-7z" },
  { test: /serrur|cle |cles|blind|cadenas|verrou/, path: "M8 21a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM11.5 12.5 21 3M17 7l3 3M15 9l2 2" },
  { test: /clim|froid|ventil|frigor/, path: "M12 2v20M4 6l16 12M20 6 4 18" },
  { test: /menuis|bois|porte|placard|meuble|parquet|charpent|ebenist/, path: "M14 4l6 6-3 3-6-6zM11 7l-8 8 2 2 2 2 8-8M3 21l4-4" },
  { test: /peint|enduit|papier peint|ravalement/, path: "M4 4h13v5H4zM17 6.5h3V12h-8v3M10 15h4v6h-4z" },
  { test: /macon|carrel|beton|mur|faience|zellige|platre|cloison/, path: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4" },
  { test: /vitr|alumin|fenetre|baie|miroir|pvc/, path: "M4 3h16v18H4zM12 3v18M4 12h16" },
  { test: /jardin|elag|gazon|arros|paysag/, path: "M5 21c0-9 6-15 16-16-1 10-7 16-16 16zM5 21l8-8" },
];
const WRENCH = "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.4-.4-2.4z";
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function tradeIcon(text: string, trade: string) {
  const own = fold(text);
  return (TRADE_ICONS.find((icon) => icon.test.test(own)) ?? TRADE_ICONS.find((icon) => icon.test.test(fold(trade))))?.path ?? WRENCH;
}

/** Groupes de métiers, dans l'ordre où l'artisan les cite dans sa fonction. */
const TRADE_GROUPS: { key: string; label: string; test: RegExp; path: string }[] = [
  { key: "plomberie", label: "Plomberie", test: /plomb|fuite|debouch|wc|evier|robinet|canalis|tuyau|lavabo|sanitaire|chauffe.?eau/, path: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" },
  { key: "chauffage", label: "Chauffage", test: /chauffag|chaudi|radiateur|gaz/, path: "M12 22a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6z" },
  { key: "electricite", label: "Électricité", test: /electri|prise|tableau|eclairage|cabl|interrupteur|disjonct/, path: "M13 2 4 14h7l-1 8 9-12h-7z" },
  { key: "clim", label: "Climatisation", test: /clim|froid|ventil|frigor/, path: "M12 2v20M4 6l16 12M20 6 4 18" },
  { key: "serrurerie", label: "Serrurerie", test: /serrur|blind|cadenas|verrou/, path: "M8 21a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM11.5 12.5 21 3M17 7l3 3M15 9l2 2" },
  { key: "renovation", label: "Rénovation", test: /renov|salle de bain|cuisine|amenag|peint|carrel|faience|macon|platre|enduit/, path: "M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 20l-1 2M17 20l1 2" },
  { key: "menuiserie", label: "Menuiserie", test: /menuis|bois|porte|placard|meuble|parquet|charpent|ebenist/, path: "M14 4l6 6-3 3-6-6zM11 7l-8 8 2 2 2 2 8-8M3 21l4-4" },
  { key: "peinture", label: "Peinture", test: /peint|enduit|ravalement/, path: "M4 4h13v5H4zM17 6.5h3V12h-8v3M10 15h4v6h-4z" },
  { key: "maconnerie", label: "Maçonnerie & carrelage", test: /macon|carrel|beton|faience|zellige|platre|cloison/, path: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4" },
  { key: "vitrerie", label: "Vitrerie & alu", test: /vitr|alumin|fenetre|baie|miroir|pvc/, path: "M4 3h16v18H4zM12 3v18M4 12h16" },
  { key: "jardin", label: "Jardinage", test: /jardin|elag|gazon|arros|paysag/, path: "M5 21c0-9 6-15 16-16-1 10-7 16-16 16zM5 21l8-8" },
];

/** Range les interventions par métier : d'abord les métiers cités dans la fonction (dans cet ordre), puis les autres. */
function groupByTrade(services: CatalogItem[], tradeHint: string) {
  const cited = fold(tradeHint).split(/[·,/&|+\-]|\bet\b/).map((part) => part.trim()).filter(Boolean)
    .map((part) => TRADE_GROUPS.find((trade) => trade.test.test(part))).filter((trade): trade is (typeof TRADE_GROUPS)[number] => Boolean(trade));
  const order = [...new Map(cited.map((trade) => [trade.key, trade])).values()];
  const buckets = new Map<string, CatalogItem[]>();
  const pick = (text: string, pool: typeof TRADE_GROUPS) => pool.find((trade) => trade.test.test(fold(text)));
  for (const item of services) {
    const trade = pick(item.name, order) ?? pick(item.description ?? "", order) ?? pick(item.name, TRADE_GROUPS) ?? pick(item.description ?? "", TRADE_GROUPS) ?? order[0];
    const key = trade?.key ?? "autres";
    if (trade && !order.includes(trade)) order.push(trade);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  const groups = order.filter((trade) => buckets.has(trade.key)).map((trade) => ({ key: trade.key, label: trade.label, path: trade.path, items: buckets.get(trade.key)! }));
  if (buckets.has("autres")) groups.push({ key: "autres", label: "Autres interventions", path: WRENCH, items: buckets.get("autres")! });
  return groups;
}

function ArtisanServices({ services, tradeHint, mark, showRequests, price }: { services: CatalogItem[]; tradeHint: string; mark: string; showRequests: boolean; price: (item: CatalogItem) => string }) {
  const groups = groupByTrade(services, tradeHint);
  const [active, setActive] = useState("all");
  const row = (item: CatalogItem) => {
    const free = Number(item.price) <= 0;
          return <article key={item.id} className="flex items-center gap-3 rounded-[18px] bg-[#F4F3EE] p-3">
            {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" /> : <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#0A0703]" style={{ color: mark }}><svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={tradeIcon(item.name + " " + (item.description ?? ""), tradeHint)} /></svg></span>}
            <div className="min-w-0 flex-1">
              <h3 className="text-[14px] font-semibold leading-snug">{item.name}</h3>
              {item.description && <p className="mt-0.5 line-clamp-2 text-xs leading-[1.45] text-[#6F6B63]">{item.description}</p>}
              <p className="mt-1 text-[13px]">{free ? <strong className="font-semibold">Sur devis</strong> : <><span className="text-[#6F6B63]">dès </span><strong className="font-semibold">{price(item)}</strong></>}</p>
            </div>
            {showRequests && <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "quote", message: `Intervention : ${item.name}\n` } }))} className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0A0703] px-3.5 text-xs font-semibold transition active:scale-95" style={{ color: mark }}>Devis</button>}
          </article>;
  };
  if (groups.length < 2) return <div className="mt-3.5 grid gap-2">{services.map(row)}</div>;
  const shown = active === "all" ? groups : groups.filter((group) => group.key === active);
  const chip = (key: string, label: string, count: number, path?: string) => {
    const on = active === key;
    return <button key={key} type="button" aria-pressed={on} onClick={() => setActive(key)} className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition active:scale-95 ${on ? "bg-[#0A0703] text-white" : "bg-[#F4F3EE] text-[#0A0703]"}`}>
      {path && <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="none" stroke={on ? mark : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>}
      {label}<span className={on ? "text-white/60" : "text-[#6F6B63]"}>{count}</span>
    </button>;
  };
  return <>
    <div className="-mx-[18px] mt-3.5 flex gap-1.5 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
      {chip("all", "Tout", services.length)}
      {groups.map((group) => chip(group.key, group.label, group.items.length, group.path))}
    </div>
    <div className="mt-3 space-y-4">{shown.map((group) => <div key={group.key}>
      {active === "all" && <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[.08em] text-[#6F6B63]"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 text-[#0A0703]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={group.path} /></svg>{group.label}</h3>}
      <div className="grid gap-2">{group.items.map(row)}</div>
    </div>)}</div>
  </>;
}

/** Menu (snack, café, restaurant) : catégories déduites du nom des plats, avec onglets quand il y en a plusieurs. */
const MENU_CATEGORIES: { label: string; test: RegExp }[] = [
  { label: "Petit-déjeuner", test: /petit.?dej|msemen|harcha|baghrir|omelette|oeufs?\b|beldi/ },
  { label: "Burgers", test: /burger/ },
  { label: "Sandwichs & tacos", test: /sandwich|tacos|panini|wrap|shawarma|chawarma|kebab|sub\b|baguette/ },
  { label: "Pizzas", test: /pizza/ },
  { label: "Salades", test: /salade|bowl/ },
  { label: "Plats", test: /tajine|tagine|couscous|plat\b|grill|brochette|poulet|viande|poisson|pates|pasta|spaghet|tagliat|lasagne|riz|frites/ },
  { label: "Desserts & crêpes", test: /dessert|crepe|gaufre|gateau|tarte|glace|patisser|cheesecake|tiramisu|fondant|cookie|brownie/ },
  { label: "Boissons", test: /\bcafe\b|\bthe\b|jus|soda|boisson|\beau\b|smoothie|milkshake|latte|cappuccino|espresso|nespresso|coca|limonade|mojito|panache|ice tea/ },
];
function MenuGrid({ items, renderItem, mark }: { items: CatalogItem[]; renderItem: (item: CatalogItem) => React.ReactNode; mark: string }) {
  const [active, setActive] = useState("Tout");
  const buckets = new Map<string, CatalogItem[]>();
  for (const item of items) {
    const label = MENU_CATEGORIES.find((category) => category.test.test(fold(item.name)))?.label ?? MENU_CATEGORIES.find((category) => category.test.test(fold(item.description ?? "")))?.label ?? "Autres";
    buckets.set(label, [...(buckets.get(label) ?? []), item]);
  }
  const groups = [...MENU_CATEGORIES.map((category) => category.label), "Autres"].filter((label) => buckets.has(label)).map((label) => ({ label, items: buckets.get(label)! }));
  const grid = (list: CatalogItem[]) => <div className="grid grid-cols-2 gap-2.5">{list.map(renderItem)}</div>;
  if (groups.length < 2) return <div className="mt-3.5">{grid(items)}</div>;
  const shown = active === "Tout" ? groups : groups.filter((group) => group.label === active);
  return <>
    <div className="-mx-[18px] mt-3.5 flex gap-1.5 overflow-x-auto px-[18px] pb-1 [scrollbar-width:none]">
      {[{ label: "Tout", count: items.length }, ...groups.map((group) => ({ label: group.label, count: group.items.length }))].map((tab) => {
        const on = active === tab.label;
        return <button key={tab.label} type="button" aria-pressed={on} onClick={() => setActive(tab.label)} className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition active:scale-95 ${on ? "bg-[#0A0703] text-white" : "bg-[#F4F3EE] text-[#0A0703]"}`}>{tab.label}<span style={on ? { color: mark } : undefined} className={on ? "" : "text-[#6F6B63]"}>{tab.count}</span></button>;
      })}
    </div>
    {/* « Tout » : une seule grille continue, rangée par catégorie (pas de trous entre les catégories). */}
    <div className="mt-3">{grid(shown.flatMap((group) => group.items))}</div>
  </>;
}

/** Illustration de chambre (lit) quand l'établissement n'a pas encore de photo. */
function RoomIllustration({ seed }: { seed: string }) {
  const tones = ["#D7FF08", "#E4E1D9", "#0135B4", "#C8C2B4"];
  const tone = tones[[...seed].reduce((n, c) => n + c.charCodeAt(0), 0) % tones.length];
  return <div aria-hidden="true" className="flex aspect-[16/10] items-end justify-center bg-[#F4F3EE] px-6 pt-12">
    <svg viewBox="0 0 300 140" className="h-full w-full max-w-[320px]">
      <rect x="62" y="20" width="176" height="62" rx="10" fill="#FFFFFF" stroke="#0A0703" strokeWidth="3" />
      <rect x="40" y="76" width="220" height="40" rx="8" fill={tone} stroke="#0A0703" strokeWidth="3" />
      <rect x="78" y="56" width="58" height="26" rx="9" fill="#FFFFFF" stroke="#0A0703" strokeWidth="3" />
      <rect x="164" y="56" width="58" height="26" rx="9" fill="#FFFFFF" stroke="#0A0703" strokeWidth="3" />
      <rect x="40" y="96" width="220" height="20" rx="6" fill="#0A0703" opacity=".12" />
      <path d="M50 116v18M250 116v18" stroke="#0A0703" strokeWidth="5" strokeLinecap="round" />
      <path d="M14 136h272" stroke="#0A0703" strokeWidth="3" strokeLinecap="round" />
    </svg>
  </div>;
}

const inputCls = "h-12 w-full rounded-[14px] bg-[#F4F3EE] px-3.5 text-[14px] text-[#0A0703] outline-none placeholder:text-[#A19D94] focus:ring-2 focus:ring-[#0A0703]";
const dh = (value: number | null, currency: string) => value == null ? "" : `${Number(value).toLocaleString("fr-FR")} ${currency === "MAD" ? "DH" : currency}`;

function durationLabel(days: number) {
  if (days >= 360) return days >= 720 ? `${Math.round(days / 365)} ans` : "1 an";
  if (days >= 28) { const months = Math.round(days / 30); return `${months} mois`; }
  if (days >= 7 && days % 7 === 0) return `${days / 7} semaine${days > 7 ? "s" : ""}`;
  return `${days} jour${days > 1 ? "s" : ""}`;
}

function Sent({ title, text }: { title: string; text: string }) {
  return <div className="mt-3.5 rounded-[18px] bg-[#0A0703] p-4 text-white"><p className="text-[15px] font-semibold"><span className="text-[#D7FF08]">✓</span> {title}</p><p className="mt-1 text-[13px] text-white/70">{text}</p></div>;
}

/** Salle de sport : formules d'abonnement à choisir, puis demande d'inscription. */
function GymSignup({ slug, plans, mark }: { slug: string; plans: GymPlan[]; mark: string }) {
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const chosen = plans.find((plan) => plan.id === planId);
  return <section id="abonnements" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
    <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">Nos abonnements</h2>{plans.length > 0 && <span className="text-xs text-[#6F6B63]">{plans.length} formule{plans.length > 1 ? "s" : ""}</span>}</div>
    {plans.length > 0 && <div role="radiogroup" aria-label="Formule d’abonnement" className="mt-3.5 grid gap-2.5">{plans.map((plan) => {
      const on = plan.id === planId;
      return <button key={plan.id} type="button" role="radio" aria-checked={on} onClick={() => setPlanId(plan.id)}
        className={`rounded-[18px] p-4 text-left transition active:scale-[.99] ${on ? "bg-[#0A0703] text-white" : "bg-[#F4F3EE]"}`}>
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0"><span className="block text-[15px] font-semibold">{plan.name}</span>{plan.description && <span className={`mt-0.5 block text-xs ${on ? "text-white/60" : "text-[#6F6B63]"}`}>{plan.description}</span>}</span>
          <span className="shrink-0 text-right"><span className="block text-[17px] font-semibold" style={on ? { color: mark } : undefined}>{dh(plan.price, plan.currency)}</span><span className={`text-[11px] ${on ? "text-white/60" : "text-[#6F6B63]"}`}>/ {durationLabel(plan.duration_days)}</span></span>
        </span>
        {(plan.benefits ?? []).length > 0 && <span className="mt-3 flex flex-wrap gap-1.5">{plan.benefits.slice(0, 5).map((benefit) => <span key={benefit} className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium ${on ? "bg-white/10 text-white" : "bg-white text-[#3D3A34]"}`}><span style={{ color: on ? mark : "#0A0703" }}>✓</span> {benefit}</span>)}</span>}
      </button>;
    })}</div>}
    {sent
      ? <Sent title="Demande d’inscription envoyée" text="La salle vous contacte rapidement pour confirmer votre abonnement et votre première séance." />
      : <form action={async (data) => { setBusy(true); setFailure(""); try { const result = await submitPublicGymRegistration(data); if (result.ok) setSent(true); else setFailure(result.message ?? "L’envoi n’a pas abouti."); } catch { setFailure("Connexion impossible. Vérifiez votre réseau et réessayez."); } finally { setBusy(false); } }} className="mt-3.5 grid gap-2">
        <input type="hidden" name="card_slug" value={slug} /><input type="hidden" name="membership_plan_id" value={planId} />
        <p className="text-[13px] font-semibold">{chosen ? `Je m’inscris : ${chosen.name}` : "Je m’inscris"}</p>
        <input required name="full_name" placeholder="Nom complet" maxLength={140} autoComplete="name" className={inputCls} />
        <input required name="phone" type="tel" placeholder="Téléphone" maxLength={40} autoComplete="tel" className={inputCls} />
        <input name="email" type="email" placeholder="E-mail (facultatif)" autoComplete="email" className={inputCls} />
        <label className="grid gap-1 text-xs font-medium text-[#6F6B63]">Date de début souhaitée<input name="preferred_start_date" type="date" className={inputCls} /></label>
        <textarea name="fitness_goals" rows={2} placeholder="Votre objectif : perte de poids, prise de muscle… (facultatif)" maxLength={1000} className={`${inputCls} h-auto py-3`} />
        {failure && <p role="alert" className="rounded-2xl bg-[#FFF1EE] px-4 py-3 text-[13px] font-medium text-[#9A2A12]">{failure}</p>}
        <button disabled={busy} className="mt-1 h-12 rounded-full bg-[#0A0703] text-[14px] font-semibold transition active:scale-[.98] disabled:opacity-60" style={{ color: mark }}>{busy ? "Envoi…" : "Demander mon inscription"}</button>
      </form>}
  </section>;
}

/** École / centre de formation : programmes à choisir, puis préinscription. */
function SchoolSignup({ slug, programs, mark, adult = false }: { slug: string; programs: SchoolProgram[]; mark: string; adult?: boolean }) {
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const chosen = programs.find((program) => program.id === programId);
  const date = (value: string | null) => value ? new Date(value + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "";
  return <section id="programmes" className="scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]">
    <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">{adult ? "Nos formations" : "Programmes & préinscription"}</h2>{programs.length > 0 && <span className="text-xs text-[#6F6B63]">{programs.length} {adult ? "formation" : "programme"}{programs.length > 1 ? "s" : ""}</span>}</div>
    <p className="mt-1 text-[13px] text-[#6F6B63]">{adult ? "Choisissez une formation, puis réservez votre place." : "Choisissez un programme, puis envoyez la préinscription."}</p>
    {programs.length > 0 && <div role="radiogroup" aria-label={adult ? "Formation" : "Programme"} className="mt-3.5 grid gap-2.5">{programs.map((program, index) => {
      const on = program.id === programId;
      const startDate = program.start_date ? new Date(program.start_date + "T12:00:00") : null;
      const end = date(program.end_date);
      return <button key={program.id} type="button" role="radio" aria-checked={on} onClick={() => setProgramId(program.id)}
        className={`relative flex gap-3.5 rounded-[20px] border bg-white p-3.5 text-left transition active:scale-[.99] ${on ? "border-[#0A0703] shadow-[0_0_0_1px_#0A0703]" : "border-[#ECEBE6]"}`}>
        <span className="flex w-[58px] shrink-0 flex-col items-center justify-center self-start rounded-[14px] bg-[#0A0703] py-2.5 text-center">
          {startDate
            ? <><span className="text-[10px] font-semibold uppercase tracking-[.1em] text-white/60">{startDate.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span><span className="text-[22px] font-semibold leading-7" style={{ color: mark }}>{startDate.getDate()}</span></>
            : <><span className="text-[10px] font-semibold uppercase tracking-[.1em] text-white/60">N°</span><span className="text-[22px] font-semibold leading-7" style={{ color: mark }}>{String(index + 1).padStart(2, "0")}</span></>}
        </span>
        <span className="min-w-0 flex-1 pr-7">
          <span className="block text-[15px] font-semibold leading-5">{program.title}</span>
          {program.description && <span className="mt-1 block text-[12.5px] leading-5 text-[#6F6B63]">{program.description}</span>}
          <span className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {program.duration_label && <span className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11.5px] font-medium text-[#3D3A34]">{program.duration_label}</span>}
            {end && <span className="rounded-full bg-[#F4F3EE] px-2.5 py-1 text-[11.5px] font-medium text-[#3D3A34]">Jusqu’au {end}</span>}
          </span>
          {program.price != null && <span className="mt-2.5 block text-[17px] font-semibold">{dh(program.price, program.currency)}</span>}
        </span>
        <span aria-hidden="true" className={`absolute right-3.5 top-3.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 text-[12px] font-bold ${on ? "border-[#0A0703] bg-[#0A0703]" : "border-[#D6D3CB]"}`} style={on ? { color: mark } : undefined}>{on ? "✓" : ""}</span>
      </button>;
    })}</div>}
    {sent
      ? <Sent title={adult ? "Inscription envoyée" : "Préinscription envoyée"} text={adult ? "Le centre vous rappelle pour confirmer votre place et les modalités de paiement." : "L’établissement vous contacte pour finaliser l’inscription."} />
      : <form action={async (data) => { setBusy(true); setFailure(""); try { const result = await submitPublicSchoolEnrollment(data); if (result.ok) setSent(true); else setFailure(result.message ?? "L’envoi n’a pas abouti."); } catch { setFailure("Connexion impossible. Vérifiez votre réseau et réessayez."); } finally { setBusy(false); } }} className="mt-3.5 grid gap-2">
        <input type="hidden" name="card_slug" value={slug} /><input type="hidden" name="program_id" value={programId} />
        {adult && <p className="text-[13px] font-semibold">{chosen ? `Je m’inscris : ${chosen.title}` : "Je m’inscris"}</p>}
        <input required name="student_name" placeholder={adult ? "Nom complet" : "Nom complet de l’élève"} maxLength={140} autoComplete={adult ? "name" : undefined} className={inputCls} />
        {!adult && <label className="grid gap-1 text-xs font-medium text-[#6F6B63]">Date de naissance<input name="student_birth_date" type="date" className={inputCls} /></label>}
        {!adult && <input name="guardian_name" placeholder="Parent / tuteur (facultatif)" maxLength={140} className={inputCls} />}
        <input required name="guardian_phone" type="tel" placeholder="Téléphone" maxLength={40} autoComplete="tel" className={inputCls} />
        <input name="student_email" type="email" placeholder="E-mail (facultatif)" autoComplete="email" className={inputCls} />
        <textarea name="message" rows={2} placeholder={adult ? "Votre situation : étudiant, salarié, en reconversion… (facultatif)" : "Niveau actuel, questions… (facultatif)"} maxLength={1000} className={`${inputCls} h-auto py-3`} />
        {failure && <p role="alert" className="rounded-2xl bg-[#FFF1EE] px-4 py-3 text-[13px] font-medium text-[#9A2A12]">{failure}</p>}
        <button disabled={busy} className="mt-1 h-12 rounded-full bg-[#0A0703] text-[14px] font-semibold transition active:scale-[.98] disabled:opacity-60" style={{ color: mark }}>{busy ? "Envoi…" : adult ? "Réserver ma place" : "Envoyer la préinscription"}</button>
      </form>}
  </section>;
}
