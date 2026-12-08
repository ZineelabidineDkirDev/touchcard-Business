-- Rattrapage des clients inscrits avant les nouvelles formules métier.
-- 1) Agences immobilières : le catalogue de projets (prix, devis, visite) n'existait pas dans leur formule.
update public.organizations o
set workspace_config = jsonb_set(o.workspace_config, '{modules}', (o.workspace_config->'modules') || '["product_catalog"]'::jsonb)
where jsonb_typeof(o.workspace_config->'modules') = 'array'
  and not (o.workspace_config->'modules') ? 'product_catalog'
  and (
    coalesce(o.workspace_config->'original_client_choices'->'project_needs'->'selected', '[]'::jsonb) ? 'real_estate'
    or o.workspace_config->'original_client_choices'->>'activity_sector' ilike '%immobili%'
  );

-- 2) Agences de location de voitures : la rubrique « Location de voitures » n'était proposée par aucune formule.
update public.organizations o
set workspace_config = jsonb_set(o.workspace_config, '{modules}', (o.workspace_config->'modules') || '["car_rental"]'::jsonb)
where jsonb_typeof(o.workspace_config->'modules') = 'array'
  and not (o.workspace_config->'modules') ? 'car_rental'
  and o.workspace_config->'original_client_choices'->>'activity_sector' ~* '(location de voiture|location voiture|location auto|rent a car|car rental)';

-- 3) Copie des modules sur chaque carte (theme.modules) : la carte publique (QR / NFC) les lit
--    même quand le visiteur n'est pas connecté.
update public.cards c
set theme = coalesce(c.theme, '{}'::jsonb) || jsonb_build_object('modules', o.workspace_config->'modules')
from public.organizations o
where o.id = c.organization_id
  and jsonb_typeof(o.workspace_config->'modules') = 'array'
  and c.theme->'modules' is distinct from o.workspace_config->'modules';
