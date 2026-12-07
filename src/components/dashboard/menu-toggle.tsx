"use client";

/** Bouton burger mobile (fond lime, icône noire) : ouvre ou replie le menu vertical. */
export function MenuToggle({ open, onToggle, controls }: { open: boolean; onToggle: () => void; controls: string }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={controls} aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#D7FF08] text-[#0A0703] transition active:scale-95 lg:hidden">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
        {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
      </svg>
    </button>
  );
}
