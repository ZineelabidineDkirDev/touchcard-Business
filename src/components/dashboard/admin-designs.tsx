"use client";

import { Pager, usePagination } from "@/components/dashboard/pagination";
import { useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { EASE } from "@/components/ui/motion";
import { reviewCardDesignRequest } from "@/app/actions/cards";
import { lookOf } from "@/lib/admin/card-look";
import { waLink } from "@/lib/admin/settings";

type Status = "pending" | "revision_requested" | "approved" | "rejected";
export type DesignRow = {
  id: string; template: string; cardType: string; name: string; biz: string; tag: string; phone: string; status: Status;
  when: string; note: string; adminNote: string; offer: string; publicSlug: string;
};

const ST: Record<Status, [string, string, string]> = {
  pending: ["À valider", "#D7FF08", "#0A0703"],
  revision_requested: ["Modification demandée", "#EEF2FF", "#0135B4"],
  approved: ["Validé", "#E9F9EE", "#106B33"],
  rejected: ["Refusé", "#F4F3EE", "#8C887E"],
};
const FILTERS: [Status | "all", string][] = [["pending", "À valider"], ["revision_requested", "Modifications"], ["approved", "Validés"], ["all", "Tous"]];

const btn = "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] px-5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60";
const tone = { ink: `${btn} border-[#0A0703] bg-[#0A0703] text-white`, ghost: `${btn} border-[#E2E0D8] bg-white text-[#0A0703] hover:border-[#0A0703]`, danger: `${btn} border-[#E2E0D8] bg-white text-[#9A2A12] hover:border-[#9A2A12]` };

function Submit({ children, kind, value }: { children: ReactNode; kind: keyof typeof tone; value: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("status") === value;
  return (
    <button name="status" value={value} disabled={pending} className={tone[kind]}>
      {mine && <span aria-hidden="true" className={`h-4 w-4 animate-spin rounded-full border-2 ${kind === "ink" ? "border-white/30 border-t-[#D7FF08]" : "border-[#0A0703]/20 border-t-[#0A0703]"}`} />}
      {children}
    </button>
  );
}

function CardFace({ row, back, big }: { row: DesignRow; back?: boolean; big?: boolean }) {
  const look = lookOf(row.cardType);
  const shadow = big ? `${look.shadow === "none" ? "0 0 0 0 transparent" : look.shadow}, 0 24px 40px -24px rgba(10,7,3,.5)` : look.shadow;
  if (back) {
    const cells = [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1];
    return (
      <div className="flex aspect-[1.586] flex-col items-center justify-center gap-3 rounded-[20px] p-[22px]" style={{ background: look.bg, color: look.fg, boxShadow: shadow }}>
        <div className="grid h-24 w-24 grid-cols-5 gap-1 rounded-[14px] bg-white p-2.5">{cells.map((c, i) => <span key={i} className={c ? "rounded-[2px] bg-[#0A0703]" : ""} />)}</div>
        <div className="text-[11px] font-bold tracking-[.22em] opacity-80">TAP · SCAN · CONNECT</div>
      </div>
    );
  }
  return (
    <div className={`flex aspect-[1.586] flex-col justify-between ${big ? "rounded-[20px] p-[22px]" : "rounded-[14px] p-3.5"}`} style={{ background: look.bg, color: look.fg, boxShadow: shadow }}>
      <div className="flex items-center justify-between"><img src={look.logo} alt="" className={big ? "h-[34px] w-[34px]" : "h-[22px] w-[22px]"} /><span className={`${big ? "text-[11px] tracking-[.2em]" : "text-[9px] tracking-[.18em]"} opacity-70`}>{look.kind}</span></div>
      <div className="min-w-0"><div className={`truncate font-semibold ${big ? "text-[22px] tracking-[-0.02em]" : "text-sm"}`}>{row.biz}</div><div className={`truncate opacity-70 ${big ? "text-[13px]" : "text-[10px]"}`}>{row.tag}</div></div>
    </div>
  );
}

export function AdminDesigns({ rows, kpis, initialSel, notice }: { rows: DesignRow[]; kpis: { validatedMonth: number; delay: string }; initialSel: string; notice: string }) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<string>(rows.some((r) => r.status === "pending") ? "pending" : "all");
  const visible = rows.filter((r) => filter === "all" || r.status === filter);
  const pg = usePagination(visible.length, filter);
  const [sel, setSel] = useState(initialSel && rows.some((r) => r.id === initialSel) ? initialSel : visible[0]?.id ?? rows[0]?.id ?? "");
  const [face, setFace] = useState(0);
  const [flash, setFlash] = useState("");
  const detailRef = useRef<HTMLElement>(null);
  const d = rows.find((r) => r.id === sel);
  const count = (s: Status) => rows.filter((r) => r.status === s).length;
  const up = (i: number) => reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: i * 0.06, ease: EASE } };
  const pick = (id: string) => {
    setSel(id); setFace(0); setFlash("");
    if (window.innerWidth < 1100) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  const cards = [
    { label: "À valider", value: count("pending"), note: "designs en attente", cls: "bg-[#D7FF08] border-[#D7FF08] text-[#0A0703]" },
    { label: "Modifications demandées", value: count("revision_requested"), note: "en attente du client", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
    { label: "Validés ce mois", value: kpis.validatedMonth, note: "cartes mises à jour", cls: "bg-[#0A0703] border-[#0A0703] text-white" },
    { label: "Délai moyen", value: kpis.delay, note: "entre la demande et la réponse", cls: "bg-white border-[#ECEBE6] text-[#0A0703]" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <motion.div {...up(0)}>
        <h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Validation des designs</h1>
        <p className="mt-1.5 text-base text-[#5E5A52]">Chaque modèle choisi par un client est vérifié ici avant d’être appliqué à sa carte.</p>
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

      <motion.div {...up(2)} role="tablist" aria-label="Filtrer les designs" className="flex w-fit max-w-full flex-wrap gap-1.5 rounded-[24px] border border-[#ECEBE6] bg-white p-1.5 sm:rounded-full">
        {FILTERS.map(([id, label]) => {
          const on = filter === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={on} onClick={() => setFilter(id)}
              className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${on ? "bg-[#0A0703] text-white" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>
              {label}<span className={`rounded-full px-[7px] py-px text-xs text-[#0A0703] ${on ? "bg-[#D7FF08]" : "bg-[#F4F3EE]"}`}>{id === "all" ? rows.length : count(id)}</span>
            </button>
          );
        })}
      </motion.div>

      <div className="flex flex-wrap items-start gap-5">
        <motion.section {...up(2)} className="grid min-w-0 flex-[999_1_560px] grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3.5">
          {pg.slice(visible).map((r) => {
            const on = r.id === sel, s = ST[r.status];
            return (
              <button key={r.id} type="button" onClick={() => pick(r.id)} aria-pressed={on}
                className={`flex flex-col gap-3 rounded-[24px] bg-white p-3.5 text-left transition hover:-translate-y-[3px] ${on ? "border-2 border-[#0A0703]" : "border border-[#ECEBE6]"}`}>
                <CardFace row={r} />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><div className="truncate text-[15px] font-semibold">{r.template}</div><div className="truncate text-xs text-[#6F6B63]">{r.name} · {r.when}</div></div>
                  <span className="whitespace-nowrap rounded-full px-[9px] py-[3px] text-[11px] font-bold" style={{ background: s[1], color: s[2] }}>{s[0]}</span>
                </div>
              </button>
            );
          })}
          {!visible.length && <p className="m-2 text-sm text-[#6F6B63]">{rows.length ? "Aucun design dans cette liste." : "Aucune demande de modèle pour le moment. Les choix des clients apparaîtront ici."}</p>}
          <Pager state={pg} label="designs" className="col-span-full" />
        </motion.section>

        <AnimatePresence mode="wait">
          {d && (
            <motion.aside key={d.id} ref={detailRef} aria-label="Détail du design"
              initial={reduce ? false : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: 16 }} transition={{ duration: 0.45, ease: EASE }}
              className="flex min-w-0 flex-[1_1_360px] scroll-mt-4 flex-col gap-4 rounded-[28px] border-2 border-[#0A0703] bg-white p-5 sm:p-[22px]">
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0"><div className="truncate text-xs text-[#6F6B63]">{d.name} · {d.biz}</div><h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{d.template}</h2></div>
                <span className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: ST[d.status][1], color: ST[d.status][2] }}>{ST[d.status][0]}</span>
              </div>

              <div role="tablist" aria-label="Face de la carte" className="flex w-fit gap-1.5 rounded-full bg-[#F4F3EE] p-[5px]">
                {["Recto", "Verso"].map((label, j) => (
                  <button key={label} type="button" role="tab" aria-selected={face === j} onClick={() => setFace(j)}
                    className={`h-8 rounded-full px-3.5 text-xs font-semibold transition-colors ${face === j ? "bg-[#0A0703] text-white" : "text-[#3D3A34]"}`}>{label}</button>
                ))}
              </div>
              <CardFace row={d} back={face === 1} big />

              <div className="rounded-2xl bg-[#F4F3EE] p-3.5">
                <div className="text-xs font-bold tracking-[.12em] text-[#6F6B63]">DEMANDE DU CLIENT</div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-[1.55]">{d.note}</p>
              </div>

              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
                <dt className="text-[#6F6B63]">Offre</dt><dd className="font-medium">{d.offer}</dd>
                <dt className="text-[#6F6B63]">Compatible</dt><dd className="font-medium">Oui · offre {lookOf(d.cardType).kind.charAt(0) + lookOf(d.cardType).kind.slice(1).toLowerCase()}</dd>
                <dt className="text-[#6F6B63]">Reçue</dt><dd className="font-medium">{d.when}</dd>
              </dl>

              {d.status === "pending" ? (
                <form action={reviewCardDesignRequest} onSubmit={(e) => {
                  const status = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
                  setFlash(status === "approved" ? "Design validé · appliqué à la carte du client" : status === "revision_requested" ? "Message envoyé au client" : "Design refusé");
                }} className="grid gap-4">
                  <input type="hidden" name="id" value={d.id} />
                  <label className="grid gap-1.5 text-[13px] font-semibold">Message au client (si modification)
                    <textarea name="admin_note" rows={3} maxLength={700} placeholder="Ex. : le logo doit être en version claire sur fond noir."
                      className="resize-y rounded-2xl border-[1.5px] border-[#E2E0D8] px-3.5 py-3 text-sm font-normal outline-none transition focus:border-[#0A0703] focus:ring-4 focus:ring-[#D7FF08]/60" />
                  </label>
                  <div className="grid gap-2">
                    <Submit kind="ink" value="approved">Valider le design</Submit>
                    <Submit kind="ghost" value="revision_requested">Demander une modification</Submit>
                    <Submit kind="danger" value="rejected">Refuser</Submit>
                  </div>
                </form>
              ) : (
                <div className="grid gap-2">
                  {d.adminNote && <div className="rounded-2xl bg-[#EEF2FF] p-3.5 text-[#0135B4]"><div className="text-xs font-bold tracking-[.12em]">MESSAGE ENVOYÉ AU CLIENT</div><p className="mt-1.5 whitespace-pre-wrap text-sm">{d.adminNote}</p></div>}
                  {d.status === "approved" && d.publicSlug && <a href={`/p/${d.publicSlug}`} target="_blank" rel="noopener noreferrer" className={tone.ink}>Voir la carte publiée ↗</a>}
                  {d.status === "revision_requested" && d.phone && (
                    <a href={waLink(d.phone, `Bonjour ${d.name.split(/\s+/)[0]}, au sujet de votre modèle « ${d.template} » : ${d.adminNote || "pouvez-vous nous préciser vos modifications ?"}`)} target="_blank" rel="noopener noreferrer" onClick={() => setFlash("Relance ouverte dans WhatsApp")} className={tone.ink}>Relancer le client</a>
                  )}
                  {d.status === "rejected" && <p className="text-sm text-[#6F6B63]">Ce design a été refusé. Le client peut choisir un autre modèle depuis son espace.</p>}
                </div>
              )}
              {flash && <p role="status" className="rounded-xl border-[1.5px] border-[#D7FF08] bg-[#FBFFE6] px-3 py-2.5 text-[13px]">✓ {flash}</p>}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
