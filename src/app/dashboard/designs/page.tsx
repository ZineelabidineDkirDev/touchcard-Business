import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPlatformSuperAdmin } from "@/lib/auth/platform-admin";
import { reviewCardDesignRequest } from "@/app/actions/cards";

const STATUS: Record<string, [string, string]> = {
  pending: ["En attente", "bg-[#D7FF08] text-[#0A0703]"],
  approved: ["Validé", "bg-[#E9F9EE] text-[#106B33]"],
  rejected: ["Refusé", "bg-[#F4F3EE] text-[#8C887E]"],
  revision_requested: ["Modification demandée", "bg-[#EEF2FF] text-[#0135B4]"],
};

export default async function DesignRequestsPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!isPlatformSuperAdmin(user.email)) redirect("/dashboard");

  const { data: designRequests } = await supabase.from("card_design_requests")
    .select("id,user_id,organization_id,template_id,card_type,notes,status,created_at")
    .order("created_at", { ascending: false }).limit(50);

  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-[clamp(30px,3.2vw,42px)] font-semibold tracking-[-0.035em]">Validation des designs</h1><p className="mt-1.5 text-base text-[#5E5A52]">Les clients choisissent un design compatible. Aucune carte n’est publiée automatiquement.</p></div>
      <div className="grid gap-3.5">
        {(designRequests ?? []).map((request) => {
          const [label, tone] = STATUS[request.status] ?? [request.status, "bg-[#F4F3EE] text-[#3D3A34]"];
          return (
            <article key={request.id} className="rounded-[24px] border border-[#ECEBE6] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="text-lg font-semibold">{request.template_id}</h2><p className="mt-1 text-xs text-[#6F6B63]">Type : {request.card_type} · Demande du {new Date(request.created_at).toLocaleString("fr-FR")}</p><p className="mt-2 text-sm text-[#3D3A34]">{request.notes || "Aucune précision fournie."}</p></div>
                <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>{label}</span>
              </div>
              {request.status === "pending" && (
                <form action={reviewCardDesignRequest} className="mt-4 flex flex-wrap gap-2 border-t border-[#ECEBE6] pt-4">
                  <input type="hidden" name="id" value={request.id} />
                  <button name="status" value="approved" className="h-11 rounded-full bg-[#0A0703] px-5 text-sm font-semibold text-white transition hover:-translate-y-0.5">Valider le modèle</button>
                  <button name="status" value="revision_requested" className="h-11 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-5 text-sm font-semibold transition hover:-translate-y-0.5">Demander une modification</button>
                  <button name="status" value="rejected" className="h-11 rounded-full border-[1.5px] border-[#E2E0D8] bg-white px-5 text-sm font-semibold text-[#9A2A12] transition hover:-translate-y-0.5">Refuser</button>
                </form>
              )}
            </article>
          );
        })}
        {!designRequests?.length && <p className="rounded-[24px] border border-dashed border-[#E2E0D8] bg-white p-8 text-center text-sm text-[#6F6B63]">Aucune demande de modèle pour le moment.</p>}
      </div>
    </div>
  );
}
