# StokOS

**Versão 4.5.0** · [Changelog](CHANGELOG.md)

StokOS é um sistema de **PDV e gestão de estoque para oficinas de motos e autopeças**, feito para rodar no celular, no balcão ou no PC. Ele cobre o ciclo inteiro do atendimento, desde a moto entrar na oficina até o recibo e o lançamento no caixa. Funciona como SaaS multi-loja: cada oficina enxerga apenas os próprios dados.

## O que o sistema faz

| Módulo | Para quê |
|---|---|
| **Painel (Home)** | Faturamento do dia, caixa inicial, comandas abertas na oficina e alerta de estoque crítico em tempo real |
| **Comandas (PDV)** | Abre o atendimento, adiciona peças e serviços (mão de obra) e salva como rascunho ("Manter na Oficina") enquanto a moto está no box. Finaliza com pagamento dividido (PIX, cartão, dinheiro, fiado), desconto ou acréscimo, e gera recibo para imprimir ou compartilhar como imagem |
| **Catálogo de peças** | Cadastro com categoria, marca, fornecedor, ano e modelos compatíveis, estoque mínimo e máximo, busca por moto e exportação em CSV |
| **Clientes** | Cadastro e histórico de compras e serviços por cliente |
| **Configurações** | Serviços e preços de mão de obra, histórico de vendas, fluxo de caixa (entradas e saídas), trilha de auditoria e preferências da loja |

**Regras de negócio que o sistema garante:**
- A peça é reservada no estoque quando entra numa comanda aberta e volta automaticamente se a comanda for cancelada ou se o item for removido.
- Salvar ou finalizar uma comanda é **atômico**: comanda, itens, estoque, recibo e caixa são gravados juntos ou nada é gravado.
- Duas vendas simultâneas da mesma peça nunca deixam o estoque negativo. A segunda venda é recusada com a mensagem "Estoque insuficiente".
- Comanda finalizada ou cancelada não pode mais ser editada.
- Venda "Fiado" aparece no recibo, mas não entra no caixa.

## Arquitetura

```mermaid
graph LR
    U[Usuário<br/>celular / PC] --> F[Frontend React<br/>Vercel]
    F -->|supabase-js + JWT| A[Supabase Auth]
    F -->|REST / RPC| DB[(Postgres<br/>RLS por loja)]
    DB -->|Realtime| F
    subgraph Supabase
        A
        DB
    end
```

- **Frontend:** React 19, Vite, Tailwind 4, Framer Motion, React Router
- **Backend:** Supabase (Auth, Postgres com RLS, Realtime e Storage), acessado direto do frontend. Não há servidor próprio.
- **Regras críticas no banco:** a venda e o cancelamento rodam em funções Postgres (`salvar_comanda` e `cancelar_comanda`) dentro de uma transação.
- **Deploy:** Vercel (SPA)

```
src/
  pages/          telas (Home, Catálogo, Clientes, Configurações)
  components/     modais e componentes
    comanda/      PDV: etapas, recibo, pagamento (orquestrados pelo ComandaModal)
  context/        estado global (loja/usuário, configurações, modais)
  services/       acesso a regras de negócio no banco (comandaService)
  docs/           documentação de produto e diagramas
supabase/
  migrations/     SQL versionado (aplicar em ordem)
  audit/          script de auditoria de segurança (somente leitura)
```

Documentação de produto e fluxos: [`src/docs/`](src/docs/).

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
| `npm test` | Testes (Vitest) |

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

Migrações ficam em `supabase/migrations/` e são aplicadas em ordem pelo SQL Editor ou pela [Supabase CLI](https://supabase.com/docs/guides/cli) (`supabase db push`).

| Migration | O que faz |
|---|---|
| `20260505_add_services.sql` | Tabela de serviços (mão de obra) |
| `20261205_security_hardening.sql` | Remove upload anônimo no Storage e protege `get_user_store_id()` |
| `20261206_atomic_comanda.sql` | Funções `salvar_comanda` e `cancelar_comanda` (venda atômica) |
| `20261207_multitenant_fixes.sql` | Marca única por loja, Realtime em `parts` e índices por `store_id` |
| `20261208_store_phone.sql` | Telefone por loja (`stores.phone`), exibido no recibo |

**Ordem de deploy:** aplique a migration no banco **antes** de publicar o frontend que depende dela. As migrations deste projeto só adicionam coisas, então o frontend antigo continua funcionando depois que elas são aplicadas.

**Banco novo do zero** (staging, ambiente local ou projeto Supabase separado): rode [`supabase/schema/base_schema.sql`](supabase/schema/base_schema.sql) e depois todas as migrations, em ordem. O `base_schema.sql` é o snapshot das tabelas originais. **Não rode ele em produção**, porque lá essas tabelas já existem.

## Deploy (Vercel)

1. Importe o repositório na Vercel (framework: Vite).
2. Em *Settings > Environment Variables*, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para Production e Preview.
3. No Supabase, em *Authentication > URL Configuration*, cadastre o domínio de produção em *Site URL* e *Redirect URLs* (necessário para o magic link).

O `vercel.json` faz o rewrite da SPA e adiciona headers de segurança (HSTS, `X-Frame-Options`, `nosniff`, etc.).

## Licença

MIT. Veja [LICENSE](LICENSE).
