"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { MenuToggle } from "@/components/dashboard/menu-toggle";
import { LanguageSwitcher } from "@/i18n/provider";
import { clientNav, OFFER_LABELS } from "@/lib/client/trade";
import { relativeDate } from "@/lib/admin/card-look";

type Notification = { id: string; title: string; description: string; created_at: string; href: string };
type Props = {
  children: ReactNode;
  clientDisplayName: string;
  fullName: string;
  email: string;
  notificationsEnabled: boolean;
  enabledModules: string[];
  hasWorkspaceConfig: boolean;
  hiddenModules: string[];
  badges: Partial<Record<string, number>>;
  offer: string;
  banner?: ReactNode;
};

export function ClientDashboardShell({ children, clientDisplayName, fullName, email, notificationsEnabled, enabledModules, hasWorkspaceConfig, hiddenModules, badges, offer, banner }: Props) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const nav = clientNav(enabledModules, hasWorkspaceConfig, hiddenModules);
  const name = fullName || clientDisplayName || "Mon espace";
  const initials = name.replace(/^Dr\.?\s+/i, "").split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "TC";
  const activeHref = nav.filter((n) => n.href === "/dashboard" ? pathname === "/dashboard" : pathname === n.href || pathname.startsWith(n.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="tc-client min-h-screen bg-[#F4F3EE] font-sans text-[#0A0703] lg:flex lg:items-start lg:bg-[linear-gradient(to_right,#FFFFFF_271px,#ECEBE6_271px,#ECEBE6_272px,#F4F3EE_272px)]">
      <aside className="tc-client-ui flex flex-col gap-4 border-b border-[#ECEBE6] bg-white px-4 py-4 lg:sticky lg:top-0 lg:min-h-screen lg:w-[272px] lg:shrink-0 lg:gap-[22px] lg:border-b-0 lg:border-r lg:py-[22px]">
        <div className="flex items-center justify-between gap-3">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 px-2" aria-label="TouchCard Business - vue d’ensemble">
            <img src="/brand/touchcard-mark.svg" alt="" className="h-[34px] w-[34px]" />
            <span className="truncate text-lg font-bold tracking-[-0.02em]">TouchCard <span className="font-medium text-[#6F6B63]">Business</span></span>
          </Link>
          <MenuToggle open={menuOpen} onToggle={() => setMenuOpen(!menuOpen)} controls="client-menu" />
        </div>
        <nav id="client-menu" aria-label="Menu de l’espace client" className={`${menuOpen ? "grid" : "hidden"} gap-0.5 lg:grid`}>
          {nav.map((n) => {
            const on = n.href === activeHref && (n.label === nav.find((x) => x.href === activeHref)?.label);
            const badge = n.badgeKey ? badges[n.badgeKey] ?? 0 : 0;
            return (
              <Link key={n.label} href={n.href} aria-current={on ? "page" : undefined} onClick={() => setMenuOpen(false)}
                className={`flex flex-none items-center gap-3 whitespace-nowrap rounded-[14px] lg:min-w-0 px-3 py-[11px] text-[15px] font-medium transition-colors ${on ? "bg-[#0A0703] text-white" : n.module ? "bg-[#FBFFE6] text-[#3D3A34] hover:bg-[#F3FBC8]" : "text-[#3D3A34] hover:bg-[#F4F3EE]"}`}>
                <span className={`h-2 w-2 shrink-0 rounded-full ${on || n.module ? "bg-[#D7FF08]" : "bg-[#D9D6CE]"}`} /><span className="lg:min-w-0 lg:truncate">{n.label}</span>
                {badge > 0 && <span className="ms-auto rounded-full bg-[#D7FF08] px-2 py-0.5 text-xs font-bold text-[#0A0703]">{badge}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="relative mt-auto hidden overflow-hidden rounded-[22px] bg-[#0A0703] p-5 text-white lg:block">
          <div aria-hidden="true" className="absolute -bottom-[60px] -right-10 h-[140px] w-[140px] rounded-full bg-[#D7FF08]" />
          <div className="relative text-[13px] text-white/60">Offre actuelle</div>
          <div className="relative mt-1 text-xl font-semibold">{OFFER_LABELS[offer] ?? "TouchCard Business"}</div>
          <Link href="/dashboard/settings" className="relative mt-3.5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D7FF08] hover:underline">
            Ajouter un module
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="tc-client-ui sticky top-0 z-20 flex items-center justify-between gap-3 bg-[#F4F3EE]/90 px-4 py-[18px] backdrop-blur-md sm:px-[clamp(16px,3vw,36px)]">
          <form action="/dashboard/contacts" role="search" className="flex h-[46px] min-w-0 max-w-[420px] flex-1 items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white px-4">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-[#6F6B63]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input name="q" aria-label="Rechercher" placeholder="Rechercher un contact, une demande…" className="min-w-0 flex-1 bg-transparent text-[15px] font-medium outline-none placeholder:text-[#A19D94]" />
          </form>
          <div className="ms-auto flex items-center gap-2.5">
            <Notifications enabled={notificationsEnabled} />
            <UserMenu initials={initials} name={name} email={email} />
          </div>
        </header>
        <main className="min-w-0 px-4 pb-12 pt-2 sm:px-[clamp(16px,3vw,36px)]">{banner}{children}</main>
      </div>
    </div>
  );
}

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open, close]);
  return ref;
}

function Notifications({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [count, setCount] = useState(0);
  const close = useCallback(() => setOpen(false), []);
  const ref = useOutside(open, close);
  const load = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await fetch("/api/client/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const payload = await res.json();
      setItems(Array.isArray(payload.notifications) ? payload.notifications : []);
      setCount(Number(payload.count) || 0);
    } catch { /* silencieux : le menu reste utilisable */ }
  }, [enabled]);
  useEffect(() => {
    if (!enabled) return;
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 60000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [enabled, load]);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={count ? `Notifications : ${count} à traiter` : "Notifications"} aria-expanded={open} onClick={() => setOpen(!open)}
        className="relative inline-flex h-[46px] w-[46px] items-center justify-center rounded-full border border-[#ECEBE6] bg-white transition hover:-translate-y-0.5">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A0703" strokeWidth="1.8" strokeLinecap="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 21a2 2 0 0 0 3.4 0" /></svg>
        {count > 0 && <span className="absolute right-2.5 top-[9px] h-[9px] w-[9px] rounded-full border-2 border-white bg-[#0135B4]" />}
      </button>
      {open && (
        <div className="absolute right-0 top-[54px] z-30 w-[min(340px,calc(100vw-32px))] rounded-[22px] border border-[#ECEBE6] bg-white p-3 shadow-[0_24px_48px_-24px_rgba(10,7,3,.35)]">
          <div className="flex items-center justify-between px-2 pb-2 pt-1"><span className="text-[15px] font-semibold">Notifications</span>{count > 0 && <span className="rounded-full bg-[#D7FF08] px-2 py-0.5 text-xs font-bold">{count} à traiter</span>}</div>
          {items.length ? items.slice(0, 6).map((n) => (
            <Link key={n.id} href={n.href} onClick={close} className="block rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-[#F4F3EE]">
              <div className="flex justify-between gap-2"><span className="text-sm font-semibold">{n.title}</span><span className="whitespace-nowrap text-xs text-[#A19D94]">{relativeDate(n.created_at)}</span></div>
              <div className="mt-0.5 truncate text-[13px] text-[#6F6B63]">{n.description}</div>
            </Link>
          )) : <p className="px-2.5 py-4 text-sm text-[#6F6B63]">{enabled ? "Rien à traiter pour le moment." : "Alertes désactivées dans vos préférences."}</p>}
        </div>
      )}
    </div>
  );
}

function UserMenu({ initials, name, email }: { initials: string; name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useOutside(open, close);
  const item = "flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-[#F4F3EE]";
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-full border border-[#ECEBE6] bg-white p-1 transition hover:-translate-y-0.5 sm:pe-3.5">
        <span className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[#D7FF08] text-sm font-bold">{initials}</span>
        <span className="hidden max-w-[180px] truncate whitespace-nowrap text-sm font-semibold sm:inline">{name}</span>
      </button>
      {open && (
        <div className="absolute right-0 top-[54px] z-30 w-[260px] rounded-[22px] border border-[#ECEBE6] bg-white p-2 shadow-[0_24px_48px_-24px_rgba(10,7,3,.35)]">
          <div className="px-3 pb-2 pt-1.5"><div className="truncate text-sm font-semibold">{name}</div><div className="truncate text-xs text-[#6F6B63]">{email}</div></div>
          <Link href="/dashboard/profile" onClick={close} className={item}>Mon profil</Link>
          <Link href="/dashboard/settings" onClick={close} className={item}>Préférences</Link>
          <div className="px-2 py-1.5"><LanguageSwitcher /></div>
          <form action={signOut}><button className={`${item} text-[#9A2A12]`}>Se déconnecter</button></form>
        </div>
      )}
    </div>
  );
}
