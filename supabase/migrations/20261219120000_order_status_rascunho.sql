-- Orçamentos em rascunho: o enum order_status não tinha esse valor, então "Salvar como rascunho"
-- e o salvamento automático falhavam.
alter type public.order_status add value if not exists 'rascunho';
