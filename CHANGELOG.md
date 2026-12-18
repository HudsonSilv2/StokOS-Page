# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [4.6.0] - 2026-12-18

### Alterado
- Catálogo de peças no celular e tablet (abaixo de 1024px) virou uma lista de cards em linha: imagem pequena à esquerda (80px no celular, 96px no tablet) e nome, marca, fornecedor, status, preço e estoque à direita. Uma coluna no celular, duas no tablet. Cards com sombra para ficarem "flutuando" sobre o fundo. No desktop o card continua igual.
- Espaçamentos do cabeçalho e entre categorias reduzidos no celular e tablet.
- Botão de carrinho (POS) no celular fica mais no canto (12px da borda, respeitando a área segura do iPhone) e um pouco menor (56px). Conteúdo ganhou espaço no fim para o botão não cobrir o último card.
- Botão de configurações (catálogo e dashboard) extraído para `SettingsButton`: no desktop gira no hover como antes; no toque, gira ao tocar e só então abre as configurações. Animação só em CSS (transform), sem spring do framer-motion nem `backdrop-blur`, que causavam a travada no celular. Respeita "reduzir movimento".

### Corrigido
- Card de peça oculta quebrava a tela no desktop (`EyeOff` usado sem import).

## [4.5.0] - 2026-12-06

### Alterado
- Modal de cadastro de peças redesenhado, sem mudar o que é salvo no banco:
  - Seções em cartões (Identificação, Preço e estoque, Motos compatíveis, Detalhes e visibilidade), com espaçamento uniforme e dicas curtas nos campos de estoque.
  - Todos os seletores seguem o mesmo padrão com busca: categoria, subcategoria, marca e fornecedor. Navegação por teclado (↑/↓, Enter, Esc) e botão para limpar.
  - Estoque atual, mínimo e máximo com botões − e +. Preço com prefixo R$ e teclado numérico no celular.
  - Modelos compatíveis em chips com marcação visível e filtro quando há mais de 8 modelos.
  - Visibilidade virou "Visível no catálogo" (ligado por padrão), com o efeito explicado ao desligar.
  - Prévia da imagem ao lado do campo de URL.
  - No celular, abre como painel de baixo para cima, com rodapé fixo, botões de 48px e respeito à área segura do iPhone. Campos com fonte de 16px para o iOS não dar zoom.
  - Animações curtas (até 240ms, só opacidade e deslocamento). Com "reduzir movimento" ativo no sistema, viram apenas fade.
  - Fecha com Esc ou tocando fora. Trava a rolagem da página por trás. Botão de salvar mostra "Salvando..." e evita duplo clique.
- Componentes do formulário extraídos para `src/components/part-editor/`.

### Adicionado
- Campo de subcategoria no cadastro (a coluna já existia e era usada na busca e na exportação, mas não dava para editar).

### Corrigido
- Peças com categoria fora da lista configurada no aparelho (ex.: "Rolamentos", "Apoio", que só existem nas peças) abriam com a categoria em branco e não podiam ser salvas sem trocar a categoria. A categoria atual agora sempre aparece.
- Estoque máximo menor que o mínimo agora é bloqueado com aviso no campo.

## [4.4.1] - 2026-12-06

### Corrigido
- A Lista de Reposição (`/shopping-list`) não abria: a rota estava comentada em `App.jsx`, então os botões "Ver Lista de Reposição" (Configurações) e o alerta de estoque baixo levavam a uma tela vazia. Rota reativada.
- Endereços inexistentes agora voltam para a Home em vez de mostrar uma tela em branco.

## [4.4.0] - 2026-12-06

### Adicionado
- CI no GitHub Actions: lint, testes, build e `npm audit` em todo PR e em todo push na `main`. Script `npm test`.
- `supabase/schema/base_schema.sql`: snapshot versionado das tabelas originais, com RLS e policies, para recriar o banco do zero.
- Índices por `store_id` nas tabelas consultadas pelo app.
- Telefone por loja (`stores.phone`) no recibo.
- Testes do fluxo do PDV (salvar, concluir, estoque insuficiente) e do recibo.

### Alterado
- Tela de login redesenhada: painel da marca com a proposta do StokOS no desktop e formulário em tela cheia no celular. O cabeçalho é escondido na tela de login. Login extraído para `LoginScreen`, com testes.
- `ComandaModal` dividido em componentes em `src/components/comanda/` (de 1.175 para cerca de 460 linhas), sem mudança visual. Recibo digital e prévia agora usam o mesmo componente (`ReceiptView`).

### Corrigido
- O telefone do recibo estava fixo no código e aparecia no cupom de todas as lojas. Sem telefone cadastrado, a linha de contato não aparece.
- Uma loja sem logo exibia o logo de outra loja na Home. Agora exibe o ícone do StokOS.
- Cupom impresso: nomes de peça e de cliente agora são escapados no HTML.
- Marcas: o nome era único no banco inteiro. Uma loja nova não conseguia cadastrar uma marca que outra loja já tinha. Agora o nome é único por loja.
- Alerta de estoque crítico em tempo real: a tabela `parts` não estava na publicação do Realtime, então o alerta só atualizava ao recarregar a página.

## [4.3.0] - 2026-12-05

Foco: segurança para operar com várias lojas e integridade de estoque e caixa.

### Adicionado
- Funções Postgres `salvar_comanda` e `cancelar_comanda`. Salvar, finalizar e cancelar uma comanda agora acontece em **uma única transação**: comanda, itens, estoque, recibo e caixa são gravados juntos ou nada é gravado.
- `src/services/comandaService.js` com testes.
- Script de auditoria de RLS (`supabase/audit/rls_audit.sql`).
- `.env.example` e validação das variáveis do Supabase na inicialização.
- Headers de segurança na Vercel (HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).

### Alterado
- A baixa de estoque é condicional no banco (`quantidade_estoque >= x`) e trava a linha da peça. Duas vendas simultâneas não deixam mais o estoque errado.
- O delta de estoque ao editar uma comanda aberta é calculado no banco, e não mais no navegador.
- Comanda finalizada ou cancelada não pode ser alterada nem cancelada de novo.
- O magic link não cria contas novas. Contas são criadas pelo administrador.
- README reescrito com descrição do produto, setup, segurança e deploy. O README antigo foi movido para `src/docs/overview.md`.

### Corrigido
- Um usuário sem loja vinculada caía na "primeira loja do banco". Agora ele vê um aviso e nenhum dado.
- Storage: qualquer pessoa sem login podia enviar arquivos para o bucket `stokos-images`.
- `get_user_store_id()` sem `search_path` fixo (alerta do Supabase Security Advisor).
- 15 vulnerabilidades em dependências (1 crítica) e 4 erros de lint.

### Removido
- `seed.js` (importava um arquivo inexistente e apagava todas as peças) e `check_schema.js`.

## [4.2.0]
- Alertas de estoque em tempo real, micro-interações (Framer Motion) e exportação CSV por veículo. Detalhes em [`src/docs/overview.md`](src/docs/overview.md).
