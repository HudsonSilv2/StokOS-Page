-- Migration: telefone por loja no recibo (2026-12-06)
--
-- O telefone do recibo estava fixo no código (84 991509170) e saía no cupom de
-- todas as lojas. Agora cada loja tem o próprio; sem telefone, a linha
-- "CONTATO" não aparece no recibo.
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS phone text;

-- Mantém o número atual para a loja que já o usava.
UPDATE public.stores
   SET phone = '84 991509170'
 WHERE slug = 'ailton-moto-pecas' AND phone IS NULL;
