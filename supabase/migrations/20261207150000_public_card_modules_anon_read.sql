-- Carte publique : les visiteurs non connectés (rôle anon) recevaient
-- « permission denied for function is_org_member » sur les tables des modules
-- (santé, location, catalogue métier, salle de sport, école). Les politiques RLS
-- évaluent private.is_org_member(...) OR (élément public), et anon n'avait pas le
-- droit d'exécuter la fonction : toute la requête échouait, la rubrique disparaissait.
-- Les deux fonctions renvoient false sans utilisateur connecté (auth.uid() is null) :
-- les autoriser pour anon n'ouvre aucune donnée privée.
grant usage on schema private to anon;
grant execute on function private.is_org_member(uuid) to anon;
grant execute on function private.has_org_role(uuid, public.app_role[]) to anon;
