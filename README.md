# 📦 StokOS - Advanced Inventory Management

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-3.5.0-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/React-18.3-cyan?style=for-the-badge" alt="React">
  <img src="https://img.shields.io/badge/Supabase-Backend-green?style=for-the-badge" alt="Supabase">
</p>

<p align="center">
  <strong>O StokOS evoluiu. De uma simples SPA em Vanilla JS, agora é uma robusta aplicação React equipada com Supabase.</strong>
  <br />
  Gestão de Estoque, Dark Mode Nativo, Relatórios CSV e Privacidade Integrada.
</p>

---

## 📑 O Que Há de Novo na v3.4 (StokOS ERP Completo)

O StokOS evoluiu de um mero catalogador para um **Sistema de ERP e Ponto de Venda (POS) 100% Funcional**, operando o financeiro da oficina.

### 🌟 Novidades da Versão 3.5.0
- **Checkout Multi-Step ( POS ):** O sistema de vendas foi fragmentado em 2 passos (Seleção e Pagamento). Reduzindo a carga cognitiva e melhorando a usabilidade no mobile, com abas laterais para o carrinho.
- **Identidade Visual Premium:** Redesign completo dos Widgets de Dashboard com gradientes harmoniosos e tipografia moderna.
- **Audit Logging Expandido:** Preparação para persistência de logs de ações administrativas.
- **Saudações Dinâmicas:** O cabeçalho agora reconhece o usuário logado e exibe o logo oficial via bucket Supabase.

### 🌟 Novidades da Versão 3.4
- **Caixa Diário Interativo (Dashboard):** Widget Home que captura o **Caixa Inicial Físico** (armazenado nativamente no banco de dados via tabela `caixa_diario`) e exibe separadamente as **Somas Automáticas de Vendas do Dia**. Edição in-line e layout mobile-first.
- **Integração de Múltiplos Pagamentos:** O motor do checkout (Comanda) suporta divisões dinâmicas de contas (PIX + Dinheiro, por exemplo) com leitura imediata pro Analytics.
- **Acréscimos e Descontos Fiscais:** Acoplagem de campos de (Acrescimos R$ e Descontos R$) calculando trocos e taxas no ato da venda.
- **Persistência do Histórico de Recibos (Tabela `notas`):** Toda venda gerada produz um snapshot intocável contendo os items, a timestamp e a estrutura fiscal, permitindo consulta vitalícia na aba de configuração.
- **Reimpressão de Comprovante de Venda:** É possível recuperar qualquer nota antiga a partir de `Configurações > Histórico de Vendas` e imprimir uma via detalhada idêntica à do momento do checkout.
- **Análise Financeira Avançada:** Uma aba designada agrupa métricas lógicas de lucros segmentadas pelas bandeiras das cobranças (Dinheiro, Cartões, PIX e Vendas Múltiplas).
- **Lista de Reposição de Estoque Inteligente (Printable HTML):** O exportador pesado `.csv` de estoque crítico foi atualizado para uma view limpa, otimizada para "Control+P", onde cada peça gera um checklist estilizado acompanhando Modelos Compatíveis para auxiliar o mecânico nas compras diárias.
- **Janelas Modais Tailwind (Custom UI):** As antigas alertas nativas de navegador (`window.confirm`) para exclusão destrutiva de peças ou ações vitais foram refinadas e integradas graficamente à linguagem da UI usando animações Lucide + Glassmorfismo.

---

## 📑 O Que Entrou na Antiga v2.0 (Refatoração Base)

A versão original Legacy (Vanilla JS) foi reescrita utilizando **React, Vite e Tailwind CSS v4**, firmando o Backend provido pelo **Supabase**.

### ✨ Principais Funcionalidades Implementadas
* **Dashboard Analítico Real-time:** Acompanhamento do Capital Total investido e Alertas críticos de estoque da oficina.
* **Gestão CRUD Avançada:** Formulários dinâmicos baseados no contexto global para edição de Peças.
* **Painel de Configurações (`/settings`):**
  * **Modo Escuro (Dark Mode):** Alternância instantânea que protege a visão em ambientes corporativos/oficinas de baixa luminosidade, salvo localmente.
  * **Modo Privacidade:** Um clique para embaçar (blur) valores e custos financeiros na tela imediatamente.
  * **Gestor de Categorias e Subcategorias:** Customização total das seleções em um clique direto pelo painel de ambiente.
  * **Relatórios e Exportação:** Gere planilhas `.csv` em um clique do inventário completo ou de itens com baixo estoque.
* **Responsive Mobile-First UX:** Cards e controles de lista redesenhados com altíssima taxa de compatibilidade de UI Mobile.

---

## 🛠️ Stack Tecnológica (v2.0)

| Camada | Tecnologia | Motivo |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Componentização, performance extrema e HMR. |
| **Estilização** | Tailwind CSS v4 | Estilização fluida, responsiva e suporte nativo estrutural ao Dark Mode. |
| **Backend/DB** | Supabase (PostgreSQL) | Banco de Dados relacional, escalável e preparado para RLS (Row Level Security). |
| **Ícones / UI** | Lucide React | Ícones modernos, minimalistas e vetoriais de baixo peso. |
| **Testes** | Vitest + RTL | Garantia de qualidade e validação contínua da integração de UI. |

---

## 🗄️ Estrutura do Banco de Dados (Supabase)

O StokOS utiliza as seguintes tabelas principais no PostgreSQL:

*   **`parts` (Estoque Principal):** `id`, `name`, `sku`, `category`, `quantidade_estoque`, `custo`, `preco_venda`, `estoque_minimo`, `estoque_maximo`, `media_estoque`, `modelos_compativeis` (array), `fornecedor_id` (FK), `marca`.
*   **`suppliers` (Fornecedores):** `id`, `name`, `contact`.
*   **`motorcycle_models` (Modelos de Moto):** `id`, `name`.
*   **`marcas` (Marcas de Peças):** `id`, `name`.
*   **`comandas` (Vendas Ativas/Fechadas):** `id`, `status` (aberta, finalizada, cancelada), `total_value`, `discount`, `addition`, `payment_methods` (JSONB), `created_at`.
*   **`comanda_items` (Itens da Venda):** `id`, `comanda_id` (FK), `part_id` (FK), `quantidade`, `preco_unitario`, `subtotal`.
*   **`notas` (Recibos Imutáveis):** `id`, `comanda_id` (FK), `json_receipt` (JSONB contendo o snapshot exato da venda no momento do pagamento).
*   **`caixa_diario` (Controle Financeiro):** `id`, `date` (único por dia), `initial_value` (Caixa físico inicial).

---

## 🚀 Instalação e Execução

### Pré-requisitos
* Node.js v18+
* Uma conta no Supabase

### Passos Locais
1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/seu-utilizador/stokos.git
   cd StokOS-Page
   npm install
   ```

2. **Configure Variáveis de Ambiente:**
   Crie um arquivo `.env` contendo as chaves do seu banco:
   ```env
   VITE_SUPABASE_URL=sua_url_aqui
   VITE_SUPABASE_ANON_KEY=sua_key_aqui
   ```

3. **Inicie a Plataforma:**
   ```bash
   npm run dev
   ```

4. **Rodar os Testes de Integração:**
   Toda contribuição ou commit validará as camadas unitárias via console local:
   ```bash
   npx vitest run
   ```

---

## 💡 Ideias de Features Futuras (Roadmap Recomendado)

Se você hospedar o StokOS na nuvem e planejar escalá-lo para atender corporações e múltiplos usuários:

1. **Supabase Auth Real (Controle de Nível de Usuário):** Substituir o login atual de Admin hardcoded para integração com Supabase Auth por Email/OTP. Criando controle de acesso (Role Based Access): Mecânicos têm acesso apenas leitura, donos acessam capital investido e balanço.
2. **Histórico de Movimentações (Logs / Timeline):** Registrar via tabela auxiliar (`inventory_logs`) exatamente QUEM alterou peças listando Entradas e Saídas confirmadas em modo timeline.
3. **Leitor de Código de Barras Mobile:** Utilizar a liberação de câmera do React para identificar facilmente peças via SKU lidos diretamente pela caixa da mercadoria.
4. **Alocação Multi-oficinas:** Criação de `store_id` associado ao tenant do Admin para controlar diversas redes e subsidiárias em um único login do StokOS.
5. **Integração Push / WhatsApp:** Disparar Relatórios de Falta diretamente ao despachador/fornecedor ao toque no WhatsApp integrado aos dados da planilha CSV.
