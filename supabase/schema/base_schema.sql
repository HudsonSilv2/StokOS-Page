-- =====================================================================
-- StokOS - schema base (snapshot do banco de produção em 2026-12-06)
--
-- DOCUMENTAÇÃO / RECRIAÇÃO: este arquivo NÃO é uma migration e NÃO deve ser
-- rodado no banco de produção. Ele descreve as tabelas que existiam antes de
-- supabase/migrations/ ser usado, para que um banco novo (staging, local,
-- novo cliente em projeto separado) possa ser recriado assim:
--
--   1. supabase/schema/base_schema.sql   (este arquivo)
--   2. supabase/migrations/*.sql         (em ordem de nome)
--
-- Gerado a partir do catálogo do Postgres (pg_attribute, pg_constraint,
-- pg_policies). Tabelas legadas vazias (brands, inventory, service_orders)
-- foram omitidas: o app não as usa.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

CREATE TABLE public.stores (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    logo_url text,
    slug text NOT NULL UNIQUE,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
    role text DEFAULT 'admin',          -- 'admin' | 'super_admin'
    full_name text,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.suppliers (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    created_at timestamptz DEFAULT now(),
    store_id uuid REFERENCES public.stores(id)
);

CREATE TABLE public.marcas (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    created_at timestamptz DEFAULT now(),
    store_id uuid REFERENCES public.stores(id),
    CONSTRAINT marcas_name_key UNIQUE (name)   -- trocada por (store_id, name) em 20261207
);

CREATE TABLE public.motorcycle_models (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    created_at timestamptz DEFAULT now(),
    store_id uuid REFERENCES public.stores(id)
);

CREATE TABLE public.parts (
    id text NOT NULL PRIMARY KEY,
    categoria text,
    marca text,
    fornecedor text,
    valor numeric,
    quantidade_estoque integer,
    subcategoria text,
    estoque_minimo integer DEFAULT 0,
    estoque_maximo integer DEFAULT 0,
    media_estoque integer GENERATED ALWAYS AS ((estoque_minimo + estoque_maximo) / 2) STORED,
    modelos_compativeis text[] DEFAULT '{}'::text[],
    fornecedor_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
    nome text,
    store_id uuid REFERENCES public.stores(id),
    image_url text,
    identificacao_ano text,
    ativo boolean DEFAULT true
);

CREATE TABLE public.customers (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    name text NOT NULL,
    phone text,
    email text,
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.comandas (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    status text DEFAULT 'aberta' CHECK (status = ANY (ARRAY['aberta', 'finalizada', 'cancelada'])),
    total_value numeric(10,2) DEFAULT 0,
    created_at timestamptz DEFAULT now(),
    finished_at timestamptz,
    metodo_pagamento text DEFAULT 'Dinheiro',
    store_id uuid REFERENCES public.stores(id),
    customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
    notes text
);

-- `services` e comanda_items.service_id vêm da migration 20260505_add_services.sql
CREATE TABLE public.comanda_items (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    comanda_id uuid REFERENCES public.comandas(id) ON DELETE CASCADE,
    part_id text NOT NULL REFERENCES public.parts(id) ON DELETE CASCADE,  -- vira nullable em 20260505
    quantidade integer NOT NULL CHECK (quantidade > 0),
    preco_aplicado numeric(10,2) NOT NULL,
    store_id uuid REFERENCES public.stores(id)
);

CREATE TABLE public.notas (
    id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    comanda_id uuid REFERENCES public.comandas(id) ON DELETE SET NULL,
    conteudo_recibo jsonb,
    created_at timestamptz DEFAULT now(),
    store_id uuid REFERENCES public.stores(id),
    customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL
);

CREATE TABLE public.cash_flow (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    type text NOT NULL CHECK (type = ANY (ARRAY['entrada', 'saida'])),
    description text NOT NULL,
    amount numeric(12,2) NOT NULL,
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    created_at timestamptz DEFAULT now()
);

CREATE TABLE public.caixa_diario (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    data date NOT NULL,
    valor_inicial numeric(10,2) DEFAULT 0,
    created_at timestamptz DEFAULT now(),
    store_id uuid REFERENCES public.stores(id),
    CONSTRAINT caixa_diario_store_date_unique UNIQUE (data, store_id)
);

CREATE TABLE public.audit_logs (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
    created_at timestamptz DEFAULT now(),
    user_id uuid REFERENCES auth.users(id),
    store_id uuid REFERENCES public.stores(id),
    action text NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb
);

-- ---------------------------------------------------------------------
-- Isolamento entre lojas (RLS)
-- ---------------------------------------------------------------------

-- Loja do usuário logado. SECURITY DEFINER para poder ler `profiles`
-- dentro das policies. Versão endurecida: migration 20261205.
CREATE OR REPLACE FUNCTION public.get_user_store_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT store_id FROM public.profiles WHERE id = auth.uid();
$$;

ALTER TABLE public.stores            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marcas            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.motorcycle_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parts             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comandas          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comanda_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notas             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flow         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.caixa_diario      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs        ENABLE ROW LEVEL SECURITY;

-- O usuário só lê o próprio profile. Não há policy de INSERT/UPDATE:
-- ninguém altera a própria loja ou o próprio papel pela API.
CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can manage their own store data" ON public.stores
    FOR ALL
    USING (
        id = (SELECT profiles.store_id FROM public.profiles WHERE profiles.id = auth.uid())
        OR (SELECT profiles.role FROM public.profiles WHERE profiles.id = auth.uid()) = 'super_admin'
    )
    WITH CHECK (
        id = (SELECT profiles.store_id FROM public.profiles WHERE profiles.id = auth.uid())
        OR (SELECT profiles.role FROM public.profiles WHERE profiles.id = auth.uid()) = 'super_admin'
    );

-- Padrão para tabelas de dados da loja
CREATE POLICY "Users can manage their own store data" ON public.suppliers
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.marcas
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.motorcycle_models
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.parts
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.comandas
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.comanda_items
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.notas
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());
CREATE POLICY "Users can manage their own store data" ON public.caixa_diario
    FOR ALL USING (store_id = get_user_store_id()) WITH CHECK (store_id = get_user_store_id());

CREATE POLICY "Users can only access customers of their store" ON public.customers
    FOR ALL USING (store_id = (SELECT get_user_store_id()));
CREATE POLICY "Users can only access cash_flow of their store" ON public.cash_flow
    FOR ALL USING (store_id = (SELECT get_user_store_id()));

-- Auditoria: só inserir e ler (imutável pela API)
CREATE POLICY "System/Users can insert audit logs for their store" ON public.audit_logs
    FOR INSERT WITH CHECK (store_id = (SELECT profiles.store_id FROM public.profiles WHERE profiles.id = auth.uid()));
CREATE POLICY "Users can view audit logs of their own store" ON public.audit_logs
    FOR SELECT USING (store_id = (SELECT profiles.store_id FROM public.profiles WHERE profiles.id = auth.uid()));

-- ---------------------------------------------------------------------
-- Storage: bucket público de imagens (logo, fotos de peças).
-- Leitura pública; upload só pelo painel (ver migration 20261205).
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public) VALUES ('stokos-images', 'stokos-images', true)
ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public Access" ON storage.objects FOR SELECT USING (bucket_id = 'stokos-images');
