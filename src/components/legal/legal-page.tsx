import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";

/** Mise en page commune des pages légales, aux couleurs TouchCard (blanc, Volt Lime, Lens Black). */
export function LegalPage({ path, eyebrow, title, intro, summary, sections }: {
  path: string;
  eyebrow: string;
  title: string;
  intro: string;
  summary: string[];
  sections: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <main className="min-h-screen bg-white text-[#0A0703]">
      <header className="sticky top-0 z-40 border-b border-[#ECEBE6] bg-white/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="TouchCard Business, accueil">
            <img src="/brand/touchcard-mark.svg" alt="" className="h-[38px] w-[38px]" />
            <span className="text-lg font-bold tracking-[-0.02em]">TouchCard <span className="hidden font-medium text-[#6F6B63] min-[400px]:inline">Business</span></span>
          </Link>
          <Link href="/demande" className="inline-flex h-[42px] items-center rounded-full bg-[#D7FF08] px-4 text-sm font-semibold transition hover:-translate-y-0.5">Créer ma carte</Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-[#ECEBE6]">
        <div aria-hidden="true" className="absolute -right-28 -top-32 h-[260px] w-[260px] rounded-full bg-[#D7FF08] sm:h-[380px] sm:w-[380px]" />
        <div className="relative mx-auto max-w-[1080px] px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
          <p className="text-[13px] font-semibold uppercase tracking-[.18em] text-[#6F6B63]">{eyebrow}</p>
          <h1 className="mt-3 max-w-[760px] text-[clamp(2.1rem,6vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.04em]">{title}</h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-[1.6] text-[#5E5A52]">{intro}</p>
          <p className="mt-5 inline-flex rounded-full border border-[#ECEBE6] bg-white px-3.5 py-1.5 text-[13px] font-semibold">Mise à jour : {LEGAL.updatedAt}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-[1080px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:py-14">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="Sommaire" className="rounded-[24px] border border-[#ECEBE6] p-4">
            <p className="px-2 text-xs font-semibold uppercase tracking-[.14em] text-[#6F6B63]">Sommaire</p>
            <ol className="mt-2 grid gap-0.5 text-[14px]">
              {sections.map((s, i) => (
                <li key={s.id}><a href={`#${s.id}`} className="flex gap-2 rounded-xl px-2 py-1.5 text-[#3D3A34] transition-colors hover:bg-[#F4F3EE] hover:text-[#0A0703]"><span className="w-5 flex-none font-semibold text-[#A19D94]">{i + 1}</span>{s.title}</a></li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="grid min-w-0 gap-5">
          <section aria-label="L’essentiel" className="rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-7">
            <h2 className="text-lg font-semibold tracking-[-0.02em]">L’essentiel</h2>
            <ul className="mt-4 grid gap-3">
              {summary.map((line) => (
                <li key={line} className="flex gap-3 text-[15px] leading-[1.55] text-white/85">
                  <span aria-hidden="true" className="mt-[3px] inline-flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full bg-[#D7FF08] text-[#0A0703]">
                    <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          </section>

          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-24 rounded-[28px] border border-[#ECEBE6] p-5 sm:p-7">
              <h2 className="flex items-baseline gap-3 text-[21px] font-semibold tracking-[-0.025em]"><span className="text-[15px] font-semibold text-[#A19D94]">{String(i + 1).padStart(2, "0")}</span>{s.title}</h2>
              <div className="legal-body mt-4 grid gap-3 text-[15.5px] leading-[1.7] text-[#3D3A34]">{s.body}</div>
            </section>
          ))}
        </div>
      </div>

      <footer className="border-t border-[#ECEBE6]">
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-4 px-4 py-8 text-[14px] sm:px-6">
          <nav aria-label="Pages légales" className="flex flex-wrap gap-2">
            {LEGAL_PAGES.map((p) => (
              <Link key={p.href} href={p.href} aria-current={p.href === path ? "page" : undefined}
                className={`rounded-full px-3.5 py-2 font-semibold transition-colors ${p.href === path ? "bg-[#0A0703] text-[#D7FF08]" : "border border-[#ECEBE6] hover:bg-[#F4F3EE]"}`}>{p.label}</Link>
            ))}
          </nav>
          <span className="text-[#6F6B63]">© TouchCard Business · Maroc</span>
        </div>
      </footer>
    </main>
  );
}

/** Ligne « libellé : valeur » des blocs d'identité. */
export function InfoRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid overflow-hidden rounded-[20px] border border-[#ECEBE6]">
      {rows.map(([k, v], i) => (
        <div key={k} className={`grid gap-0.5 px-4 py-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4 ${i ? "border-t border-[#ECEBE6]" : ""}`}>
          <dt className="text-[13px] font-semibold text-[#6F6B63] sm:text-[14px]">{k}</dt>
          <dd className="min-w-0 break-words font-medium text-[#0A0703]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3"><span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 flex-none rounded-full bg-[#0A0703]" /><span className="min-w-0">{item}</span></li>
      ))}
    </ul>
  );
}

export function Callout({ children }: { children: ReactNode }) {
  return <p className="rounded-[18px] bg-[#F4F3EE] px-4 py-3.5 text-[15px] leading-[1.6] text-[#3D3A34]">{children}</p>;
}

export const A = ({ href, children }: { href: string; children: ReactNode }) =>
  href.startsWith("/")
    ? <Link href={href} className="font-semibold text-[#0A0703] underline decoration-[#D7FF08] decoration-[3px] underline-offset-2">{children}</Link>
    : <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0A0703] underline decoration-[#D7FF08] decoration-[3px] underline-offset-2">{children}</a>;
