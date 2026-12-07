/**
 * Ordre du parcours client (maquette) :
 * demande → mot de passe personnel (dès la 1re connexion avec le mot de passe provisoire)
 * → paiement WhatsApp → validation TouchCard → tableau de bord.
 */
export type ClientRequestGate = { status: string; password_initialized: boolean | null; client_access_enabled: boolean | null } | null | undefined;

export const VALIDATED_STATUSES = ["approved", "in_production", "completed"];
export const BLOCKED_STATUSES = ["rejected", "cancelled"];

export function clientDestination(request: ClientRequestGate): string {
  if (!request) return "/dashboard";
  if (BLOCKED_STATUSES.includes(request.status)) return "/account-pending?blocked=1";
  if (!request.password_initialized) return "/setup-password";
  if (!VALIDATED_STATUSES.includes(request.status)) return "/account-pending";
  if (!request.client_access_enabled) return "/account-pending";
  return "/dashboard";
}
