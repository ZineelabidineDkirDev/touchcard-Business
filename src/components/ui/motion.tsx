"use client";

import { motion, useReducedMotion, type HTMLMotionProps, type Variants } from "framer-motion";
import type { ReactNode } from "react";

/** Courbe commune à toutes les animations de la charte. */
export const EASE = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.5, ease: EASE } },
};

export const pop: Variants = {
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 420, damping: 22 } },
};

type RevealProps = { children: ReactNode; delay?: number; className?: string; variants?: Variants; once?: boolean } & Omit<HTMLMotionProps<"div">, "children" | "variants">;

/** Fait apparaître son contenu quand il entre dans l'écran. Respecte « réduire les animations ». */
export function Reveal({ children, delay = 0, className, variants = fadeUp, once = true, ...rest }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={variants} initial="hidden" whileInView="show" viewport={{ once, amount: 0.2 }} transition={{ delay }} {...rest}>
      {children}
    </motion.div>
  );
}

/** Conteneur qui anime ses <StaggerItem> l'un après l'autre. */
export function Stagger({ children, className, gap = 0.08, once = true, as = "div" }: { children: ReactNode; className?: string; gap?: number; once?: boolean; as?: "div" | "ul" | "ol" | "section" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  if (reduce) { const Plain = as; return <Plain className={className}>{children}</Plain>; }
  return (
    <Tag className={className} initial="hidden" whileInView="show" viewport={{ once, amount: 0.15 }} variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}>
      {children}
    </Tag>
  );
}

export function StaggerItem({ children, className, variants = fadeUp, as = "div" }: { children: ReactNode; className?: string; variants?: Variants; as?: "div" | "li" | "article" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  if (reduce) { const Plain = as; return <Plain className={className}>{children}</Plain>; }
  return <Tag className={className} variants={variants}>{children}</Tag>;
}

/** Petit effet au survol et au clic pour les cartes cliquables. */
export function HoverLift({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return <motion.div className={className} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={{ type: "spring", stiffness: 400, damping: 28 }}>{children}</motion.div>;
}
