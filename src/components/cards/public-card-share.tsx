"use client";

import { useEffect, useState } from "react";

const NFC = <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M8.5 8.5a5 5 0 0 1 0 7M12 6a8.5 8.5 0 0 1 0 12M15.5 3.5a12 12 0 0 1 0 17" /></svg>;
const SHARE = <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>;

/** Bouton « Partager » + volet du bas : QR code, code NFC de la carte, envoi ou copie du lien. */
export function PublicCardShare({ url, code, name, qrSrc, variant }: { url: string; code: string; name: string; qrSrc: string; variant: "cover" | "action" }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { /* presse-papiers indisponible */ }
  }

  async function share() {
    try {
      if (navigator.share) { await navigator.share({ title: name, url }); return; }
      await copy();
    } catch { /* partage annulé */ }
  }

  return (
    <>
      {variant === "cover"
        ? <button type="button" onClick={() => setOpen(true)} aria-label="Partager la carte : QR code et lien" className="inline-flex h-[34px] items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-[#0A0703] shadow-sm transition active:scale-95">{NFC}Partager</button>
        : <button type="button" onClick={() => setOpen(true)} className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#ECEBE6] bg-transparent text-[13px] font-semibold text-[#0A0703] transition active:scale-[.97]">{SHARE}Partager</button>}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-[#0A0703]/55 backdrop-blur-[2px] sm:items-center sm:p-5" onClick={() => setOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(event) => event.stopPropagation()} className="tc-sheet w-full max-w-[440px] rounded-t-[28px] bg-white px-[18px] pb-6 pt-2.5 text-[#0A0703] sm:rounded-[28px]">
            <div className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-[#ECEBE6] sm:hidden" />
            <div className="flex items-center justify-between">
              <h2 id="share-title" className="text-[17px] font-semibold tracking-[-0.02em]">Partager la carte</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F3EE] text-lg">×</button>
            </div>
            <div className="mt-3.5 flex flex-col items-center gap-3 rounded-[22px] bg-[#0A0703] p-[18px] text-white">
              <div className="h-[168px] w-[168px] rounded-[18px] bg-white p-3"><img src={qrSrc} alt={"QR code de la carte de " + name} className="h-full w-full object-contain" /></div>
              <p className="flex items-center gap-2 text-center text-[13px] text-white/85"><span className="text-[#D7FF08]">{NFC}</span>Approchez un téléphone de la carte, ou scannez</p>
              <span className="font-mono text-xs tracking-[.12em] text-white/55">{code}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" onClick={share} className="flex h-[46px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#ECEBE6] text-[13px] font-semibold transition active:scale-[.97]">{SHARE}Envoyer le lien</button>
              <button type="button" onClick={copy} className="flex h-[46px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#ECEBE6] text-[13px] font-semibold transition active:scale-[.97]">{copied ? "Lien copié ✓" : "Copier le lien"}</button>
            </div>
            <p className="mt-2.5 truncate text-center text-xs text-[#6F6B63]" dir="ltr">{url.replace(/^https?:\/\//, "")}</p>
          </section>
        </div>
      )}
    </>
  );
}
