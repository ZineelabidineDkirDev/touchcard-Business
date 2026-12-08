import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Création automatique, sans rien afficher au client, des rubriques nécessaires à son service :
 * à sa première visite de l'espace, on prépare ce que la carte publique doit montrer
 * (praticien, lieu, horaires, prestation de base pour un cabinet ; horaires de réservation
 * pour un restaurant, un salon, un hébergement…), à partir des informations de sa demande.
 * Rien n'est écrasé : une rubrique n'est créée que si elle est encore vide.
 *
 * Les modules sont aussi recopiés dans le thème de chaque carte (theme.modules) : la carte
 * publique les lit ainsi même pour un visiteur non connecté (scan QR / NFC).
 */
type Config = { version?: number; modules?: string[]; starter_content_at?: string; original_client_choices?: { project_needs?: { selected?: string[] } } };
type Row = Record<string, unknown>;

const WEEK = [1, 2, 3, 4, 5]; // lundi → vendredi (0 = dimanche)

export async function ensureStarterContent(supabase: SupabaseClient, organizationId: string, userId: string) {
  try {
    const { data: organization } = await supabase.from("organizations").select("name,workspace_config").eq("id", organizationId).maybeSingle();
    const config = (organization?.workspace_config ?? {}) as Config;
    if (!config.version || !Array.isArray(config.modules)) return;
    const modules = config.modules;
    const has = (id: string) => modules.includes(id);

    // 1. Modules recopiés sur les cartes (lecture publique).
    const { data: cards } = await supabase.from("cards").select("id,theme,full_name,company_name").eq("organization_id", organizationId);
    for (const card of (cards ?? []) as { id: string; theme: Row | null; full_name: string | null; company_name: string | null }[]) {
      const theme = card.theme ?? {};
      if (JSON.stringify(theme.modules ?? null) !== JSON.stringify(modules)) {
        await supabase.from("cards").update({ theme: { ...theme, modules } }).eq("id", card.id);
      }
    }
    if (config.starter_content_at) return;

    const { data: prospect } = await supabase.from("prospect_requests")
      .select("full_name,city,business_address,business_phone,activity_sector,project_needs").eq("user_id", userId).maybeSingle();
    const service = String(config.original_client_choices?.project_needs?.selected?.[0] ?? (prospect?.project_needs as { selected?: string[] } | null)?.selected?.[0] ?? "");
    const firstCard = (cards ?? [])[0] as { full_name?: string | null; company_name?: string | null } | undefined;
    const personName = String(prospect?.full_name || firstCard?.full_name || "").trim();
    const placeName = String(firstCard?.company_name || organization?.name || personName || "Notre établissement").trim();
    const count = async (table: string) => {
      const { count: n, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("organization_id", organizationId);
      return error ? -1 : n ?? 0;
    };

    // 2. Cabinet médical : praticien, lieu, horaires de consultation, prestation de base.
    if (has("doctor_appointments") && personName) {
      let practitionerId: string | null = null;
      if (await count("healthcare_practitioners") === 0) {
        const { data } = await supabase.from("healthcare_practitioners").insert({
          organization_id: organizationId, full_name: personName.replace(/^dr\.?\s+/i, ""), professional_title: "Dr",
          languages: ["Français", "Arabe"], is_active: true, is_public: true,
        }).select("id").single();
        practitionerId = (data?.id as string | undefined) ?? null;
      }
      let locationId: string | null = null;
      if (await count("healthcare_locations") === 0) {
        const { data } = await supabase.from("healthcare_locations").insert({
          organization_id: organizationId, name: placeName.slice(0, 160), address: prospect?.business_address || null,
          city: prospect?.city || null, phone: prospect?.business_phone || null, is_primary: true,
        }).select("id").single();
        locationId = (data?.id as string | undefined) ?? null;
      }
      if (practitionerId && await count("healthcare_availability_rules") === 0) {
        const rules = [...WEEK.map((day) => ({ day, from: "09:00", to: "18:00" })), { day: 6, from: "09:00", to: "13:00" }];
        await supabase.from("healthcare_availability_rules").insert(rules.map((r) => ({
          organization_id: organizationId, practitioner_id: practitionerId, location_id: locationId,
          day_of_week: r.day, starts_at: r.from, ends_at: r.to, slot_minutes: 30, is_available: true,
        })));
      }
      if (await count("healthcare_services") === 0) {
        await supabase.from("healthcare_services").insert({
          organization_id: organizationId, practitioner_id: practitionerId, name: "Consultation", duration_minutes: 30,
          consultation_mode: "in_person", is_active: true, is_public: true,
        });
      }
    }

    // 3. Location de voitures : l'agence (lieu de départ et de retour). Les véhicules et tarifs restent au client.
    if (has("car_rental") && await count("rental_locations") === 0) {
      await supabase.from("rental_locations").insert({
        organization_id: organizationId, name: placeName.slice(0, 160), address: prospect?.business_address || null,
        city: prospect?.city || null, phone: prospect?.business_phone || null, is_primary: true, is_active: true, is_public: true,
      });
    }

    // 4. Réservations (restaurant, salon, rendez-vous, hébergement) : horaires réservables.
    if (!has("doctor_appointments") && (has("bookings") || has("availability_calendar")) && await count("business_availability_rules") === 0) {
      const all = [0, 1, 2, 3, 4, 5, 6];
      const rules = service === "restaurant"
        ? all.flatMap((day) => [{ day, from: "12:00", to: "15:00", slot: 60, cap: 6 }, { day, from: "19:00", to: "23:00", slot: 60, cap: 6 }])
        : service === "accommodation"
          ? all.map((day) => ({ day, from: "14:00", to: "22:00", slot: 60, cap: 1 }))
          : [...WEEK, 6].map((day) => ({ day, from: "09:00", to: "19:00", slot: 30, cap: 1 }));
      await supabase.from("business_availability_rules").insert(rules.map((r) => ({
        organization_id: organizationId, day_of_week: r.day, starts_at: r.from, ends_at: r.to, slot_minutes: r.slot, capacity: r.cap, is_available: true,
      })));
    }

    await supabase.from("organizations").update({ workspace_config: { ...(organization?.workspace_config as Row), starter_content_at: new Date().toISOString() } }).eq("id", organizationId);
  } catch (error) {
    console.error("Starter content failed", { organizationId, message: error instanceof Error ? error.message : String(error) });
  }
}
