"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { MenuToggle } from "@/components/dashboard/menu-toggle";
import { signOut } from "@/app/actions/auth";

export type AdminShellCounts = { newRequests: number; pendingPayments: number; pendingDesigns: number; monthRevenue: string; monthPayments: number; subscriptionReminders?: number };

const LOGO = "/brand/touchcard-mark-dark.svg";

export function AdminShell({ counts, name, children }: { counts: AdminShellCounts; name: string; children: ReactNode }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = name.split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "TC";

  const nav = [
    { label: "Statistiques", href: "/dashboard/admin", on: pathname === "/dashboard/admin" },
    { label: "Demandes clients", href: "/dashboard/prospects", badge: counts.newRequests, on: pathname.startsWith("/dashboard/prospects") },
    { label: "Paiements", href: "/dashboard/payments", badge: counts.pendingPayments, on: pathname.startsWith("/dashboard/payments") },
    { label: "Abonnements", href: "/dashboard/subscriptions", badge: counts.subscriptionReminders, on: pathname.startsWith("/dashboard/subscriptions") },
    { label: "Portefeuille clients", href: "/dashboard/cards", on: pathname.startsWith("/dashboard/cards") },
    { label: "Validation des designs", href: "/dashboard/designs", badge: counts.pendingDesigns, on: pathname.startsWith("/dashboard/designs") },
    { label: "Préférences", href: "/dashboard/settings", on: pathname.startsWith("/dashboard/settings") },
  ];

  return (
    <div className="tc-admin min-h-screen bg-[#F4F3EE] lg:bg-[linear-gradient(to_right,#0A0703_264px,#F4F3EE_264px)] font-sans text-[#0A0703] lg:flex lg:items-start">
      <aside className="flex flex-col gap-4 border-b border-[#ECEBE6] bg-white px-4 py-4 text-[#0A0703] lg:border-b-0 lg:bg-[#0A0703] lg:text-white lg:sticky lg:top-0 lg:min-h-screen lg:w-[264px] lg:shrink-0 lg:gap-[22px] lg:py-[22px]">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="TouchCard - accueil">
            <img src="/brand/touchcard-mark.svg" alt="" className="h-[34px] w-[34px] lg:hidden" /><img src={LOGO} alt="" className="hidden h-[34px] w-[34px] lg:block" />
            <span><span className="block text-[17px] font-bold tracking-[-0.02em]">TouchCard</span><span className="block text-xs font-semibold tracking-[.08em] text-[#6F6B63] lg:text-[#D7FF08]">ADMIN</span></span>
          </Link>
          <MenuToggle open={menuOpen} onToggle={() => setMenuOpen(!menuOpen)} controls="admin-menu" />
        </div>
        <nav id="admin-menu" aria-label="Menu administrateur" className={`${menuOpen ? "grid" : "hidden"} gap-0.5 lg:grid`}>
          {nav.map((n) => (
            <Link key={n.label} href={n.href} aria-current={n.on ? "page" : undefined} onClick={() => setMenuOpen(false)}
              className={`flex flex-none items-center gap-3 whitespace-nowrap rounded-[14px] px-3 py-[11px] text-[15px] font-medium transition-colors ${n.on ? "bg-[#D7FF08] text-[#0A0703]" : "text-[#3D3A34] hover:bg-[#F4F3EE] lg:text-white/80 lg:hover:bg-white/10"}`}>
              <span className={`h-2 w-2 rounded-full ${n.on ? "bg-[#0A0703]" : "bg-[#D9D6CE] lg:bg-white/30"}`} />{n.label}
              {!!n.badge && <span className={`ms-auto rounded-full px-2 py-0.5 text-xs font-bold ${n.on ? "bg-[#0A0703] text-[#D7FF08]" : "bg-[#D7FF08] text-[#0A0703]"}`}>{n.badge}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-auto hidden rounded-[20px] bg-[#1D1A16] p-[18px] lg:block">
          <div className="text-[13px] text-white/60">Chiffre du mois</div>
          <div className="mt-1 text-[26px] font-semibold tracking-[-0.02em]">{counts.monthRevenue}</div>
          <div className="mt-1 text-xs text-[#D7FF08]">{counts.monthPayments} paiement{counts.monthPayments > 1 ? "s" : ""} reçu{counts.monthPayments > 1 ? "s" : ""}</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-[18px] sm:px-[clamp(16px,3vw,36px)]">
          <form action="/dashboard/prospects" role="search" className="flex h-[46px] min-w-0 max-w-[420px] flex-1 items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white px-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-[#6F6B63]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input name="q" defaultValue={params.get("q") ?? ""} aria-label="Rechercher" placeholder="Rechercher un client, un n° de demande…" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-[#A19D94]" />
          </form>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white p-1 sm:pe-3.5">
              <span className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[#0A0703] text-[13px] font-bold text-[#D7FF08]">{initials}</span>
              <span className="hidden whitespace-nowrap text-sm font-semibold sm:inline">Super admin</span>
            </div>
            <form action={signOut}>
              <button aria-label="Se déconnecter" title="Se déconnecter" className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-full border border-[#ECEBE6] bg-white text-[#3D3A34] transition hover:-translate-y-0.5 hover:bg-[#0A0703] hover:text-white">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" /></svg>
              </button>
            </form>
          </div>
        </header>
        <main className="min-w-0 px-4 pb-12 pt-1 sm:px-[clamp(16px,3vw,36px)]">{children}</main>
      </div>
    </div>
  );
}
