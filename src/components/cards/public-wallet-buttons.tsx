"use client";

import { useEffect, useSyncExternalStore } from "react";

type Platform = "ios" | "android" | "other" | "unknown";
const detect = (): Platform => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(navigator.userAgent) ? "android" : "other";
const subscribe = () => () => {};

const WALLET = <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM4 9h16M15 14h2" /></svg>;

function track(cardId: string) {
  void fetch("/api/public-card-events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cardId, eventType: "contact_save", linkId: null }), keepalive: true });
}

/**
 * « Ajouter à Cartes » (iPhone) / « Ajouter à Google Wallet » (Android).
 * Après un tap NFC sur iPhone, la fenêtre d'ajout s'ouvre automatiquement une fois par session ;
 * le client confirme d'un toucher (Apple n'autorise pas l'ajout sans confirmation).
 */
export function PublicWalletButtons({ slug, cardId, apple, google, autoOpen }: { slug: string; cardId: string; apple: boolean; google: boolean; autoOpen: boolean }) {
  const platform = useSyncExternalStore(subscribe, detect, (): Platform => "unknown");
  const appleUrl = "/api/cards/" + encodeURIComponent(slug) + "/wallet/apple";
  const googleUrl = "/api/cards/" + encodeURIComponent(slug) + "/wallet/google";

  useEffect(() => {
    if (!autoOpen || !apple || platform !== "ios") return;
    const key = "tc-wallet-prompt-" + slug;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch { /* stockage indisponible */ }
    track(cardId);
    // Téléchargement du pass Apple Wallet (route API, pas une page) : ouverture directe.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(appleUrl);
  }, [autoOpen, apple, platform, slug, cardId, appleUrl]);

  const showApple = apple && (platform === "ios" || platform === "other");
  const showGoogle = google && (platform === "android" || platform === "other");
  if (!showApple && !showGoogle) return null;
  const cls = "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#0A0703] px-4 text-[13px] font-semibold text-white transition active:scale-[.97]";
  return (
    <div className={"grid gap-2 " + (showApple && showGoogle ? "grid-cols-2" : "grid-cols-1")}>
      {showApple && <a href={appleUrl} onClick={() => track(cardId)} className={cls}><span className="text-[#D7FF08]">{WALLET}</span>Ajouter à Cartes</a>}
      {showGoogle && <a href={googleUrl} onClick={() => track(cardId)} className={cls}><span className="text-[#D7FF08]">{WALLET}</span>Ajouter à Google Wallet</a>}
    </div>
  );
}
