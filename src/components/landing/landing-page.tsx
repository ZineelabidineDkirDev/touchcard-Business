"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useI18n } from "@/i18n/provider";
import { PhysicalNfcCard, type CardColorTheme } from "@/components/cards/physical-nfc-card";

const LIME = "#D7FF08";
const INK = "#0A0703";

/* ---------- icons ---------- */
const svgProps = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function FeatureIcon({ name, className = "h-6 w-6" }: { name: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} {...svgProps}>
      {name === "contact" && <><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="2.5" /><path d="M5.5 17c.8-2 2-3 3.5-3s2.7 1 3.5 3M15 9h3M15 13h3M15 17h2" /></>}
      {name === "prospects" && <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>}
      {name === "analytics" && <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /><path d="M17 6h4v4" /></>}
      {name === "loyalty" && <><path d="M20 12v8H4v-8M2 7h20v5H2zM12 7v13" /><path d="M12 7H7.5a2.5 2.5 0 1 1 2.2-3.7L12 7ZM12 7h4.5a2.5 2.5 0 1 0-2.2-3.7L12 7Z" /></>}
      {name === "team" && <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 15a5 5 0 0 1 5 5" /></>}
      {name === "shop" && <><path d="M3 8h18l-1.5 12h-15L3 8Z" /><path d="m5 8 2-5h10l2 5M9 11v2a3 3 0 0 0 6 0v-2" /></>}
      {name === "phone" && <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18.5h2M19.5 8.5a4 4 0 0 1 0 7M21.5 6a7.5 7.5 0 0 1 0 12" /></>}
      {name === "nfc" && <><path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17" /></>}
      {name === "user-check" && <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="m16 11 2 2 4-4" /></>}
      {name === "check" && <path d="m5 12.5 4.5 4.5L19 7.5" />}
      {name === "arrow" && <path d="M7 17 17 7M8 7h9v9" />}
      {name === "arrow-right" && <path d="M5 12h14m-6-6 6 6-6 6" />}
      {name === "plus" && <path d="M12 5v14M5 12h14" />}
      {name === "minus" && <path d="M5 12h14" />}
      {name === "play" && <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />}
      {name === "menu" && <path d="M4 7h16M4 12h16M4 17h16" />}
      {name === "close" && <path d="M6 6l12 12M18 6 6 18" />}
      {name === "chevron" && <path d="m6 9 6 6 6-6" />}
      {name === "qr" && <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4" /></>}
      {name === "spark" && <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />}
    </svg>
  );
}

/* ---------- motion helpers ---------- */
function Reveal({ children, delay = 0, y = 32, className = "" }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Eyebrow({ children, center = false }: { children: ReactNode; center?: boolean }) {
  return (
    <p className={`flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[.14em] text-[#0A0703] ${center ? "justify-center" : ""}`}>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: LIME }} />
      {children}
    </p>
  );
}

function Highlight({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative isolate -ml-[.12em] inline-block whitespace-nowrap px-[.12em]">
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 -z-10 origin-left rounded-[.16em]"
        style={{ background: LIME }}
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      />
      {children}
    </span>
  );
}

function PillLink({ href, children, variant = "lime", onClick, className = "" }: { href: string; children: ReactNode; variant?: "lime" | "outline" | "ink"; onClick?: () => void; className?: string }) {
  const styles = {
    lime: "bg-[#D7FF08] text-[#0A0703] border-transparent hover:bg-[#c4ec00]",
    outline: "bg-transparent text-[#0A0703] border-[#0A0703] hover:bg-[#0A0703] hover:text-white",
    ink: "bg-[#0A0703] text-white border-transparent hover:bg-[#2a241c]",
  }[variant];
  const cls = `group inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] px-6 py-3.5 text-[15px] font-semibold transition-colors duration-300 ${styles} ${className}`;
  const inner = <motion.span className="inline-flex items-center gap-2" whileHover={{ x: 0 }}>{children}</motion.span>;
  const isHash = href.startsWith("#");
  return (
    <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 400, damping: 22 }} className="inline-flex">
      {isHash ? <a href={href} onClick={onClick} className={cls}>{inner}</a> : <Link href={href} onClick={onClick} className={cls}>{inner}</Link>}
    </motion.span>
  );
}

/* ---------- hero 3D cards ---------- */
function HeroCardFace({ tone }: { tone: "ink" | "lime" }) {
  const { t } = useI18n();
  const ink = tone === "ink";
  return (
    <div className={`relative aspect-[1.586/1] w-full overflow-hidden rounded-[22px] p-[6%] shadow-[0_40px_70px_-24px_rgba(10,7,3,.55)] ${ink ? "text-white" : "text-[#0A0703]"}`}
      style={{ background: ink ? "radial-gradient(90% 80% at 100% 100%, rgba(1,53,180,.55), transparent 60%), linear-gradient(135deg,#1a1510 0%,#0A0703 55%,#050301 100%)" : LIME }}>
      <svg aria-hidden="true" viewBox="0 0 240 160" fill="none" className={`absolute right-0 top-0 w-[55%] ${ink ? "text-white" : "text-[#0A0703]"}`}>
        <defs><linearGradient id="heroWave" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2E6BFF" /><stop offset="1" stopColor="#6A4DF4" /></linearGradient></defs>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M ${112 + i * 8} -12 C ${82 + i * 7} 34, ${145 + i * 5} 83, 252 ${82 + i * 7}`} stroke={ink ? "url(#heroWave)" : "currentColor"} strokeWidth="1" opacity={ink ? 0.9 : 0.3} />
        ))}
      </svg>
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-center gap-[3%]">
          <img src="/brand/touchcard-mark.svg" alt="" className="h-[clamp(26px,3.2vw,44px)] w-auto object-contain" />
          <span className="text-[clamp(.7rem,1.3vw,1rem)] font-semibold tracking-tight">TouchCard <span className="opacity-60">Business</span></span>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[clamp(.45rem,.7vw,.65rem)] font-medium tracking-[.2em] opacity-55">{t("mockCardLabel")}</p>
            <p className="mt-1 text-[clamp(.9rem,1.7vw,1.35rem)] font-semibold tracking-tight">Votre nom</p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-full text-white" style={{ background: "linear-gradient(135deg,#0135B4,#6A4DF4)" }}><FeatureIcon name="nfc" className="h-5 w-5" /></span>
        </div>
      </div>
    </div>
  );
}

function HeroCards() {
  const reduce = useReducedMotion();
  const { t } = useI18n();
  return (
    <div className="relative mx-auto mt-14 h-[300px] w-full max-w-[1000px] sm:h-[400px] lg:h-[460px]">
      <motion.div aria-hidden="true" className="absolute left-1/2 top-[18%] h-[130%] aspect-square -translate-x-1/2 rounded-full" style={{ background: LIME }}
        initial={reduce ? false : { scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
      <motion.div className="absolute left-[4%] top-[10%] w-[48%] max-w-[430px]" initial={reduce ? false : { opacity: 0, y: 60, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: -9 }} transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }} whileHover={{ scale: 1.04, rotate: 2 }}><HeroCardFace tone="lime" /></motion.div>
      </motion.div>
      <motion.div className="absolute right-[4%] top-[2%] z-10 w-[52%] max-w-[470px]" initial={reduce ? false : { opacity: 0, y: 60, rotate: 0 }} animate={{ opacity: 1, y: 0, rotate: 7 }} transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}>
        <motion.div animate={reduce ? undefined : { y: [0, 10, 0] }} transition={{ duration: 6.5, repeat: Infinity, ease: "easeInOut" }} whileHover={{ scale: 1.04, rotate: -2 }}><HeroCardFace tone="ink" /></motion.div>
      </motion.div>
      <motion.div aria-hidden="true" className="absolute bottom-[8%] left-1/2 z-20 hidden -translate-x-1/2 items-center gap-3 rounded-2xl bg-white p-3.5 pr-5 shadow-[0_18px_40px_-14px_rgba(10,7,3,.3)] ring-1 ring-black/5 sm:flex"
        animate={reduce ? undefined : { y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: "linear-gradient(135deg,#0135B4,#6A4DF4)" }}><FeatureIcon name="user-check" /></span>
        <span><span className="block text-xs font-semibold text-[#0A0703]">{t("mockContactSaved")}</span><span className="block text-[11px] text-[#6F6B63]">{t("mockNewLead")}</span></span>
      </motion.div>
    </div>
  );
}

export function InteractiveNfcCard({ title, size = "pricing", cardType = "contact", clientName, interactivePreview = false, colorTheme }: { title: string; size?: "pricing" | "hero"; cardType?: string; clientName?: string; interactivePreview?: boolean; colorTheme?: CardColorTheme }) {
  return <PhysicalNfcCard title={title} cardType={cardType} clientName={clientName} interactivePreview={interactivePreview} colorTheme={colorTheme} animateBrandColors={size === "hero"} />;
}

/* ---------- page ---------- */
export function LandingPage({ userName }: { userName?: string | null }) {
  const { t, locale, setLocale } = useI18n();
  const reduce = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const ctaHref = userName ? "/dashboard" : "/demande";
  const nav: [string, string][] = [["#solutions", t("navSolutions")], ["#experience", t("navPlatform")], ["#fonctionnement", t("navHow")], ["#demo", t("navDemo")], ["#tarifs", t("navPricing")], ["#faq", t("navFaq")]];

  const features = [1, 2, 3, 4, 5, 6].map((n, i) => ({
    number: `0${n}`,
    icon: ["contact", "prospects", "analytics", "loyalty", "team", "shop"][i],
    title: t(`feature${n}Title` as never),
    description: t(`feature${n}Desc` as never),
    detail: t(`feature${n}Detail` as never),
  }));
  const steps = [1, 2, 3].map((n) => ({ title: t(`step${n}Title` as never), desc: t(`step${n}Desc` as never), icon: ["contact", "phone", "user-check"][n - 1] }));
  const faqs = [1, 2, 3, 4, 5, 6].map((n) => ({ q: t(`faqQ${n}` as never), a: t(`faqA${n}` as never) }));
  const tablePlans = [
    { name: t("cardContactName"), price: "149 DH", cardType: "contact", index: 0, highlight: false },
    { name: t("cardGoogleName"), price: "199 DH", cardType: "google-review", index: 1, highlight: false },
    { name: t("eBusinessName"), price: "399 DH", cardType: "e-business", index: 2, highlight: true },
    { name: t("customCardName"), price: "499 DH", cardType: "service", index: 3, highlight: false },
  ];
  const tableRows = [
    { label: t("contactDetails"), values: [1, 1, 1, 1] },
    { label: t("quickSharing"), values: [1, 1, 1, 1] },
    { label: t("googlePageAccess"), values: [0, 1, 1, 1] },
    { label: t("centralizedContactsTeam"), values: [0, 0, 1, 1] },
    { label: t("interactionInsights"), values: [0, 0, 1, 1] },
    { label: t("customLogoDesign"), values: [0, 0, 0, 1] },
  ];
  const tiles = [
    { icon: "contact", label: t("onePresence") },
    { icon: "prospects", label: t("growingNetwork") },
    { icon: "analytics", label: t("interactionInsights") },
    { icon: "team", label: t("centralizedContactsTeam") },
  ];

  return (
    <main className="overflow-x-clip bg-white text-[#0A0703]" dir={locale === "ar" ? "rtl" : "ltr"}>
      {/* header */}
      <header className={`fixed inset-x-0 top-0 z-50 bg-white/90 backdrop-blur-xl transition-all duration-300 ${scrolled ? "border-b border-[#ECEBE6] shadow-[0_8px_30px_-18px_rgba(10,7,3,.25)]" : "border-b border-transparent"}`}>
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/brand/touchcard-mark.svg" alt="TouchCard" className="h-10 w-10 object-contain" />
            <span className="text-xl font-bold tracking-tight">TouchCard</span>
          </Link>
          <nav aria-label="Navigation principale" className="hidden items-center gap-1 text-[15px] font-medium text-[#0A0703] xl:flex">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="rounded-full px-3.5 py-2 transition-colors hover:bg-[#F7F6F2]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setLocale(locale === "fr" ? "en" : locale === "en" ? "ar" : "fr")} aria-label={t("language")} className="hidden h-10 rounded-full border border-[#ECEBE6] px-3.5 text-xs font-semibold uppercase transition-colors hover:bg-[#F7F6F2] sm:block">{locale}</button>
            {!userName && <Link href="/login" className="hidden rounded-full border-[1.5px] border-[#0A0703] px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-[#0A0703] hover:text-white sm:inline-flex">{t("navLogin")}</Link>}
            <Link href={ctaHref} className="group hidden max-w-[210px] sm:inline-flex items-center gap-2 truncate rounded-full px-5 py-2.5 text-sm font-semibold text-[#0A0703] transition-colors hover:bg-[#c4ec00]" style={{ background: LIME }}>
              <span className="truncate">{userName || t("navCreate")}</span><FeatureIcon name="arrow" className="h-4 w-4 shrink-0" />
            </Link>
            <button type="button" aria-label={menuOpen ? t("menuClose") : t("menuOpen")} onClick={() => setMenuOpen((v) => !v)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#ECEBE6] xl:hidden">
              <FeatureIcon name={menuOpen ? "close" : "menu"} className="h-5 w-5" />
            </button>
          </div>
        </div>
        </header>
      <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }} className="fixed inset-x-0 bottom-0 top-[73px] z-40 flex flex-col overflow-y-auto border-t border-[#ECEBE6] bg-white xl:hidden">
              <div className="flex-1 px-5 py-2 sm:px-8">
                {nav.map(([href, label], i) => (
                  <motion.a key={href} href={href} onClick={() => setMenuOpen(false)} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.04 * i }} className="flex items-center justify-between border-b border-[#ECEBE6] py-4 text-xl font-medium">
                    {label}<FeatureIcon name="arrow-right" className="h-5 w-5 text-[#6F6B63]" />
                  </motion.a>
                ))}
              </div>
              <div className="border-t border-[#ECEBE6] bg-white px-5 pb-6 pt-4 sm:px-8">
                <div className={`grid gap-3 ${userName ? "grid-cols-1" : "grid-cols-2"}`}>
                  {!userName && <Link href="/login" onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#0A0703] px-4 py-3.5 text-[15px] font-semibold">{t("navLogin")}</Link>}
                  <Link href={ctaHref} onClick={() => setMenuOpen(false)} className="inline-flex items-center justify-center gap-1.5 truncate rounded-full px-4 py-3.5 text-[15px] font-semibold text-[#0A0703]" style={{ background: LIME }}><span className="truncate">{userName || t("navCreateShort")}</span><FeatureIcon name="arrow" className="h-4 w-4 shrink-0" /></Link>
                </div>
                <div className="mt-4 flex justify-center gap-2">
                  {(["fr", "en", "ar"] as const).map((l) => (
                    <button key={l} type="button" onClick={() => setLocale(l)} className={`rounded-full px-4 py-1.5 text-xs font-semibold uppercase ${locale === l ? "bg-[#0A0703] text-[#D7FF08]" : "border border-[#ECEBE6]"}`}>{l}</button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>


      {/* hero */}
      <section className="relative overflow-hidden bg-[#F7F6F2] px-5 pt-32 sm:px-8 lg:pt-40">
        <div className="mx-auto max-w-[1360px] text-center">
          <motion.div className="flex justify-center" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Eyebrow>{t("heroEyebrowPro")}</Eyebrow>
          </motion.div>
          <h1 className="mt-7 text-[clamp(2.7rem,8vw,6rem)] font-medium leading-[1.04] tracking-[-0.05em]">
            <motion.span className="inline-block" initial={reduce ? false : { opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>{t("heroTitleA")}</motion.span>{" "}
            <motion.span className="inline-block" initial={reduce ? false : { opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              <Highlight>{t("heroTitleB")}</Highlight>
            </motion.span>
          </h1>
          <motion.p className="mx-auto mt-8 max-w-2xl text-lg leading-8 text-[#5E5A52]" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.45 }}>{t("heroDescription")}</motion.p>
          <motion.div className="mt-9 flex flex-wrap justify-center gap-3" initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.6 }}>
            <PillLink href={ctaHref} variant="lime">{t("navCreateShort")} <FeatureIcon name="arrow-right" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></PillLink>
            <PillLink href="#demo" variant="outline">{t("heroSeeDemo")}</PillLink>
          </motion.div>
          <HeroCards />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-24 h-[420px] w-[420px] rounded-full opacity-[.16] blur-3xl" style={{ background: "#0135B4" }} />
      </section>

      {/* activité connectée */}
      <section id="experience" className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-[1360px] items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>{t("platformPresentation")}</Eyebrow>
            <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem]">{t("connectedActivity")}</h2>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#5E5A52]">{t("connectedDesc")}</p>
            <ul className="mt-8 space-y-4">
              {[t("profileOneScan"), t("centralizedContactsTeam"), t("interactionInsights")].map((item, i) => (
                <motion.li key={item} initial={reduce ? false : { opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.1 }} className="flex items-center gap-3 text-[15px] font-medium">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: LIME }}><FeatureIcon name="check" className="h-4 w-4" /></span>{item}
                </motion.li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-4">
              {tiles.map((tile, i) => (
                <motion.div key={tile.label} whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className={`rounded-[28px] border border-[#ECEBE6] bg-[#F7F6F2] p-6 ${i % 2 ? "mt-8" : ""}`}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: LIME }}><FeatureIcon name={tile.icon} /></span>
                  <p className="mt-10 text-lg font-semibold leading-snug tracking-tight">{tile.label}</p>
                </motion.div>
              ))}
              <div className="col-span-2 flex items-center justify-between rounded-[28px] bg-[#0A0703] px-7 py-6 text-white">
                <div><p className="text-xs font-medium uppercase tracking-[.16em] text-white/50">{t("platformModules")}</p><p className="mt-1 text-xl font-semibold tracking-tight">{t("evolvingPlatform")}</p></div>
                <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }} className="flex h-12 w-12 items-center justify-center rounded-full text-[#0A0703]" style={{ background: LIME }}><FeatureIcon name="spark" /></motion.span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* écosystème */}
      <section id="solutions" className="bg-[#F7F6F2] px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-[1360px]">
          <Reveal className="mx-auto max-w-3xl text-center">
            <Eyebrow center>{t("ecosystemEyebrow")}</Eyebrow>
            <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem]">{t("ecosystemTitle")}</h2>
            <p className="mt-6 text-lg leading-8 text-[#5E5A52]">{t("ecosystemDesc")}</p>
          </Reveal>
          <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.number} delay={(i % 3) * 0.08}>
                <motion.article whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 280, damping: 22 }} className="group flex h-full flex-col rounded-[28px] border border-[#ECEBE6] bg-white p-7">
                  <div className="flex items-start justify-between">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110" style={{ background: LIME }}><FeatureIcon name={f.icon} className="h-7 w-7" /></span>
                    <span className="rounded-full border border-[#ECEBE6] px-3 py-1 text-xs font-semibold text-[#6F6B63]">{f.number}</span>
                  </div>
                  <h3 className="mt-8 text-2xl font-semibold tracking-tight">{f.title}</h3>
                  <p className="mt-3 flex-1 leading-7 text-[#5E5A52]">{f.description}</p>
                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#ECEBE6] pt-5">
                    <span className="text-sm font-medium text-[#6F6B63]">{f.detail}</span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0A0703] transition-colors duration-300 group-hover:bg-[#0A0703] group-hover:text-[#D7FF08]"><FeatureIcon name="arrow" className="h-4 w-4" /></span>
                  </div>
                </motion.article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* comment ça marche */}
      <section id="fonctionnement" className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-[1360px]">
          <Reveal className="mx-auto max-w-3xl text-center">
            <Eyebrow center>{t("navHow")}</Eyebrow>
            <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem]">{t("journeyTitle")} <Highlight>{t("journeyEnd")}</Highlight></h2>
            <p className="mt-6 text-lg leading-8 text-[#5E5A52]">{t("journeyIntro")}</p>
          </Reveal>
          <div className="relative mt-16 grid gap-10 md:grid-cols-3">
            <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-8 hidden border-t-2 border-dashed border-[#0A0703]/20 md:block" />
            {steps.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.12} className="relative text-center">
                <motion.div whileHover={{ scale: 1.08, rotate: -6 }} className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#0A0703] text-xl font-semibold text-white">
                  {i + 1}
                  <span className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full text-[#0A0703] ring-4 ring-white" style={{ background: LIME }}><FeatureIcon name={s.icon} className="h-4 w-4" /></span>
                </motion.div>
                <h3 className="mt-7 text-2xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mx-auto mt-3 max-w-xs leading-7 text-[#5E5A52]">{s.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* démo */}
      <section id="demo" className="px-5 pb-20 sm:px-8 lg:pb-28">
        <Reveal>
          <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-[40px] bg-[#0A0703] px-6 py-16 text-white sm:px-14 lg:py-24">
            <motion.div aria-hidden="true" className="absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/10" animate={reduce ? undefined : { scale: [1, 1.08, 1] }} transition={{ duration: 8, repeat: Infinity }} />
            <motion.div aria-hidden="true" className="absolute -bottom-32 left-1/3 h-96 w-96 rounded-full border border-white/10" animate={reduce ? undefined : { scale: [1.05, 1, 1.05] }} transition={{ duration: 9, repeat: Infinity }} />
            <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_.9fr]">
              <div>
                <p className="flex items-center gap-2.5 text-[13px] font-semibold uppercase tracking-[.14em]"><span className="h-2.5 w-2.5 rounded-full" style={{ background: LIME }} />{t("discoverTouch")}</p>
                <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem]">{t("betterShowcase")}</h2>
                <p className="mt-6 max-w-xl text-lg leading-8 text-white/65">{t("betterShowcaseDesc")}</p>
                <div className="mt-9"><PillLink href={ctaHref} variant="lime">{t("navCreateShort")} <FeatureIcon name="arrow-right" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></PillLink></div>
              </div>
              <div className="flex justify-center">
                <div className="relative">
                  <motion.span aria-hidden="true" className="absolute inset-0 rounded-full" style={{ background: LIME }} animate={reduce ? undefined : { scale: [1, 1.6], opacity: [0.45, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }} />
                  <motion.a href={ctaHref} aria-label={t("heroSeeDemo")} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.95 }} className="relative flex h-28 w-28 items-center justify-center rounded-full text-[#0A0703] sm:h-36 sm:w-36" style={{ background: LIME }}>
                    <FeatureIcon name="play" className="h-10 w-10 translate-x-0.5" />
                  </motion.a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* tarifs */}
      <section id="tarifs" className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto max-w-[1360px]">
          <Reveal className="mx-auto max-w-3xl text-center">
            <Eyebrow center>{t("nfcPricing")}</Eyebrow>
            <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-[3.4rem]">{t("chooseCard")}</h2>
            <p className="mt-6 text-lg leading-8 text-[#5E5A52]">{t("cardPriceDesc")}</p>
          </Reveal>

          {/* desktop / tablet : tableau comparatif */}
          <Reveal className="mt-14 hidden md:block">
            <div className="grid" style={{ gridTemplateColumns: "minmax(170px,1.15fr) repeat(4, minmax(0,1fr))" }}>
              <div />
              {tablePlans.map((p) => (
                <div key={p.name} className={`px-2 pb-6 pt-8 text-center ${p.highlight ? "rounded-t-[28px] bg-[#0A0703] text-white" : ""}`}>
                  <motion.div whileHover={reduce ? undefined : { y: -6, rotate: -2 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="mx-auto mb-5 aspect-[1.586/1] w-full max-w-[250px] [perspective:900px]">
                    <div style={{ transform: "rotateY(-14deg) rotateX(6deg) rotateZ(-3deg)" }} className="h-full w-full"><InteractiveNfcCard title={p.name} size="pricing" cardType={p.cardType} /></div>
                  </motion.div>
                  {p.highlight && <span className="mb-2 inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0A0703]" style={{ background: LIME }}>{t("popular")}</span>}
                  <p className="text-xl font-semibold tracking-tight">{p.name}</p>
                  <p className="mt-1 text-[2rem] font-semibold tracking-[-0.03em]">{p.price}</p>
                </div>
              ))}
              {tableRows.map((row) => (
                <div key={row.label} className="contents">
                  <div className="flex items-center border-t border-[#ECEBE6] py-4 pr-4 text-[15px] font-medium">{row.label}</div>
                  {row.values.map((v, i) => (
                    <div key={i} className={`flex items-center justify-center border-t py-4 ${tablePlans[i].highlight ? "border-white/10 bg-[#0A0703] text-white" : "border-[#ECEBE6]"}`}>
                      {v ? <span className="flex h-6 w-6 items-center justify-center rounded-full text-[#0A0703]" style={{ background: LIME }}><FeatureIcon name="check" className="h-3.5 w-3.5" /></span> : <span className="opacity-30">—</span>}
                    </div>
                  ))}
                </div>
              ))}
              <div className="border-t border-[#ECEBE6]" />
              {tablePlans.map((p) => (
                <div key={p.name} className={`flex items-start justify-center px-3 pb-8 pt-6 ${p.highlight ? "rounded-b-[28px] bg-[#0A0703]" : "border-t border-[#ECEBE6]"}`}>
                  <PillLink href="/demande" variant={p.highlight ? "lime" : "outline"} className="!px-5 !py-3 !text-sm">{t("choosePlan")} <FeatureIcon name="arrow" className="h-4 w-4" /></PillLink>
                </div>
              ))}
            </div>
          </Reveal>

          {/* mobile : une carte par offre */}
          <div className="mt-12 grid gap-5 md:hidden">
            {tablePlans.map((p) => (
              <Reveal key={p.name}>
                <article className={`rounded-[28px] p-6 ${p.highlight ? "bg-[#0A0703] text-white" : "border border-[#ECEBE6] bg-white"}`}>
                  <div className="mx-auto mb-5 aspect-[1.586/1] w-full max-w-[260px] [perspective:900px]"><div style={{ transform: "rotateY(-12deg) rotateX(5deg) rotateZ(-3deg)" }} className="h-full w-full"><InteractiveNfcCard title={p.name} size="pricing" cardType={p.cardType} /></div></div>
                  <div className="flex items-baseline justify-between gap-3"><h3 className="text-2xl font-semibold tracking-tight">{p.name}</h3>{p.highlight && <span className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0A0703]" style={{ background: LIME }}>{t("popular")}</span>}</div>
                  <p className="mt-1 text-4xl font-semibold tracking-[-0.03em]">{p.price}</p>
                  <ul className="mt-5 space-y-2.5">
                    {tableRows.filter((r) => r.values[p.index]).map((r) => (
                      <li key={r.label} className="flex items-start gap-2.5 text-sm"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#0A0703]" style={{ background: LIME }}><FeatureIcon name="check" className="h-3 w-3" /></span>{r.label}</li>
                    ))}
                  </ul>
                  <div className="mt-6"><PillLink href="/demande" variant={p.highlight ? "lime" : "outline"} className="w-full">{t("choosePlan")} <FeatureIcon name="arrow" className="h-4 w-4" /></PillLink></div>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-10 text-center text-sm leading-6 text-[#6F6B63]">{t("pricingNote")}</p>
        </div>
      </section>

      {/* faq */}
      <section id="faq" className="px-5 py-20 sm:px-8 lg:py-28">
        <div className="mx-auto grid max-w-[1360px] gap-12 lg:grid-cols-[.8fr_1.2fr]">
          <Reveal>
            <Eyebrow>{t("faqTitle")}</Eyebrow>
            <h2 className="mt-6 text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-5xl">{t("faqSubtitle")}</h2>
            <p className="mt-6 max-w-md text-lg leading-8 text-[#5E5A52]">{t("faqDesc")}</p>
          </Reveal>
          <div className="divide-y divide-[#ECEBE6] border-y border-[#ECEBE6]">
            {faqs.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? null : i)} className="flex w-full items-center justify-between gap-6 py-6 text-start text-lg font-semibold tracking-tight">
                    {f.q}
                    <motion.span animate={{ rotate: open ? 180 : 0 }} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${open ? "text-[#0A0703]" : "border border-[#0A0703]"}`} style={open ? { background: LIME } : undefined}>
                      <FeatureIcon name={open ? "minus" : "plus"} className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
                        <p className="max-w-2xl pb-6 leading-7 text-[#5E5A52]">{f.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* cta final */}
      <section className="px-5 pb-20 sm:px-8 lg:pb-28">
        <Reveal>
          <div className="relative mx-auto max-w-[1360px] overflow-hidden rounded-[40px] bg-[#0A0703] px-6 py-16 text-center text-white sm:px-14 lg:py-24">
            <motion.div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[.12]" style={{ background: LIME }} animate={reduce ? undefined : { scale: [1, 1.12, 1] }} transition={{ duration: 8, repeat: Infinity }} />
            <div className="relative">
              <h2 className="mx-auto max-w-3xl text-4xl font-medium leading-[1.05] tracking-[-0.04em] sm:text-6xl">{t("finalTitle")} <span style={{ color: LIME }}>{t("finalLead")}</span></h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-white/65">{t("finalDesc")}</p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <PillLink href={ctaHref} variant="lime">{t("navCreate")} <FeatureIcon name="arrow" className="h-4 w-4" /></PillLink>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* footer */}
      <footer className="border-t border-[#ECEBE6] px-5 py-14 sm:px-8">
        <div className="mx-auto grid max-w-[1360px] gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5"><img src="/brand/touchcard-mark.svg" alt="" className="h-10 w-10 object-contain" /><span className="text-xl font-bold tracking-tight">TouchCard</span></Link>
            <p className="mt-5 max-w-xs text-sm leading-7 text-[#5E5A52]">{t("footerDesc")}</p>
          </div>
          <div><h3 className="text-sm font-semibold">{t("footerPlatformHeading")}</h3><ul className="mt-4 space-y-3 text-sm text-[#5E5A52]"><li><a className="hover:text-[#0A0703]" href="#solutions">{t("footerFeatures")}</a></li><li><a className="hover:text-[#0A0703]" href="#tarifs">{t("navPricing")}</a></li><li><a className="hover:text-[#0A0703]" href="#faq">{t("navFaq")}</a></li></ul></div>
          <div><h3 className="text-sm font-semibold">{t("footerDiscover")}</h3><ul className="mt-4 space-y-3 text-sm text-[#5E5A52]"><li><a className="hover:text-[#0A0703]" href="#fonctionnement">{t("navHow")}</a></li><li><a className="hover:text-[#0A0703]" href="#demo">{t("footerDemo")}</a></li><li><Link className="hover:text-[#0A0703]" href="/login">{t("navLogin")}</Link></li></ul></div>
          <div><h3 className="text-sm font-semibold">{t("footerWorkspace")}</h3><p className="mt-4 text-sm leading-7 text-[#5E5A52]">{t("footerCTA")}</p><div className="mt-4"><PillLink href="/demande" variant="lime">{t("navCreateShort")}</PillLink></div></div>
        </div>
        <div className="mx-auto mt-12 flex max-w-[1360px] flex-col gap-2 border-t border-[#ECEBE6] pt-6 text-xs text-[#6F6B63] md:flex-row md:items-center md:justify-between"><span>{t("copyright")}</span><span>{t("footerTagline")}</span></div>
      </footer>
    </main>
  );
}
