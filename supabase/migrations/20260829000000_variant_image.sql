-- =============================================================================
-- Optional per-variant photo — e.g. a 2L jug shot distinct from the bottle
--

-- =============================================================================

alter table public.product_variants
  add column if not exists image_url text;

comment on column public.product_variants.image_url is
  'Optional size-specific photo. Falls back to the parent product''s '
  'image_url on the storefront when null.';
