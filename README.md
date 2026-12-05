# StokOS

PDV e gestão de estoque para oficinas e autopeças, multi-loja (um banco, várias lojas isoladas por `store_id`).

- **Frontend:** React 19, Vite, Tailwind 4, Framer Motion
- **Backend:** Supabase (Auth, Postgres com RLS, Realtime), acessado direto do frontend
- **Deploy:** Vercel (SPA)

Visão de produto e diagramas: [`src/docs/overview.md`](src/docs/overview.md) e demais arquivos em [`src/docs/`](src/docs/).

## Rodando localmente

Requisitos: Node 22+ e npm 11+ (o npm 10 tem um bug no `audit fix` com este lockfile).

```bash
cp .env.example .env.local   # preencha com URL e anon key do Supabase
npm ci
npm run dev                  # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |
| `npm run lint` | ESLint |
| `npx vitest run` | Testes |

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Chave **anon** (pública) |

Tudo que começa com `VITE_` vai para o bundle público. **Nunca** use a `service_role` key aqui: a segurança dos dados depende inteiramente do RLS no Postgres.

## Segurança (multi-tenant)

O frontend fala direto com o Supabase usando a anon key, então **o RLS é a única barreira entre as lojas**. Regras do projeto:

1. Toda tabela em `public` tem RLS ligado e policies que filtram por `store_id` da loja do usuário (`profiles.store_id`).
2. Contas são criadas pelo administrador. O login por magic link não cria usuários (`shouldCreateUser: false`), e o cadastro público deve ficar desligado no Supabase (Authentication > Sign In / Providers > *Allow new users to sign up* desligado).
3. Usuário sem loja vinculada não vê dados: o app mostra um aviso e não cai para outra loja.

Para auditar o banco, rode [`supabase/audit/rls_audit.sql`](supabase/audit/rls_audit.sql) no SQL Editor (somente leitura).

Checklist antes de liberar uma nova loja:

- [ ] Auditoria de RLS sem alertas
- [ ] Loja criada em `stores` e usuário com `profiles.store_id` preenchido
- [ ] Teste com um usuário da loja nova: não aparece nenhum dado de outra loja

## Banco de dados

Migrações ficam em `supabase/migrations/` e são aplicadas pelo SQL Editor ou pela [Supabase CLI](https://supabase.com/docs/guides/cli) (`supabase db push`).

> O schema completo e as policies das tabelas principais ainda não estão versionados aqui (só `services`). Isso é a próxima etapa.

## Deploy (Vercel)

1. Importe o repositório na Vercel (framework: Vite).
2. Em *Settings > Environment Variables*, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para Production e Preview.
3. No Supabase, em *Authentication > URL Configuration*, cadastre o domínio de produção em *Site URL* e *Redirect URLs* (necessário para o magic link).

O `vercel.json` faz o rewrite da SPA e adiciona headers de segurança (HSTS, `X-Frame-Options`, `nosniff`, etc.).

## Licença

MIT. Veja [LICENSE](LICENSE).
