-- =====================================================================
-- StokOS - Auditoria de RLS (somente leitura, não altera nada)
-- Rode no Supabase: Dashboard > SQL Editor > New query > Run.
-- Cada bloco é uma consulta independente; rode e exporte o resultado.
-- =====================================================================

-- 1) Tabelas do schema public: RLS ligado? tem coluna store_id? quantas policies?
--    Qualquer linha com rls_enabled = false é CRÍTICA: a anon key (pública,
--    vai no bundle do frontend) lê/escreve a tabela inteira.
SELECT
    c.relname                                   AS tabela,
    c.relrowsecurity                            AS rls_enabled,
    c.relforcerowsecurity                       AS rls_forced,
    EXISTS (
        SELECT 1 FROM information_schema.columns col
        WHERE col.table_schema = 'public'
          AND col.table_name = c.relname
          AND col.column_name = 'store_id'
    )                                           AS tem_store_id,
    (SELECT count(*) FROM pg_policies p
      WHERE p.schemaname = 'public' AND p.tablename = c.relname) AS qtd_policies
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
ORDER BY rls_enabled, tabela;

-- 2) Todas as policies, com a condição completa.
--    Procure por: qual = 'true', policies para o role "anon" ou "public"
--    sem filtro de store_id, e INSERT/UPDATE sem with_check.
SELECT
    tablename      AS tabela,
    policyname     AS policy,
    cmd            AS comando,
    roles,
    qual           AS using_expr,
    with_check     AS with_check_expr
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- 3) Sinais de alerta diretos (o que esta consulta listar precisa ser corrigido).
SELECT tablename AS tabela, policyname AS policy, cmd AS comando,
       'USING (true): libera todas as linhas' AS problema
FROM pg_policies
WHERE schemaname = 'public' AND btrim(qual) = 'true'
UNION ALL
SELECT tablename, policyname, cmd,
       'WITH CHECK (true): permite gravar em qualquer loja'
FROM pg_policies
WHERE schemaname = 'public' AND btrim(with_check) = 'true'
UNION ALL
SELECT tablename, policyname, cmd,
       'Policy aplicada ao role anon (usuário não logado)'
FROM pg_policies
WHERE schemaname = 'public' AND 'anon' = ANY (roles)
UNION ALL
SELECT p.tablename, p.policyname, p.cmd,
       'Tabela tem store_id mas a policy não filtra por store_id'
FROM pg_policies p
WHERE p.schemaname = 'public'
  AND coalesce(p.qual, '') || coalesce(p.with_check, '') NOT ILIKE '%store_id%'
  AND EXISTS (
      SELECT 1 FROM information_schema.columns col
      WHERE col.table_schema = 'public'
        AND col.table_name = p.tablename
        AND col.column_name = 'store_id'
  )
ORDER BY 1, 2;

-- 4) Usuários sem loja vinculada (ou sem profile). Com o fallback antigo
--    do frontend, esses usuários enxergavam a "primeira loja" do banco.
SELECT u.id, u.email, u.created_at, p.store_id, p.role
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL OR p.store_id IS NULL
ORDER BY u.created_at DESC;

-- 5) Grants diretos para anon/authenticated (normal no Supabase, mas só é
--    seguro se o RLS da tabela estiver ligado - cruze com a consulta 1).
SELECT table_name AS tabela, grantee, string_agg(privilege_type, ', ') AS privilegios
FROM information_schema.role_table_grants
WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;
