"use client";

import { Pager, usePagination } from "@/components/dashboard/pagination";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { EASE } from "@/components/ui/motion";
import { updateProspectPayment, updateProspectStatus } from "@/app/actions/prospects";
import { initialsOf, lookOf } from "@/lib/admin/card-look";
import { waLink } from "@/lib/admin/settings";

export type PaymentState = "new" | "pending" | "late" | "paid";
export type PaymentRow = {
  id: string; ref: string; name: string; phone: string; cardType: string; card: string; price: string; amount: number; state: PaymentState;
  live: boolean; hasWorkspace: boolean; sent: string; paidAt: string | null; requestedAt: string | null;
  history: { label: string; done: boolean; when: string }[];
  messages: { pay: string; remind: string; paid: string };
};
type Kpis = { cash: string; cashCount: number; collect: string; collectCount: number; late: number; remindNote: string; delay: string };

const ST: Record<PaymentState, [string, string, string]> = {
  new: ["Lien à envoyer", "#D7FF08", "#0A0703"],
  pending: ["En attente", "#FFF1E0", "#8A4B00"],
  late: ["Relance à faire", "#FFE4DC", "#9A2A12"],
  paid: ["Payé", "#E9F9EE", "#106B33"],
};
const isPending = (s: PaymentState) => s !== "paid";
const FILTERS: [string, string, (s: PaymentState) => boolean][] = [
  ["pending", "À encaisser", isPending], ["late", "Relances", (s) => s === "late"], ["paid", "Reçus", (s) => s === "paid"], ["all", "Tous", () => true],
];

const btn = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] px-5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60";
const tone = { ink: `${btn} border-[#0A0703] bg-[#0A0703] text-white`, wa: `${btn} border-[#25D366] bg-[#25D366] text-white`, ghost: `${btn} border-[#E2E0D8] bg-white text-[#0A0703] hover:border-[#0A0703]` };

function Submit({ children, kind }: { children: ReactNode; kind: keyof typeof tone }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className={tone[kind]}>
      {pending && <span aria-hidden="true" className={`h-4 w-4 animate-spin rounded-full border-2 ${kind === "ghost" ? "border-[#0A0703]/20 border-t-[#0A0703]" : "border-white/30 border-t-white"}`} />}
      {children}
    </button>
  );
}

const WaIcon = () => <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z" /></svg>;

export function AdminPayments({ rows, kpis, initialSel, initialFilter, notice }: { rows: PaymentRow[]; kpis: Kpis; initialSel: string; initialFilter: string; notice: string }) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState(FILTERS.some(([k]) => k === initialFilter) ? initialFilter : "pending");
  const fn = FILTERS.find(([k]) => k === filter)![2];
  const visible = rows.filter((r) => fn(r.state));
  const pg = usePagination(visible.length, filter);
  const [sel, setSel] = useState(initialSel && rows.some((r) => r.id === initialSel) ? initialSel : visible[0]?.id ?? rows[0]?.id ?? "");
  const [flash, setFlash] = useState("");
  const detailRef = useRef<HTMLElement>(null);
  const d = rows.find((r) => r.id === sel);
  const up = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: i * 0.06, ease: EASE } };
  const pick = (id: string) => {
    setSel(id); setFlash("");
    if (window.innerWidth < 1100) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };

  const cards = [
    { label: "Encaissé ce mois", value: kpis.cash, note: `${kpis.cashCount} paiement${kpis.cashCount > 1 ? "s" : ""} reçu${kpis.cashCount > 1 ? "s" : ""}`, cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "À encaisser", value: kpis.collect, note: `${kpis.collectCount} demande${kpis.collectCount > 1 ? "s" : ""} en attente`, cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "Relances à faire", value: kpis.late, note: kpis.remindNote, cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Délai moyen de paiement", value: kpis.delay, note: "entre le lien et le règlement", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <motion.div {...up(0)}>
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Paiements</h1>
        <p className="mt-1.5 text-base text-[#5E5A52]">Envoyez les liens WhatsApp, relancez et confirmez chaque règlement avant validation.</p>
      </motion.div>

      {notice && <p role="alert" className="rounded-2xl border-[1.5px] border-[#F3C3B8] bg-[#FFF1EE] px-4 py-3 text-sm text-[#9A2A12]">{notice}</p>}

      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        {cards.map((k, i) => (
          <motion.div key={k.label} {...up(1 + i * 0.5)} className={`rounded-[24px] border p-4 transition-transform hover:-translate-y-[3px] sm:p-5 ${k.cls}`}>
            <div className="text-sm opacity-70">{k.label}</div>
            <div className="mt-2 text-[30px] font-semibold tracking-[-0.035em] sm:text-4xl">{k.value}</div>
            <div className="text-[13px] opacity-60">{k.note}</div>
          </motion.div>
        ))}
      </div>

      <motion.div {...up(2)} role="tablist" aria-label="Filtrer les paiements" className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-[24px] border border-[#ECEBE6] bg-white p-1.5 sm:rounded-full">
        {FILTERS.map(([id, label, f]) => {
          const on = filter === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setFilter(id)}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>
              {label}<span className={`rounded-full px-[7px] py-px text-xs text-[#0A0703] ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{rows.filter((r) => f(r.state)).length}</span>
            </button>
          );
        })}
      </motion.div>

      <div className="flex flex-wrap items-start gap-5">
        <motion.section {...up(2)} className="min-w-0 flex-[999_1_560px] rounded-[28px] border border-[#ECEBE6] bg-white p-3 sm:p-[22px]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead><tr className="text-left text-[13px] text-[#6F6B63]">{["Client", "Carte", "Montant", "Lien envoyé", "Paiement"].map((h) => <th key={h} className="px-2 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {pg.slice(visible).map((r) => {
                  const on = r.id === sel, s = ST[r.state];
                  return (
                    <tr key={r.id} onClick={() => pick(r.id)} aria-selected={on} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(r.id); } }}
                      className={`cursor-pointer border-t border-[#ECEBE6] outline-none transition-colors focus-visible:bg-[#FAFAF7] ${on ? "bg-[#FBFFE6]" : "hover:bg-[#FAFAF7]"}`}>
                      <td className="px-2 py-3"><div className="flex items-center gap-2.5">
                        <span className={`inline-flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full text-xs font-bold ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{initialsOf(r.name)}</span>
                        <span><span className="block whitespace-nowrap font-semibold">{r.name}</span><span className="block font-mono text-xs text-[#6F6B63]">{r.ref}</span></span>
                      </div></td>
                      <td className="px-2 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap"><span className="h-3.5 w-[22px] rounded-[3px] shadow-[inset_0_0_0_1px_rgba(10,7,3,.2)]" style={{ background: lookOf(r.cardType).bg }} />{r.card}</span></td>
                      <td className="whitespace-nowrap px-2 py-3 font-semibold">{r.price}</td>
                      <td className="whitespace-nowrap px-2 py-3 text-[#6F6B63]">{r.state === "new" ? "—" : r.sent}</td>
                      <td className="px-2 py-3"><span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: s[1], color: s[2] }}>{s[0]}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!visible.length && <p className="mx-2 my-[18px] text-sm text-[#6F6B63]">Aucun paiement dans cette liste.</p>}
            <Pager state={pg} label="paiements" />
          </div>
        </motion.section>

        <AnimatePresence mode="wait">
          {d && (
            <motion.aside key={d.id} ref={detailRef} aria-label="Détail du paiement"
              initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: 16 }} transition={{ duration: 0.45, ease: EASE }}
              className="flex min-w-0 flex-[1_1_340px] scroll-mt-4 flex-col gap-4 rounded-[28px] border-2 border-[#0A0703] bg-white p-5 sm:p-[22px]">
              <Detail d={d} flash={flash} setFlash={setFlash} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Detail({ d, flash, setFlash }: { d: PaymentRow; flash: string; setFlash: (s: string) => void }) {
  const s = ST[d.state];
  const msg = d.state === "paid" ? d.messages.paid : d.state === "late" ? d.messages.remind : d.messages.pay;
  const pay = (payment: string, label: string, note: string, kind: keyof typeof tone, wa?: string) => (
    <form action={updateProspectPayment} onSubmit={() => { if (wa) window.open(wa, "_blank", "noopener"); setFlash(note); }}>
      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="payment" value={payment} /><input type="hidden" name="return_to" value="payments" />
      <Submit kind={kind}>{wa && <WaIcon />}{label}</Submit>
    </form>
  );
  const send = pay("pending", "Envoyer le lien de paiement WhatsApp", "Message ouvert dans WhatsApp · statut : en attente", "wa", waLink(d.phone, d.messages.pay));
  const remind = (primary: boolean) => pay("pending", "Relancer sur WhatsApp", "Relance ouverte dans WhatsApp", primary ? "wa" : "ghost", waLink(d.phone, d.messages.remind));
  const markPaid = (primary: boolean) => pay("paid", "Marquer comme payé", "Paiement enregistré · demande prête à valider", primary ? "ink" : "ghost");

  return (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0"><div className="font-mono text-xs text-[#6F6B63]" title={d.id}>{d.ref}</div><h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{d.name}</h2></div>
        <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: s[1], color: s[2] }}>{s[0]}</span>
      </div>

      <div className="flex items-end justify-between gap-3 rounded-[20px] bg-[#0A0703] p-[18px] text-white">
        <div className="min-w-0"><div className="whitespace-nowrap text-xs font-bold tracking-[.12em] text-[#D7FF08]">MONTANT À RÉGLER</div><div className="mt-1.5 text-[40px] font-semibold leading-none tracking-[-0.04em]">{d.price}</div></div>
        <div className="whitespace-nowrap text-right text-[13px] text-white/70">Carte {d.card}<br />{d.phone}</div>
      </div>

      <div>
        <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">MESSAGE WHATSAPP PRÉPARÉ</div>
        <div className="mt-2 rounded-[18px_18px_18px_4px] bg-[#E9F9EE] p-3.5 text-sm leading-[1.55]">{msg}</div>
      </div>

      <div>
        <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">HISTORIQUE</div>
        <ol className="mt-2.5 grid gap-2.5">
          {d.history.map((h) => (
            <li key={h.label} className="flex items-center gap-3">
              <span className={`inline-flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full ${h.done ? "bg-[#D7FF08] text-[#0A0703]" : "border-[1.5px] border-[#E3E1DA] bg-white text-[#C9C6BD]"}`}>
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>
              </span>
              <span className={`flex-1 text-sm font-medium ${h.done ? "text-[#0A0703]" : "text-[#A19D94]"}`}>{h.label}</span>
              <span className="text-xs text-[#6F6B63]">{h.when}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="grid gap-2">
        {d.state === "new" && <>{send}{markPaid(false)}</>}
        {d.state === "pending" && <>{markPaid(true)}{remind(false)}</>}
        {d.state === "late" && <>{remind(true)}{markPaid(false)}</>}
        {d.state === "paid" && !d.live && <>
          <form action={updateProspectStatus} onSubmit={() => setFlash("Espace client créé · module métier activé")}>
            <input type="hidden" name="id" value={d.id} /><input type="hidden" name="status" value="approved" />
            <Submit kind="ink">Valider et créer l’espace client</Submit>
          </form>
          {pay("pending", "Annuler le paiement", "Paiement remis en attente", "ghost")}
        </>}
        {d.state === "paid" && d.live && <>
          {d.hasWorkspace && <Link href={`/dashboard/prospects/${d.id}/preview`} className={tone.ink}>Voir l’espace client ↗</Link>}
          <a href={waLink(d.phone, d.messages.paid)} target="_blank" rel="noopener noreferrer" className={tone.ghost}><WaIcon />Écrire au client sur WhatsApp</a>
        </>}
        <Link href={`/dashboard/prospects?sel=${d.id}`} className="pt-1 text-center text-[13px] font-semibold text-[#5E5A52] underline-offset-4 hover:underline">Ouvrir la demande complète</Link>
      </div>

      {flash && <p role="status" className="rounded-xl border-[1.5px] border-[#D7FF08] bg-[#FBFFE6] px-3 py-2.5 text-[13px]">✓ {flash}</p>}
    </>
  );
}
