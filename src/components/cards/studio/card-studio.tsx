"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { EditableCardField } from "@/components/cards/custom-card-fields-editor";
import { sanitizeSectionBlocks } from "@/lib/cards/section-blocks";
import { LiveCardPreview, type PreviewBase, type PreviewValues } from "@/components/cards/studio/live-card-preview";
import { StudioIcon, type StudioIconName } from "@/components/cards/studio/studio-icons";
import { studioFormId, studioVisibilityFormId } from "@/components/cards/studio/studio-ui";

export type StudioTab = { id: string; label: string; icon: StudioIconName; kind: "form" | "standalone"; panel: ReactNode };

type Props = {
  cardId: string;
  slug: string;
  title: string;
  subtitle: string;
  isPublished: boolean;
  publicUrl: string;
  formAction: (formData: FormData) => void | Promise<void>;
  tabs: StudioTab[];
  base: PreviewBase;
  initial: PreviewValues;
  headerActions: ReactNode;
  stats: { views: number; nfc: number };
};

const text = (data: FormData, key: string, fallback: string) => (data.has(key) ? String(data.get(key) ?? "") : fallback);

function readValues(formId: string, visId: string, base: PreviewBase, initial: PreviewValues): PreviewValues {
  const form = typeof document !== "undefined" ? (document.getElementById(formId) as HTMLFormElement | null) : null;
  const vis = typeof document !== "undefined" ? (document.getElementById(visId) as HTMLFormElement | null) : null;
  const data = form ? new FormData(form) : null;
  const visData = vis ? new FormData(vis) : null;
  let custom: EditableCardField[] = initial.custom_fields;
  let sections = initial.sections;
  if (data) {
    try { const parsed = JSON.parse(String(data.get("custom_fields") ?? "[]")); if (Array.isArray(parsed)) custom = parsed; } catch { /* conserve les valeurs initiales */ }
    try { if (data.has("sections_json")) sections = sanitizeSectionBlocks(JSON.parse(String(data.get("sections_json") ?? "[]"))); } catch { /* idem */ }
  }
  const show: Record<string, boolean> = { ...base.settings };
  if (visData) for (const key of base.visibilityKeys) show[key] = visData.has(key);
  const get = (key: keyof PreviewValues) => data ? text(data, key, String(initial[key] ?? "")) : String(initial[key] ?? "");
  return {
    full_name: get("full_name"), job_title: get("job_title"), company_name: get("company_name"), avatar_url: get("avatar_url"), cover_url: get("cover_url"),
    accent_color: get("accent_color"), text_color: get("text_color"), email: get("email"), phone: get("phone"), website: get("website"), tagline: get("tagline"), bio: get("bio"),
    location: get("location"), hours: get("hours"), company_phone: get("company_phone"), company_email: get("company_email"), company_address: get("company_address"), whatsapp: get("whatsapp"),
    custom_fields: custom, sections, show,
  };
}

const subscribe = (callback: () => void) => { window.addEventListener("tc-studio-tab", callback); return () => window.removeEventListener("tc-studio-tab", callback); };

export function CardStudio({ cardId, slug, title, subtitle, isPublished, publicUrl, formAction, tabs, base, initial, headerActions, stats }: Props) {
  const formId = studioFormId(cardId);
  const visId = studioVisibilityFormId(cardId);
  const storageKey = `tc_studio_tab_${cardId}`;
  const stored = useSyncExternalStore(subscribe, () => { try { return window.sessionStorage.getItem(storageKey) ?? ""; } catch { return ""; } }, () => "");
  const active = tabs.some((tab) => tab.id === stored) ? stored : tabs[0].id;
  const activeKind = tabs.find((tab) => tab.id === active)?.kind ?? "form";
  const setActive = (id: string) => { try { window.sessionStorage.setItem(storageKey, id); } catch { /* stockage indisponible */ } window.dispatchEvent(new Event("tc-studio-tab")); };

  const [values, setValues] = useState<PreviewValues>(initial);
  const [mode, setMode] = useState<"live" | "published">("live");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const read = () => setValues((current) => { const next = readValues(formId, visId, base, initial); return JSON.stringify(next) === JSON.stringify(current) ? current : next; });
    const targets = [document.getElementById(formId), document.getElementById(visId)].filter((node): node is HTMLElement => Boolean(node));
    for (const node of targets) { node.addEventListener("input", read); node.addEventListener("change", read); }
    const timer = window.setInterval(read, 400);
    return () => { window.clearInterval(timer); for (const node of targets) { node.removeEventListener("input", read); node.removeEventListener("change", read); } };
  }, [formId, visId, base, initial]);

  const checklist = useMemo(() => {
    const has = (id: string) => tabs.some((tab) => tab.id === id);
    const filledSections = values.sections.some((section) => section.enabled && ((section.items ?? []).some((item) => item.title) || (section.fields ?? []).some((field) => field.value)));
    const filledFields = values.custom_fields.some((field) => field.visible && field.value.trim());
    return [
      { id: "avatar", label: "Ajouter une photo de profil", done: Boolean(values.avatar_url), tab: "identity" },
      { id: "cover", label: "Ajouter une image de couverture", done: Boolean(values.cover_url), tab: "identity" },
      { id: "tagline", label: "Écrire une accroche", done: Boolean(values.tagline.trim()), tab: "identity" },
      { id: "bio", label: "Présenter votre activité", done: values.bio.trim().length >= 20, tab: "identity" },
      { id: "phone", label: "Ajouter un téléphone ou WhatsApp", done: Boolean(values.phone || values.company_phone || values.whatsapp), tab: "contact" },
      { id: "links", label: "Ajouter un réseau social ou un lien", done: base.links.length > 0, tab: "links" },
      { id: "content", label: base.catalogEnabled ? `Ajouter vos ${base.catalogLabel.toLowerCase()}` : "Remplir vos sections", done: (base.catalogEnabled && base.catalog.length > 0) || filledSections || filledFields, tab: base.catalogEnabled && has("catalog") ? "catalog" : "sections" },
    ].map((item) => ({ ...item, tab: has(item.tab) ? item.tab : tabs[0].id }));
  }, [values, base, tabs]);
  const done = checklist.filter((item) => item.done).length;
  const percent = Math.round((done / checklist.length) * 100);
  const missing = checklist.filter((item) => !item.done);
  const missingTabs = new Set(missing.map((item) => item.tab));

  const ghostDark = "inline-flex h-11 items-center gap-2 rounded-full border-[1.5px] border-white/25 px-4 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-white/60";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-5">
        <header className="tc-revert-font relative overflow-hidden rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#D7FF08]/15 blur-2xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0 flex-1 basis-[280px]">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="truncate text-[28px] font-semibold tracking-[-0.03em] sm:text-[32px]">{title}</h2>
                <span className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold " + (isPublished ? "bg-[#D7FF08] text-[#0A0703]" : "bg-white/10 text-white")}>
                  <span className={"h-1.5 w-1.5 rounded-full " + (isPublished ? "bg-[#0A0703]" : "bg-[#F5B83D]")} />{isPublished ? "En ligne" : "Brouillon"}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-white/60">{subtitle}</p>
              <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block max-w-full truncate font-mono text-[13px] text-[#D7FF08] underline-offset-4 hover:underline" dir="ltr">/p/{slug}</a>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><strong className="text-sm">{stats.views}</strong> <span className="text-white/60">visite{stats.views > 1 ? "s" : ""}</span></span>
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><strong className="text-sm">{stats.nfc}</strong> <span className="text-white/60">scan{stats.nfc > 1 ? "s" : ""} NFC</span></span>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {headerActions}
                <a href={publicUrl} target="_blank" rel="noopener noreferrer" className={ghostDark}><StudioIcon name="external" className="h-4 w-4" />Voir la carte</a>
                <a href="#studio-preview" className={ghostDark + " xl:hidden"}><StudioIcon name="eye" className="h-4 w-4" />Aperçu</a>
              </div>
            </div>
            <div aria-hidden="true" className="hidden shrink-0 sm:block">
              <div className="relative flex aspect-[1.586] w-[220px] rotate-[-6deg] flex-col justify-between rounded-[18px] p-4 shadow-[0_30px_50px_-24px_rgba(0,0,0,.9)] transition-transform duration-500 hover:rotate-0" style={{ background: "#D7FF08", color: "#0A0703" }}>
                <div className="flex items-center justify-between"><span className="text-[13px] font-semibold">TouchCard</span><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8.5 8.5a5 5 0 0 1 0 7M12 6a8.5 8.5 0 0 1 0 12M15.5 3.5a12 12 0 0 1 0 17" /></svg></div>
                <div><div className="truncate text-[17px] font-semibold tracking-[-0.02em]">{values.full_name || title}</div><div className="truncate text-[11px] opacity-70">{[values.job_title, values.company_name].filter(Boolean).join(" · ") || subtitle}</div></div>
              </div>
            </div>
          </div>
          <div className="relative mt-6 rounded-[20px] bg-white/[.06] p-4">
            <div className="flex items-center justify-between text-sm"><span className="font-semibold">Carte complète à {percent} %</span><span className="text-white/60">{done}/{checklist.length} étapes</span></div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Carte complète" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-[#D7FF08] transition-all duration-500" style={{ width: `${percent}%` }} /></div>
            {missing.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{missing.slice(0, 4).map((item) => <button key={item.id} type="button" onClick={() => setActive(item.tab)} className="inline-flex items-center gap-1.5 rounded-full border border-[#D7FF08]/40 px-3 py-1.5 text-xs font-semibold text-[#D7FF08] transition hover:bg-[#D7FF08] hover:text-[#0A0703]"><StudioIcon name="plus" className="h-3.5 w-3.5" />{item.label}</button>)}</div>}
          </div>
        </header>

        <nav role="tablist" aria-label="Rubriques de la carte" className="tc-revert-font flex gap-1.5 overflow-x-auto rounded-full border border-[#ECEBE6] bg-white p-1.5 [scrollbar-width:none]">
          {tabs.map((tab) => (
            <button key={tab.id} type="button" role="tab" aria-selected={active === tab.id} aria-controls={`studio-panel-${tab.id}`} onClick={() => setActive(tab.id)}
              className={"relative flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition " + (active === tab.id ? "bg-[#0A0703] text-white" : "text-[#5E5A52] hover:bg-[#F4F3EE] hover:text-[#0A0703]")}>
              <StudioIcon name={tab.icon} className={"h-[17px] w-[17px] " + (active === tab.id ? "text-[#D7FF08]" : "")} /><span>{tab.label}</span>
              {missingTabs.has(tab.id) && active !== tab.id && <span aria-label="À compléter" className="h-2 w-2 rounded-full bg-[#D7FF08] ring-2 ring-[#0A0703]/80" />}
            </button>
          ))}
        </nav>

        <form id={formId} action={formAction} className="space-y-4">
          <input type="hidden" name="card_id" value={cardId} />
          {tabs.filter((tab) => tab.kind === "form").map((tab) => <section key={tab.id} id={`studio-panel-${tab.id}`} role="tabpanel" hidden={active !== tab.id} className="tc-studio-panel space-y-4 rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-6">{tab.panel}</section>)}
          <div className={activeKind === "form" ? "tc-revert-font sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-full bg-[#0A0703] py-2 pl-5 pr-2 text-white shadow-[0_20px_40px_-20px_rgba(10,7,3,.7)]" : "hidden"}>
            <p className="flex min-w-0 items-center gap-2 text-xs text-white/70"><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#D7FF08]" /><span className="truncate sm:whitespace-normal">L’aperçu change en direct · vos visiteurs voient la carte après l’enregistrement.</span></p>
            <button className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#D7FF08] px-5 text-sm font-semibold text-[#0A0703] transition hover:-translate-y-0.5"><StudioIcon name="check" className="h-4 w-4" />Enregistrer</button>
          </div>
        </form>

        {tabs.filter((tab) => tab.kind === "standalone").map((tab) => <section key={tab.id} id={`studio-panel-${tab.id}`} role="tabpanel" hidden={active !== tab.id} className="tc-studio-panel space-y-4 rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-6">{tab.panel}</section>)}
      </div>

      <aside id="studio-preview" className="tc-revert-font scroll-mt-24 space-y-3 xl:sticky xl:top-20 xl:self-start">
        <div className="flex items-center justify-between gap-2 rounded-full border border-[#ECEBE6] bg-white p-1.5">
          <div className="flex gap-1">
            <button type="button" aria-pressed={mode === "live"} onClick={() => setMode("live")} className={"h-9 rounded-full px-3.5 text-xs font-semibold transition " + (mode === "live" ? "bg-[#0A0703] text-white" : "text-[#5E5A52] hover:bg-[#F4F3EE]")}>Aperçu en direct</button>
            <button type="button" aria-pressed={mode === "published"} onClick={() => { setMode("published"); setNonce((value) => value + 1); }} className={"h-9 rounded-full px-3.5 text-xs font-semibold transition " + (mode === "published" ? "bg-[#0A0703] text-white" : "text-[#5E5A52] hover:bg-[#F4F3EE]")}>Carte publiée</button>
          </div>
          <span className="flex items-center gap-1.5 pr-2.5 text-[11px] font-semibold text-[#3F5200]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#9BC400]" />{mode === "live" ? "En direct" : "En ligne"}</span>
        </div>
        {mode === "live" ? <LiveCardPreview values={values} base={base} /> : isPublished ? (
          <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[2.6rem] border-[8px] border-[#0A0703] bg-white shadow-[0_40px_80px_-40px_rgba(10,7,3,.6)]">
            <iframe key={nonce} title="Carte publiée" src={`${publicUrl}?preview=${nonce}`} className="h-[640px] w-full" loading="lazy" />
          </div>
        ) : <div className="rounded-[24px] border border-dashed border-[#E2E0D8] bg-white p-5 text-sm text-[#5E5A52]"><strong className="block text-[#0A0703]">Carte encore en brouillon</strong>Elle n’est pas visible publiquement. Publiez-la pour afficher ici la version en ligne.</div>}
        <p className="text-center text-[12px] leading-5 text-[#6F6B63]">{mode === "live" ? "Aperçu fidèle de votre page : les formulaires de demande s’affichent aussi sur la carte publiée." : "Version actuellement en ligne (dernier enregistrement)."}</p>
        {mode === "published" && <button type="button" onClick={() => setNonce((value) => value + 1)} className="mx-auto flex h-9 items-center gap-2 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-xs font-semibold text-[#0A0703] hover:border-[#0A0703]">Actualiser</button>}
      </aside>
    </div>
  );
}
