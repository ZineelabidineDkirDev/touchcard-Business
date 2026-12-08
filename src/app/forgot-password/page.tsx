import { Suspense } from "react";
import { connection } from "next/server";
import { ForgotPasswordView } from "@/components/auth/auth-pages";

// L'adresse e-mail de support est lue à chaque visite (variable Vercel), pas figée à la compilation.
async function WithSupportEmail() {
  await connection();
  // Accès par nom calculé : Next.js ne remplace pas la valeur à la compilation.
  const env = process.env as Record<string, string | undefined>;
  const supportEmail = (env["NEXT_PUBLIC_" + "SUPPORT_EMAIL"] || env["SUPPORT_EMAIL"] || "").trim();
  return <ForgotPasswordView supportEmail={supportEmail} />;
}

export default function ForgotPasswordPage() {
  return <Suspense fallback={<ForgotPasswordView />}><WithSupportEmail /></Suspense>;
}
