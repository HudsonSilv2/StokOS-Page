-- Migration: security hardening (auditoria de 2026-12-05)
--
-- 1) Storage: a policy "Public Upload" permitia que QUALQUER pessoa, sem login,
--    enviasse arquivos para o bucket público stokos-images (hospedagem grátis de
--    qualquer conteúdo no seu projeto + custo de storage). O app não faz upload
--    pelo frontend; uploads continuam possíveis pelo painel do Supabase.
DROP POLICY IF EXISTS "Public Upload" ON storage.objects;

-- 2) get_user_store_id(): base de todo o isolamento entre lojas.
--    SECURITY DEFINER sem search_path fixo é vulnerável a sequestro de
--    search_path. Fixamos search_path vazio, qualificamos a tabela e marcamos
--    STABLE (o Postgres pode cachear o resultado dentro da query -> RLS mais rápido).
CREATE OR REPLACE FUNCTION public.get_user_store_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT store_id FROM public.profiles WHERE id = auth.uid();
$$;
