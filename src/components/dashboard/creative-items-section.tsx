import { PaginatedList } from "@/components/dashboard/pagination";
import { createCreativeItem, deleteCreativeItem, setCreativeItemVisibility } from "@/app/actions/business-modules";
import { MediaGalleryPicker } from "@/components/dashboard/media-gallery-picker";
import { MediaImagePicker } from "@/components/dashboard/media-image-picker";

type Item = { id: string; item_type: string; name: string; description: string | null; price: number; capacity: number | null; image_url: string | null; is_active: boolean; metadata: Record<string, any> | null };

const field = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#0A0703]";
const dh = (n: number) => Number(n).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ") + " DH";
const eventDate = (value?: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value ?? "");
  if (!m) return "";
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) + " · " + m[4] + ":" + m[5];
};

function Section({ id, title, intro, children }: { id?: string; title: string; intro: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-4 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div><h2 className="text-xl font-black text-slate-950">{title}</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">{intro}</p></div>
    {children}
  </section>;
}

function Row({ item, meta, canManage }: { item: Item; meta: string; canManage: boolean }) {
  return <article className={"flex gap-3 rounded-2xl border p-3 " + (item.is_active ? "border-slate-200" : "border-dashed border-slate-300 opacity-70")}>
    {item.image_url ? <img src={item.image_url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#0A0703] text-lg text-[#D7FF08]">◆</div>}
    <div className="min-w-0 flex-1">
      <p className="truncate font-bold text-slate-950">{item.name}</p>
      <p className="mt-0.5 text-xs text-slate-500">{meta}</p>
      {canManage && <div className="mt-2 flex flex-wrap gap-2">
        <form action={setCreativeItemVisibility}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="item_type" value={item.item_type} /><input type="hidden" name="is_active" value={String(!item.is_active)} /><button className="rounded-full bg-[#F4F3EE] px-3 py-1.5 text-xs font-bold text-[#0A0703]">{item.is_active ? "Masquer de la carte" : "Publier sur la carte"}</button></form>
        <form action={deleteCreativeItem}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="item_type" value={item.item_type} /><button className="rounded-full px-3 py-1.5 text-xs font-bold text-rose-600">Supprimer</button></form>
      </div>}
    </div>
  </article>;
}

/** Portfolio (projets) et musique (titres, albums, événements) dans « Mes modules métier ». */
export function CreativeItemsSection({ organizationId, canManage, items, showProjects, showMusic, projectsTitle = "Galerie photos", projectsIntro, categoryPlaceholder = "Ex. Réalisations, local, équipe", titlePlaceholder = "Titre de l’album (ex. Nos réalisations)" }: {
  organizationId: string; canManage: boolean; items: Item[]; showProjects: boolean; showMusic: boolean; projectsTitle?: string; projectsIntro?: string; categoryPlaceholder?: string; titlePlaceholder?: string;
}) {
  const projects = items.filter((item) => item.item_type === "project");
  const tracks = items.filter((item) => item.item_type === "track");
  const events = items.filter((item) => item.item_type === "event")
    .sort((a, b) => String(a.metadata?.starts_at ?? "").localeCompare(String(b.metadata?.starts_at ?? "")));
  return <>
    {showProjects && <Section id="portfolio" title={projectsTitle} intro={projectsIntro ?? "Chaque album regroupe plusieurs photos de votre activité. Vos clients les parcourent sur votre carte."}>
      {canManage && <form action={createCreativeItem} className="grid gap-3 rounded-2xl border border-[#0A0703]/10 bg-[#F6F6F2] p-4 sm:grid-cols-2">
        <input type="hidden" name="item_type" value="project" />
        <input name="name" required maxLength={140} placeholder={titlePlaceholder} aria-label="Titre" className={field} />
        <input name="category" maxLength={80} placeholder={categoryPlaceholder} aria-label="Catégorie" className={field} />
        <input name="location" maxLength={120} placeholder="Lieu (facultatif)" aria-label="Lieu" className={field} />
        <input name="date" type="month" aria-label="Mois du projet" className={field} />
        <textarea name="description" rows={2} placeholder="Quelques mots (facultatif)" aria-label="Description" className={field + " sm:col-span-2"} />
        <div className="sm:col-span-2"><MediaGalleryPicker organizationId={organizationId} name="images" label="Photos" /></div>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-black text-[#D7FF08] sm:col-span-2">Ajouter à la galerie</button>
      </form>}
      <PaginatedList label="albums" className="grid gap-3 md:grid-cols-2" empty={<p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 md:col-span-2">Aucune photo pour l’instant.</p>}>{projects.map((item) => <Row key={item.id} item={item} canManage={canManage} meta={[item.metadata?.category, item.metadata?.location, (item.metadata?.images?.length ?? 0) + " photo(s)"].filter(Boolean).join(" · ")} />)}</PaginatedList>
    </Section>}

    {showMusic && <Section id="musique" title="Musique · titres & albums" intro="Ajoutez vos titres (lien Spotify, SoundCloud, YouTube ou Anghami) et vos albums. Un album avec un prix peut être acheté depuis votre carte.">
      {canManage && <form action={createCreativeItem} className="grid gap-3 rounded-2xl border border-[#0A0703]/10 bg-[#F6F6F2] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="item_type" value="track" />
        <select name="kind" aria-label="Type" className={field}><option value="track">Titre</option><option value="album">Album / EP</option></select>
        <input name="name" required maxLength={140} placeholder="Nom du titre ou de l’album" aria-label="Nom" className={field + " lg:col-span-2"} />
        <input name="year" inputMode="numeric" maxLength={4} placeholder="Année" aria-label="Année" className={field} />
        <input name="url" type="url" placeholder="Lien d’écoute https://…" aria-label="Lien d’écoute" className={field + " sm:col-span-2 lg:col-span-3"} />
        <label className="relative"><input name="price" type="number" min="0" step="0.01" placeholder="Prix (album)" aria-label="Prix" className={field + " pr-12"} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">DH</span></label>
        <div className="sm:col-span-2 lg:col-span-4"><MediaImagePicker organizationId={organizationId} name="image_url" label="Pochette" /></div>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-black text-[#D7FF08] sm:col-span-2 lg:col-span-4">Ajouter</button>
      </form>}
      <PaginatedList label="titres" className="grid gap-3 md:grid-cols-2" empty={<p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 md:col-span-2">Aucun titre pour l’instant.</p>}>{tracks.map((item) => <Row key={item.id} item={item} canManage={canManage} meta={[item.metadata?.kind === "album" ? "Album" : "Titre", item.metadata?.year, item.price > 0 ? dh(item.price) : "Écoute gratuite"].filter(Boolean).join(" · ")} />)}</PaginatedList>
    </Section>}

    {showMusic && <Section title="Concerts & événements · billetterie" intro="Vos prochaines dates : vos fans achètent leurs billets depuis la carte. Le nombre de places est respecté automatiquement ; les événements passés disparaissent de la carte.">
      {canManage && <form action={createCreativeItem} className="grid gap-3 rounded-2xl border border-[#0A0703]/10 bg-[#F6F6F2] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input type="hidden" name="item_type" value="event" />
        <input name="name" required maxLength={140} placeholder="Nom de l’événement" aria-label="Nom de l’événement" className={field + " sm:col-span-2"} />
        <input name="starts_at" type="datetime-local" required aria-label="Date et heure" className={field} />
        <input name="city" maxLength={80} placeholder="Ville" aria-label="Ville" className={field} />
        <input name="venue" maxLength={140} placeholder="Salle / lieu" aria-label="Lieu" className={field + " sm:col-span-2"} />
        <label className="relative"><input name="price" type="number" min="0" step="0.01" placeholder="Prix du billet" aria-label="Prix du billet" className={field + " pr-12"} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">DH</span></label>
        <input name="capacity" type="number" min="1" placeholder="Nombre de billets" aria-label="Nombre de billets" className={field} />
        <input name="ticket_url" type="url" placeholder="Billetterie externe (facultatif)" aria-label="Billetterie externe" className={field + " sm:col-span-2 lg:col-span-4"} />
        <textarea name="description" rows={2} placeholder="Programme, première partie, dress code… (facultatif)" aria-label="Description" className={field + " sm:col-span-2 lg:col-span-4"} />
        <div className="sm:col-span-2 lg:col-span-4"><MediaImagePicker organizationId={organizationId} name="image_url" label="Affiche" /></div>
        <button className="rounded-xl bg-[#0A0703] px-4 py-3 text-sm font-black text-[#D7FF08] sm:col-span-2 lg:col-span-4">Ajouter l’événement</button>
      </form>}
      <PaginatedList label="événements" className="grid gap-3 md:grid-cols-2" empty={<p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 md:col-span-2">Aucun événement pour l’instant.</p>}>{events.map((item) => <Row key={item.id} item={item} canManage={canManage} meta={[eventDate(item.metadata?.starts_at), item.metadata?.city, item.price > 0 ? dh(item.price) : "Entrée libre", item.capacity ? item.capacity + " billets" : ""].filter(Boolean).join(" · ")} />)}</PaginatedList>
    </Section>}
  </>;
}
