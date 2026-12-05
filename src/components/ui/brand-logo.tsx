import Link from "next/link";

type Tone = "light" | "dark";

/** Logo TouchCard (lime + noir). `tone="dark"` pour les fonds noirs, `light` (défaut) pour les fonds blancs ou lime. */
export function BrandMark({ tone = "light", className = "h-10 w-10", alt = "" }: { tone?: Tone; className?: string; alt?: string }) {
  return <img src={tone === "dark" ? "/brand/touchcard-mark-dark.svg" : "/brand/touchcard-mark.svg"} alt={alt} className={`object-contain ${className}`} />;
}

/** Logo + nom « TouchCard Business », avec lien vers l'accueil par défaut. */
export function BrandLogo({ tone = "light", href = "/", showBusiness = true, className = "" }: { tone?: Tone; href?: string | null; showBusiness?: boolean; className?: string }) {
  const content = (
    <>
      <BrandMark tone={tone} className="h-9 w-9" />
      <span className={`text-lg font-bold tracking-tight ${tone === "dark" ? "text-white" : "text-ink"}`}>
        TouchCard{showBusiness && <span className={`font-medium ${tone === "dark" ? "text-white/60" : "text-muted-2"}`}> Business</span>}
      </span>
    </>
  );
  const cls = `inline-flex items-center gap-2.5 ${className}`;
  return href ? <Link href={href} aria-label="TouchCard Business, accueil" className={cls}>{content}</Link> : <span className={cls}>{content}</span>;
}
