import Link from "next/link";

/** Page « introuvable » aux couleurs TouchCard (blanc, Volt Lime, Lens Black). */
export function NotFoundView({ title, text }: { title: string; text: string }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-4 py-16 text-center text-[#0A0703]">
      <div aria-hidden="true" className="absolute -right-32 -top-40 h-[320px] w-[320px] rounded-full bg-[#D7FF08] opacity-90 sm:h-[460px] sm:w-[460px]" />
      <div className="relative max-w-[460px]">
        <img src="/brand/touchcard-mark.svg" alt="" className="mx-auto h-14 w-14" />
        <p className="mt-8 text-[13px] font-semibold uppercase tracking-[.18em] text-[#6F6B63]">Erreur 404</p>
        <h1 className="mt-3 text-[clamp(2rem,7vw,3rem)] font-semibold leading-[1.05] tracking-[-0.04em]">{title}</h1>
        <p className="mx-auto mt-4 max-w-[380px] text-base leading-[1.6] text-[#5E5A52]">{text}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/" className="inline-flex h-13 items-center justify-center rounded-full bg-[#0A0703] px-7 py-4 text-base font-semibold text-white transition hover:-translate-y-0.5">Retour à l’accueil</Link>
          <Link href="/demande" className="inline-flex h-13 items-center justify-center rounded-full border-[1.5px] border-[#0A0703] px-7 py-4 text-base font-semibold transition hover:bg-[#F4F3EE]">Créer ma carte TouchCard</Link>
        </div>
      </div>
    </main>
  );
}
