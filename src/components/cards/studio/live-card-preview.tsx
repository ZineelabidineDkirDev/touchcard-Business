"use client";

import type { EditableCardField } from "@/components/cards/custom-card-fields-editor";
import type { SectionBlock } from "@/lib/cards/section-blocks";
import { StudioIcon } from "@/components/cards/studio/studio-icons";
import { SocialGlyph } from "@/components/cards/public-card-ui";

export type PreviewLink = { id: string; label: string; url: string; kind: string };
export type PreviewCatalogItem = { id: string; name: string; description: string | null; price: number; currency: string; image_url: string | null };

/** Données qui ne changent pas pendant l'édition (chargées par le serveur). */
export type PreviewBase = {
  template: string;
  links: PreviewLink[];
  catalog: PreviewCatalogItem[];
  catalogLabel: string;
  catalogEnabled: boolean;
  requestButtons: { label: string; kind: "booking" | "order" | "quote" }[];
  settings: Record<string, boolean>;
  visibilityKeys: string[];
};

/** Données lues en direct dans les formulaires. */
export type PreviewValues = {
  full_name: string; job_title: string; company_name: string; avatar_url: string; cover_url: string;
  accent_color: string; text_color: string; email: string; phone: string; website: string; tagline: string; bio: string;
  location: string; hours: string; company_phone: string; company_email: string; company_address: string; whatsapp: string;
  custom_fields: EditableCardField[]; sections: SectionBlock[]; show: Record<string, boolean>;
};

/** Texte noir ou blanc selon la clarté de la couleur d'accent (ex. lime → texte noir). */
const onColor = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? "#0A0703" : "#FFFFFF";
};

const date = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : value;

export function LiveCardPreview({ values, base }: { values: PreviewValues; base: PreviewBase }) {
  const accent = /^#[0-9a-fA-F]{6}$/.test(values.accent_color) ? values.accent_color : "#0A0703";
  const onAccent = onColor(accent);
  const text = /^#[0-9a-fA-F]{6}$/.test(values.text_color) ? values.text_color : "#0A0703";
  const show = (key: string) => values.show[key] !== false;
  const phone = values.company_phone || values.phone;
  const email = values.company_email || values.email;
  const address = values.company_address || values.location;
  const sections = values.sections.filter((section) => section.enabled);
  const infoFields = values.custom_fields.filter((field) => field.visible && field.label && field.value && !field.section && !/portfolio|^cv$|cv professionnel/i.test(field.key + " " + field.label));
  const specificFields = values.custom_fields.filter((field) => field.visible && field.label && field.value && field.section);
  const buttons = [
    show("show_contact") && show("show_phone") && phone ? { icon: "phone" as const, label: "Appeler" } : null,
    values.whatsapp ? { icon: "chat" as const, label: "WhatsApp" } : null,
    show("show_contact") && show("show_email") && email ? { icon: "mail" as const, label: "E-mail" } : null,
    show("show_website") && values.website ? { icon: "globe" as const, label: "Site web" } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));
  const requestButtons = [...base.requestButtons];
  for (const section of sections) if (section.type === "action" && section.label) { const index = requestButtons.findIndex((button) => button.kind === section.action); if (index >= 0) requestButtons[index] = { ...requestButtons[index], label: section.label }; }
  const showRequests = show("show_request_forms") && ((show("show_bookings") && requestButtons.some((b) => b.kind === "booking")) || (show("show_orders") && requestButtons.some((b) => b.kind === "order")) || (show("show_quotes") && requestButtons.some((b) => b.kind === "quote")));

  const sectionBox = "mx-4 mt-3 rounded-[20px] bg-white p-3.5";
  const sectionTitle = "text-[10px] font-bold uppercase tracking-[.14em] opacity-60";
  const [primary, ...others] = buttons;
  const socialPreview = base.links.filter((link) => ["instagram", "facebook", "linkedin", "tiktok", "youtube", "x", "pinterest", "whatsapp", "telegram"].includes(link.kind)).slice(0, 4);
  const lightAccent = onAccent === "#0A0703";
  const socialBadge = lightAccent || accent.toUpperCase() === "#0A0703" ? { backgroundColor: "#0A0703", color: lightAccent ? accent : "#D7FF08" } : { backgroundColor: accent, color: "#FFFFFF" };

  return (
    <div className="mx-auto w-full max-w-[340px] rounded-[2.6rem] border-[8px] border-[#0A0703] bg-[#0A0703] shadow-[0_40px_80px_-40px_rgba(10,7,3,.6)]">
      <div className="mx-auto -mb-3 h-5 w-24 rounded-b-2xl bg-[#0A0703]" aria-hidden="true" />
      <div className="max-h-[620px] overflow-y-auto rounded-[2rem] bg-[#F4F3EE] pb-6 [scrollbar-width:none]" style={{ color: text }}>
        <div className="relative h-32 overflow-hidden" style={{ background: values.cover_url ? undefined : `radial-gradient(120% 120% at 100% 0%, ${accent}, ${accent}CC 45%, #0A0703 120%)` }}>
          {values.cover_url && <img src={values.cover_url} alt="" className="h-full w-full object-cover" />}
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/35 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur"><svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M8.5 8.5a5 5 0 0 1 0 7M12 6a8.5 8.5 0 0 1 0 12" /></svg>NFC</span>
        </div>
        <div className="relative z-10 -mt-11 flex flex-col items-center px-4 text-center">
          <div className="flex h-[88px] w-[88px] items-center justify-center overflow-hidden rounded-full border-4 border-[#F4F3EE] bg-white text-3xl font-semibold shadow-[0_12px_24px_-12px_rgba(10,7,3,.5)]" style={{ color: accent === "#FFFFFF" ? "#0A0703" : accent }}>
            {values.avatar_url ? <img src={values.avatar_url} alt="" className="h-full w-full object-cover" /> : (values.full_name || "?").slice(0, 1).toUpperCase()}
          </div>
          <h2 className="mt-3 text-[22px] font-semibold leading-tight tracking-[-0.02em]">{values.full_name || "Votre nom"}</h2>
          <p className="mt-0.5 text-[13px] font-medium opacity-70">{[values.job_title, values.company_name].filter(Boolean).join(" · ") || "Votre activité"}</p>
          {values.tagline && <p className="mt-2 text-xs leading-5 opacity-70">{values.tagline}</p>}
        </div>

        <div className="mt-4 grid gap-2 px-4">
          {primary && <span className="flex h-11 items-center justify-center gap-2 rounded-full text-[13px] font-semibold" style={{ backgroundColor: accent, color: onAccent }}><StudioIcon name={primary.icon} className="h-4 w-4" />{primary.label}</span>}
          {others.length > 0 && <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${others.length}, minmax(0, 1fr))` }}>{others.map((button) => <span key={button.label} className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-white text-[11px] font-semibold ring-1 ring-black/[.06]"><StudioIcon name={button.icon} className="h-3.5 w-3.5" />{button.label}</span>)}</div>}
          <span className="flex h-10 items-center justify-center gap-2 rounded-full bg-[#0A0703] text-[12px] font-semibold text-white"><StudioIcon name="plus" className="h-4 w-4 text-[#D7FF08]" />Enregistrer le contact</span>
        </div>

        {showRequests && <div className="mt-3 grid gap-2 px-4">{requestButtons.filter((button) => (button.kind === "booking" && show("show_bookings")) || (button.kind === "order" && show("show_orders")) || (button.kind === "quote" && show("show_quotes"))).map((button) => <span key={button.kind} className="flex h-11 items-center justify-between rounded-full bg-white pl-4 pr-1.5 text-[12px] font-semibold ring-1 ring-black/[.06]"><span className="flex items-center gap-2"><StudioIcon name="spark" className="h-4 w-4" />{button.label}</span><span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: accent, color: onAccent }}>→</span></span>)}</div>}

        {show("show_social_links") && socialPreview.length > 0 && <div className="mt-3 flex flex-wrap justify-center gap-1.5 px-4" aria-label="Réseaux sociaux">{socialPreview.map((link) => <span key={link.id} title={link.label} className="inline-flex h-8 w-8 items-center justify-center rounded-full" style={socialBadge}><SocialGlyph kind={link.kind} fallback={link.label.slice(0, 1).toUpperCase()} /></span>)}</div>}

        {show("show_about") && values.bio && <section className={sectionBox}><h3 className={sectionTitle}>À propos</h3><p className="mt-1.5 text-xs leading-5 opacity-80">{values.bio}</p></section>}

        {show("show_company_info") && (address || values.hours) && <section className={sectionBox + " grid gap-2 text-xs"}>{address && <p className="flex gap-2"><span className={sectionTitle + " w-16 shrink-0 pt-0.5"}>Adresse</span><span className="font-medium">{address}</span></p>}{values.hours && <p className="flex gap-2"><span className={sectionTitle + " w-16 shrink-0 pt-0.5"}>Horaires</span><span className="font-medium">{values.hours}</span></p>}</section>}

        {base.catalogEnabled && show("show_catalog") && base.catalog.length > 0 && <section className={sectionBox}><h3 className={sectionTitle}>{base.catalogLabel}</h3><div className="mt-2.5 grid grid-cols-2 gap-2">{base.catalog.slice(0, 4).map((item) => <div key={item.id} className="overflow-hidden rounded-[14px] bg-[#F4F3EE]"><div className="aspect-[4/3] bg-[#E9E7E0]">{item.image_url && <img src={item.image_url} alt="" className="h-full w-full object-cover" />}</div><div className="p-2"><p className="truncate text-[11px] font-semibold">{item.name}</p><p className="mt-0.5 text-[11px] font-bold">{Number(item.price).toLocaleString("fr-MA")} {item.currency}</p></div></div>)}</div></section>}

        {sections.filter((section) => section.type === "list" && (section.items ?? []).some((item) => item.title)).map((section) => <section key={section.id} className={sectionBox}><h3 className={sectionTitle}>{section.title}</h3><div className="mt-2 divide-y divide-black/[.06]">{(section.items ?? []).filter((item) => item.title).slice(0, 3).map((item) => <div key={item.id} className="py-2"><div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold">{item.title}</p>{item.price && <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: accent, color: onAccent }}>{item.price}</span>}</div>{item.description && <p className="mt-0.5 line-clamp-2 text-[11px] opacity-70">{item.description}</p>}{item.date && <p className="mt-1 text-[10px] font-semibold opacity-60">{date(item.date)}</p>}</div>)}</div></section>)}

        {sections.filter((section) => section.type === "fields" && (section.fields ?? []).some((field) => field.value)).map((section) => <section key={section.id} className={sectionBox}><h3 className={sectionTitle}>{section.title}</h3><dl className="mt-2 grid gap-1.5 text-xs">{(section.fields ?? []).filter((field) => field.value).map((field) => <div key={field.key} className="flex justify-between gap-2"><dt className="opacity-60">{field.label}</dt><dd className="font-semibold">{field.type === "date" ? date(field.value) : field.value}</dd></div>)}</dl></section>)}

        {show("show_info_fields") && (infoFields.length > 0 || specificFields.length > 0) && <section className={sectionBox}><h3 className={sectionTitle}>Informations</h3><dl className="mt-2 grid gap-1.5 text-xs">{[...specificFields, ...infoFields].slice(0, 8).map((field) => <div key={field.key} className="flex justify-between gap-2"><dt className="opacity-60">{field.label}</dt><dd className="max-w-[55%] truncate text-right font-semibold">{field.value}</dd></div>)}</dl></section>}

        <p className="mt-5 text-center text-[10px] font-semibold opacity-40">Propulsé par TouchCard</p>
      </div>
    </div>
  );
}
