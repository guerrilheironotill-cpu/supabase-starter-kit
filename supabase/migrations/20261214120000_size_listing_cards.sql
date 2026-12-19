-- A size can be promoted to its own card on category/search listings.
-- Card name set => the size gets a card (same product page, opened on that size).
alter table public.product_sizes
  add column if not exists card_name text,
  add column if not exists card_image text;
