"use client";

import { WHATSAPP_NUMBER } from "@/lib/contact";
import { FloatingWhatsAppButton } from "@/components/common/floating-whatsapp-button";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useI18n } from "@/i18n/provider";
import { createClient } from "@/lib/supabase/client";
import { notifyNewProspectRequest } from "@/app/actions/prospect-notify";
import { buildProspectRequest, readFunctionFailure, type ProspectInput } from "@/lib/prospects/request-payload";
import { getServiceChoices, getServiceChoice, recommendedServiceIds } from "@/lib/cards/service-choice-registry";
import { EASE } from "@/components/ui/motion";
import { ARTISAN_TRADES } from "@/lib/cards/artisan-trades";
import { CARD_COVERS, coverSrc, getCardCover, type CardCover } from "@/lib/cards/card-covers";
import { DEMANDE_COPY, type DemandeLocale } from "./demande-copy";
import { MAX_CARDS, formatDh, orderAmount } from "@/lib/admin/request-status";
import { DEFAULT_PUBLIC_PRICING, type PublicPricing } from "@/lib/public-pricing-shared";

/* Les secteurs restent en français : ce sont les valeurs enregistrées et lues par l'admin. */
const SECTORS = ["Commerce", "Restauration", "Immobilier", "Beauté & bien-être", "Santé", "Vétérinaire", "Éducation", "Hébergement", "Location de voitures", "Artisan & dépannage", "Sport & fitness", "Photographe", "Pâtisserie", "Artiste", "Musicien & DJ", "Consulting", "Artisanat", "Services", "E-commerce", "Marketing", "Autre"];
const BUSINESS_SECTORS = ["Commerce", "Restauration", "Immobilier", "Beauté & bien-être", "Santé", "Vétérinaire", "Éducation", "Hébergement", "Location de voitures", "Artisan & dépannage", "Sport & fitness", "Photographe", "Pâtisserie", "Artiste", "Musicien & DJ", "E-commerce", "Artisanat", "Services"];
const CARD_IDS = ["service", "google-review", "contact", "e-business"] as const;
const PLATFORMS = ["Instagram", "Facebook", "TikTok", "LinkedIn", "YouTube", "WhatsApp", "Site web", "CV / Portfolio", "Autre"];
const LOGO = "/brand/touchcard-mark.svg";
const LOGO_DARK = "/brand/touchcard-mark-dark.svg";

const LOOK: Record<string, { bg: string; fg: string; shadow: string; logo: string }> = {
  service: { bg: "#D7FF08", fg: "#0A0703", shadow: "0 16px 28px -18px rgba(10,7,3,.6), inset 0 0 0 1px rgba(10,7,3,.08)", logo: LOGO },
  "google-review": { bg: "#FFFFFF", fg: "#0A0703", shadow: "0 16px 28px -18px rgba(10,7,3,.45), inset 0 0 0 1px #E6E4DD", logo: LOGO },
  contact: { bg: "#0A0703", fg: "#FFFFFF", shadow: "0 16px 28px -18px rgba(10,7,3,.6)", logo: LOGO_DARK },
  "e-business": { bg: "#1D1A16", fg: "#FFFFFF", shadow: "0 16px 28px -18px rgba(10,7,3,.6), inset 0 0 0 1px rgba(255,255,255,.06)", logo: LOGO_DARK },
};

const DRAFT_KEY = "touchcard-prospect-draft-v3";
const LEGACY_DRAFT_KEY = "touchcard-prospect-draft-v2";

const empty: ProspectInput = {
  fullName: "", city: "", sector: "", sectorOther: "", trade: "", email: "", phone: "",
  cardType: "", quantity: 1, reason: "", customRequested: false, brandName: "", logoUrl: "",
  businessAddress: "", businessPhone: "", socialLinks: [{ platform: "Instagram", url: "" }],
  projectNeeds: [], reservationMode: "", reservationChannels: [], managementNeeds: [],
  designMode: "", coverId: "", designFiles: [],
};

const DESIGN_MAX = 10 * 1024 * 1024;
const DESIGN_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/svg+xml"];

/* QR décoratif de l'aperçu (le vrai QR de la carte est ajouté à l'impression). */
const QR_SIZE = 21;
const QR_CELLS = (() => {
  const cells: [number, number][] = [];
  const finder = (x: number, y: number) => x < 7 && y < 7 || x >= QR_SIZE - 7 && y < 7 || x < 7 && y >= QR_SIZE - 7;
  for (let y = 0; y < QR_SIZE; y++) for (let x = 0; x < QR_SIZE; x++) {
    if (finder(x, y)) continue;
    if (((x * 7 + y * 13 + x * y * 3) % 5) < 2) cells.push([x, y]);
  }
  return cells;
})();
function QrMark() {
  const eye = (x: number, y: number) => <g key={`${x}-${y}`}><rect x={x} y={y} width="7" height="7" fill="#0A0703" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#0A0703" /></g>;
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} className="h-full w-full" shapeRendering="crispEdges">
      {QR_CELLS.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="#0A0703" />)}
      {eye(0, 0)}{eye(QR_SIZE - 7, 0)}{eye(0, QR_SIZE - 7)}
    </svg>
  );
}

/* Aperçu d'une couverture au format carte (85,6 × 54 mm) avec le logo et le nom du client. */
function CoverPreview({ cover, logo, brand, address, small = false }: { cover: CardCover; logo?: string; brand?: string; address?: string; small?: boolean }) {
  return (
    <div className={`relative aspect-[856/540] w-full overflow-hidden ${small ? "rounded-[10px]" : "rounded-[18px] shadow-[0_18px_40px_-20px_rgba(10,7,3,.55)]"}`} style={{ color: cover.fg }}>
      <img src={coverSrc(cover.id)} alt="" className="absolute inset-0 h-full w-full object-cover" />
      {!small && (
        <div className="absolute inset-0 flex flex-col justify-between p-[6%]">
          <div className="flex items-center gap-3">
            {/* Logo du client, sinon logo TouchCard */}
            <img src={logo || "/brand/touchcard-mark.svg"} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1 shadow-sm sm:h-14 sm:w-14" />
            <span className="min-w-0 truncate text-lg font-bold tracking-tight sm:text-xl">{brand || "Votre marque"}</span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold tracking-wide sm:text-base">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17" /></svg>NFC
              </span>
              <span className="line-clamp-2 text-[10px] font-medium uppercase leading-snug tracking-[0.08em] opacity-85 sm:text-[11px]">{address}</span>
            </div>
            {/* QR « SCAN ME » sur fond blanc, comme sur les cartes NFC */}
            <span className="flex w-[22%] shrink-0 flex-col items-center gap-0.5 rounded-lg bg-white p-1.5 pb-1 text-[#0A0703] shadow-sm">
              <span className="aspect-square w-full"><QrMark /></span>
              <span className="text-[7px] font-semibold tracking-[0.12em] sm:text-[8px]">SCAN ME</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/* 9 étapes internes regroupées en 6 étapes visibles (5 sans « Services ») */
const GROUP_OF_STEP = [0, 0, 1, 2, 2, 3, 4, 5, 5];

/* ---------- petits éléments graphiques ---------- */
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
function I({ d, className = "h-4 w-4", children }: { d?: string; className?: string; children?: ReactNode }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...stroke}>{d ? <path d={d} /> : children}</svg>;
}
const CHECK = "m5 12.5 4.5 4.5L19 7.5";
const ARROW = "M5 12h14m-6-6 6 6-6 6";
const NFC = "M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17";

function Stars({ size = "h-[15px] w-[15px]", label }: { size?: string; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => <svg key={i} aria-hidden="true" viewBox="0 0 24 24" className={size}><path fill="#FBBC05" d="m12 2.5 2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>)}
    </span>
  );
}
function GoogleG({ className = "h-[30px] w-[30px]" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
function WhatsAppIcon({ className = "h-5 w-5" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" /></svg>;
}

/* Visuel de carte d'une offre (même rendu que la maquette) */
function MiniCard({ id, title, finish, stars }: { id: string; title: string; finish: string; stars: string }) {
  const look = LOOK[id];
  return (
    <div className="relative aspect-[1.586] w-full overflow-hidden rounded-[14px]" style={{ background: look.bg, color: look.fg, boxShadow: look.shadow }} dir="ltr">
      {id === "google-review" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2"><Stars label={stars} /><GoogleG /><span className="text-[11px] font-semibold text-[#3C3A36]">Avis Google</span></div>
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-3">
          <span className="flex items-center gap-1.5"><img src={look.logo} alt="" className="h-[22px] w-[22px]" /><span className="text-[11px] font-semibold">TouchCard</span></span>
          {id !== "contact" && <span><span className="block text-sm font-semibold">{title}</span><span className="block text-[10px] tracking-[.14em] opacity-70">{finish}</span></span>}
        </div>
      )}
    </div>
  );
}

const field = "h-14 w-full rounded-2xl border-[1.5px] border-[#E3E1DA] bg-white px-[18px] text-base font-medium text-[#0A0703] outline-none transition-[border-color,box-shadow] placeholder:text-[#A19D94] focus:border-[#0A0703] focus:shadow-[0_0_0_4px_rgba(215,255,8,.55)]";
const btnBase = "inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-[transform,background-color,color] duration-200 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0";

function Field({ id, label, hint, ...input }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] font-semibold">{label}{hint && <span className="font-normal text-[#6F6B63]"> {hint}</span>}</label>
      <input id={id} {...input} className={`${field} ${input.className ?? ""}`} />
    </div>
  );
}

/* ============================================================ */
export function ProspectIntake({ pricing = DEFAULT_PUBLIC_PRICING }: { pricing?: PublicPricing }) {
  const CARD_PRICES = pricing.prices;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProspectInput>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submittedRequestId, setSubmittedRequestId] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [logoName, setLogoName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [designFront, setDesignFront] = useState<File | null>(null);
  const [designBack, setDesignBack] = useState<File | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const reduce = useReducedMotion();
  const { locale, setLocale } = useI18n();
  const c = DEMANDE_COPY[(locale as DemandeLocale)] ?? DEMANDE_COPY.fr;
  const svc = form.cardType === "e-business" || form.cardType === "service";
  const perso = form.cardType === "service";

  /* Aperçu local du logo (jamais envoyé avant la confirmation). */
  useEffect(() => {
    if (!logoFile) return;
    const url = URL.createObjectURL(logoFile);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL locale liée au fichier choisi
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  /* ---- brouillon local (24 h) ---- */
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DRAFT_KEY) || window.localStorage.getItem(LEGACY_DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved) as { savedAt?: number; step?: number; form?: ProspectInput };
        const age = typeof draft.savedAt === "number" ? Date.now() - draft.savedAt : Number.POSITIVE_INFINITY;
        const fresh = age >= 0 && age <= 24 * 60 * 60 * 1000;
        if (fresh && draft.form && typeof draft.form === "object") {
          const savedLogoUrl = String(draft.form.logoUrl ?? "");
          const restored = { ...draft.form, logoUrl: savedLogoUrl.startsWith("https://") || savedLogoUrl.startsWith("http://") ? savedLogoUrl : "" };
          const s = Math.min(8, Math.max(0, Number.isInteger(draft.step) ? Number(draft.step) : 0));
          const restoredSvc = restored.cardType === "e-business" || restored.cardType === "service";
          // L'étape « domaine » n'existe que pour E-Business et Personnalisée.
          // eslint-disable-next-line react-hooks/set-state-in-effect -- brouillon relu après le montage pour éviter un écart d'affichage serveur / navigateur
          setForm((current) => ({ ...current, ...restored }));
          setStep(s === 4 && !restoredSvc ? 5 : s);
        }
        if (!fresh) { window.localStorage.removeItem(DRAFT_KEY); window.localStorage.removeItem(LEGACY_DRAFT_KEY); }
      }
    } catch {
      window.localStorage.removeItem(DRAFT_KEY);
      window.localStorage.removeItem(LEGACY_DRAFT_KEY);
    } finally { setDraftLoaded(true); }
  }, []);

  useEffect(() => {
    if (!draftLoaded || done) return;
    const save = () => {
      try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 5, savedAt: Date.now(), step, form })); window.localStorage.removeItem(LEGACY_DRAFT_KEY); } catch { /* stockage indisponible */ }
    };
    save();
    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", save);
    return () => { save(); window.removeEventListener("pagehide", save); window.removeEventListener("beforeunload", save); };
  }, [step, form, draftLoaded, done]);

  function update<K extends keyof ProspectInput>(key: K, value: ProspectInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function selectCard(cardId: string) {
    setForm((current) => ({ ...current, cardType: cardId, customRequested: cardId === "service" ? true : current.cardType === "service" ? false : current.customRequested, projectNeeds: [], reservationMode: "", reservationChannels: [], managementNeeds: [] }));
    setError("");
  }

  function onLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) { setError(c.errors.logo); event.target.value = ""; return; }
    setLogoName(file.name);
    setLogoFile(file);
    setError("");
    update("logoUrl", file.name);
  }

  function onDesignFile(side: "front" | "back") {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (!DESIGN_TYPES.includes(file.type) || file.size > DESIGN_MAX) { setError(c.design.errFile); event.target.value = ""; return; }
      (side === "front" ? setDesignFront : setDesignBack)(file);
      setError("");
    };
  }

  function validateStep() {
    if (step === 0 && !form.fullName.trim()) return c.errors.name;
    if (step === 1 && !form.city.trim()) return c.errors.city;
    if (step === 2 && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.phone.trim())) return c.errors.contact;
    if (step === 3 && !form.cardType) return c.errors.card;
    if (step === 4 && svc && (!form.sector || form.sector.includes("|") || (form.sector === "Autre" && !form.sectorOther.trim()))) return c.errors.sector;
    if (step === 4 && svc && form.sector === "Artisan & dépannage" && !form.trade?.trim()) return "Choisissez votre métier d’artisan.";
    if (step === 4 && svc && !form.brandName.trim()) return c.errors.brand;
    if (step === 5 && svc && !form.projectNeeds[0]) return c.errors.formula;
    if (step === 5 && !svc && !form.businessAddress.trim()) return c.errors.address;
    if (step === 7 && perso) {
      if (!logoFile) return c.design.errLogo;
      if (!form.businessAddress.trim()) return c.design.errAddress;
      if (!form.designMode) return c.design.errMode;
      if (form.designMode === "template" && !getCardCover(form.coverId)) return c.design.errCover;
      if (form.designMode === "upload" && !designFront) return c.design.errFront;
    }
    return "";
  }

  function scrollToForm() {
    const top = formRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) window.scrollBy({ top: top - 96, behavior: reduce ? "auto" : "smooth" });
  }

  function goBack() {
    setError("");
    setStep((s) => (s === 5 && !svc ? 3 : s - 1));
    scrollToForm();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const validation = validateStep();
    if (validation) { setError(validation); return; }
    if (step < 8) {
      // Diagnostic : à l'arrivée sur les formules, la formule recommandée pour le secteur est présélectionnée.
      if (step === 4 && svc && !form.projectNeeds[0]) {
        const recommended = recommendedServiceIds(form.sector === "Autre" ? form.sectorOther : form.sector)[0];
        if (recommended) update("projectNeeds", [recommended]);
      }
      // Sans formule de service, on passe directement de la carte à l'adresse.
      setStep(step === 3 && !svc ? 5 : step + 1);
      scrollToForm();
      return;
    }

    setBusy(true);
    const requestId = crypto.randomUUID();
    const supabase = createClient();
    let requestData: ProspectInput = perso ? { ...form, customRequested: true } : form;
    const precheck = buildProspectRequest(form, requestId);
    if (!precheck.ok) { setError(precheck.error); setBusy(false); return; }
    if ((perso || form.customRequested) && logoFile) {
      const extension = logoFile.name.split(".").pop()?.toLowerCase() || "png";
      const { data: uploaded, error: uploadError } = await supabase.storage
        .from("prospect-logos")
        .upload(`${requestId}/brand-logo.${extension}`, logoFile, { contentType: logoFile.type, upsert: false });
      if (uploadError || !uploaded) { setError(c.errors.logoUpload); setBusy(false); return; }
      const { data: publicUrl } = supabase.storage.from("prospect-logos").getPublicUrl(uploaded.path);
      requestData = { ...requestData, logoUrl: publicUrl.publicUrl };
    }
    if (perso && form.designMode === "upload") {
      const files: string[] = [];
      for (const [name, file] of [["recto", designFront], ["verso", designBack]] as const) {
        if (!file) continue;
        const extension = file.name.split(".").pop()?.toLowerCase() || (file.type === "application/pdf" ? "pdf" : "png");
        const { data: uploaded, error: uploadError } = await supabase.storage
          .from("prospect-designs")
          .upload(`${requestId}/${name}.${extension}`, file, { contentType: file.type, upsert: false });
        if (uploadError || !uploaded) { setError(c.design.errUpload); setBusy(false); return; }
        files.push(supabase.storage.from("prospect-designs").getPublicUrl(uploaded.path).data.publicUrl);
      }
      requestData = { ...requestData, designFiles: files };
    }
    // Appel depuis le navigateur : la limite anti-abus de la fonction porte ainsi sur
    // l'adresse IP du visiteur, et non sur celle (partagée) du serveur Vercel.
    const prepared = buildProspectRequest(requestData, requestId);
    if (!prepared.ok) { setError(prepared.error); setBusy(false); return; }
    let response: { data: unknown; error: unknown };
    try {
      response = await supabase.functions.invoke("create-prospect-account", { body: prepared.body });
    } catch (invokeError) {
      response = { data: null, error: invokeError };
    }
    const result = response.data as { ok?: boolean; temporary_password?: string } | null;
    if (response.error || !result?.ok) {
      const failure = await readFunctionFailure(response.data, response.error);
      console.error("Prospect account creation failed", { requestId, ...failure });
      setError(failure.message); setBusy(false); return;
    }
    const tempPassword = String(result.temporary_password ?? "");
    if (!tempPassword) { setError(c.errors.noPassword); setBusy(false); return; }

    // E-mail à l'administrateur TouchCard (sans bloquer l'écran de confirmation).
    notifyNewProspectRequest(requestId).catch(() => { /* notification facultative */ });
    setSubmittedRequestId(requestId);
    setTemporaryPassword(tempPassword);
    try { window.localStorage.removeItem(DRAFT_KEY); window.localStorage.removeItem(LEGACY_DRAFT_KEY); } catch { /* stockage indisponible */ }
    setDone(true);
    setBusy(false);
    scrollToForm();
  }

  /* ---- valeurs dérivées ---- */
  const visible = svc ? c.groups : c.groups.filter((_, i) => i !== 3);
  let active = GROUP_OF_STEP[step] ?? 0;
  if (!svc) active = active === 3 ? 2 : active > 3 ? active - 1 : active;
  const pct = done ? 100 : Math.round(((active + 1) / visible.length) * 100);
  const question = step <= 4 ? c.q[step] : step === 5 ? (svc ? c.q[5] : c.q[6]) : step === 7 && perso ? c.design.question : c.q[step + 1];
  const selectedCover = getCardCover(form.coverId);
  const coverName = (cv: CardCover) => cv.name[(locale as DemandeLocale)] ?? cv.name.fr;
  const chosen = form.cardType ? c.cards[form.cardType] : null;
  const qty = Math.min(MAX_CARDS, Math.max(1, Math.round(Number(form.quantity ?? 1)) || 1));
  const priceOf = (id: string) => (CARD_PRICES[id] ? formatDh(CARD_PRICES[id]) : "");
  const totalPrice = CARD_PRICES[form.cardType] ? formatDh(orderAmount(CARD_PRICES[form.cardType], qty, pricing.extraCardPrice)) : "";
  const sectorShown = form.sector === "Autre" ? form.sectorOther || "Autre" : form.sector === "Artisan & dépannage" && form.trade ? form.sector + " · " + form.trade : form.sector || "—";
  const shortRef = submittedRequestId ? `TC-${submittedRequestId.slice(0, 8).toUpperCase()}` : "";
  const waNumber = WHATSAPP_NUMBER;
  const waText = c.sent.waMsg(`${shortRef} (${submittedRequestId})`, chosen ? `${c.sent.card} ${chosen.title}${qty > 1 ? ` × ${qty}` : ""}, ${totalPrice}` : "", form.fullName.trim());
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(waText)}`;
  const nextLocale = (locale === "fr" ? "en" : locale === "en" ? "ar" : "fr") as DemandeLocale;
  const dir = locale === "ar" ? "rtl" : "ltr";
  const wrap = "mx-auto w-full max-w-[1240px]";
  const pad = "px-4 sm:px-6 lg:px-[max(4vw,16px)]";

  const reviewRows: [string, string][] = [
    [c.review.name, form.fullName], [c.review.city, form.city], [c.review.sector, svc ? sectorShown : "—"],
    [c.review.email, form.email], [c.review.phone, form.phone],
    [c.review.links, form.socialLinks.filter((k) => k.url.trim()).map((k) => `${k.platform} : ${k.url}`).join(" · ") || c.review.none],
    [c.review.brand, form.brandName || (form.cardType === "contact" ? form.fullName : "")],
    [c.review.card, chosen?.title ?? ""],
    [c.qty.review, String(qty)],
    ...(!svc ? [[c.review.address, form.businessAddress] as [string, string]] : []),
    [c.review.price, totalPrice || c.toConfirm],
    [c.review.formula, getServiceChoice(form.projectNeeds[0])?.label || form.projectNeeds[0] || (form.cardType === "contact" ? c.review.naContact : form.cardType === "google-review" ? c.review.naGoogle : c.review.notSelected)],
    ...(perso ? [
      [c.review.logo, logoName || c.review.noLogo] as [string, string],
      [c.design.address, form.businessAddress] as [string, string],
      [c.review.proPhone, form.businessPhone] as [string, string],
      [c.design.review, form.designMode === "template" && selectedCover ? c.design.reviewTemplate(coverName(selectedCover)) : form.designMode === "upload" ? c.design.reviewUpload([designFront, designBack].filter(Boolean).length) : "—"] as [string, string],
    ] : [[c.review.custom, form.customRequested ? c.review.yes : c.review.no] as [string, string]]),
    ...(!perso && form.customRequested ? [[c.review.logo, logoName || c.review.noLogo] as [string, string], ...(form.cardType !== "contact" ? [[c.review.proPhone, form.businessPhone] as [string, string]] : [])] : []),
  ];

  const stepAnim = reduce ? {} : { initial: { opacity: 0, x: dir === "rtl" ? -24 : 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: dir === "rtl" ? 24 : -24 }, transition: { duration: 0.35, ease: EASE } };

  return (
    <main className="overflow-x-clip bg-white text-[#0A0703]" dir={dir}>
      {/* ===== HEADER ===== */}
      <header className="sticky top-0 z-30 border-b border-[#ECEBE6] bg-white/92 backdrop-blur-xl">
        <div className={`${wrap} ${pad} flex items-center justify-between gap-3 py-3.5`}>
          <Link href="/" className="flex items-center gap-2.5" aria-label="TouchCard Business">
            <img src={LOGO} alt="" className="h-[38px] w-[38px]" />
            <span className="text-lg font-bold tracking-[-0.02em] sm:text-xl">TouchCard <span className="hidden font-medium text-[#6F6B63] sm:inline">Business</span></span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link href="/" className="hidden items-center gap-2 text-[15px] font-medium text-[#5E5A52] hover:text-[#0135B4] md:inline-flex"><I d="M19 12H5m6 6-6-6 6-6" className="h-4 w-4 rtl:-scale-x-100" />{c.back}</Link>
            <button type="button" onClick={() => setLocale(nextLocale)} aria-label={c.language} className="h-[42px] rounded-full border border-[#ECEBE6] bg-white px-3.5 text-[13px] font-semibold uppercase hover:bg-[#F4F3EE]">{locale}</button>
            <Link href="/login" className={`${btnBase} h-11 border-[1.5px] border-[#0A0703] px-5 text-[15px] hover:bg-[#0A0703] hover:text-white`}>{c.login}</Link>
          </div>
        </div>
      </header>

      {/* ===== HERO ===== */}
      <section className={`relative overflow-hidden pb-12 pt-12 sm:pb-14 sm:pt-[72px] ${pad}`}>
        <motion.div aria-hidden="true" className="absolute -right-[150px] -top-[190px] h-[300px] w-[300px] rounded-full bg-[#D7FF08] opacity-90 sm:-right-[180px] sm:-top-[220px] sm:h-[560px] sm:w-[560px] rtl:-left-[180px] rtl:right-auto"
          initial={reduce ? false : { scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }} transition={{ duration: 0.9, ease: EASE }} />
        <div aria-hidden="true" className="absolute right-[60px] top-10 hidden h-[300px] w-[300px] rounded-full border-[1.5px] border-dashed border-[#0A0703]/20 md:block rtl:left-[60px] rtl:right-auto" />
        <div className={`relative ${wrap}`}>
          <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}
            className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white py-1.5 pe-4 ps-1.5 text-sm font-medium text-[#3D3A34]">
            <span className="shrink-0 rounded-full bg-[#0A0703] px-2.5 py-1 text-xs font-semibold text-[#D7FF08]">{c.badgeSteps}</span><span className="truncate">{c.badge}</span>
          </motion.div>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
            className="mt-6 max-w-[820px] text-[clamp(2.75rem,6.6vw,5.75rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            {c.titleA}{" "}
            <span className="relative inline-block px-[.12em]">
              <motion.span aria-hidden="true" className="absolute inset-0 origin-left rounded-[.14em] bg-[#D7FF08] rtl:origin-right" initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }} />
              <span className="relative">{c.titleB}</span>
            </span>
          </motion.h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
            className="mt-5 max-w-[600px] text-[17px] leading-[1.6] text-[#5E5A52] sm:text-[19px]">{c.sub}</motion.p>
          <motion.ul initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.24, ease: EASE }} className="mt-7 flex flex-wrap gap-2.5">
            {c.chips.map((chip, i) => (
              <li key={chip} className="inline-flex items-center gap-2 rounded-full bg-[#F4F3EE] px-4 py-2.5 text-sm font-medium">
                {i === 0 ? <I className="h-4 w-4"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I> : i === 1 ? <I className="h-4 w-4"><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4" /></I> : <I d={CHECK} />}
                {chip}
              </li>
            ))}
          </motion.ul>
        </div>
      </section>

      {/* ===== FORMULAIRE ===== */}
      <section className={`pb-20 lg:pb-28 ${pad}`}>
        <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.32, ease: EASE }}
          className={`${wrap} grid items-stretch gap-5 lg:grid-cols-[minmax(320px,380px)_1fr]`}>

          {/* panneau noir : progression + aperçu */}
          <aside className="relative flex flex-col gap-8 overflow-hidden rounded-[28px] bg-[#0A0703] p-6 text-white sm:rounded-[32px] sm:p-8">
            <div aria-hidden="true" className="absolute -bottom-40 -left-[120px] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,rgba(1,53,180,.45),transparent_70%)]" />
            <div className="relative">
              <div className="flex items-baseline justify-between"><span className="text-sm text-white/60">{c.progress}</span><span className="text-sm font-semibold text-[#D7FF08]">{pct}%</span></div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/12" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={c.progress}>
                <motion.div className="h-full rounded-full bg-[#D7FF08]" animate={{ width: `${pct}%` }} transition={{ duration: 0.5, ease: EASE }} />
              </div>
              {/* liste complète (tablette / ordinateur) */}
              <ol className="mt-6 hidden gap-1.5 sm:grid">
                {visible.map((label, i) => {
                  const isDone = done || i < active, cur = !done && i === active;
                  return (
                    <li key={label} aria-current={cur ? "step" : undefined} className={`flex items-center gap-3.5 rounded-2xl px-3 py-2.5 text-[15px] font-medium transition-colors ${cur ? "bg-white/8 text-white" : isDone ? "text-white" : "text-white/50"}`}>
                      <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${isDone ? "bg-[#D7FF08] text-[#0A0703]" : cur ? "bg-white text-[#0A0703]" : "border-[1.5px] border-white/30"}`}>
                        {isDone ? <I d={CHECK} className="h-3.5 w-3.5" /> : i + 1}
                      </span>{label}
                    </li>
                  );
                })}
              </ol>
              {/* pastilles compactes (téléphone) */}
              <ol className="mt-4 flex gap-1.5 sm:hidden" aria-hidden="true">
                {visible.map((label, i) => <li key={label} className={`h-1 flex-1 rounded-full ${done || i <= active ? "bg-[#D7FF08]" : "bg-white/15"}`} />)}
              </ol>
            </div>

            <div className="relative mt-auto hidden sm:block">
              <div className="text-sm text-white/60">{c.previewTitle}</div>
              <motion.div key={form.cardType || "none"} initial={reduce ? false : { opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: EASE }} className="mt-4">
                <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} style={{ rotate: -6, background: chosen ? LOOK[form.cardType].bg : "#0A0703", color: chosen ? LOOK[form.cardType].fg : "#fff", boxShadow: "0 30px 50px -24px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.12)" }}
                  className="relative mx-auto flex aspect-[1.586] w-full max-w-[320px] flex-col justify-between rounded-[18px] p-5" dir="ltr">
                  <div className="flex items-center justify-between"><span className="flex items-center gap-2"><img src={chosen ? LOOK[form.cardType].logo : LOGO_DARK} alt="" className="h-[30px] w-[30px]" /><span className="text-[13px] font-semibold">TouchCard</span></span><span className="text-[10px] tracking-[.18em] opacity-70">{chosen ? chosen.title.toUpperCase() : "TOUCHCARD"}</span></div>
                  {form.cardType === "google-review" && <div className="flex flex-col items-center gap-2"><Stars size="h-[18px] w-[18px]" label={c.stars} /><GoogleG className="h-[34px] w-[34px]" /></div>}
                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0"><div className="truncate text-xl font-semibold tracking-[-0.02em]">{form.fullName.trim() || c.yourName}</div><div className="mt-0.5 truncate text-xs opacity-70">{chosen ? form.brandName.trim() || form.city.trim() || "TouchCard Business" : form.city.trim() || c.chooseCard}</div></div>
                    <I d={NFC} className="h-6 w-6 shrink-0" />
                  </div>
                </motion.div>
              </motion.div>
              <div className="mt-5 flex items-baseline justify-between border-t border-white/12 pt-4"><span className="text-sm text-white/60">{c.indicative}</span><span className="text-[26px] font-semibold tracking-[-0.02em]">{totalPrice || c.toConfirm}</span></div>
            </div>
          </aside>

          {/* carte formulaire */}
          <form ref={formRef} onSubmit={submit} noValidate className="flex min-h-[460px] scroll-mt-24 sm:min-h-[640px] flex-col rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:rounded-[32px] sm:p-[clamp(24px,4vw,48px)] lg:min-h-[720px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[#6F6B63]">{done ? c.finished : c.stepOf(active + 1, visible.length, visible[active])}</span>
              {!done && <span className="hidden items-center gap-1.5 text-[13px] text-[#6F6B63] sm:inline-flex"><span className="h-2 w-2 rounded-full bg-[#9BC200]" />{c.draftSaved}</span>}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {!done ? (
                <motion.div key={`step-${step}`} {...stepAnim}>
                  <h2 className="mt-5 text-[clamp(1.6rem,3.2vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.035em]">{question}</h2>

                  {step === 0 && (
                    <div className="mt-7">
                      <label htmlFor="f-name" className="mb-2 block text-[15px] font-semibold">{c.fullName}</label>
                      <div className="relative">
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute start-[18px] top-[18px] h-5 w-5" fill="#6F6B63"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
                        <input id="f-name" autoFocus value={form.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder={c.fullNamePh} autoComplete="name" className={`${field} ps-[50px]`} />
                      </div>
                    </div>
                  )}

                  {step === 1 && <div className="mt-7"><Field id="f-city" autoFocus label={c.city} value={form.city} onChange={(e) => update("city", e.target.value)} placeholder={c.cityPh} autoComplete="address-level2" /></div>}

                  {step === 2 && (
                    <div className="mt-7 grid gap-[18px]">
                      <Field id="f-email" autoFocus type="email" label={c.email} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder={c.emailPh} autoComplete="email" dir="ltr" />
                      <Field id="f-phone" type="tel" label={c.phone} value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder={c.phonePh} autoComplete="tel" dir="ltr" />
                    </div>
                  )}

                  {step === 3 && (
                    <div className="mt-7 flex flex-col gap-[22px]">
                      {form.cardType === "contact" && BUSINESS_SECTORS.includes(form.sector) && <p role="note" className="rounded-2xl border border-[#F2D27A] bg-[#FFF6DB] px-4 py-3.5 text-sm leading-[1.6] text-[#6B4A00]">{c.contactWarn}</p>}
                      <div className="grid gap-3.5 sm:grid-cols-2" role="radiogroup" aria-label={c.q[3]}>
                        {CARD_IDS.map((id) => {
                          const on = form.cardType === id;
                          const meta = c.cards[id];
                          return (
                            <motion.button key={id} type="button" role="radio" aria-checked={on} onClick={() => selectCard(id)} whileHover={reduce ? undefined : { y: -3 }}
                              className={`relative rounded-[22px] p-3.5 text-start transition-[border-color,box-shadow] hover:shadow-[0_18px_36px_-24px_rgba(10,7,3,.4)] ${on ? "border-2 border-[#0A0703] bg-[#FBFFE6]" : "border-[1.5px] border-[#ECEBE6] bg-white"}`}>
                              <MiniCard id={id} title={meta.title} finish={meta.finish} stars={c.stars} />
                              <div className="mt-3.5 flex items-baseline justify-between gap-2"><span className="text-lg font-semibold">{meta.title}</span><span className="whitespace-nowrap text-[15px] font-semibold">{priceOf(id)}</span></div>
                              <div className="mt-1 text-sm leading-[1.5] text-[#5E5A52]">{meta.desc}</div>
                              <AnimatePresence>
                                {on && <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} aria-label={c.selected} className="absolute -end-2 -top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-[#0A0703] text-[#D7FF08]"><I d={CHECK} className="h-[15px] w-[15px]" /></motion.span>}
                              </AnimatePresence>
                            </motion.button>
                          );
                        })}
                      </div>
                      {form.cardType && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border-[1.5px] border-[#ECEBE6] bg-white p-4">
                          <div className="min-w-0 flex-[1_1_220px]">
                            <div id="f-qty-label" className="text-[15px] font-semibold">{c.qty.label}</div>
                            <p className="mt-1 text-sm leading-[1.5] text-[#5E5A52]">{c.qty.hint(pricing.extraCardPrice)}</p>
                            {qty >= MAX_CARDS && <p className="mt-1 text-sm leading-[1.5] text-[#0135B4]">{c.qty.more}</p>}
                          </div>
                          <div className="flex items-center gap-3">
                            <div role="group" aria-labelledby="f-qty-label" className="flex items-center rounded-full border-[1.5px] border-[#E2E0D8] p-1" dir="ltr">
                              <button type="button" onClick={() => update("quantity", Math.max(1, qty - 1))} disabled={qty <= 1} aria-label={c.qty.less} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-xl font-semibold transition hover:bg-[#F4F3EE] disabled:opacity-30">−</button>
                              <output aria-live="polite" className="w-9 text-center text-lg font-semibold tabular-nums">{qty}</output>
                              <button type="button" onClick={() => update("quantity", Math.min(MAX_CARDS, qty + 1))} disabled={qty >= MAX_CARDS} aria-label={c.qty.plus} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0A0703] text-xl font-semibold text-white transition hover:bg-[#2A241C] disabled:opacity-30">+</button>
                            </div>
                            <div className="min-w-[92px] text-end"><div className="whitespace-nowrap text-lg font-semibold">{totalPrice}</div>{qty > 1 && <div className="text-xs text-[#6F6B63]">{c.qty.cards(qty)}</div>}</div>
                          </div>
                        </div>
                      )}
                      <div>
                        <label htmlFor="f-why" className="mb-2 block text-[15px] font-semibold">{c.why}</label>
                        <textarea id="f-why" rows={3} value={form.reason} onChange={(e) => update("reason", e.target.value)} placeholder={c.whyPh} className={`${field} h-auto resize-y py-3.5`} />
                      </div>
                    </div>
                  )}

                  {step === 4 && svc && (
                    <div className="mt-7 flex flex-col gap-5">
                      <Field id="f-brand" autoFocus label={c.brand} value={form.brandName} onChange={(e) => update("brandName", e.target.value)} placeholder={c.brandPh} autoComplete="organization" />
                      <p className="text-[15px] text-[#5E5A52]">{c.sectorHelp}</p>
                      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label={c.sectorGroup}>
                        {SECTORS.map((s) => {
                          const on = form.sector === s;
                          return (
                            <button key={s} type="button" role="radio" aria-checked={on} onClick={() => update("sector", s)}
                              className={`flex min-h-[54px] items-center gap-3 rounded-2xl px-4 text-start text-[15px] font-semibold transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(10,7,3,.4)] ${on ? "border-[1.5px] border-[#0A0703] bg-[#0A0703] text-white" : "border-[1.5px] border-[#E3E1DA] bg-white"}`}>
                              <span className={`h-[18px] w-[18px] shrink-0 rounded-full ${on ? "border-[5px] border-[#D7FF08] bg-[#0A0703]" : "border-[1.5px] border-[#BDB9B0] bg-white"}`} />{s}
                            </button>
                          );
                        })}
                      </div>
                      {form.sector === "Artisan & dépannage" && <div className="space-y-2.5 rounded-2xl bg-[#F4F3EE] p-4">
                        <p className="text-[15px] font-semibold text-[#0A0703]">Votre métier</p>
                        <p className="text-[13px] text-[#5E5A52]">Votre carte s’adapte à votre activité : interventions, tarifs, urgences et devis.</p>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Votre métier">{ARTISAN_TRADES.map((trade) => {
                          const on = form.trade === trade.label;
                          return <button key={trade.id} type="button" role="radio" aria-checked={on} onClick={() => update("trade", trade.label)} className={"rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition " + (on ? "bg-[#0A0703] text-[#D7FF08]" : "bg-white text-[#0A0703] shadow-[inset_0_0_0_1px_#E2E0D8]")}>{trade.label}</button>;
                        })}</div>
                      </div>}
                      {form.sector === "Autre" && <Field id="f-other" label={c.sectorOther} value={form.sectorOther} onChange={(e) => update("sectorOther", e.target.value)} placeholder={c.sectorOtherPh} />}
                    </div>
                  )}

                  {step === 5 && svc && (
                    <div className="mt-7 flex flex-col gap-4">
                      <div className="rounded-[20px] bg-[#F4F3EE] px-5 py-[18px]">
                        <div className="text-base font-semibold">{c.formulaTitle}</div>
                        <div className="mt-1 text-sm leading-[1.6] text-[#5E5A52]">{c.formulaHelp}</div>
                        <div className="mt-2.5 inline-block rounded-full bg-[#0A0703] px-3 py-1 text-[13px] font-semibold text-[#D7FF08]">{c.activity} : {sectorShown}</div>
                      </div>
                      <div className="grid gap-2.5" role="radiogroup" aria-label={c.formulaGroup}>
                        {getServiceChoices(form.sector === "Autre" ? form.sectorOther : form.sector).map((o) => {
                          const on = form.projectNeeds[0] === o.id;
                          const recommended = recommendedServiceIds(form.sector === "Autre" ? form.sectorOther : form.sector)[0] === o.id;
                          return (
                            <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => update("projectNeeds", [o.id])}
                              className={`flex items-start gap-3.5 rounded-[18px] px-[18px] py-4 text-start transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(10,7,3,.4)] ${on ? "border-2 border-[#0A0703] bg-[#FBFFE6]" : "border-[1.5px] border-[#ECEBE6] bg-white"}`}>
                              <span className={`mt-0.5 h-5 w-5 shrink-0 rounded-full ${on ? "border-[6px] border-[#0A0703] bg-[#D7FF08]" : "border-[1.5px] border-[#BDB9B0] bg-white"}`} />
                              <span className="flex-1">
                                <span className="block text-base font-semibold">{o.label}</span>
                                <span className="mt-0.5 block text-sm leading-[1.5] text-[#5E5A52]">{o.description}</span>
                              </span>
                              {on ? <span className="rounded-full bg-[#D7FF08] px-2.5 py-0.5 text-xs font-bold">{c.chosen}</span> : recommended && <span className="rounded-full bg-[#0A0703] px-2.5 py-0.5 text-xs font-bold text-[#D7FF08]">{c.recommended}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {step === 5 && !svc && <div className="mt-7"><Field id="f-addr" autoFocus label={c.address} value={form.businessAddress} onChange={(e) => update("businessAddress", e.target.value)} placeholder={c.addressPh} autoComplete="street-address" /></div>}

                  {step === 6 && (
                    <div className="mt-7 flex flex-col gap-3.5">
                      <p className="text-[15px] leading-[1.6] text-[#5E5A52]">{form.cardType === "contact" ? c.linksHelpContact : c.linksHelp}</p>
                      <AnimatePresence initial={false}>
                        {form.socialLinks.map((item, index) => (
                          <motion.div key={index} layout initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }}
                            className="grid gap-2.5 rounded-[20px] bg-[#F4F3EE] p-3 sm:grid-cols-[minmax(0,.8fr)_minmax(0,1.4fr)_auto] sm:items-end">
                            <div>
                              <label htmlFor={`f-pl-${index}`} className="mb-1.5 block text-[13px] font-semibold">{c.platform}</label>
                              <select id={`f-pl-${index}`} value={item.platform} onChange={(e) => update("socialLinks", form.socialLinks.map((l, i) => i === index ? { ...l, platform: e.target.value } : l))} className={`${field} h-[52px] cursor-pointer`}>
                                {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                              </select>
                            </div>
                            <div>
                              <label htmlFor={`f-url-${index}`} className="mb-1.5 block text-[13px] font-semibold">{c.pageLink}</label>
                              <input id={`f-url-${index}`} type="url" dir="ltr" value={item.url} onChange={(e) => update("socialLinks", form.socialLinks.map((l, i) => i === index ? { ...l, url: e.target.value } : l))} placeholder="https://..." className={`${field} h-[52px]`} />
                            </div>
                            <div className="flex gap-2">
                              <button type="button" aria-label={c.addLink} onClick={() => update("socialLinks", [...form.socialLinks, { platform: PLATFORMS[form.socialLinks.length % 7] ?? "Instagram", url: "" }])} className="inline-flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[#0A0703] text-[#D7FF08] transition-colors hover:bg-[#2A241C]"><I d="M12 5v14M5 12h14" className="h-5 w-5" /></button>
                              <button type="button" aria-label={c.removeLink} disabled={form.socialLinks.length === 1} onClick={() => update("socialLinks", form.socialLinks.filter((_, i) => i !== index))} className="inline-flex h-[52px] w-[52px] items-center justify-center rounded-[14px] border-[1.5px] border-[#E3E1DA] bg-white transition-colors hover:bg-[#FFF1EE] disabled:opacity-35"><I d="M5 12h14" className="h-5 w-5" /></button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  )}

                  {step === 7 && perso && (
                    <div className="mt-7 flex flex-col gap-[18px]">
                      <p className="text-[15px] leading-[1.6] text-[#5E5A52]">{c.design.help}</p>
                      <div className="grid gap-3.5 rounded-[22px] bg-[#F4F3EE] p-[18px] sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <span className="mb-2 block text-[15px] font-semibold">{c.design.logo}</span>
                          <label htmlFor="f-logo" className="flex h-14 cursor-pointer items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-[#0A0703] bg-white px-4 text-[15px] font-semibold transition-colors hover:bg-[#FBFFE6] focus-within:shadow-[0_0_0_4px_rgba(215,255,8,.55)]">
                            {logoPreview ? <img src={logoPreview} alt="" className="h-9 w-9 shrink-0 rounded-lg object-contain" /> : <I d="M12 16V4M6 10l6-6 6 6M4 20h16" className="h-[18px] w-[18px] shrink-0" />}
                            <span className="truncate">{logoName || c.importLogo}</span>
                            <input id="f-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={onLogoChange} className="sr-only" />
                          </label>
                        </div>
                        <Field id="f-ba" label={c.design.address} value={form.businessAddress} onChange={(e) => update("businessAddress", e.target.value)} placeholder={c.proAddressPh} autoComplete="street-address" />
                        <Field id="f-bp" type="tel" dir="ltr" label={c.proPhone} value={form.businessPhone} onChange={(e) => update("businessPhone", e.target.value)} placeholder={c.proPhonePh} />
                      </div>

                      <div>
                        <span className="mb-2 block text-[15px] font-semibold">{c.design.modeTitle}</span>
                        <div className="grid grid-cols-2 gap-3">
                          {([["template", c.design.template, c.design.templateHint], ["upload", c.design.upload, c.design.uploadHint]] as const).map(([val, label, hint]) => {
                            const on = form.designMode === val;
                            return (
                              <button key={val} type="button" aria-pressed={on} onClick={() => { update("designMode", val); if (val === "template" && !form.coverId) update("coverId", CARD_COVERS[0].id); }} className={`flex min-h-[76px] flex-col items-start justify-center gap-1 rounded-[18px] px-4 py-3 text-start transition-[transform,box-shadow] hover:-translate-y-0.5 ${on ? "border-2 border-[#0A0703] bg-[#0A0703] text-white" : "border-[1.5px] border-[#E3E1DA] bg-white"}`}>
                                <span className={`text-[15px] font-semibold ${on ? "text-[#D7FF08]" : ""}`}>{label}</span>
                                <span className={`text-xs leading-snug ${on ? "text-white/70" : "text-[#6F6B63]"}`}>{hint}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {form.designMode === "template" && (
                        <div className="flex flex-col gap-3">
                          {selectedCover && <CoverPreview cover={selectedCover} logo={logoPreview} brand={form.brandName} address={form.businessAddress} />}
                          {selectedCover && <p className="text-sm"><b>{coverName(selectedCover)}</b> · <span className="text-[#5E5A52]">{selectedCover.effect[(locale as DemandeLocale)] ?? selectedCover.effect.fr}</span></p>}
                          <p className="text-[13px] text-[#6F6B63]">{c.design.digital}</p>
                          <div role="radiogroup" aria-label={c.design.pick} className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3">
                            {CARD_COVERS.map((cv) => {
                              const on = form.coverId === cv.id;
                              return (
                                <button key={cv.id} type="button" role="radio" aria-checked={on} onClick={() => update("coverId", cv.id)} className="flex flex-col gap-1.5 text-start">
                                  <span className={`block rounded-[12px] p-[2px] transition-shadow ${on ? "bg-[#0A0703] shadow-[0_0_0_3px_#D7FF08]" : "bg-[#E3E1DA]"}`}><CoverPreview cover={cv} small /></span>
                                  <span className={`truncate text-[11px] leading-tight sm:text-xs ${on ? "font-semibold" : "text-[#6F6B63]"}`}>{coverName(cv)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {form.designMode === "upload" && (
                        <div className="flex flex-col gap-3 rounded-[22px] bg-[#F4F3EE] p-[18px]">
                          <div className="grid gap-3 sm:grid-cols-2">
                            {([["front", c.design.front, designFront], ["back", c.design.back, designBack]] as const).map(([side, label, file]) => (
                              <div key={side}>
                                <span className="mb-2 block text-[15px] font-semibold">{label}</span>
                                <label htmlFor={`f-design-${side}`} className="flex h-14 cursor-pointer items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-[#0A0703] bg-white px-4 text-[15px] font-semibold transition-colors hover:bg-[#FBFFE6] focus-within:shadow-[0_0_0_4px_rgba(215,255,8,.55)]">
                                  <I d={file ? CHECK : "M12 16V4M6 10l6-6 6 6M4 20h16"} className="h-[18px] w-[18px] shrink-0" /><span className="truncate">{file?.name || c.design.importFile}</span>
                                  <input id={`f-design-${side}`} type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/svg+xml" onChange={onDesignFile(side)} className="sr-only" />
                                </label>
                              </div>
                            ))}
                          </div>
                          <p className="text-[13px] leading-[1.6] text-[#6F6B63]">{c.design.rules}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 7 && !perso && (
                    <div className="mt-7 flex flex-col gap-[18px]">
                      <p className="text-[15px] leading-[1.6] text-[#5E5A52]">{form.cardType === "contact" ? c.customHelpContact : c.customHelp}</p>
                      <div className="grid grid-cols-2 gap-3">
                        {([[true, c.customYes], [false, c.customNo]] as const).map(([val, label]) => {
                          const on = form.customRequested === val;
                          return <button key={String(val)} type="button" aria-pressed={on} onClick={() => update("customRequested", val)} className={`h-16 rounded-[18px] px-2 text-base font-semibold transition-[transform,box-shadow] hover:-translate-y-0.5 ${on ? "border-2 border-[#0A0703] bg-[#0A0703] text-[#D7FF08]" : "border-[1.5px] border-[#E3E1DA] bg-white"}`}>{label}</button>;
                        })}
                      </div>
                      <AnimatePresence initial={false}>
                        {form.customRequested && (
                          <motion.div initial={reduce ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={reduce ? undefined : { opacity: 0, height: 0 }} className="overflow-hidden">
                            <div className="grid gap-3.5 rounded-[22px] bg-[#F4F3EE] p-[18px] sm:grid-cols-2">
                              {form.cardType !== "contact" && <>
                                <Field id="f-bn" label={c.brandName} value={form.brandName} onChange={(e) => update("brandName", e.target.value)} placeholder={c.brandNamePh} />
                                <Field id="f-ba" label={c.proAddress} value={form.businessAddress} onChange={(e) => update("businessAddress", e.target.value)} placeholder={c.proAddressPh} />
                                <Field id="f-bp" type="tel" dir="ltr" label={c.proPhone} value={form.businessPhone} onChange={(e) => update("businessPhone", e.target.value)} placeholder={c.proPhonePh} />
                              </>}
                              <div>
                                <span className="mb-2 block text-[15px] font-semibold">{c.logo}</span>
                                <label htmlFor="f-logo" className="flex h-14 cursor-pointer items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-[#0A0703] bg-white px-4 text-[15px] font-semibold transition-colors hover:bg-[#FBFFE6] focus-within:shadow-[0_0_0_4px_rgba(215,255,8,.55)]">
                                  <I d="M12 16V4M6 10l6-6 6 6M4 20h16" className="h-[18px] w-[18px] shrink-0" /><span className="truncate">{logoName || c.importLogo}</span>
                                  <input id="f-logo" type="file" accept="image/*" onChange={onLogoChange} className="sr-only" />
                                </label>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {step === 8 && (
                    <div className="mt-6 flex flex-col gap-4">
                      <div className="rounded-3xl bg-[#F4F3EE] px-5 py-1.5 sm:px-[22px]">
                        {reviewRows.map(([label, value], i) => (
                          <div key={label} className={`flex flex-wrap justify-between gap-x-4 gap-y-1 py-[13px] text-[15px] ${i === reviewRows.length - 1 ? "" : "border-b border-[#E3E1DA]"}`}>
                            <span className="text-[#6F6B63]">{label}</span><span className="max-w-full text-end font-semibold [overflow-wrap:anywhere] sm:max-w-[65%]">{value || "—"}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[13px] leading-[1.6] text-[#6F6B63]">{c.legal}</p>
                    </div>
                  )}

                  <AnimatePresence>
                    {error && <motion.div role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-[18px] rounded-[14px] border border-[#F5C2B8] bg-[#FFF1EE] px-4 py-3 text-sm text-[#9A2A12]">{error}</motion.div>}
                  </AnimatePresence>
                </motion.div>
              ) : (
                /* ===== DEMANDE ENVOYÉE ===== */
                <motion.div key="sent" {...stepAnim} className="pt-2">
                  <div className="flex flex-wrap items-center gap-[18px]">
                    <motion.span initial={reduce ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#D7FF08]"><I d={CHECK} className="h-[30px] w-[30px]" /></motion.span>
                    <div>
                      <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-semibold tracking-[-0.035em]">{c.sent.title}</h2>
                      <p className="mt-1.5 text-base leading-[1.55] text-[#5E5A52]">{c.sent.sub}</p>
                    </div>
                  </div>

                  <div className="mt-6 rounded-3xl border-[1.5px] border-[#ECEBE6] p-5 sm:p-[22px]">
                    <div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="text-[17px] font-semibold">{c.sent.creds}</h3><span className="text-[13px] text-[#6F6B63]">{c.sent.reqNo} <strong className="font-mono text-[#0A0703]" title={submittedRequestId}>{shortRef}</strong></span></div>
                    <div className="mt-3.5 grid gap-2.5">
                      <div className="flex flex-wrap justify-between gap-3 rounded-[14px] bg-[#F7F6F2] px-3.5 py-3 text-sm"><span className="text-[#6F6B63]">{c.sent.login}</span><strong className="font-semibold [overflow-wrap:anywhere]" dir="ltr">{form.email}</strong></div>
                      <div className="flex flex-wrap items-center gap-2.5 rounded-[14px] bg-[#F7F6F2] py-2 pe-2 ps-3.5 text-sm">
                        <span className="text-[#6F6B63]">{c.sent.tempPwd}</span>
                        <code className="min-w-0 flex-1 text-end font-mono text-[15px] font-semibold tracking-[.04em] [overflow-wrap:anywhere]" dir="ltr">{temporaryPassword}</code>
                        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(temporaryPassword); setCopiedPassword(true); window.setTimeout(() => setCopiedPassword(false), 2500); } catch { setCopiedPassword(false); } }} className={`${btnBase} h-9 shrink-0 bg-[#0A0703] px-3.5 text-[13px] text-white hover:bg-[#2A241C]`} aria-live="polite">{copiedPassword ? c.sent.copied : c.sent.copy}</button>
                      </div>
                    </div>
                    <p className="mt-3 text-[13px] leading-[1.6] text-[#6F6B63]">{c.sent.keep}</p>
                  </div>

                  <div className="relative mt-4 overflow-hidden rounded-3xl bg-[#0A0703] p-5 text-white sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div><div className="text-xs font-semibold tracking-[.16em] text-[#D7FF08]">{c.sent.payKicker}</div><h3 className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">{c.sent.payTitle}</h3></div>
                      <div className="text-end"><div className="text-[13px] text-white/60">{chosen ? `${c.sent.card} ${chosen.title}${qty > 1 ? ` × ${qty}` : ""}` : c.sent.yourCard}</div><div className="whitespace-nowrap text-[30px] font-semibold tracking-[-0.03em]">{totalPrice || c.toConfirm}</div><div className="text-xs text-white/50">{c.sent.excl}</div></div>
                    </div>
                    <p className="mt-3.5 max-w-[520px] text-[15px] leading-[1.6] text-white/75">{c.sent.payText}</p>
                    <a href={waHref} target="_blank" rel="noopener noreferrer" className={`${btnBase} mt-[18px] h-[54px] w-full bg-[#25D366] px-[26px] text-base text-white hover:bg-[#1EBE5D] sm:w-auto`}><WhatsAppIcon />{c.sent.pay}</a>
                    <div className="mt-3.5 flex items-center gap-2 text-[13px] text-white/60"><I className="h-[15px] w-[15px] shrink-0"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></I>{c.sent.never}</div>
                  </div>

                  <ol className="mt-[22px] grid gap-3 sm:grid-cols-3">
                    {c.sent.steps.map(([title, sub], i) => (
                      <li key={title} className={`rounded-[18px] border-[1.5px] p-4 ${i === 0 ? "border-[#0A0703] bg-[#FBFFE6]" : "border-[#ECEBE6] bg-white"}`}>
                        <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold ${i === 0 ? "bg-[#0A0703] text-[#D7FF08]" : "bg-[#F1F0EB]"}`}>{i + 1}</span>
                        <div className="mt-2.5 text-[15px] font-semibold">{title}</div><div className="mt-0.5 text-[13px] text-[#6F6B63]">{sub}</div>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/login" className={`${btnBase} h-[50px] bg-[#0A0703] px-6 text-[15px] text-white hover:bg-[#2A241C]`}>{c.sent.signIn}</Link>
                    <Link href="/" className={`${btnBase} h-[50px] border-[1.5px] border-[#0A0703] px-6 text-[15px] hover:bg-[#0A0703] hover:text-white`}>{c.back}</Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!done && (
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-8">
                {step > 0 ? (
                  <button type="button" disabled={busy} onClick={goBack} className={`${btnBase} h-[54px] border-[1.5px] border-[#0A0703] bg-white px-6 text-base hover:bg-[#0A0703] hover:text-white`}><I d="M19 12H5m6 6-6-6 6-6" className="h-4 w-4 rtl:-scale-x-100" />{c.prev}</button>
                ) : (
                  <Link href="/" className="text-[15px] font-medium text-[#5E5A52] hover:text-[#0135B4]">{c.later}</Link>
                )}
                <button type="submit" disabled={busy} className={`${btnBase} h-[54px] bg-[#0A0703] px-[30px] text-base text-white hover:bg-[#2A241C] max-sm:flex-1`}>
                  {busy ? c.saving : step === 8 ? c.send : c.next}
                  {busy ? <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-[#D7FF08]" /> : <I d={ARROW} className="h-[18px] w-[18px] rtl:-scale-x-100" />}
                </button>
              </div>
            )}
            {!done && step === 8 && (
              <p className="mt-4 text-[13px] leading-5 text-[#6F6B63]">
                {locale === "ar" ? "بإرسال طلبك، فإنك توافق على " : locale === "en" ? "By sending your request, you accept our " : "En envoyant votre demande, vous acceptez nos "}
                <Link href="/cgv" className="font-semibold text-[#0A0703] underline underline-offset-2">{locale === "ar" ? "شروط البيع" : locale === "en" ? "terms of sale" : "conditions générales de vente"}</Link>
                {locale === "ar" ? " و" : locale === "en" ? " and our " : " et notre "}
                <Link href="/confidentialite" className="font-semibold text-[#0A0703] underline underline-offset-2">{locale === "ar" ? "سياسة الخصوصية" : locale === "en" ? "privacy policy" : "politique de confidentialité"}</Link>.
              </p>
            )}
          </form>
        </motion.div>
      </section>

      {/* ===== ET ENSUITE ? ===== */}
      <section className={`bg-[#F4F3EE] py-20 lg:py-28 ${pad}`}>
        <div className={wrap}>
          <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 0.7, ease: EASE }} className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-2">
            <h2 className="text-[clamp(2.25rem,4.6vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.04em]">{c.after.title}</h2>
            <p className="text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.after.intro}</p>
          </motion.div>
          <div className="mt-12 grid gap-5 md:grid-cols-3 lg:mt-14">
            {c.after.steps.map(([title, text], i) => {
              const tone = [
                { card: "bg-white", dot: "bg-[#0A0703] text-white", p: "text-[#5E5A52]" },
                { card: "bg-[#D7FF08]", dot: "bg-[#0A0703] text-[#D7FF08]", p: "text-[#3D3A34]" },
                { card: "bg-[#0A0703] text-white", dot: "bg-[#D7FF08] text-[#0A0703]", p: "text-white/70" },
              ][i];
              return (
                <motion.article key={title} initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.6, delay: i * 0.1, ease: EASE }} whileHover={reduce ? undefined : { y: -6 }}
                  className={`flex min-h-[240px] flex-col gap-4 rounded-[28px] p-7 sm:p-8 md:min-h-[280px] ${tone.card}`}>
                  <span className={`inline-flex h-14 w-14 items-center justify-center rounded-full text-xl font-semibold ${tone.dot}`}>{i + 1}</span>
                  <h3 className="mt-auto text-2xl font-semibold tracking-[-0.02em]">{title}</h3>
                  <p className={`text-base leading-[1.6] ${tone.p}`}>{text}</p>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== AIDE ===== */}
      <section className={`py-16 lg:py-24 ${pad}`}>
        <motion.div initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, ease: EASE }} className={`${wrap} grid gap-5 md:grid-cols-2`}>
          <div className="flex items-start gap-5 rounded-[28px] border border-[#ECEBE6] p-6 sm:p-8">
            <span className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] text-white"><WhatsAppIcon className="h-6 w-6" /></span>
            <div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{c.help.title}</h3>
              {waNumber ? (
                <a href={`https://wa.me/${waNumber}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-base font-semibold underline underline-offset-4 hover:text-[#0135B4]">{c.help.wa} · <span dir="ltr">+{waNumber}</span></a>
              ) : <p className="mt-2 text-base leading-[1.6] text-[#5E5A52]">{c.help.noWa}</p>}
            </div>
          </div>
          <div className="flex items-start gap-5 rounded-[28px] border border-[#ECEBE6] p-6 sm:p-8">
            <span className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-[#D7FF08]"><I className="h-6 w-6"><rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></I></span>
            <div>
              <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{c.help.clientTitle}</h3>
              <p className="mt-2 text-base leading-[1.6] text-[#5E5A52]">{c.help.clientText}</p>
              <Link href="/login" className="mt-2.5 inline-flex items-center gap-1.5 text-[15px] font-semibold underline underline-offset-4 hover:text-[#0135B4]">{c.help.signIn}<I d={ARROW} className="h-4 w-4 rtl:-scale-x-100" /></Link>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className={`border-t border-[#ECEBE6] py-7 ${pad}`}>
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#6F6B63]`}>
          <span className="flex items-center gap-2"><img src={LOGO} alt="" className="h-[22px] w-[22px]" />© 2026 TouchCard Business</span>
          <span className="flex gap-2">
            {(["fr", "en", "ar"] as const).map((l) => (
              <button key={l} type="button" onClick={() => setLocale(l)} aria-pressed={locale === l} className={`rounded-full px-2.5 py-1 font-semibold uppercase ${locale === l ? "bg-[#0A0703] text-[#D7FF08]" : "border border-[#ECEBE6] hover:bg-[#F4F3EE]"}`}>{l}</button>
            ))}
          </span>
        </div>
      </footer>
      <FloatingWhatsAppButton />
    </main>
  );
}
