"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

/** Nombre de lignes par page dans tous les tableaux de l'admin et de l'espace client. */
export const PAGE_SIZE = 10;

/**
 * Page courante d'une liste. Revient à la page 1 quand `resetKey` change (filtre, recherche…)
 * et ne dépasse jamais la dernière page quand la liste raccourcit.
 */
export function usePagination(count: number, resetKey: unknown = null, pageSize = PAGE_SIZE, initialPage = 1) {
  const [state, setState] = useState({ page: initialPage, key: resetKey });
  // Réinitialisation pendant le rendu (pas d'effet) quand le filtre change.
  if (state.key !== resetKey) setState({ page: 1, key: resetKey });
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const page = Math.min(state.key !== resetKey ? 1 : state.page, pages);
  const start = (page - 1) * pageSize;
  return {
    page, pages, start, end: Math.min(start + pageSize, count), pageSize, count,
    setPage: (p: number) => setState({ page: Math.min(Math.max(1, p), pages), key: resetKey }),
    slice: <T,>(items: T[]) => items.slice(start, start + pageSize),
  };
}

type PagerState = ReturnType<typeof usePagination>;

/** Barre « 1–10 sur 34 · ‹ 1 2 3 › ». Rien n'est affiché tant que tout tient sur une page. */
export function Pager({ state, label = "lignes", className = "" }: { state: PagerState; label?: string; className?: string }) {
  const { page, pages, start, end, count, setPage } = state;
  if (count <= state.pageSize) return null;
  const nums = pageNumbers(page, pages);
  const btn = "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <nav aria-label={`Pagination des ${label}`} className={`flex flex-wrap items-center justify-between gap-2 pt-3 ${className}`}>
      <span className="text-xs text-[#6F6B63]"><strong className="font-semibold text-[#0A0703]">{start + 1}–{end}</strong> sur {count} {label}</span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Page précédente" className={`${btn} border border-[#E2E0D8] text-[#0A0703] hover:bg-[#F4F3EE]`}>‹</button>
        {nums.map((n, i) => n === 0
          ? <span key={"gap" + i} className="px-1 text-sm text-[#A19D94]">…</span>
          : <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}
              className={`${btn} ${n === page ? "bg-[#0A0703] text-[#D7FF08]" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>{n}</button>)}
        <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Page suivante" className={`${btn} border border-[#E2E0D8] text-[#0A0703] hover:bg-[#F4F3EE]`}>›</button>
      </div>
    </nav>
  );
}

/** 1 … 4 5 6 … 12 : au plus 7 boutons, 0 = points de suspension. */
function pageNumbers(page: number, pages: number) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push(0); out.push(n); });
  return out;
}

/** Remonte en haut de la liste quand on change de page (utile sur téléphone). */
function useScrollOnPage(page: number) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = ref.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [page]);
  return ref;
}

/**
 * Pour les pages serveur : la liste complète est rendue côté serveur, on n'en affiche que 10 à la fois.
 * `children` = une ligne par enfant ; `className` s'applique au conteneur des lignes (grille, liste…).
 */
export function PaginatedList({ children, className = "", label = "éléments", empty, focusIndex = -1 }: { children: ReactNode; className?: string; label?: string; empty?: ReactNode; focusIndex?: number }) {
  const rows = Children.toArray(children);
  // Ouvre directement la page qui contient l'élément sélectionné (lien depuis une notification).
  const state = usePagination(rows.length, null, PAGE_SIZE, focusIndex >= 0 ? Math.floor(focusIndex / PAGE_SIZE) + 1 : 1);
  const ref = useScrollOnPage(state.page);
  if (!rows.length) return <>{empty ?? null}</>;
  return (
    <div ref={ref} className="scroll-mt-24">
      <div className={className}>{state.slice(rows)}</div>
      <Pager state={state} label={label} />
    </div>
  );
}

/** Variante tableau : en-tête fixe, 10 lignes de `<tbody>` à la fois, pagination sous le tableau. */
export function PaginatedTable({ head, children, tableClassName = "w-full border-collapse text-sm", wrapperClassName = "overflow-x-auto", label = "lignes", empty }: {
  head: ReactNode; children: ReactNode; tableClassName?: string; wrapperClassName?: string; label?: string; empty?: ReactNode;
}) {
  const rows = Children.toArray(children);
  const state = usePagination(rows.length);
  const ref = useScrollOnPage(state.page);
  return (
    <div ref={ref} className="scroll-mt-24">
      <div className={wrapperClassName}>
        <table className={tableClassName}>{head}<tbody>{state.slice(rows)}</tbody></table>
      </div>
      {!rows.length && empty}
      <Pager state={state} label={label} />
    </div>
  );
}
