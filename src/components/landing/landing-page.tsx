"use client";

import { WHATSAPP_NUMBER } from "@/lib/contact";
import { FloatingWhatsAppButton } from "@/components/common/floating-whatsapp-button";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/i18n/provider";
import { EASE, Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { LANDING_COPY, PLAN_KEYS, PLAN_MATRIX, type LandingLocale } from "./landing-copy";
import { DEFAULT_PUBLIC_PRICING, fillPrices, type PublicPricing } from "@/lib/public-pricing-shared";
import { formatDh } from "@/lib/admin/request-status";

const LOGO = "/brand/touchcard-mark.svg";
const LEGAL_LINKS: Record<LandingLocale, [string, string, string, string]> = {
  fr: ["Mentions légales", "CGV", "Confidentialité", "Informations légales"],
  en: ["Legal notice", "Terms of sale", "Privacy", "Legal information"],
  ar: ["إشعار قانوني", "شروط البيع", "الخصوصية", "معلومات قانونية"],
};
const LOGO_DARK = "/brand/touchcard-mark-dark.svg";

/* ---------- icônes ---------- */
const svg = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function Icon({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...svg}>
      {name === "contact" && <><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="2.5" /><path d="M5.5 17c.8-2 2-3 3.5-3s2.7 1 3.5 3M15 9h3M15 13h3" /></>}
      {name === "phone" && <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2M19.5 8.5a4 4 0 0 1 0 7M21.5 6a7.5 7.5 0 0 1 0 12" /></>}
      {name === "analytics" && <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /></>}
      {name === "nfc" && <path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17" />}
      {name === "user-check" && <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="m16 11 2 2 4-4" /></>}
      {name === "check" && <path d="m5 12.5 4.5 4.5L19 7.5" />}
      {name === "arrow-up" && <path d="M7 17 17 7M8 7h9v9" />}
      {name === "arrow-right" && <path d="M5 12h14m-6-6 6 6-6 6" />}
      {name === "plus" && <path d="M12 5v14M5 12h14" />}
      {name === "minus" && <path d="M5 12h14" />}
      {name === "play" && <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" />}
      {name === "menu" && <path d="M4 7h16M4 12h16M4 17h16" />}
      {name === "close" && <path d="M6 6l12 12M18 6 6 18" />}
    </svg>
  );
}

function Star({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className}><path fill="#FBBC05" d="m12 2.5 2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>;
}

function GoogleG({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className={className}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/* Lignes décoratives des cartes (comme sur la maquette) */
function CardWaves({ blue = false }: { blue?: boolean }) {
  const colors = ["#2E6BFF", "#3D63FA", "#4A5CF8", "#5655F6", "#604FF5", "#6A4DF4", "#6A4DF4"];
  return (
    <svg aria-hidden="true" viewBox="0 0 240 160" fill="none" className="absolute end-0 top-0 w-[55%] rtl:-scale-x-100">
      {colors.map((c, i) => (
        <path key={i} d={`M${112 + i * 8} -12 C${82 + i * 7} 34 ${145 + i * 5} 83 252 ${82 + i * 7}`} stroke={blue ? c : "#0A0703"} opacity={blue ? (i === 6 ? 0.6 : 0.85) : 0.28} />
      ))}
    </svg>
  );
}

/* ---------- liens boutons ---------- */
type BtnVariant = "lime" | "ink" | "outline" | "outline-light";
const btnStyles: Record<BtnVariant, string> = {
  lime: "bg-[#D7FF08] text-[#0A0703] hover:bg-[#C6EE00]",
  ink: "bg-[#0A0703] text-white hover:bg-[#2A241C]",
  outline: "border-[1.5px] border-[#0A0703] text-[#0A0703] hover:bg-[#0A0703] hover:text-white",
  "outline-light": "border-[1.5px] border-white/35 text-white hover:bg-white/10",
};

function Btn({ href, variant = "lime", size = "md", className = "", onClick, children }: { href: string; variant?: BtnVariant; size?: "sm" | "md" | "lg"; className?: string; onClick?: () => void; children: ReactNode }) {
  const sizes = { sm: "h-11 px-5 text-[15px]", md: "h-[50px] px-6 text-[15px]", lg: "h-[54px] px-7 text-base" }[size];
  const cls = `inline-flex items-center justify-center gap-2.5 rounded-full font-semibold whitespace-nowrap transition-[transform,background-color,color] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${sizes} ${btnStyles[variant]} ${className}`;
  return href.startsWith("#") || /^https?:/.test(href)
    ? <a href={href} onClick={onClick} className={cls} {...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>
    : <Link href={href} onClick={onClick} className={cls}>{children}</Link>;
}

function SectionTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`text-[clamp(2.1rem,4.6vw,3.75rem)] font-semibold leading-[1.04] tracking-[-0.04em] ${className}`}>{children}</h2>;
}

/* ---------- mini-cartes des offres ---------- */
function PlanCard({ index, name, stars }: { index: number; name: string; stars: string }) {
  if (index === 1) {
    return (
      <div className="relative flex aspect-[1.586] w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[14px] bg-white shadow-[0_22px_34px_-18px_rgba(10,7,3,.45),inset_0_0_0_1px_#E6E4DD]">
        <span role="img" aria-label={stars} className="flex gap-0.5">{[0, 1, 2, 3, 4].map((s) => <Star key={s} />)}</span>
        <GoogleG />
        <span className="text-[10px] font-semibold text-[#3C3A36]">{name}</span>
      </div>
    );
  }
  const look = [
    { bg: "bg-[#0A0703] text-white", shadow: "shadow-[0_22px_34px_-18px_rgba(10,7,3,.55)]", logo: LOGO_DARK, label: false },
    null,
    { bg: "bg-[#1D1A16] text-white", shadow: "shadow-[0_22px_34px_-18px_rgba(0,0,0,.7),inset_0_0_0_1px_rgba(255,255,255,.14)]", logo: LOGO_DARK, label: true },
    { bg: "bg-[#D7FF08] text-[#0A0703]", shadow: "shadow-[0_22px_34px_-18px_rgba(10,7,3,.55),inset_0_0_0_1px_rgba(10,7,3,.08)]", logo: LOGO, label: true },
  ][index]!;
  return (
    <div className={`relative flex aspect-[1.586] w-full flex-col justify-between overflow-hidden rounded-[14px] p-3 text-start ${look.bg} ${look.shadow}`}>
      <span className="flex items-center gap-1.5"><img src={look.logo} alt="" className="h-5 w-5" /><span className="text-[10px] font-semibold">TouchCard</span></span>
      {look.label && <span className="text-[13px] font-semibold">{name}</span>}
    </div>
  );
}

/* ============================================================ */
export function LandingPage({ userName, pricing = DEFAULT_PUBLIC_PRICING }: { userName?: string | null; pricing?: PublicPricing }) {
  const { locale, setLocale } = useI18n();
  const c = fillPrices(LANDING_COPY[(locale as LandingLocale)] ?? LANDING_COPY.fr, pricing, locale === "ar" ? "درهم" : "DH");
  const planPrice = (i: number) => formatDh(pricing.prices[PLAN_KEYS[i]] ?? 0);
  const reduce = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const ctaHref = userName ? "/dashboard" : "/demande";
  const ctaLabel = userName ? c.mySpace : c.becomeClient;
  const nav: [string, string][] = [["#solutions", c.nav.solutions], ["#fonctionnement", c.nav.how], ["#plateforme", c.nav.platform], ["#tarifs", c.nav.pricing], ["#faq", c.nav.faq]];
  const nextLocale = (locale === "fr" ? "en" : locale === "en" ? "ar" : "fr") as LandingLocale;
  const waNumber = WHATSAPP_NUMBER;
  const contactHref = waNumber ? `https://wa.me/${waNumber}` : "/demande";
  const moduleTones = [
    "bg-[#D7FF08] text-[#0A0703]",
    "bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] text-white",
    "bg-[#0A0703] text-[#D7FF08]",
    "bg-[#D7FF08] text-[#0A0703]",
    "bg-[#0A0703] text-[#D7FF08]",
  ];
  const stepTones = [
    { card: "border border-[#ECEBE6] bg-white text-[#0A0703]", icon: "bg-[#D7FF08] text-[#0A0703]", name: "contact" },
    { card: "bg-[#D7FF08] text-[#0A0703]", icon: "bg-[#0A0703] text-[#D7FF08]", name: "phone" },
    { card: "bg-[#0A0703] text-white", icon: "bg-[#D7FF08] text-[#0A0703]", name: "analytics" },
  ];
  const wrap = "mx-auto w-full max-w-[1240px]";
  const pad = "px-4 sm:px-6 lg:px-[max(4vw,16px)]";

  return (
    <main id="top" className="overflow-x-clip bg-white text-[#0A0703]" dir={locale === "ar" ? "rtl" : "ltr"}>
      {/* ===== HEADER ===== */}
      <header className={`sticky top-0 z-50 border-b bg-white/92 backdrop-blur-xl transition-shadow duration-300 ${scrolled ? "border-[#ECEBE6] shadow-[0_8px_30px_-20px_rgba(10,7,3,.3)]" : "border-[#ECEBE6]"}`}>
        <div className={`${wrap} ${pad} flex items-center justify-between gap-4 py-3.5`}>
          <a href="#top" className="flex items-center gap-2.5" aria-label="TouchCard Business">
            <img src={LOGO} alt="" className="h-[38px] w-[38px]" />
            <span className="text-lg font-bold tracking-[-0.02em] max-[359px]:hidden sm:text-xl">TouchCard <span className="hidden font-medium text-[#6F6B63] min-[400px]:inline">Business</span></span>
          </a>
          <nav aria-label={c.mainNav} className="hidden items-center gap-0.5 text-[15px] font-medium lg:flex">
            {nav.map(([href, label]) => <a key={href} href={href} className="rounded-full px-3.5 py-2 transition-colors hover:bg-[#F4F3EE]">{label}</a>)}
          </nav>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setLocale(nextLocale)} aria-label={c.language} className="hidden h-[42px] rounded-full border border-[#ECEBE6] bg-white px-3.5 text-[13px] font-semibold uppercase transition-colors hover:bg-[#F4F3EE] lg:inline-flex lg:items-center">{locale}</button>
            {!userName && <Btn href="/login" variant="outline" size="sm" className="!px-4">{c.login}</Btn>}
            <Btn href={ctaHref} variant="lime" size="sm" className="!hidden sm:!inline-flex">{ctaLabel}<Icon name="arrow-up" className="h-4 w-4 rtl:-scale-x-100" /></Btn>
            <button type="button" onClick={() => setMenuOpen(true)} aria-label={c.openMenu} aria-expanded={menuOpen} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ECEBE6] bg-white lg:hidden"><Icon name="menu" /></button>
          </div>
        </div>
      </header>

      {/* menu mobile plein écran */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div role="dialog" aria-modal="true" aria-label={c.mainNav} className="fixed inset-0 z-[60] flex flex-col bg-[#0A0703] text-white lg:hidden"
            initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-6">
              <span className="flex items-center gap-2.5"><img src={LOGO_DARK} alt="" className="h-[38px] w-[38px]" /><span className="text-lg font-bold">TouchCard</span></span>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label={c.closeMenu} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20"><Icon name="close" /></button>
            </div>
            <nav className="flex flex-1 flex-col justify-center gap-1 px-6">
              {nav.map(([href, label], i) => (
                <motion.a key={href} href={href} onClick={() => setMenuOpen(false)} className="border-b border-white/10 py-4 text-[clamp(1.8rem,8vw,2.6rem)] font-semibold tracking-[-0.03em]"
                  initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05, duration: 0.4, ease: EASE }}>{label}</motion.a>
              ))}
            </nav>
            <div className="grid gap-3 px-6 pb-8">
              <Btn href={ctaHref} variant="lime" size="lg" onClick={() => setMenuOpen(false)} className="w-full">{ctaLabel}<Icon name="arrow-right" className="h-4 w-4 rtl:-scale-x-100" /></Btn>
              {!userName && <Btn href="/login" variant="outline-light" size="lg" onClick={() => setMenuOpen(false)} className="w-full">{c.login}</Btn>}
              <div className="mt-2 flex justify-center gap-2">
                {(["fr", "en", "ar"] as const).map((l) => (
                  <button key={l} type="button" onClick={() => setLocale(l)} aria-pressed={locale === l} className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase ${locale === l ? "bg-[#D7FF08] text-[#0A0703]" : "border border-white/20"}`}>{l}</button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===== HERO ===== */}
      <section className={`relative overflow-hidden bg-white ${pad} pt-12 sm:pt-[72px]`}>
        <div className={`${wrap} text-center`}>
          <motion.a href="#plateforme" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}
            className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#ECEBE6] py-1.5 pe-1.5 ps-4 text-[13px] font-medium text-[#3D3A34] sm:text-sm">
            <span className="truncate">{c.hero.badge}</span>
            <span className="shrink-0 rounded-full bg-[#0A0703] px-2.5 py-1 text-xs font-semibold text-[#D7FF08]">{c.hero.badgeNew}</span>
          </motion.a>
          <motion.h1 initial={reduce ? false : { opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
            className="mx-auto mt-7 max-w-[980px] text-[clamp(2.75rem,7.4vw,6.5rem)] font-semibold leading-[1.02] tracking-[-0.045em]">
            {c.hero.titleA}<br />
            <span className="relative inline-block px-[.14em]">
              <motion.span aria-hidden="true" className="absolute inset-0 -z-0 origin-left rounded-[.14em] bg-[#D7FF08] rtl:origin-right" initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.45, ease: EASE }} />
              <span className="relative">{c.hero.titleB}</span>
            </span>
          </motion.h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
            className="mx-auto mt-6 max-w-[640px] text-[17px] leading-[1.6] text-[#5E5A52] sm:mt-7 sm:text-[19px]">{c.hero.desc}</motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3, ease: EASE }}
            className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:items-center">
            <Btn href={ctaHref} variant="lime" size="lg">{ctaLabel}<Icon name="arrow-right" className="h-[18px] w-[18px] rtl:-scale-x-100" /></Btn>
            <Btn href="#plateforme" variant="outline" size="lg"><Icon name="play" className="h-4 w-4" />{c.hero.demo}</Btn>
          </motion.div>
          <motion.ul initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.42 }}
            className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[#5E5A52]">
            {c.hero.proofs.map((p) => (
              <li key={p} className="inline-flex items-center gap-2"><span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#0A0703] text-[#D7FF08]"><Icon name="check" className="h-[11px] w-[11px]" /></span>{p}</li>
            ))}
          </motion.ul>

          {/* cartes 3D sur demi-disque */}
          <div className="relative mx-auto mt-12 h-[250px] max-w-[1000px] sm:mt-14 sm:h-[340px] lg:h-[440px]">
            <motion.div aria-hidden="true" className="absolute left-1/2 top-[22%] aspect-square w-[min(860px,120%)] -translate-x-1/2 rounded-full bg-[#D7FF08]"
              initial={reduce ? false : { scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.2, ease: EASE }} />
            <div aria-hidden="true" className="absolute left-1/2 top-[22%] aspect-square w-[min(620px,86%)] -translate-x-1/2 rounded-full border-[1.5px] border-dashed border-[#0A0703]/20" />

            <motion.div className="absolute left-0 top-[14%] w-[62%] max-w-[430px] sm:left-[5%] sm:w-[46%]" style={{ rotate: -9 }}
              initial={reduce ? false : { opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.35, ease: EASE }}>
              <motion.div animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="relative flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-[18px] bg-[#D7FF08] p-[6%] text-start shadow-[0_40px_70px_-24px_rgba(10,7,3,.55),inset_0_0_0_1px_rgba(10,7,3,.08)] sm:rounded-[22px]" dir="ltr">
                <CardWaves />
                <div className="relative flex items-center gap-2.5"><img src={LOGO} alt="" className="h-7 w-7 sm:h-9 sm:w-9" /><span className="text-[13px] font-semibold sm:text-[15px]">TouchCard <span className="opacity-60">Business</span></span></div>
                <div className="relative flex items-end justify-between">
                  <div><div className="text-[9px] tracking-[.2em] opacity-60 sm:text-[10px]">{c.hero.cardNfc}</div><div className="mt-1 text-base font-semibold tracking-[-0.02em] sm:text-[21px]">{c.hero.cardName}</div></div>
                  <Icon name="nfc" className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              </motion.div>
            </motion.div>

            <motion.div className="absolute right-0 top-[4%] z-[2] w-[66%] max-w-[470px] sm:right-[5%] sm:w-[51%]" style={{ rotate: 7 }}
              initial={reduce ? false : { opacity: 0, y: 70 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.5, ease: EASE }}>
              <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                className="relative flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-[18px] bg-[#1D1A16] p-[6%] text-start text-white shadow-[0_44px_80px_-24px_rgba(10,7,3,.6),inset_0_0_0_1px_rgba(255,255,255,.08)] sm:rounded-[22px]" dir="ltr">
                <CardWaves blue />
                <div className="relative flex items-center gap-2.5"><img src={LOGO_DARK} alt="" className="h-8 w-8 sm:h-10 sm:w-10" /><span className="text-sm font-semibold sm:text-base">TouchCard <span className="opacity-60">Business</span></span></div>
                <div className="relative flex items-end justify-between">
                  <div><div className="text-[9px] tracking-[.2em] opacity-55 sm:text-[10px]">E-BUSINESS</div><div className="mt-1 text-lg font-semibold tracking-[-0.02em] sm:text-[23px]">{c.hero.cardYour}</div></div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] sm:h-10 sm:w-10"><Icon name="nfc" className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]" /></span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div className="absolute bottom-[10%] left-1/2 z-[3] hidden -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-[18px] bg-white py-3 pe-5 ps-3 text-start shadow-[0_18px_40px_-14px_rgba(10,7,3,.3),0_0_0_1px_rgba(10,7,3,.05)] sm:flex"
              initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.95 }}>
              <span className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl bg-[linear-gradient(135deg,#0135B4,#6A4DF4)] text-white"><Icon name="user-check" className="h-[22px] w-[22px]" /></span>
              <span><span className="block text-sm font-semibold">{c.hero.chipTitle}</span><span className="block text-[13px] text-[#6F6B63]">{c.hero.chipDesc}</span></span>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===== BANDEAU NOIR : pour qui ===== */}
      <section aria-label={c.usage.lead} className={`bg-[#0A0703] py-7 text-white ${pad}`}>
        <Stagger className={`${wrap} grid items-center gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5`}>
          <StaggerItem><p className="text-[15px] text-white/65">{c.usage.lead}</p></StaggerItem>
          {c.usage.items.map((u) => (
            <StaggerItem key={u}><p className="flex items-center gap-2.5 text-base font-semibold"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#D7FF08]" />{u}</p></StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ===== FONCTIONNEMENT ===== */}
      <section id="fonctionnement" className={`scroll-mt-20 py-20 lg:py-28 ${pad}`}>
        <div className={wrap}>
          <Reveal className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-2">
            <SectionTitle>{c.how.title}</SectionTitle>
            <p className="text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.how.intro}</p>
          </Reveal>
          <Stagger className="mt-12 grid gap-5 md:grid-cols-3 lg:mt-14" gap={0.12}>
            {c.how.steps.map((s, i) => (
              <StaggerItem key={s.title} as="article">
                <motion.div whileHover={reduce ? undefined : { y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className={`flex h-full min-h-[280px] flex-col gap-5 rounded-[28px] p-7 sm:p-8 md:min-h-[340px] ${stepTones[i].card}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[56px] font-semibold leading-none tracking-[-0.05em] sm:text-[64px]">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`inline-flex h-14 w-14 items-center justify-center rounded-[18px] ${stepTones[i].icon}`}><Icon name={stepTones[i].name} className="h-[26px] w-[26px]" /></span>
                  </div>
                  <h3 className="mt-auto text-[24px] font-semibold tracking-[-0.02em] sm:text-[26px]">{s.title}</h3>
                  <p className="text-base leading-[1.6] opacity-[.78]">{s.desc}</p>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ===== SOLUTIONS : bento ===== */}
      <section id="solutions" className={`scroll-mt-20 bg-[#F4F3EE] py-20 lg:py-28 ${pad}`}>
        <div className={wrap}>
          <Reveal className="max-w-[760px]">
            <SectionTitle>{c.solutions.title}</SectionTitle>
            <p className="mt-5 text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.solutions.intro}</p>
          </Reveal>
          <Stagger className="mt-12 grid gap-5 md:grid-cols-2 lg:mt-14 lg:grid-cols-3" gap={0.08}>
            <StaggerItem as="article" className="md:col-span-2">
              <motion.div whileHover={reduce ? undefined : { y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="grid h-full items-center gap-7 rounded-[28px] bg-[#0A0703] p-7 text-white sm:grid-cols-2 sm:p-9">
                <div>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#D7FF08] text-[#0A0703]"><Icon name="nfc" className="h-[26px] w-[26px]" /></span>
                  <h3 className="mt-6 text-[28px] font-semibold tracking-[-0.03em] sm:text-[30px]">{c.solutions.nfcTitle}</h3>
                  <p className="mt-3 text-base leading-[1.6] text-white/70">{c.solutions.nfcDesc}</p>
                  <div className="mt-5 flex flex-wrap gap-2">{c.solutions.nfcTags.map((tag) => <span key={tag} className="rounded-full border border-white/20 px-3 py-1.5 text-[13px]">{tag}</span>)}</div>
                </div>
                <div aria-hidden="true" className="relative h-[200px] sm:h-[230px]" dir="ltr">
                  <motion.div className="absolute left-1/2 top-1/2 h-[200px] w-[200px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D7FF08]/25" animate={reduce ? undefined : { scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 3, repeat: Infinity }} />
                  <div className="absolute left-1/2 top-1/2 h-[140px] w-[140px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#D7FF08]/45" />
                  <motion.div className="absolute left-1/2 top-1/2 flex aspect-[1.586] w-[200px] flex-col justify-between rounded-2xl bg-[#D7FF08] p-4 text-[#0A0703] shadow-[0_30px_50px_-20px_rgba(0,0,0,.7)] sm:w-[220px]"
                    style={{ x: "-50%", y: "-50%", rotate: -8 }} whileHover={reduce ? undefined : { rotate: -2, scale: 1.04 }}>
                    <div className="flex items-center gap-2"><img src={LOGO} alt="" className="h-6 w-6" /><span className="text-xs font-semibold">TouchCard</span></div>
                    <div className="flex items-end justify-between"><span className="text-sm font-semibold">{c.solutions.tap}</span><Icon name="nfc" className="h-5 w-5" /></div>
                  </motion.div>
                </div>
              </motion.div>
            </StaggerItem>
            {c.solutions.modules.map((m, i) => (
              <StaggerItem key={m.abbr} as="article">
                <motion.div whileHover={reduce ? undefined : { y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="group flex h-full min-h-[280px] flex-col rounded-[28px] border border-[#ECEBE6] bg-white p-7 sm:min-h-[300px] sm:p-[30px]">
                  <span className={`inline-flex h-[52px] w-[52px] items-center justify-center rounded-2xl text-[15px] font-bold ${moduleTones[i]}`}>{m.abbr}</span>
                  <h3 className="mt-7 text-[23px] font-semibold tracking-[-0.02em]">{m.title}</h3>
                  <p className="mt-2.5 flex-1 text-base leading-[1.6] text-[#5E5A52]">{m.desc}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#ECEBE6] pt-4">
                    <span className="text-sm text-[#6F6B63]">{m.detail}</span>
                    <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#0A0703] transition-colors group-hover:bg-[#0A0703] group-hover:text-[#D7FF08]"><Icon name="arrow-up" className="h-3.5 w-3.5 rtl:-scale-x-100" /></span>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ===== PLATEFORME ===== */}
      <section id="plateforme" className={`scroll-mt-20 py-20 lg:py-28 ${pad}`}>
        <div className={`${wrap} grid items-center gap-12 lg:grid-cols-2 lg:gap-14`}>
          <Reveal>
            <SectionTitle>{c.platform.title}</SectionTitle>
            <p className="mt-5 text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.platform.intro}</p>
            <Stagger className="mt-8 grid gap-3.5" as="ul">
              {c.platform.points.map((pt) => (
                <StaggerItem key={pt.title} as="li">
                  <div className="flex items-start gap-3.5">
                    <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-[#D7FF08]"><Icon name="check" className="h-[15px] w-[15px]" /></span>
                    <div><div className="text-[17px] font-semibold">{pt.title}</div><div className="mt-0.5 text-[15px] text-[#5E5A52]">{pt.desc}</div></div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative flex flex-wrap items-end justify-center gap-5 rounded-[32px] bg-[#F4F3EE] px-5 py-8 sm:px-7 sm:py-9">
              {/* téléphone */}
              <motion.div className="w-[250px] max-w-full rounded-[38px] bg-[#0A0703] p-2.5 shadow-[0_40px_60px_-30px_rgba(10,7,3,.6)]"
                initial={reduce ? false : { y: 40, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }}>
                <div className="overflow-hidden rounded-[30px] bg-white text-start">
                  <div className="relative h-[92px] overflow-hidden bg-[#0A0703]"><div className="absolute -right-8 -top-10 h-[140px] w-[140px] rounded-full bg-[radial-gradient(circle,rgba(46,107,255,.6),transparent_70%)]" /></div>
                  <div className="relative -mt-[34px] px-[18px] pb-5">
                    <div className="flex h-[68px] w-[68px] items-center justify-center rounded-full border-4 border-white bg-[#D7FF08] text-[22px] font-bold">SB</div>
                    <div className="mt-2.5 text-lg font-semibold tracking-[-0.02em]">{c.hero.cardName}</div>
                    <div className="text-[13px] text-[#6F6B63]">{c.platform.phoneJob}</div>
                    <div className="mt-3.5 flex h-10 items-center justify-center rounded-full bg-[#0A0703] text-[13px] font-semibold text-white">{c.platform.save}</div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {c.platform.actions.map(([a, b]) => <div key={a} className="h-[54px] rounded-[14px] bg-[#F4F3EE] px-[11px] py-[9px] text-xs"><div className="font-semibold">{a}</div><div className="text-[#6F6B63]">{b}</div></div>)}
                    </div>
                  </div>
                </div>
              </motion.div>
              {/* statistiques */}
              <div className="grid w-full max-w-[300px] flex-[1_1_240px] gap-3.5">
                <div className="rounded-[22px] bg-white p-5 shadow-[0_20px_40px_-28px_rgba(10,7,3,.35)]">
                  <div className="flex items-baseline justify-between"><span className="text-sm text-[#6F6B63]">{c.platform.views}</span><span className="rounded-full bg-[#D7FF08] px-2 py-0.5 text-xs font-semibold">{c.platform.days}</span></div>
                  <div className="mt-1.5 text-[34px] font-semibold tracking-[-0.03em]">1 284</div>
                  <div aria-hidden="true" className="mt-3 flex h-[70px] items-end gap-1.5">
                    {[34, 48, 40, 62, 55, 78, 100].map((h, i) => (
                      <motion.span key={i} className={`flex-1 origin-bottom rounded-t-md rounded-b-sm ${i === 6 ? "bg-[#0A0703]" : "bg-[#ECEBE6]"}`} style={{ height: `${h}%` }}
                        initial={reduce ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 + i * 0.05, ease: EASE }} />
                    ))}
                  </div>
                </div>
                <div className="rounded-[22px] bg-[#0A0703] p-5 text-white">
                  <div className="text-sm text-white/60">{c.platform.newContacts}</div>
                  <div className="mt-1.5 flex items-baseline gap-2.5"><span className="text-[34px] font-semibold tracking-[-0.03em]">46</span><span className="text-[13px] text-[#D7FF08]">{c.platform.week}</span></div>
                </div>
                <div className="text-xs text-[#6F6B63]">{c.platform.sample}</div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== TARIFS ===== */}
      <section id="tarifs" className={`scroll-mt-20 bg-[#F4F3EE] py-20 lg:py-28 ${pad}`}>
        <div className={wrap}>
          <Reveal className="mx-auto max-w-[760px] text-center">
            <SectionTitle>{c.pricing.title}</SectionTitle>
            <p className="mt-5 text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.pricing.intro}</p>
          </Reveal>

          {/* tableau comparatif (tablette et ordinateur) */}
          <Reveal className="mt-14 hidden md:block">
            <div className="overflow-x-auto pb-2">
              <div className="grid min-w-[860px] grid-cols-[minmax(180px,1.2fr)_repeat(4,minmax(0,1fr))] rounded-[32px] bg-white px-3">
                <div className="flex flex-col justify-end px-5 pb-6 pt-9"><div className="text-xl font-semibold tracking-[-0.02em]">{c.pricing.compare}</div><div className="mt-1.5 text-sm text-[#6F6B63]">{c.pricing.ttc}</div></div>
                {c.pricing.plans.map((p, i) => {
                  const hl = i === 2;
                  return (
                    <div key={p.name} className={`-mt-4 rounded-t-[26px] px-3.5 pb-6 pt-11 text-center ${hl ? "bg-[#0A0703] text-white" : ""}`}>
                      <motion.div className="mx-auto mb-[18px] w-full max-w-[190px]" style={{ rotate: -4 }} whileHover={reduce ? undefined : { rotate: 0, y: -6, scale: 1.04 }} transition={{ type: "spring", stiffness: 300, damping: 18 }}><PlanCard index={i} name={p.name} stars={c.pricing.stars} /></motion.div>
                      {hl && <span className="mb-2 inline-block rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold text-[#0A0703]">{c.pricing.popular}</span>}
                      <div className="text-xl font-semibold tracking-[-0.02em]">{p.name}</div>
                      <div className="mt-0.5 whitespace-nowrap text-[34px] font-semibold tracking-[-0.03em]">{planPrice(i)}</div>
                      <div className="mt-1 min-h-9 text-[13px] opacity-70">{p.tagline}</div>
                    </div>
                  );
                })}
                {c.pricing.rows.map((label, r) => (
                  <div key={label} className="contents">
                    <div className="border-t border-[#ECEBE6] px-5 py-4 text-[15px] font-medium">{label}</div>
                    {PLAN_MATRIX[r].map((v, i) => {
                      const hl = i === 2;
                      return (
                        <div key={i} className={`flex items-center justify-center px-3.5 py-4 ${hl ? "border-t border-white/10 bg-[#0A0703]" : "border-t border-[#ECEBE6]"}`}>
                          {v ? <span role="img" aria-label={c.pricing.included} className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#D7FF08] text-[#0A0703]"><Icon name="check" className="h-[13px] w-[13px]" /></span>
                            : <span role="img" aria-label={c.pricing.notIncluded} className={`text-lg ${hl ? "text-white/35" : "text-[#BDB9B0]"}`}>—</span>}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div className="border-t border-[#ECEBE6]" />
                {c.pricing.plans.map((p, i) => {
                  const hl = i === 2;
                  return (
                    <div key={p.name} className={`-mb-4 flex justify-center rounded-b-[26px] px-3.5 pb-8 pt-[22px] ${hl ? "border-t border-white/10 bg-[#0A0703]" : "border-t border-[#ECEBE6]"}`}>
                      <Btn href={ctaHref} variant={hl ? "lime" : "outline"} size="sm">{c.pricing.choose}<Icon name="arrow-up" className="h-3.5 w-3.5 rtl:-scale-x-100" /></Btn>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>

          {/* une carte par offre (téléphone) */}
          <Stagger className="mt-12 grid gap-4 md:hidden" gap={0.08}>
            {c.pricing.plans.map((p, i) => {
              const hl = i === 2;
              return (
                <StaggerItem key={p.name} as="article">
                  <div className={`rounded-[28px] p-6 ${hl ? "bg-[#0A0703] text-white" : "border border-[#ECEBE6] bg-white"}`}>
                    <div className="flex items-center gap-4">
                      <div className="w-[120px] shrink-0" style={{ transform: "rotate(-4deg)" }}><PlanCard index={i} name={p.name} stars={c.pricing.stars} /></div>
                      <div className="min-w-0">
                        {hl && <span className="mb-1.5 inline-block rounded-full bg-[#D7FF08] px-2.5 py-0.5 text-xs font-bold text-[#0A0703]">{c.pricing.popular}</span>}
                        <div className="text-lg font-semibold">{p.name}</div>
                        <div className="text-[30px] font-semibold tracking-[-0.03em]">{planPrice(i)}</div>
                      </div>
                    </div>
                    <p className="mt-3 text-sm opacity-70">{p.tagline}</p>
                    <ul className="mt-4 grid gap-2.5">
                      {c.pricing.rows.map((label, r) => {
                        const yes = PLAN_MATRIX[r][i];
                        return (
                          <li key={label} className={`flex items-center gap-2.5 text-[15px] ${yes ? "" : hl ? "text-white/40 line-through" : "text-[#A19D94] line-through"}`}>
                            {yes ? <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D7FF08] text-[#0A0703]"><Icon name="check" className="h-3 w-3" /></span> : <span aria-hidden="true" className="inline-flex h-5 w-5 shrink-0 items-center justify-center">—</span>}
                            <span><span className="sr-only">{yes ? c.pricing.included : c.pricing.notIncluded} : </span>{label}</span>
                          </li>
                        );
                      })}
                    </ul>
                    <Btn href={ctaHref} variant={hl ? "lime" : "outline"} className="mt-5 w-full">{c.pricing.choose}<Icon name="arrow-up" className="h-4 w-4 rtl:-scale-x-100" /></Btn>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
          <p className="mx-auto mt-10 max-w-[720px] text-center text-sm leading-[1.6] text-[#6F6B63]">{c.pricing.note}</p>
          <Reveal className="mx-auto mt-12 max-w-[1080px] rounded-[32px] bg-[#0A0703] p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-[620px]">
                <span className="inline-block rounded-full bg-[#D7FF08] px-3 py-1 text-xs font-bold text-[#0A0703]">E-Business · {c.ebiz.items.length}</span>
                <h3 className="mt-3 text-[26px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[32px]">{c.ebiz.title}</h3>
                <p className="mt-3 text-[15px] leading-[1.6] text-white/70">{c.ebiz.intro}</p>
              </div>
              <Btn href={ctaHref} variant="lime" size="sm">{c.ebiz.cta}<Icon name="arrow-up" className="h-3.5 w-3.5 rtl:-scale-x-100" /></Btn>
            </div>
            <ul className="mt-7 flex flex-wrap gap-2">
              {c.ebiz.items.map((item) => <li key={item} className="rounded-full border border-white/15 px-3.5 py-2 text-sm text-white/90">{item}</li>)}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className={`scroll-mt-20 py-20 lg:py-28 ${pad}`}>
        <div className={`${wrap} grid items-start gap-x-20 gap-y-10 lg:grid-cols-2`}>
          <Reveal className="lg:sticky lg:top-28">
            <SectionTitle>{c.faq.title}</SectionTitle>
            <p className="mt-5 text-[17px] leading-[1.6] text-[#5E5A52] sm:text-lg">{c.faq.intro}</p>
            <Btn href={contactHref} variant="ink" className="mt-7">{c.faq.contact}<Icon name="arrow-right" className="h-4 w-4 text-[#D7FF08] rtl:-scale-x-100" /></Btn>
          </Reveal>
          <Reveal delay={0.08} className="border-t border-[#ECEBE6]">
            {c.faq.items.map(([q, a], i) => {
              const open = openFaq === i;
              return (
                <div key={q} className="border-b border-[#ECEBE6]">
                  <h3>
                    <button type="button" onClick={() => setOpenFaq(open ? -1 : i)} aria-expanded={open} aria-controls={`faq-${i}`} id={`faq-q-${i}`}
                      className="flex w-full items-center justify-between gap-5 py-6 text-start text-[17px] font-semibold tracking-[-0.01em] transition-colors hover:text-[#0135B4] sm:text-[19px]">
                      <span>{q}</span>
                      <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[1.5px] ${open ? "border-[#D7FF08] bg-[#D7FF08]" : "border-[#0A0703]"}`}>
                        <Icon name={open ? "minus" : "plus"} className="h-3.5 w-3.5" />
                      </motion.span>
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div id={`faq-${i}`} role="region" aria-labelledby={`faq-q-${i}`} initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={reduce ? undefined : { height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
                        <p className="pb-6 pe-14 text-base leading-[1.7] text-[#5E5A52]">{a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section className={`pb-20 lg:pb-24 ${pad}`}>
        <Reveal className={wrap}>
          <div className="relative grid items-center gap-10 overflow-hidden rounded-[32px] bg-[#0A0703] px-6 py-12 text-white sm:rounded-[40px] sm:px-[clamp(24px,6vw,80px)] sm:py-[clamp(48px,7vw,96px)] lg:grid-cols-2">
            <motion.div aria-hidden="true" className="absolute -bottom-[150px] -right-[110px] h-[320px] w-[320px] rounded-full bg-[#D7FF08] lg:-bottom-[260px] lg:-right-[160px] lg:h-[560px] lg:w-[560px]" animate={reduce ? undefined : { scale: [1, 1.05, 1] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }} />
            <div aria-hidden="true" className="absolute -left-[120px] -top-[160px] h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(1,53,180,.45),transparent_70%)]" />
            <div className="relative z-[1]">
              <h2 className="text-[clamp(2.25rem,5vw,4.25rem)] font-semibold leading-[1.02] tracking-[-0.045em]">{c.cta.title}</h2>
              <p className="mt-5 max-w-[520px] text-[17px] leading-[1.6] text-white/70 sm:text-lg">{c.cta.desc}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Btn href={ctaHref} variant="lime" size="lg">{ctaLabel}<Icon name="arrow-right" className="h-[18px] w-[18px] rtl:-scale-x-100" /></Btn>
                <Btn href="#tarifs" variant="outline-light" size="lg">{c.cta.pricing}</Btn>
              </div>
            </div>
            <div aria-hidden="true" className="relative -mb-4 h-[200px] sm:h-[260px] lg:mb-0" dir="ltr">
              <motion.div className="absolute right-[6%] top-[6%] flex aspect-[1.586] w-[250px] max-w-[78%] sm:right-[8%] sm:top-[8%] sm:w-[300px] flex-col justify-between rounded-[20px] bg-[#1D1A16] p-5 shadow-[0_40px_60px_-24px_rgba(0,0,0,.8),inset_0_0_0_1px_rgba(255,255,255,.12)]"
                style={{ rotate: 8 }} animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
                <div className="flex items-center gap-2"><img src={LOGO_DARK} alt="" className="h-[30px] w-[30px]" /><span className="text-sm font-semibold">TouchCard <span className="opacity-60">Business</span></span></div>
                <div className="text-xl font-semibold">{c.hero.cardYour}</div>
              </motion.div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className={`border-t border-[#ECEBE6] pb-8 pt-16 ${pad}`}>
        <div className={`${wrap} grid gap-10 sm:grid-cols-2 lg:grid-cols-4`}>
          <div>
            <div className="flex items-center gap-2.5"><img src={LOGO} alt="" className="h-9 w-9" /><span className="text-[19px] font-bold tracking-[-0.02em]">TouchCard</span></div>
            <p className="mt-4 max-w-[280px] text-[15px] leading-[1.6] text-[#5E5A52]">{c.footer.desc}</p>
          </div>
          <div><h3 className="text-[15px] font-semibold">{c.footer.platform}</h3><ul className="mt-3.5 grid gap-2.5 text-[15px] text-[#5E5A52]"><li><a href="#solutions" className="hover:text-[#0A0703]">{c.nav.solutions}</a></li><li><a href="#plateforme" className="hover:text-[#0A0703]">{c.footer.profileDash}</a></li><li><a href="#tarifs" className="hover:text-[#0A0703]">{c.nav.pricing}</a></li></ul></div>
          <div><h3 className="text-[15px] font-semibold">{c.footer.resources}</h3><ul className="mt-3.5 grid gap-2.5 text-[15px] text-[#5E5A52]"><li><a href="#fonctionnement" className="hover:text-[#0A0703]">{c.nav.how}</a></li><li><a href="#faq" className="hover:text-[#0A0703]">{c.nav.faq}</a></li><li><Link href="/login" className="hover:text-[#0A0703]">{c.login}</Link></li></ul></div>
          <div><h3 className="text-[15px] font-semibold">{c.footer.contact}</h3><ul className="mt-3.5 grid gap-2.5 text-[15px] text-[#5E5A52]">
            {waNumber && <li><a href={contactHref} target="_blank" rel="noopener noreferrer" className="hover:text-[#0A0703]">{c.footer.whatsapp} · <span dir="ltr">+{waNumber}</span></a></li>}
            <li><Link href="/demande" className="hover:text-[#0A0703]">{c.becomeClient}</Link></li>
            <li>{c.footer.country}</li>
          </ul></div>
        </div>
        <div className={`${wrap} mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEBE6] pt-6 text-[13px] text-[#6F6B63]`}>
          <span>© {new Date().getFullYear()} TouchCard Business. {c.footer.rights}</span>
          <nav aria-label={LEGAL_LINKS[locale as LandingLocale]?.[3] ?? LEGAL_LINKS.fr[3]} className="flex flex-wrap gap-x-4 gap-y-1">
            {(["/mentions-legales", "/cgv", "/confidentialite"] as const).map((href, i) => (
              <Link key={href} href={href} className="hover:text-[#0A0703] hover:underline">{(LEGAL_LINKS[locale as LandingLocale] ?? LEGAL_LINKS.fr)[i]}</Link>
            ))}
          </nav>
          <span className="flex gap-2">
            {(["fr", "en", "ar"] as const).map((l) => (
              <button key={l} type="button" onClick={() => setLocale(l)} aria-pressed={locale === l} className={`rounded-full px-2.5 py-1 font-semibold uppercase ${locale === l ? "bg-[#0A0703] text-[#D7FF08]" : "border border-[#ECEBE6] hover:bg-[#F4F3EE]"}`}>{l}</button>
            ))}
          </span>
        </div>
      </footer>
      {!menuOpen && <FloatingWhatsAppButton />}
    </main>
  );
}
