"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Plusieurs photos d'un projet de portfolio : téléversées dans « client-media », envoyées en JSON (champ `name`). */
export function MediaGalleryPicker({ organizationId, name, label, max = 12 }: { organizationId: string; name: string; label: string; max?: number }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const list = Array.from(files).slice(0, Math.max(0, max - urls.length));
    const valid = list.filter((file) => TYPES.includes(file.type) && file.size <= 5 * 1024 * 1024);
    if (valid.length < list.length) setError("Certaines photos ont été ignorées : JPG, PNG, WEBP ou AVIF, 5 Mo maximum.");
    setBusy(valid.length);
    const supabase = createClient();
    for (const file of valid) {
      try {
        const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = organizationId + "/" + crypto.randomUUID() + "." + extension;
        const { error: uploadError } = await supabase.storage.from("client-media").upload(path, file, { cacheControl: "31536000", contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("client-media").getPublicUrl(path);
        setUrls((current) => [...current, data.publicUrl].slice(0, max));
      } catch (cause) {
        console.error("Gallery upload failed", cause);
        setError("Une photo n’a pas pu être envoyée. Réessayez.");
      } finally {
        setBusy((count) => Math.max(0, count - 1));
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-800">{label} <span className="font-normal text-slate-500">({urls.length}/{max})</span></p>
        <button type="button" disabled={busy > 0 || urls.length >= max} onClick={() => inputRef.current?.click()} className="rounded-full bg-[#0A0703] px-4 py-2.5 text-xs font-bold text-[#D7FF08] disabled:opacity-50">{busy ? "Envoi… (" + busy + ")" : "Ajouter des photos"}</button>
      </div>
      {urls.length > 0 && <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{urls.map((url, index) => <div key={url} className="relative">
        <img src={url} alt={"Photo " + (index + 1)} className="aspect-square w-full rounded-xl object-cover" />
        {index === 0 && <span className="absolute left-1 top-1 rounded-full bg-[#D7FF08] px-1.5 py-0.5 text-[9px] font-black text-[#0A0703]">Couverture</span>}
        <button type="button" onClick={() => setUrls((current) => current.filter((item) => item !== url))} aria-label={"Retirer la photo " + (index + 1)} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-xs font-bold text-[#0A0703]">×</button>
      </div>)}</div>}
      <input ref={inputRef} type="file" multiple accept={TYPES.join(",")} className="hidden" onChange={(event) => void upload(event.target.files)} />
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
      <p className="text-[10px] text-slate-400">La première photo sert de couverture · {max} photos maximum · 5 Mo par photo</p>
    </div>
  );
}
