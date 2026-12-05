"use client";

import { useState, useTransition } from "react";
import { resetProspectClientPassword } from "@/app/actions/prospects";

export function AdminResetPasswordButton({ requestId }: { requestId: string }) {
  const [busy, startTransition] = useTransition();
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  function reset() {
    if (!window.confirm("Générer un nouveau mot de passe provisoire ? L'ancien mot de passe cessera immédiatement de fonctionner et l'accès client sera reverrouillé.")) return;
    setError("");
    setTemporaryPassword("");
    setCopied(false);
    startTransition(async () => {
      const result = await resetProspectClientPassword(requestId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTemporaryPassword(result.temporaryPassword);
    });
  }

  async function copyPassword() {
    if (!temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
    } catch {
      setError("La copie automatique a échoué. Sélectionnez le mot de passe pour le copier.");
    }
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={reset} disabled={busy} className="inline-flex h-12 w-full items-center justify-center rounded-full border-[1.5px] border-dashed border-[#E2E0D8] bg-white px-5 text-sm font-semibold text-[#5E5A52] transition hover:-translate-y-0.5 hover:border-[#0A0703] hover:text-[#0A0703] disabled:opacity-50">
        {busy ? "Génération..." : "Réinitialiser le mot de passe"}
      </button>
      {error && <p role="alert" className="rounded-xl bg-[#FFF1EE] p-3 text-xs text-[#9A2A12]">{error}</p>}
      {temporaryPassword && (
        <div className="rounded-[20px] border-[1.5px] border-[#D7FF08] bg-[#FBFFE6] p-3.5">
          <p className="text-xs font-bold">Mot de passe provisoire — affiché une seule fois</p>
          <code className="mt-2 block break-all rounded-xl bg-white p-3 font-mono text-sm font-bold">{temporaryPassword}</code>
          <button type="button" onClick={copyPassword} className="mt-2 h-9 rounded-full bg-[#0A0703] px-4 text-xs font-semibold text-white">{copied ? "Copié ✓" : "Copier le mot de passe"}</button>
          <p className="mt-2 text-xs leading-5 text-[#5E5A52]">Vérifiez l'identité du client par téléphone avant de lui communiquer ce mot de passe. Il devra en choisir un nouveau à sa prochaine connexion.</p>
        </div>
      )}
    </div>
  );
}
