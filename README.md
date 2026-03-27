# 📦 StokOS - Advanced Inventory Management

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-3.5.2-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/React-18.3-cyan?style=for-the-badge" alt="React">
  <img src="https://img.shields.io/badge/Supabase-Backend-green?style=for-the-badge" alt="Supabase">
</p>

<p align="center">
  Gestão de Estoque, Sincronização em Nuvem, Relatórios CSV e Controle de Caixa.
</p>

---

## 📑 O Que Há de Novo na v3.4 (StokOS ERP Completo)

O StokOS evoluiu de um mero catalogador para um **Sistema de ERP e Ponto de Venda (POS) 100% Funcional**, operando o financeiro da oficina.

### 🌟 Novidades da Versão 3.5.2
- **Identificação de Cliente Obrigatória:** O checkout (`ComandaModal`) agora exige que um cliente (existente ou novo) seja informado. Impede a criação de pedidos sem rastreabilidade.
- **Validação Estrita de Dados (Integridade):** Implementação de travas em todos os campos numéricos do sistema (Preços, Estoque, Descontos, Acréscimos, Entradas/Saídas de Caixa). O sistema agora bloqueia ou corrige automaticamente entradas de números menores que zero.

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
  * **Modo Privacidade:** Um clique para embaçar (blur) valores e custos financeiros na tela imediatamente.
  * **Gestor de Categorias e Subcategorias:** Customização total das seleções em um clique direto pelo painel de ambiente.
  * **Relatórios e Exportação:** Gere planilhas `.csv` em um clique do inventário completo ou de itens com baixo estoque.
* **Responsive Mobile-First UX:** Cards e controles de lista redesenhados com altíssima taxa de compatibilidade de UI Mobile.

---

## 🛠️ Stack Tecnológica (v2.0)

| Camada | Tecnologia | Motivo |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Componentização, performance extrema e HMR. |
| **Estilização** | Tailwind CSS v4 | Estilização fluida, responsiva e moderna baseada em tokens. |
| **Backend/DB** | Supabase (PostgreSQL) | Banco de Dados relacional, escalável e preparado para RLS (Row Level Security). |
| **Ícones / UI** | Lucide React | Ícones modernos, minimalistas e vetoriais de baixo peso. |
| **Testes** | Vitest + RTL | Garantia de qualidade e validação contínua da integração de UI. |

---

## 📊 Fluxos e Arquitetura

### 🔄 Fluxo de Venda (Checkout POS)
```mermaid
graph TD
    A[Início: Carrinho] --> B{Possui Itens?}
    B -- Não --> C[Botão Bloqueado]
    B -- Sim --> D[Passo 1: Seleção de Pagamento]
    D --> E[Passo 2: Identificação do Cliente]
    E --> F{Cliente Informado?}
    F -- Não --> G[Alerta: Nome Obrigatório]
    G --> E
    F -- Sim --> H[Finalizar Venda]
    H --> I[Criar Comanda no Supabase]
    I --> J[Deduzir Estoque em Tempo Real]
    J --> K[Gerar Cupom/Recibo Imutável]
    K --> L[Fim: Sucesso]
```

### 🗄️ Modelo de Entidade-Relacionamento (ERD)
```mermaid
erDiagram
    STORES ||--o{ PARTS : "possui"
    STORES ||--o{ COMANDAS : "gerencia"
    STORES ||--o{ CAIXA_DIARIO : "registra"
    PARTS ||--o{ COMANDA_ITEMS : "incluído em"
    COMANDAS ||--o{ COMANDA_ITEMS : "contém"
    COMANDAS ||--|| NOTAS : "gera"
    STORES {
        uuid id PK
        string name
    }
    PARTS {
        uuid id PK
        string nome
        string sku
        float preco_venda
        int quantidade_estoque
    }
    COMANDAS {
        uuid id PK
        float total_value
        string status
        jsonb payment_methods
    }
    NOTAS {
        uuid id PK
        uuid comanda_id FK
        jsonb conteudo_recibo
    }
```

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

1. **Filtro de Ganhos Avançado (Mês/Semana/Dia):** Implementação de um seletor de período na aba de finanças para visualizar lucros de forma granular. Inclui lógica de proteção para evitar que a data final seja anterior à inicial ou períodos inválidos.
2. **Supabase Auth Real (Controle de Nível de Usuário):** Substituir o login atual de Admin hardcoded para integração com Supabase Auth por Email/OTP. Criando controle de acesso (Role Based Access).
3. **Histórico de Movimentações (Logs / Timeline):** Registrar via tabela auxiliar (`inventory_logs`) exatamente QUEM alterou peças listando Entradas e Saídas confirmadas em modo timeline.
4. **Leitor de Código de Barras Mobile:** Utilizar a liberação de câmera do React para identificar facilmente peças via SKU lidos diretamente pela caixa da mercadoria.
5. **Alocação Multi-oficinas:** Criação de `store_id` associado ao tenant do Admin para controlar diversas redes e subsidiárias em um único login do StokOS.
6. **Integração Push / WhatsApp:** Disparar Relatórios de Falta diretamente ao despachador/fornecedor ao toque no WhatsApp integrado aos dados da planilha CSV.
