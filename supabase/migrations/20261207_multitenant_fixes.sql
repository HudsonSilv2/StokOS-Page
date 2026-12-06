-- Migration: correções multi-loja encontradas ao versionar o schema (2026-12-06)

-- 1) Marcas: o nome era UNIQUE no banco inteiro, não por loja. Uma loja nova
--    não conseguia cadastrar "Honda" se outra loja já tivesse "Honda".
ALTER TABLE public.marcas DROP CONSTRAINT IF EXISTS marcas_name_key;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'marcas_store_name_key') THEN
        ALTER TABLE public.marcas ADD CONSTRAINT marcas_store_name_key UNIQUE (store_id, name);
    END IF;
END
$$;

-- 2) Realtime: a publicação supabase_realtime não tinha nenhuma tabela, então o
--    alerta de estoque crítico (SystemAlerts.jsx, postgres_changes em `parts`)
--    nunca recebia eventos. Ele só atualizava ao recarregar a página.
--    O Realtime respeita o RLS: cada usuário só recebe eventos da própria loja.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'parts'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.parts;
    END IF;
END
$$;

-- 3) Índices por loja: todas as consultas e policies filtram por store_id, mas
--    não havia nenhum índice além das PKs. Com mais lojas, cada consulta
--    varreria a tabela inteira.
CREATE INDEX IF NOT EXISTS parts_store_id_idx         ON public.parts (store_id);
CREATE INDEX IF NOT EXISTS comandas_store_status_idx  ON public.comandas (store_id, status);
CREATE INDEX IF NOT EXISTS comandas_customer_idx      ON public.comandas (customer_id);
CREATE INDEX IF NOT EXISTS comanda_items_comanda_idx  ON public.comanda_items (comanda_id);
CREATE INDEX IF NOT EXISTS comanda_items_part_idx     ON public.comanda_items (part_id);
CREATE INDEX IF NOT EXISTS notas_comanda_idx          ON public.notas (comanda_id);
CREATE INDEX IF NOT EXISTS notas_store_id_idx         ON public.notas (store_id);
CREATE INDEX IF NOT EXISTS cash_flow_store_created_idx ON public.cash_flow (store_id, created_at);
CREATE INDEX IF NOT EXISTS customers_store_id_idx     ON public.customers (store_id);
CREATE INDEX IF NOT EXISTS services_store_id_idx      ON public.services (store_id);
CREATE INDEX IF NOT EXISTS suppliers_store_id_idx     ON public.suppliers (store_id);
CREATE INDEX IF NOT EXISTS motorcycle_models_store_idx ON public.motorcycle_models (store_id);
CREATE INDEX IF NOT EXISTS audit_logs_store_created_idx ON public.audit_logs (store_id, created_at);
CREATE INDEX IF NOT EXISTS profiles_store_id_idx      ON public.profiles (store_id);
