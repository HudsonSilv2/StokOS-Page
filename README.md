# 📦 StokOS - Advanced Inventory Management

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.0.0-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/React-18.3-cyan?style=for-the-badge" alt="React">
  <img src="https://img.shields.io/badge/Supabase-Backend-green?style=for-the-badge" alt="Supabase">
</p>

<p align="center">
  ERP completo para gestão de estoque, vendas, controle de caixa e emissão de recibos — otimizado para mobile.
</p>

---

## 🆕 O Que Há de Novo na v4.0.0

### 💰 Pagamento Dividido Inteligente
- **Alocação por forma de pagamento:** Ao selecionar 2+ métodos (ex: Dinheiro + PIX), o sistema abre campos para informar o **valor exato** pago em cada forma — sem mais divisão 50/50.
- **Validação em tempo real:** O botão "Concluir Venda" só destrava quando a soma alocada é igual ao total.
- **Registros individuais:** Cada forma de pagamento gera seu próprio registro no `cash_flow` com tag `[MÉTODO]`, permitindo rastreio preciso.

### 🧾 Modal de Pré-visualização de Recibo
- **Reimpressão inteligente:** Em Configurações > Histórico de Vendas, clicar em "Baixar Cupom" abre um **modal com pré-visualização completa** do recibo.
- **Duas opções de saída:** Botão **"Imprimir"** (`window.print()` — compatível com impressoras térmicas) e **"Baixar"** (salva PNG no dispositivo).
- **CSS de impressão isolado:** `@media print` oculta toda a UI e mostra apenas o cupom.

### 🔧 Correção: Caixa Duplicado
- **Bug anterior:** O dashboard lia vendas de duas tabelas (`notas` + `cash_flow`), duplicando o valor no caixa (ex: R$155 aparecia como R$310).
- **Correção:** `Home.jsx` agora usa **exclusivamente** `cash_flow` como fonte única de verdade. Entradas são categorizadas por tags `[DINHEIRO]`, `[PIX]`, `[CRÉDITO]`, etc.

### 📱 Melhorias Mobile UX
- **Popup de perfil:** Ícone de perfil no header exibe popup com nome do usuário (mobile).
- **Download direto de recibos:** Recibos são baixados como PNG via `html-to-image` — sem depender de `window.print()` no mobile.
- **Redesign da Lista de Reposição:** Layout premium com exportação CSV integrada.

### 🧹 Refatoração DRY
- **Módulo compartilhado** (`src/utils.js`): Centraliza `formatBRL()`, `downloadCSV()`, `buildReceiptHTML()` e `downloadReceiptAsImage()`.
- **~120 linhas duplicadas eliminadas** entre Settings, ShoppingList, PartsCatalog e ComandaModal.

---

## 📑 Histórico de Versões Anteriores

### v3.5.4
- Fix na lógica de impressão de cupom para isolar conteúdo do recibo.

### v3.5.3
- Fix no cálculo do saldo diário do caixa e correção de mismatch de timezone.

### v3.5.2
- **Identificação de Cliente Obrigatória:** Checkout exige cliente informado.
- **Validação Estrita de Dados:** Travas em campos numéricos — bloqueia valores negativos.

### v3.5.0
- **Checkout Multi-Step (POS):** Fluxo em 2 passos (Seleção → Pagamento).
- **Identidade Visual Premium:** Redesign do Dashboard com gradientes e tipografia moderna.
- **Saudações Dinâmicas:** Header reconhece usuário logado + logo oficial via Supabase.

### v3.4
- Caixa Diário Interativo, Integração de Múltiplos Pagamentos, Acréscimos/Descontos, Persistência de Recibos (`notas`), Análise Financeira por bandeira, Lista de Reposição Inteligente, Modais Tailwind customizados.

### v2.0 (Refatoração Base)
- Reescrita completa de Vanilla JS para **React + Vite + Tailwind CSS v4 + Supabase**.
- Dashboard analítico, CRUD avançado, Modo Privacidade, Exportação CSV, Mobile-First UX.

---

## 🛠️ Stack Tecnológica

| Camada | Tecnologia | Motivo |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Componentização, performance e HMR. |
| **Estilização** | Tailwind CSS v4 | Estilização responsiva baseada em tokens. |
| **Backend/DB** | Supabase (PostgreSQL) | Banco relacional, RLS e autenticação. |
| **Ícones** | Lucide React | Ícones vetoriais modernos e leves. |
| **Captura de Imagem** | html-to-image | Conversão de recibos HTML em PNG para download. |

---

## 📊 Fluxos e Arquitetura

### 🔄 Fluxo de Venda (Checkout POS)
```mermaid
graph TD
    A[Início: Carrinho] --> B{Possui Itens?}
    B -- Não --> C[Botão Bloqueado]
    B -- Sim --> D[Passo 1: Seleção de Pagamento]
    D --> E{Múltiplas Formas?}
    E -- Sim --> F[Alocação de Valores por Método]
    E -- Não --> G[Passo 2: Identificação do Cliente]
    F --> G
    G --> H{Cliente Informado?}
    H -- Não --> I[Alerta: Nome Obrigatório]
    I --> G
    H -- Sim --> J[Finalizar Venda]
    J --> K[Criar Comanda + cash_flow por método]
    K --> L[Deduzir Estoque em Tempo Real]
    L --> M[Gerar Cupom/Recibo Imutável]
    M --> N[Baixar PNG / Imprimir / Nova Venda]
```

### 🗄️ Modelo de Entidade-Relacionamento (ERD)
```mermaid
erDiagram
    STORES ||--o{ PARTS : "possui"
    STORES ||--o{ COMANDAS : "gerencia"
    STORES ||--o{ CAIXA_DIARIO : "registra"
    STORES ||--o{ CASH_FLOW : "rastreia"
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
        string metodo_pagamento
        string status
    }
    NOTAS {
        uuid id PK
        uuid comanda_id FK
        jsonb conteudo_recibo
    }
    CASH_FLOW {
        uuid id PK
        string type
        float amount
        string description
    }
```

---

## 🗄️ Estrutura do Banco de Dados (Supabase)

*   **`parts`:** Estoque principal — nome, SKU, categoria, preços, estoque mín/máx, modelos compatíveis, fornecedor, marca.
*   **`suppliers`:** Fornecedores cadastrados.
*   **`motorcycle_models`:** Modelos de moto compatíveis.
*   **`marcas`:** Marcas de peças.
*   **`comandas`:** Vendas (aberta, finalizada, cancelada) com total, método de pagamento e timestamps.
*   **`comanda_items`:** Itens de cada venda com quantidade e preço aplicado.
*   **`notas`:** Snapshot imutável do recibo (JSONB) vinculado à comanda.
*   **`caixa_diario`:** Valor inicial do caixa físico por dia.
*   **`cash_flow`:** Todas as entradas e saídas financeiras com tags de método `[DINHEIRO]`, `[PIX]`, `[CRÉDITO]`, etc.
*   **`customers`:** Cadastro de clientes com nome e contato.
*   **`audit_logs`:** Registro de ações administrativas para rastreabilidade.

---

## 🚀 Instalação e Execução

### Pré-requisitos
* Node.js v18+
* Uma conta no Supabase

### Passos Locais
1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/HudsonSilv2/StokOS-Page.git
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

---

## 💡 Roadmap Futuro

1. **Filtro de Ganhos Avançado (Mês/Semana/Dia):** Seletor de período na aba financeira.
2. **Supabase Auth Real:** Login por Email/OTP com controle de acesso por função (RBAC).
3. **Histórico de Movimentações (Timeline):** Logs de quem alterou cada peça.
4. **Leitor de Código de Barras Mobile:** Câmera do celular para identificar peças via SKU.
5. **Multi-oficinas:** Controle de múltiplas unidades em um único login.
6. **Integração WhatsApp:** Disparo de lista de falta direto ao fornecedor.
7. **Impressora Térmica Nativa:** Integração direta via Web USB/Bluetooth para cupons sem diálogo do sistema.
