"use client";

import { Pager, usePagination } from "@/components/dashboard/pagination";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { EASE } from "@/components/ui/motion";
import { activateProspectClientAccess, reconfigureProspectWorkspace, resyncProspectWorkspace, updateProspectPayment, updateProspectStatus } from "@/app/actions/prospects";
import { AdminResetPasswordButton } from "@/components/prospects/admin-reset-password-button";
import type { AdminStatusKey } from "@/lib/admin/request-status";
import { coverSrc, getCardCover } from "@/lib/cards/card-covers";

export type AdminRequestRow = {
  id: string; ref: string; name: string; brand: string; city: string; cardType: string; card: string; price: string; sector: string;
  key: AdminStatusKey; when: string; email: string; phone: string; custom: boolean; formula: string; module: string; adminNotes: string;
  hasUser: boolean; hasWorkspace: boolean; passwordInitialized: boolean; accessEnabled: boolean;
  serviceChoices: { id: string; label: string }[]; selectedService: string;
  /** Carte Personnalisée : logo, adresse et design choisis par le client. */
  logoUrl?: string; address?: string;
  design?: { mode: "template" | "upload"; coverId: string | null; files: string[] } | null;
};

const CARD_LOOK: Record<string, { bg: string; fg: string; logo: string; shadow: string }> = {
  "e-business": { bg: "#1D1A16", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "inset 0 0 0 1px rgba(255,255,255,.08)" },
  service: { bg: "#D7FF08", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px rgba(10,7,3,.08)" },
  "google-review": { bg: "#FFFFFF", fg: "#0A0703", logo: "/brand/touchcard-mark.svg", shadow: "inset 0 0 0 1px #E2E0D8" },
  contact: { bg: "#0A0703", fg: "#FFFFFF", logo: "/brand/touchcard-mark-dark.svg", shadow: "none" },
};

const STATUS: Record<AdminStatusKey, { label: string; bg: string; fg: string; pos: number }> = {
  new: { label: "Nouvelle", bg: "#D7FF08", fg: "#0A0703", pos: 0 },
  pay: { label: "En attente de paiement", bg: "#FFF1E0", fg: "#8A4B00", pos: 1 },
  paid: { label: "Payée · à valider", bg: "#0A0703", fg: "#D7FF08", pos: 2 },
  setup: { label: "Accès à finaliser", bg: "#FFF8C2", fg: "#5C4A00", pos: 3 },
  live: { label: "Espace activé", bg: "#E9F9EE", fg: "#106B33", pos: 4 },
  fix: { label: "À corriger", bg: "#EEF2FF", fg: "#0135B4", pos: 0 },
  no: { label: "Refusée", bg: "#F4F3EE", fg: "#8C887E", pos: 0 },
};

const FILTERS: [AdminStatusKey | "all", string][] = [["all", "Toutes"], ["new", "Nouvelles"], ["pay", "Attente paiement"], ["paid", "Payées"], ["setup", "À activer"], ["live", "Activées"], ["fix", "À corriger"]];

function statusOf(r: AdminRequestRow) {
  const s = STATUS[r.key];
  if (r.key === "setup") return { ...s, label: r.passwordInitialized ? "Accès à ouvrir" : "Mot de passe à créer" };
  return s;
}

function waLink(phone: string, text: string) {
  let digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = "212" + digits.slice(1);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function messages(r: AdminRequestRow, origin: string) {
  const first = r.name.split(/\s+/)[0] || r.name;
  return {
    pay: `Bonjour ${first}, merci pour votre demande TouchCard Business (${r.ref}). Carte ${r.card} : ${r.price}. Voici les informations pour régler : `,
    remind: `Bonjour ${first}, petit rappel pour le paiement de votre carte ${r.card} (${r.ref}) : ${r.price}. Dès réception, nous validons votre demande et créons votre espace.`,
    live: `Bonjour ${first}, votre demande ${r.ref} est validée et votre espace TouchCard Business est prêt. Connectez-vous sur ${origin}/login avec ${r.email} et votre mot de passe provisoire, puis choisissez votre mot de passe.`,
    fix: `Bonjour ${first}, au sujet de votre demande TouchCard Business ${r.ref} : ${r.adminNotes || "nous avons besoin d’une précision."}`,
    hello: `Bonjour ${first}, c’est l’équipe TouchCard Business au sujet de votre demande ${r.ref}.`,
  };
}

const PAY: Record<AdminStatusKey, [string, string]> = {
  new: ["Non demandé", "Envoyez le lien WhatsApp pour lancer le paiement."],
  pay: ["En attente", "Lien envoyé. Marquez la demande comme payée dès réception."],
  paid: ["Reçu", "Paiement reçu. Vous pouvez valider et créer l’espace."],
  setup: ["Reçu", "Paiement reçu. Le client doit se connecter et choisir son mot de passe."],
  live: ["Reçu", "Paiement reçu. Espace client actif."],
  fix: ["En pause", "En attente de la correction du client."],
  no: ["—", "Demande refusée."],
};

const btnBase = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60";
const btnPrimary = `${btnBase} border-[1.5px] border-[#0A0703] bg-[#0A0703] text-white`;
const btnGhost = `${btnBase} border-[1.5px] border-[#E2E0D8] bg-white text-[#0A0703] hover:border-[#0A0703]`;

function Submit({ children, primary, danger, name, value }: { children: React.ReactNode; primary?: boolean; danger?: boolean; name?: string; value?: string }) {
  const { pending } = useFormStatus();
  return (
    <button name={name} value={value} disabled={pending} className={`${primary ? btnPrimary : btnGhost} ${danger ? "text-[#9A2A12]" : ""}`}>
      {pending && <span aria-hidden="true" className={`h-4 w-4 animate-spin rounded-full border-2 ${primary ? "border-white/30 border-t-[#D7FF08]" : "border-[#0A0703]/20 border-t-[#0A0703]"}`} />}
      {children}
    </button>
  );
}

export function AdminRequests({ rows, initialFilter, initialQuery, initialSel, activeClients, notice }: {
  rows: AdminRequestRow[]; initialFilter: string; initialQuery: string; initialSel: string; activeClients: number; notice?: { tone: "ok" | "error" | "info"; text: string } | null;
}) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<string>(FILTERS.some(([k]) => k === initialFilter) ? initialFilter : "all");
  const [sel, setSel] = useState<string>(initialSel && rows.some((r) => r.id === initialSel) ? initialSel : rows[0]?.id ?? "");
  const [flash, setFlash] = useState("");
  const [askFix, setAskFix] = useState(false);
  const detailRef = useRef<HTMLElement>(null);
  const q = initialQuery.trim().toLowerCase();

  const searched = useMemo(() => !q ? rows : rows.filter((r) => [r.name, r.brand, r.city, r.ref, r.id, r.email, r.phone, r.sector, r.card].some((v) => v.toLowerCase().includes(q))), [rows, q]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: searched.length };
    searched.forEach((r) => { c[r.key] = (c[r.key] ?? 0) + 1; });
    return c;
  }, [searched]);
  const visible = filter === "all" ? searched : searched.filter((r) => r.key === filter);
  const pg = usePagination(visible.length, filter + "|" + q);
  const d = visible.find((r) => r.id === sel) ?? visible[0] ?? rows.find((r) => r.id === sel);

  const kpis = [
    { label: "Nouvelles demandes", value: rows.filter((r) => r.key === "new").length, note: "à traiter", cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "En attente de paiement", value: rows.filter((r) => r.key === "pay").length, note: "lien WhatsApp envoyé", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "Payées à valider", value: rows.filter((r) => r.key === "paid").length, note: "espace à créer", cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Clients actifs", value: activeClients, note: "espaces activés", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];

  const pick = (id: string) => {
    setSel(id); setFlash(""); setAskFix(false);
    if (typeof window !== "undefined" && window.innerWidth < 1100) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  const up = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: i * 0.06, ease: EASE } };

  return (
    <div className="flex flex-col gap-5">
      <motion.div {...up(0)}>
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Demandes clients</h1>
        <p className="mt-1.5 text-base text-[#5E5A52]">Suivez chaque demande, du formulaire jusqu’à l’espace client activé.</p>
      </motion.div>

      {notice && (
        <p role={notice.tone === "error" ? "alert" : "status"} className={`rounded-2xl border-[1.5px] px-4 py-3 text-sm ${notice.tone === "ok" ? "border-[#D7FF08] bg-[#FBFFE6]" : notice.tone === "error" ? "border-[#F3C3B8] bg-[#FFF1EE] text-[#9A2A12]" : "border-[#ECEBE6] bg-white"}`}>{notice.text}</p>
      )}

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <motion.div key={k.label} {...up(1 + i * 0.5)} className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${k.cls}`}>
            <div className="text-sm opacity-70">{k.label}</div>
            <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{k.value}</div>
            <div className="text-[13px] opacity-60">{k.note}</div>
          </motion.div>
        ))}
      </div>

      <motion.div {...up(2)} role="tablist" aria-label="Filtrer par statut" className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-[24px] border border-[#ECEBE6] bg-white p-1.5 sm:rounded-full">
        {FILTERS.map(([id, label]) => {
          const on = filter === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setFilter(id)}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>
              {label}<span className={`rounded-full px-[7px] py-px text-xs text-[#0A0703] ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{counts[id] ?? 0}</span>
            </button>
          );
        })}
      </motion.div>

      <div className="flex flex-wrap items-start gap-5">
        <motion.section {...up(2)} className="min-w-0 flex-[999_1_560px] rounded-[28px] border border-[#ECEBE6] bg-white p-3 sm:p-[22px]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm sm:min-w-[640px]">
              <thead><tr className="text-left text-[13px] text-[#6F6B63]">{[["Client", ""], ["Carte", " hidden sm:table-cell"], ["Secteur", " hidden md:table-cell"], ["Montant", " text-right sm:text-left"], ["Statut", " hidden sm:table-cell"], ["Reçue", " hidden md:table-cell"]].map(([h, cls]) => <th key={h} className={"px-2 py-2.5 font-medium" + cls}>{h}</th>)}</tr></thead>
              <tbody>
                {pg.slice(visible).map((r) => {
                  const st = statusOf(r), on = r.id === d?.id;
                  return (
                    <tr key={r.id} onClick={() => pick(r.id)} aria-selected={on} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(r.id); } }}
                      className={`cursor-pointer border-t border-[#ECEBE6] outline-none transition-colors focus-visible:bg-[#FAFAF7] ${on ? "bg-[#FBFFE6]" : "hover:bg-[#FAFAF7]"}`}>
                      <td className="px-2 py-3"><div className="flex items-center gap-2.5">
                        <span className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full text-xs font-bold ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{r.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
                        <span className="min-w-0"><span className="block font-semibold sm:whitespace-nowrap">{r.name}</span><span className="block text-xs text-[#6F6B63] sm:whitespace-nowrap">{[r.brand, r.city].filter(Boolean).join(" · ")}</span><span className="mt-1.5 flex flex-wrap items-center gap-1.5 sm:hidden"><span className="text-xs text-[#6F6B63]">{r.card}</span><span className="whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: st.bg, color: st.fg }}>{st.label}</span></span></span>
                      </div></td>
                      <td className="hidden px-2 py-3 sm:table-cell"><span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="h-3.5 w-[22px] rounded-[3px] shadow-[inset_0_0_0_1px_rgba(10,7,3,.2)]" style={{ background: CARD_LOOK[r.cardType]?.bg ?? "#ECEBE6" }} />{r.card}</span></td>
                      <td className="hidden whitespace-nowrap px-2 py-3 md:table-cell">{r.sector}</td>
                      <td className="whitespace-nowrap px-2 py-3 text-right font-semibold align-top sm:text-left sm:align-middle">{r.price}</td>
                      <td className="hidden px-2 py-3 sm:table-cell"><span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: st.bg, color: st.fg }}>{st.label}</span></td>
                      <td className="hidden whitespace-nowrap px-2 py-3 text-[#6F6B63] md:table-cell">{r.when}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visible.length === 0 && <p className="mx-2 my-[18px] text-sm text-[#6F6B63]">{rows.length === 0 ? "Aucune demande pour le moment. Les nouvelles demandes apparaîtront ici automatiquement." : q ? "Aucune demande ne correspond à votre recherche." : "Aucune demande avec ce statut."}</p>}
            <Pager state={pg} label="demandes" />
          </div>
        </motion.section>

        <AnimatePresence mode="wait">
          {d && (
            <motion.aside key={d.id} ref={detailRef} aria-label="Détail de la demande"
              initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: 16 }} transition={{ duration: 0.45, ease: EASE }}
              className="flex min-w-0 flex-[1_1_340px] scroll-mt-4 flex-col gap-4 rounded-[28px] border-2 border-[#0A0703] bg-white p-5 sm:p-[22px]">
              <Detail d={d} flash={flash} setFlash={setFlash} askFix={askFix} setAskFix={setAskFix} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Detail({ d, flash, setFlash, askFix, setAskFix }: { d: AdminRequestRow; flash: string; setFlash: (s: string) => void; askFix: boolean; setAskFix: (b: boolean) => void }) {
  const st = statusOf(d);
  const look = CARD_LOOK[d.cardType] ?? CARD_LOOK.contact;
  const origin = typeof window !== "undefined" ? window.location.origin : "https://touchcard-three.vercel.app";
  const m = messages(d, origin);
  const pay = d.key === "setup" && d.passwordInitialized ? ["Reçu", "Mot de passe créé par le client. Ouvrez son accès pour qu’il arrive sur son espace."] : PAY[d.key];
  const contactText = d.key === "pay" ? m.remind : d.key === "setup" || d.key === "live" ? m.live : d.key === "fix" ? m.fix : d.key === "new" ? m.pay : m.hello;
  const steps = ["Demande", "Paiement", "Payée", "Accès", "Activée"];
  const blocked = d.key === "no" || d.key === "fix";

  const statusForm = (status: string, label: string, msg: string, opts: { primary?: boolean; danger?: boolean; confirm?: string } = {}) => (
    <form action={updateProspectStatus} onSubmit={(e) => { if (opts.confirm && !window.confirm(opts.confirm)) { e.preventDefault(); return; } setFlash(msg); }}>
      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value={status} />
      <Submit primary={opts.primary} danger={opts.danger}>{label}</Submit>
    </form>
  );
  const paymentForm = (payment: string, label: string, msg: string, primary: boolean, openWa?: string) => (
    <form action={updateProspectPayment} onSubmit={() => { if (openWa) window.open(openWa, "_blank", "noopener"); setFlash(msg); }}>
      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="payment" value={payment} />
      <Submit primary={primary}>{label}</Submit>
    </form>
  );
  const fixBlock = (
    <>
      {!askFix ? <button type="button" onClick={() => setAskFix(true)} className={btnGhost}>Demander une modification</button> : (
        <form action={updateProspectStatus} onSubmit={() => { setFlash("Demande de modification envoyée au client"); setAskFix(false); }} className="grid gap-2 rounded-[20px] border-[1.5px] border-[#E2E0D8] p-3">
          <input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="correction_requested" />
          <label htmlFor={`fix-${d.id}`} className="text-[13px] font-semibold">Message affiché au client</label>
          <textarea id={`fix-${d.id}`} name="admin_notes" required maxLength={2000} rows={3} defaultValue={d.adminNotes} placeholder="Ex. : merci de nous envoyer votre logo en meilleure qualité."
            className="w-full resize-y rounded-2xl border-[1.5px] border-[#E2E0D8] px-3.5 py-2.5 text-sm outline-none focus:border-[#0A0703] focus:ring-4 focus:ring-[#D7FF08]/60" />
          <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setAskFix(false)} className={btnGhost}>Annuler</button><Submit primary>Envoyer</Submit></div>
        </form>
      )}
    </>
  );

  return (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0"><div className="font-mono text-xs text-[#6F6B63]" title={d.id}>{d.ref}</div><h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{d.name}</h2></div>
        <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
      </div>

      <ol aria-label="Avancement" className="grid grid-cols-5 gap-1">
        {steps.map((label, j) => {
          const reached = j <= st.pos && !blocked;
          return <li key={label} className="grid gap-1.5"><span className={`h-1.5 rounded-full ${reached ? (j === st.pos ? "bg-[#D7FF08]" : "bg-[#0A0703]") : "bg-[#ECEBE6]"}`} /><span className={`text-[11px] font-semibold ${j <= st.pos ? "text-[#0A0703]" : "text-[#A19D94]"}`}>{label}</span></li>;
        })}
      </ol>

      <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3.5 sm:grid-cols-[120px_minmax(0,1fr)]">
        <div className="flex aspect-[1.586] flex-col justify-between rounded-xl p-2.5" style={{ background: look.bg, color: look.fg, boxShadow: look.shadow }}>
          <img src={look.logo} alt="" className="h-[18px] w-[18px]" /><span className="text-[11px] font-semibold">{d.card}</span>
        </div>
        <div className="grid gap-0.5 text-[13px]"><span className="text-[15px] font-semibold">{d.card} · {d.price}</span><span className="text-[#5E5A52]">Formule : {d.formula}</span><span className="text-[#5E5A52]">Personnalisation : {d.custom ? "Oui" : "Non"}</span></div>
      </div>

      {d.cardType === "service" && <DesignBlock d={d} />}

      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
        <dt className="text-[#6F6B63]">E-mail</dt><dd className="font-medium [overflow-wrap:anywhere]">{d.email}</dd>
        <dt className="text-[#6F6B63]">Téléphone</dt><dd className="font-medium">{d.phone}</dd>
        <dt className="text-[#6F6B63]">Activité</dt><dd className="font-medium">{[d.brand, d.sector].filter(Boolean).join(" · ")}</dd>
        <dt className="text-[#6F6B63]">Ville</dt><dd className="font-medium">{d.city}</dd>
      </dl>

      {d.key === "fix" && d.adminNotes && (
        <div className="rounded-2xl bg-[#EEF2FF] p-3.5 text-[#0135B4]"><div className="text-xs font-bold tracking-[.12em]">MODIFICATION DEMANDÉE</div><p className="mt-1.5 whitespace-pre-wrap text-sm">{d.adminNotes}</p></div>
      )}

      <div className="rounded-2xl bg-[#F4F3EE] p-3.5">
        <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">MODULE MÉTIER À ACTIVER</div>
        <div className="mt-1.5 text-[15px] font-semibold">{d.module}</div>
        <div className="mt-0.5 text-[13px] text-[#5E5A52]">Activé automatiquement à la création de l’espace, selon le secteur.</div>
      </div>

      <div className="rounded-2xl bg-[#0A0703] p-3.5 text-white">
        <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold tracking-[.12em] text-[#D7FF08]">PAIEMENT · WHATSAPP</span><span className="text-[13px] font-semibold">{pay[0]}</span></div>
        <div className="mt-1.5 text-[13px] text-white/70">{pay[1]}</div>
        <a href={waLink(d.phone, contactText)} target="_blank" rel="noopener noreferrer" className="mt-2.5 inline-flex h-[38px] items-center gap-2 rounded-full bg-[#25D366] px-3.5 text-[13px] font-semibold text-white transition hover:-translate-y-0.5">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>
          Écrire au client sur WhatsApp
        </a>
      </div>

      <div className="grid gap-2">
        {d.key === "new" && <>
          {paymentForm("pending", "Envoyer le lien de paiement WhatsApp", "Message WhatsApp préparé · statut : en attente de paiement", true, waLink(d.phone, m.pay))}
          <form action={updateProspectPayment} onSubmit={(e) => { if (!window.confirm(`Confirmer que ${d.name} a déjà payé ${d.price} ?`)) { e.preventDefault(); return; } setFlash("Paiement validé · demande prête à valider"); }}>
            <input type="hidden" name="id" value={d.id} /><input type="hidden" name="payment" value="paid" />
            <Submit>Paiement déjà reçu · valider le paiement</Submit>
          </form>
          {fixBlock}
          {statusForm("rejected", "Refuser", "Demande refusée", { danger: true, confirm: `Refuser la demande de ${d.name} ?` })}
        </>}
        {d.key === "pay" && <>
          {paymentForm("paid", "Marquer comme payé", "Paiement enregistré", true)}
          {paymentForm("pending", "Relancer sur WhatsApp", "Relance préparée sur WhatsApp", false, waLink(d.phone, m.remind))}
        </>}
        {d.key === "paid" && <>
          {statusForm("approved", "Valider et créer l’espace client", "Espace client créé · module métier activé. Envoyez ses accès au client sur WhatsApp.", { primary: true })}
          {fixBlock}
        </>}
        {(d.key === "setup" || d.key === "live") && <>
          {d.hasWorkspace
            ? <Link href={`/dashboard/prospects/${d.id}/preview`} className={btnPrimary}>Voir l’espace client ↗</Link>
            : d.hasUser && <Link href={`/dashboard/prospects/${d.id}/configure`} className={btnPrimary}>Configurer l’espace client →</Link>}
          {d.hasUser && d.passwordInitialized && !d.accessEnabled && (
            <form action={activateProspectClientAccess} onSubmit={() => setFlash("Accès client ouvert")}><input type="hidden" name="id" value={d.id} /><Submit primary>Ouvrir l’accès client</Submit></form>
          )}
          {d.key === "setup" && !d.passwordInitialized && (
            <p className="rounded-2xl bg-[#FFF8C2] px-4 py-3 text-[13px] leading-5 text-[#5C4A00]">Le client ne s’est pas encore connecté. Envoyez-lui ses accès sur WhatsApp : dès qu’il aura choisi son mot de passe, le bouton « Ouvrir l’accès client » apparaîtra ici.</p>
          )}
          {d.hasWorkspace && (
            <details className="group rounded-[24px] border-[1.5px] border-[#E2E0D8] bg-white">
              <summary className="flex h-12 cursor-pointer list-none items-center justify-center rounded-full text-sm font-semibold">Reconfigurer l’espace</summary>
              <form action={reconfigureProspectWorkspace} onSubmit={() => setFlash("Espace reconfiguré avec les choix de la demande")} className="grid gap-2.5 px-3.5 pb-3.5">
                <input type="hidden" name="id" value={d.id} />
                <label className="text-xs font-semibold text-[#5E5A52]">Carte
                  <select name="card_type" defaultValue={d.cardType} className="mt-1 h-11 w-full rounded-2xl border-[1.5px] border-[#E2E0D8] bg-white px-3 text-sm outline-none focus:border-[#0A0703]">
                    <option value="service">Personnalisée</option><option value="e-business">E-Business</option><option value="contact">E-Contact</option><option value="google-review">Avis Google</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-[#5E5A52]">Formule
                  <select name="service_id" defaultValue={d.selectedService} className="mt-1 h-11 w-full rounded-2xl border-[1.5px] border-[#E2E0D8] bg-white px-3 text-sm outline-none focus:border-[#0A0703]">
                    <option value="">Garder le choix actuel</option>{d.serviceChoices.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </label>
                <p className="text-[11px] leading-4 text-[#6F6B63]">Remplace les modules, champs et sections. Les informations déjà saisies par le client sont conservées.</p>
                <Submit primary>Reconfigurer</Submit>
              </form>
            </details>
          )}
          {d.hasWorkspace && (
            <form action={resyncProspectWorkspace} onSubmit={() => setFlash("Tous les choix de la demande sont activés")}><input type="hidden" name="id" value={d.id} /><Submit>Activer tous les choix de la demande</Submit></form>
          )}
        </>}
        {(d.key === "fix" || d.key === "no") && statusForm("new", "Rouvrir la demande", "Demande rouverte", { primary: true })}
        {d.hasUser && d.key !== "no" && <div className="pt-1"><AdminResetPasswordButton requestId={d.id} /></div>}
      </div>

      {flash && <p role="status" className="rounded-xl border-[1.5px] border-[#D7FF08] bg-[#FBFFE6] px-3 py-2.5 text-[13px]">✓ {flash}</p>}
    </>
  );
}

/* Design demandé pour une carte Personnalisée : couverture prête (avec le logo) ou fichiers du client. */
function DesignBlock({ d }: { d: AdminRequestRow }) {
  const cover = d.design?.mode === "template" ? getCardCover(d.design.coverId) : null;
  return (
    <section aria-label="Design de la carte" className="grid gap-2.5 rounded-2xl bg-[#F4F3EE] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Design de la carte</span>
        <Link href="/dashboard/designs" className="text-xs font-semibold underline underline-offset-2">Page Designs</Link>
      </div>
      {cover ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="relative aspect-[856/540] overflow-hidden rounded-xl" style={{ color: cover.fg }}>
            <img src={coverSrc(cover.id)} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center gap-2 p-3">
              <img src={d.logoUrl || "/brand/touchcard-mark.svg"} alt={d.logoUrl ? "Logo du client" : "Logo TouchCard (aucun logo client)"} className="h-10 w-10 rounded-lg bg-white object-contain p-0.5" />
              <span className="truncate text-sm font-bold">{d.brand}</span>
            </div>
          </div>
          <span className="text-xs text-[#5E5A52]">Modèle<br /><b className="text-[#0A0703]">{cover.name.fr}</b><br />{cover.effect.fr}</span>
        </div>
      ) : d.design?.mode === "upload" ? (
        <ul className="grid gap-1.5 text-sm">
          {d.design.files.map((url, i) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">{i === 0 ? "Recto" : "Verso"} fourni par le client</a></li>
          ))}
          {!d.design.files.length && <li className="text-[#6F6B63]">Aucun fichier reçu.</li>}
        </ul>
      ) : (
        <p className="text-sm text-[#6F6B63]">Aucun design choisi (demande antérieure).</p>
      )}
      <div className="grid gap-0.5 text-[13px] text-[#5E5A52]">
        {d.logoUrl && !cover ? <a href={d.logoUrl} target="_blank" rel="noreferrer" className="font-semibold text-[#0A0703] underline underline-offset-2">Voir le logo</a> : null}
        {d.address ? <span>Adresse : {d.address}</span> : null}
      </div>
    </section>
  );
}
