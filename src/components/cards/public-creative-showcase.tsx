"use client";

import { useState } from "react";

export type CreativeItem = {
  id: string; item_type: "project" | "track" | "event"; name: string; description: string | null;
  price: number; currency: string; capacity: number | null; image_url: string | null;
  metadata: Record<string, unknown> | null; sold?: number;
};

const meta = (item: CreativeItem, key: string) => { const v = item.metadata?.[key]; return typeof v === "string" ? v : ""; };
const price = (value: number, currency: string) => Number(value).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ") + " " + (currency === "MAD" ? "DH" : currency);
const addToOrder = (id: string) => window.dispatchEvent(new CustomEvent("touchcard:request", { detail: { type: "order", addItemId: id } }));

/** Lecteur intégré : Spotify, YouTube, SoundCloud ou fichier audio. Sinon lien externe. */
function embedOf(raw: string): { kind: "iframe" | "audio"; src: string; height: number } | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "open.spotify.com") {
      const m = /^\/(?:intl-[a-z]+\/)?(track|album|playlist|artist|episode)\/([A-Za-z0-9]+)/.exec(url.pathname);
      return m ? { kind: "iframe", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}`, height: m[1] === "track" ? 152 : 352 } : null;
    }
    const yt = host === "youtu.be" ? url.pathname.slice(1) : /youtube\.com$/.test(host) ? (url.searchParams.get("v") || /^\/(?:shorts|embed)\/([\w-]+)/.exec(url.pathname)?.[1] || "") : "";
    if (yt && /^[\w-]{6,20}$/.test(yt)) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${yt}`, height: 200 };
    if (host === "soundcloud.com") return { kind: "iframe", src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(url.toString())}&color=%230A0703&visual=false`, height: 166 };
    if (/\.(mp3|m4a|ogg|wav)$/i.test(url.pathname)) return { kind: "audio", src: url.toString(), height: 54 };
  } catch { /* lien invalide */ }
  return null;
}

/** Date locale (heure du Maroc saisie par le pro) : « sam. 20 déc. · 21:00 ». */
function eventParts(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return {
    day: m[3], month: date.toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" }).replace(".", ""),
    label: date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) + " · " + m[4] + ":" + m[5],
  };
}

export function PublicCreativeShowcase({ items, mark, projectsTitle, allowOrders, countUnit = ["projet", "projets"] }: { items: CreativeItem[]; mark: string; projectsTitle: string; allowOrders: boolean; countUnit?: [string, string] }) {
  const [openProject, setOpenProject] = useState<CreativeItem | null>(null);
  const [playing, setPlaying] = useState("");
  const projects = items.filter((item) => item.item_type === "project");
  const tracks = items.filter((item) => item.item_type === "track");
  const events = items.filter((item) => item.item_type === "event");
  if (!projects.length && !tracks.length && !events.length) return null;
  const card = "scroll-mt-4 rounded-[24px] border border-[#ECEBE6] bg-white p-[18px] text-[#0A0703]";
  const title = (text: string, count: string) => <div className="flex items-baseline justify-between gap-3"><h2 className="text-[17px] font-semibold tracking-[-0.02em]">{text}</h2><span className="text-xs text-[#6F6B63]">{count}</span></div>;

  return <>
    {projects.length > 0 && <section id="projets" className={card}>
      {title(projectsTitle, projects.length + " " + (projects.length > 1 ? countUnit[1] : countUnit[0]))}
      <div className="mt-3 grid grid-cols-2 gap-2.5">{projects.map((item) => {
        const count = Array.isArray(item.metadata?.images) ? (item.metadata!.images as string[]).length : 0;
        return <button key={item.id} type="button" onClick={() => setOpenProject(item)} className="group overflow-hidden rounded-[18px] bg-[#F4F3EE] text-left transition active:scale-[.98]">
          <div className="relative aspect-[4/5] bg-[#E9E7DF]">
            {item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-3xl text-[#B9B5AA]">◇</div>}
            {count > 1 && <span className="absolute right-2 top-2 rounded-full bg-[#0A0703]/80 px-2 py-0.5 text-[10px] font-bold text-white">{count} photos</span>}
          </div>
          <div className="p-2.5"><p className="truncate text-[13px] font-semibold">{item.name}</p>{(meta(item, "category") || meta(item, "location")) && <p className="truncate text-[11px] text-[#6F6B63]">{[meta(item, "category"), meta(item, "location")].filter(Boolean).join(" · ")}</p>}</div>
        </button>;
      })}</div>
    </section>}

    {events.length > 0 && <section id="evenements" className={card}>
      {title("Concerts & événements", events.length + " à venir")}
      <div className="mt-3 space-y-2.5">{events.map((item) => {
        const when = eventParts(meta(item, "starts_at"));
        const left = item.capacity ? Math.max(0, item.capacity - (item.sold ?? 0)) : null;
        const external = meta(item, "ticket_url");
        return <article key={item.id} className="flex items-center gap-3 rounded-[18px] bg-[#F4F3EE] p-2.5">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[14px] bg-[#0A0703] leading-none" style={{ color: mark }}><span className="text-[19px] font-bold">{when?.day ?? "—"}</span><span className="mt-0.5 text-[10px] font-semibold uppercase">{when?.month ?? ""}</span></div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold">{item.name}</p>
            <p className="truncate text-[11.5px] text-[#6F6B63]">{[when?.label.split(" · ")[1], meta(item, "venue"), meta(item, "city")].filter(Boolean).join(" · ")}</p>
            <p className="mt-0.5 text-[12px] font-semibold">{item.price > 0 ? price(item.price, item.currency) : "Entrée libre"}{left !== null && left <= 20 && left > 0 && <span className="ml-1.5 font-normal text-[#B42318]">· plus que {left} place{left > 1 ? "s" : ""}</span>}</p>
          </div>
          {left === 0 ? <span className="shrink-0 rounded-full bg-white px-3 py-2 text-[12px] font-semibold text-[#6F6B63]">Complet</span>
            : external ? <a href={external} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-[#0A0703] px-3.5 py-2 text-[12px] font-semibold" style={{ color: mark }}>Billets ↗</a>
            : allowOrders && item.price > 0 ? <button type="button" onClick={() => addToOrder(item.id)} className="shrink-0 rounded-full bg-[#0A0703] px-3.5 py-2 text-[12px] font-semibold" style={{ color: mark }}>Billets</button>
            : null}
        </article>;
      })}</div>
    </section>}

    {tracks.length > 0 && <section id="musique" className={card}>
      {title("Musique", tracks.length + (tracks.length > 1 ? " titres & albums" : " titre"))}
      <div className="mt-3 space-y-2.5">{tracks.map((item) => {
        const url = meta(item, "url");
        const embed = url ? embedOf(url) : null;
        const isAlbum = meta(item, "kind") === "album";
        return <article key={item.id} className="rounded-[18px] bg-[#F4F3EE] p-2.5">
          <div className="flex items-center gap-3">
            {item.image_url ? <img src={item.image_url} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-[12px] object-cover" /> : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] bg-[#0A0703] text-xl" style={{ color: mark }}>♪</span>}
            <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-semibold">{item.name}</p><p className="text-[11.5px] text-[#6F6B63]">{[isAlbum ? "Album" : "Titre", meta(item, "year"), item.price > 0 ? price(item.price, item.currency) : ""].filter(Boolean).join(" · ")}</p></div>
            <div className="flex shrink-0 gap-1.5">
              {url && (embed ? <button type="button" onClick={() => setPlaying(playing === item.id ? "" : item.id)} aria-label={(playing === item.id ? "Fermer le lecteur de " : "Écouter ") + item.name} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0A0703]">{playing === item.id ? "■" : "▶"}</button>
                : <a href={url} target="_blank" rel="noopener noreferrer" aria-label={"Écouter " + item.name} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0A0703]">▶</a>)}
              {allowOrders && item.price > 0 && <button type="button" onClick={() => addToOrder(item.id)} className="rounded-full bg-[#0A0703] px-3 text-[12px] font-semibold" style={{ color: mark }}>Acheter</button>}
            </div>
          </div>
          {playing === item.id && embed && (embed.kind === "audio"
            ? <audio controls autoPlay src={embed.src} className="mt-2.5 w-full" />
            : <iframe src={embed.src} title={"Lecteur – " + item.name} height={embed.height} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" className="mt-2.5 w-full rounded-[12px] border-0" />)}
        </article>;
      })}</div>
    </section>}

    {openProject && <div className="fixed inset-0 z-[100] flex flex-col bg-[#0A0703]" role="dialog" aria-modal="true" aria-label={openProject.name}>
      <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-[max(16px,env(safe-area-inset-top))] text-white">
        <div className="min-w-0"><p className="truncate text-[16px] font-semibold">{openProject.name}</p><p className="truncate text-[12px] text-white/60">{[meta(openProject, "category"), meta(openProject, "location")].filter(Boolean).join(" · ")}</p></div>
        <button type="button" onClick={() => setOpenProject(null)} aria-label="Fermer" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg">×</button>
      </div>
      <div className="flex flex-1 snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-4">{(Array.isArray(openProject.metadata?.images) && (openProject.metadata!.images as string[]).length ? (openProject.metadata!.images as string[]) : openProject.image_url ? [openProject.image_url] : []).map((src, index, all) =>
        <figure key={src} className="relative flex h-full w-[88%] shrink-0 snap-center items-center justify-center">
          <img src={src} alt={openProject.name + " – photo " + (index + 1)} className="max-h-full max-w-full rounded-[14px] object-contain" />
          <figcaption className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">{index + 1} / {all.length}</figcaption>
        </figure>)}</div>
      {openProject.description && <p className="px-4 pb-[max(16px,env(safe-area-inset-bottom))] text-[13px] leading-5 text-white/80">{openProject.description}</p>}
    </div>}
  </>;
}
