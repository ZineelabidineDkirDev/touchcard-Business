import type { ReactNode } from "react";
import Link from "next/link";
import { ClientPill, clientPanel } from "@/components/dashboard/client-ui";
import { receivedLabel, type RequestAction } from "@/lib/requests/format";

type Props = {
  id: string;
  kind: string;
  name: string;
  createdAt?: string | null;
  status: string;
  statusLabel: (status: string) => string;
  /** Bandeau noir mis en avant : date du rendez-vous, du séjour, de la location… */
  highlight?: { label: string; value: string } | null;
  details?: (string | null | undefined | false)[];
  message?: string | null;
  phone?: string | null;
  email?: string | null;
  whatsapp?: string;
  actions: RequestAction[];
  statuses: string[];
  formAction: (data: FormData) => Promise<void>;
  canManage?: boolean;
  children?: ReactNode;
};

const DANGER = ["rejected", "cancelled"];

export function requestTone(status: string) {
  if (status === "pending") return "pending";
  if (["in_progress", "active", "contacted", "under_review"].includes(status)) return "progress";
  if (["completed", "confirmed", "approved", "accepted", "enrolled"].includes(status)) return "done";
  return "muted";
}

/** Fiche d'une demande client, identique sur tous les écrans métier. */
export function RequestCard({ id, kind, name, createdAt, status, statusLabel, highlight, details, message, phone, email, whatsapp, actions, statuses, formAction, canManage = true, children }: Props) {
  const lines = (details ?? []).filter(Boolean) as string[];
  return <article className={`${clientPanel} flex flex-col gap-4`} style={status === "pending" ? { boxShadow: "inset 4px 0 0 #D7FF08" } : undefined}>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-black uppercase tracking-wider text-[#6F6B63]">{kind}</p>
        <h3 className="mt-0.5 truncate text-lg font-semibold text-[#0A0703]">{name || "Client"}</h3>
        {createdAt && <p className="mt-0.5 text-[13px] text-[#6F6B63]">Reçue {receivedLabel(createdAt)}</p>}
      </div>
      <ClientPill tone={requestTone(status)}>{statusLabel(status)}</ClientPill>
    </div>

    {highlight && <div className="flex items-center gap-3 rounded-[18px] bg-[#0A0703] px-4 py-3 text-white">
      <span className="shrink-0 text-[11px] font-black uppercase tracking-wider text-[#D7FF08]">{highlight.label}</span>
      <strong className="min-w-0 text-sm font-semibold first-letter:uppercase">{highlight.value}</strong>
    </div>}
    {lines.length > 0 && <ul className="flex flex-wrap gap-1.5">{lines.map((line) => <li key={line} className="rounded-full bg-[#F4F3EE] px-3 py-1 text-xs font-semibold text-[#3D3A34]">{line}</li>)}</ul>}
    {message && <p className="whitespace-pre-line rounded-[18px] bg-[#FAFAF7] p-3.5 text-sm text-[#3D3A34]">{message}</p>}
    {children}

    {(whatsapp || phone || email) && <div className="flex flex-wrap gap-2 text-sm">
      {whatsapp && <a className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 font-semibold text-white" target="_blank" rel="noopener noreferrer" href={whatsapp}><WhatsAppIcon/>Répondre</a>}
      {phone && <a className="inline-flex h-10 items-center rounded-full bg-[#F4F3EE] px-4 font-semibold text-[#0A0703] hover:bg-[#ECEBE6]" href={"tel:" + phone.replace(/[^\d+]/g, "")}>Appeler · {phone}</a>}
      {email && <a className="inline-flex h-10 min-w-0 max-w-full items-center rounded-full bg-[#F4F3EE] px-4 font-semibold text-[#0A0703] hover:bg-[#ECEBE6]" href={"mailto:" + email}><span className="truncate">{email}</span></a>}
    </div>}

    {canManage && <div className="mt-auto border-t border-[#ECEBE6] pt-4">
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => <form key={a.status} action={formAction}>
          <input type="hidden" name="id" value={id}/><input type="hidden" name="status" value={a.status}/>
          <button className={`h-10 rounded-full px-4 text-sm font-bold transition hover:-translate-y-0.5 ${a.primary ? "bg-[#0A0703] text-[#D7FF08]" : DANGER.includes(a.status) ? "border-[1.5px] border-[#F3C9C4] bg-white text-[#B42318]" : "border-[1.5px] border-[#E2E0D8] bg-white text-[#0A0703]"}`}>{a.label}</button>
        </form>)}
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#6F6B63]">Choisir un autre statut</summary>
        <form action={formAction} className="mt-2 flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={id}/>
          <select name="status" defaultValue={status} aria-label="Statut" className="h-10 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-4 text-sm font-semibold">{statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
          <button className="h-10 rounded-full border-[1.5px] border-[#0A0703] bg-white px-4 text-sm font-semibold">Enregistrer</button>
        </form>
      </details>
    </div>}
  </article>;
}

/** Onglets de filtre par statut, communs aux écrans de demandes. */
export const REQUEST_VIEWS = [
  { key: "a-traiter", label: "À traiter", match: (s: string) => s === "pending" },
  { key: "en-cours", label: "En cours", match: (s: string) => !["pending", "completed", "rejected", "cancelled", "enrolled"].includes(s) },
  { key: "terminees", label: "Terminées", match: (s: string) => ["completed", "rejected", "cancelled", "enrolled"].includes(s) },
  { key: "toutes", label: "Toutes", match: () => true },
] as const;

export function WhatsAppIcon() {
  return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.8 14.13c-.25.69-1.44 1.32-1.98 1.37-.51.05-.98.24-3.3-.69-2.79-1.1-4.55-3.95-4.69-4.13-.13-.18-1.12-1.49-1.12-2.85s.71-2.02.97-2.3c.25-.28.55-.35.73-.35l.53.01c.17.01.4-.06.62.48.25.6.84 2.06.92 2.21.07.15.12.32.02.51-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.3-.13.6.17.29.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.29.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.29.39-.24.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.57.34.07.12.07.71-.18 1.4Z"/></svg>;
}

/** Onglets À traiter / En cours / Terminées / Toutes avec compteurs. */
export function RequestFilters({ basePath, statuses, active, param = "vue", extra = "" }: { basePath: string; statuses: string[]; active: string; param?: string; extra?: string }) {
  return <nav aria-label="Filtrer les demandes" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
    {REQUEST_VIEWS.map((v) => {
      const on = v.key === active;
      const n = statuses.filter((s) => v.match(s)).length;
      return <Link key={v.key} href={`${basePath}?${param}=${v.key}${extra}`} scroll={false} aria-current={on ? "page" : undefined} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${on ? "bg-[#0A0703] text-white" : "border-[1.5px] border-[#E2E0D8] bg-white text-[#0A0703] hover:border-[#0A0703]"}`}>
        {v.label}<span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${on ? "bg-[#D7FF08] text-[#0A0703]" : "bg-[#F4F3EE] text-[#6F6B63]"}`}>{n}</span>
      </Link>;
    })}
  </nav>;
}

/** Choisit l'onglet demandé, sinon « À traiter » s'il reste des demandes en attente. */
export function pickRequestView(requested: string | undefined, statuses: string[]) {
  return REQUEST_VIEWS.find((v) => v.key === requested) ?? (statuses.includes("pending") ? REQUEST_VIEWS[0] : REQUEST_VIEWS[3]);
}
