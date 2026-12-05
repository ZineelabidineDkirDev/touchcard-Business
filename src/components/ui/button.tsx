import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "ink" | "lime" | "outline" | "ghost" | "whatsapp";
export type ButtonSize = "sm" | "md" | "lg";

const base = "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[transform,background-color,border-color,color] duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0";

const variants: Record<ButtonVariant, string> = {
  ink: "bg-ink text-white hover:bg-ink-hover",
  lime: "bg-lime-brand text-ink hover:bg-lime-brand-hover",
  outline: "border-[1.5px] border-ink bg-white text-ink hover:bg-paper",
  ghost: "bg-transparent text-ink hover:bg-paper",
  whatsapp: "bg-[#25D366] text-white hover:bg-[#1EBE5D]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-12 px-6 text-[15px]",
  lg: "h-14 px-8 text-base",
};

export function buttonClasses(variant: ButtonVariant = "ink", size: ButtonSize = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; children: ReactNode; className?: string };

/** Bouton de la charte. Par défaut : noir, texte blanc. */
export function Button({ variant = "ink", size = "md", className = "", children, type = "button", ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...rest}>{children}</button>;
}

/** Lien qui a l'apparence d'un bouton de la charte. */
export function ButtonLink({ href, variant = "ink", size = "md", className = "", children, ...rest }: Common & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const cls = buttonClasses(variant, size, className);
  if (/^(https?:|mailto:|tel:)/.test(href)) return <a href={href} className={cls} {...rest}>{children}</a>;
  return <Link href={href} className={cls} {...rest}>{children}</Link>;
}
