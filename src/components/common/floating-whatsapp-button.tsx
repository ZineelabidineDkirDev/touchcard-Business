"use client";

import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/contact";

// Placé uniquement sur l'accueil et la page Devenir client (pas dans les espaces ni sur les cartes des clients).

export function FloatingWhatsAppButton() {
  const number = WHATSAPP_NUMBER;
  // Sur téléphone, la bulle n'apparaît qu'après le premier écran pour ne pas cacher le texte d'accueil.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const update = () => setShown(window.innerWidth >= 640 || window.scrollY > window.innerHeight * 0.8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  if (!number) return null;

  const message = encodeURIComponent("Bonjour TouchCard, je souhaite obtenir des informations sur vos cartes NFC.");
  return (
    <a
      href={`https://wa.me/${number}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter TouchCard sur WhatsApp"
      aria-hidden={!shown}
      tabIndex={shown ? undefined : -1}
      className={`fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-[80] inline-flex h-14 w-14 items-center justify-center gap-3 rounded-full bg-[#25D366] text-sm font-extrabold text-white shadow-[0_12px_35px_rgba(37,211,102,.35)] transition-[opacity,transform] duration-300 hover:-translate-y-1 ${shown ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0"} hover:bg-[#1ebe5d] focus:outline-none focus:ring-4 focus:ring-[#D7FF08] sm:bottom-5 sm:right-5 sm:h-auto sm:w-auto sm:px-5 sm:py-4`}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-7 w-7 sm:h-6 sm:w-6">
        <path d="M20.52 3.48A11.82 11.82 0 0 0 12.08 0C5.53 0 .2 5.33.2 11.88c0 2.09.55 4.13 1.6 5.93L.1 24l6.35-1.67a11.9 11.9 0 0 0 5.63 1.43h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.17-1.23-6.15-3.45-8.4ZM12.09 21.74h-.01a9.88 9.88 0 0 1-5.03-1.38l-.36-.21-3.77.99 1.01-3.68-.23-.38a9.85 9.85 0 0 1-1.51-5.2c0-5.44 4.43-9.87 9.89-9.87 2.64 0 5.12 1.03 6.98 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.43 9.88-9.86 9.88Zm5.42-7.4c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.8-1.49-1.78-1.66-2.08-.18-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/>
      </svg>
      <span className="hidden sm:inline">Parler sur WhatsApp</span>
    </a>
  );
}
