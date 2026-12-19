"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { saveAdminPreferences } from "@/app/actions/admin-settings";
import { CARD_LABELS } from "@/lib/admin/request-status";
import { lookOf } from "@/lib/admin/card-look";
import { DELAY_OPTIONS, type AdminSettings } from "@/lib/admin/settings";
import { signOut } from "@/app/actions/auth";
import { LEGAL } from "@/lib/legal";

const TOGGLES: [keyof AdminSettings["notify"], string, string][] = [
  ["req", "Nouvelle demande client", "Dès qu’un formulaire /demande est envoyé"],
  ["pay", "Paiement reçu", "Quand un client règle sa carte"],
  ["design", "Design à valider", "Quand un client choisit ou modifie un modèle"],
  ["daily", "Résumé quotidien", "Un e-mail chaque matin à 8 h"],
  ["wa", "Alertes WhatsApp", "Recevoir aussi ces alertes sur WhatsApp"],
];
const field = "h-[46px] w-full rounded-[14px] border-[1.5px] border-[#E2E0D8] bg-white px-3.5 text-[15px] font-medium outline-none transition focus:border-[#0A0703] focus:ring-4 focus:ring-[#D7FF08]/60";
const panel = "rounded-[28px] border border-[#ECEBE6] bg-white p-5 sm:p-6";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#0A0703] px-6 text-[15px] font-semibold text-white transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-60">
      {pending && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-[#D7FF08]" />}
      {pending ? "Enregistrement…" : "Enregistrer"}
    </button>
  );
}

export function AdminPreferences({ settings, email, name, lastSignIn, notice }: {
  settings: AdminSettings; email: string; name: string; lastSignIn: string; notice: { tone: "ok" | "error"; text: string } | null;
}) {
  const [notify, setNotify] = useState(settings.notify);
  const [delay, setDelay] = useState(settings.creationDelayHours);
  const initials = name.split(/[\s@.]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "TC";

  return (
    <form action={saveAdminPreferences} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold leading-tight tracking-[-0.035em]">Préférences</h1><p className="mt-1.5 text-base text-[#5E5A52]">Réglages de l’espace admin : alertes, paiement WhatsApp, tarifs et compte.</p></div>
        <SaveButton />
      </div>

      {notice && <p role={notice.tone === "error" ? "alert" : "status"} className={`rounded-2xl border-[1.5px] px-4 py-3 text-sm ${notice.tone === "ok" ? "border-[#D7FF08] bg-[#FBFFE6]" : "border-[#F3C3B8] bg-[#FFF1EE] text-[#9A2A12]"}`}>{notice.text}</p>}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section className={panel}>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Notifications</h2>
            <p className="mb-3.5 mt-1 text-sm text-[#6F6B63]">Ce qui vous est signalé par e-mail et sur WhatsApp.</p>
            <div>
              {TOGGLES.map(([id, label, note]) => {
                const on = notify[id];
                return (
                  <div key={id} className="flex items-center justify-between gap-4 border-t border-[#F0EFEA] py-3.5">
                    <div className="min-w-0"><div className="text-[15px] font-semibold">{label}</div><div className="text-[13px] text-[#6F6B63]">{note}</div></div>
                    {on && <input type="hidden" name={`notify_${id}`} value="on" />}
                    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => setNotify({ ...notify, [id]: !on })}
                      className={`flex h-[30px] w-[52px] flex-none rounded-full p-[3px] transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#D7FF08]/70 ${on ? "bg-[#0A0703]" : "bg-[#E2E0D8]"}`}>
                      <span className={`h-6 w-6 rounded-full transition-transform duration-200 ${on ? "translate-x-[22px] bg-[#D7FF08]" : "bg-white"}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`${panel} grid gap-4`}>
            <div><h2 className="text-xl font-semibold tracking-[-0.02em]">Paiement par WhatsApp</h2><p className="mt-1 text-sm text-[#6F6B63]">Le lien de paiement est envoyé depuis ce numéro avec le message ci-dessous.</p></div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className="grid gap-1.5 text-[13px] font-semibold">Numéro WhatsApp Business<input name="whatsapp_number" defaultValue={settings.whatsappNumber} placeholder="+212 6 00 00 00 00" inputMode="tel" className={field} /></label>
              <label className="grid gap-1.5 text-[13px] font-semibold">Relance automatique après
                <select name="remind_after" defaultValue={String(settings.remindAfterHours)} className={field}>
                  <option value="24">24 heures</option><option value="48">48 heures</option><option value="72">72 heures</option><option value="0">Jamais</option>
                </select>
              </label>
            </div>
            <label className="grid gap-1.5 text-[13px] font-semibold">Message type
              <textarea name="message_template" rows={4} maxLength={1000} defaultValue={settings.messageTemplate}
                className="resize-y rounded-2xl border-[1.5px] border-[#E2E0D8] px-3.5 py-3 text-sm font-normal leading-[1.55] outline-none transition focus:border-[#0A0703] focus:ring-4 focus:ring-[#D7FF08]/60" />
            </label>
            <div className="flex flex-wrap gap-1.5">{["{prénom}", "{numéro}", "{montant}", "{lien}"].map((v) => <span key={v} className="rounded-full bg-[#F4F3EE] px-2.5 py-1 font-mono text-xs font-semibold">{v}</span>)}</div>
          </section>

          <section className={panel}>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Tarifs des cartes</h2>
            <p className="mb-4 mt-1 text-sm text-[#6F6B63]">Affichés sur l’accueil, « Devenir client » et les CGV, et utilisés pour le montant envoyé au client.</p>
            <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
              {Object.keys(CARD_LABELS).map((type) => {
                const look = lookOf(type);
                return (
                  <div key={type} className="flex flex-col gap-3 rounded-[20px] border border-[#ECEBE6] p-3.5">
                    <div className="flex aspect-[1.586] flex-col justify-between rounded-xl p-3" style={{ background: look.bg, color: look.fg, boxShadow: look.shadow }}><img src={look.logo} alt="" className="h-5 w-5" /><span className="text-[9px] tracking-[.18em] opacity-75">{look.kind}</span></div>
                    <div className="text-[15px] font-semibold">{CARD_LABELS[type]}</div>
                    <label className="flex h-[46px] items-center gap-2 rounded-[14px] border-[1.5px] border-[#E2E0D8] px-3.5 focus-within:border-[#0A0703]">
                      <input name={`price_${type}`} type="number" min={1} step={1} required defaultValue={settings.prices[type]} aria-label={`Prix ${CARD_LABELS[type]}`} className="w-full min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
                      <span className="text-[13px] font-semibold text-[#6F6B63]">DH</span>
                    </label>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#ECEBE6] p-3.5">
              <div className="min-w-0 flex-[1_1_220px]">
                <div className="text-[15px] font-semibold">Carte supplémentaire</div>
                <p className="mt-0.5 text-[13px] text-[#6F6B63]">Ajouté pour chaque carte en plus de la première, même profil.</p>
              </div>
              <label className="flex h-[46px] w-[150px] items-center gap-2 rounded-[14px] border-[1.5px] border-[#E2E0D8] px-3.5 focus-within:border-[#0A0703]">
                <input name="extra_card_price" type="number" min={0} step={1} required defaultValue={settings.extraCardPrice} aria-label="Prix d’une carte supplémentaire" className="w-full min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
                <span className="whitespace-nowrap text-[13px] font-semibold text-[#6F6B63]">DH</span>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#ECEBE6] p-3.5">
              <div className="min-w-0 flex-[1_1_220px]">
                <div className="text-[15px] font-semibold">Renouvellement annuel de l’espace</div>
                <p className="mt-0.5 text-[13px] text-[#6F6B63]">Cartes E-Business et Personnalisée, à partir de la 2e année.</p>
              </div>
              <label className="flex h-[46px] w-[150px] items-center gap-2 rounded-[14px] border-[1.5px] border-[#E2E0D8] px-3.5 focus-within:border-[#0A0703]">
                <input name="renewal_price" type="number" min={1} step={1} required defaultValue={settings.renewalPrice} aria-label="Prix du renouvellement annuel" className="w-full min-w-0 flex-1 bg-transparent text-base font-semibold outline-none" />
                <span className="whitespace-nowrap text-[13px] font-semibold text-[#6F6B63]">DH / an</span>
              </label>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <section className="grid gap-3.5 rounded-[28px] bg-[#0A0703] p-5 text-white sm:p-6">
            <div><h2 className="text-xl font-semibold tracking-[-0.02em]">Délai de création de l’espace</h2><p className="mt-1 text-sm text-white/65">Délai annoncé au client après le paiement, repris dans les CGV. La livraison de la carte reste de {LEGAL.deliveryDelay}.</p></div>
            <input type="hidden" name="creation_delay" value={delay} />
            <div role="radiogroup" aria-label="Délai de création" className="grid grid-cols-3 gap-1.5 rounded-[18px] bg-[#1D1A16] p-[5px]">
              {DELAY_OPTIONS.map((h) => (
                <button key={h} type="button" role="radio" aria-checked={delay === h} onClick={() => setDelay(h)}
                  className={`h-10 rounded-[14px] text-sm font-semibold transition-colors ${delay === h ? "bg-[#D7FF08] text-[#0A0703]" : "text-white/80 hover:bg-white/10"}`}>{h} h</button>
              ))}
            </div>
            <div className="text-[13px] text-[#D7FF08]">Message client : « Votre espace sera prêt sous {delay} h. Votre carte NFC sera livrée en {LEGAL.deliveryDelay}. »</div>
          </section>

          <section className={`${panel} grid gap-3.5`}>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Compte</h2>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-[52px] w-[52px] flex-none items-center justify-center rounded-full bg-[#D7FF08] text-[17px] font-bold">{initials}</span>
              <div className="min-w-0"><div className="truncate text-base font-semibold">{name || "Administrateur"}</div><div className="truncate text-[13px] text-[#6F6B63]">{email}</div></div>
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
              <dt className="text-[#6F6B63]">Rôle</dt><dd><span className="rounded-full bg-[#0A0703] px-[9px] py-0.5 text-xs font-bold text-[#D7FF08]">Super admin</span></dd>
              <dt className="text-[#6F6B63]">Dernière connexion</dt><dd className="font-medium">{lastSignIn}</dd>
            </dl>
            <a href="/forgot-password" className="inline-flex h-[46px] items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold transition hover:-translate-y-0.5 hover:border-[#0A0703]">Changer le mot de passe</a>
            <button type="submit" formAction={signOut} formNoValidate className="inline-flex h-[46px] items-center justify-center rounded-full border-[1.5px] border-[#E2E0D8] text-sm font-semibold text-[#9A2A12] transition hover:-translate-y-0.5 hover:border-[#9A2A12]">Se déconnecter</button>
          </section>
        </div>
      </div>
    </form>
  );
}
