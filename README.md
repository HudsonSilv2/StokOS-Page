# 📦 StokOS - The Modern ERP Architecture & Wiki

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.1.4-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/Stack-React_|_Tailwind_|_Supabase-purple?style=for-the-badge" alt="Stack">
  <img src="https://img.shields.io/badge/UX-Mobile_First-orange?style=for-the-badge" alt="UX">
</p>

O **StokOS** é uma plataforma distribuída de PDV e Gestão de Estoque, desenhada para alta performance em dispositivos mobile e total integridade de dados financeiros via Supabase.

---

## 🏗️ Visão Arquitetural

### 🏛️ Contexto no Modelo OSI

Para entender onde o StokOS opera na rede:

- **Camada 7 (Aplicação):** Interface de usuário (React) e chamadas REST/GraphQL via Supabase client.
- **Camada 6 (Apresentação):** Formatação de dados no frontend (BRL, JSONB) e serialização via Axios/Fetch.
- **Camada 5 (Sessão):** Gerenciada pelo Supabase Auth (JWT) e WebSockets para tempo real (Realtime).
- **Camada 4 (Transporte):** Comunicação via HTTPS (TLS/SSL) garantindo segurança fim-a-fim.

### 🌐 Fluxo de Dados (Mermaid)

```mermaid
graph TD
    User((Usuário Mobile)) -->|Interaction| React[Frontend React + Tailwind]
    React -->|API Request| Supabase[Supabase API Gateway]
    Supabase -->|Auth| Auth[Supabase Auth - JWT]
    Supabase -->|Query| DB[(PostgreSQL Database)]
    DB -->|Realtime Update| React
    React -->|Offline/Local| Storage[HTML5 LocalStorage]
```

---

## 🚀 Workshop Flow 2.0 & Nexus UI (v4.1.4)

A versão 4.1.4 introduz o conceito de **Workshop Flow**, focado na resiliência de estoque e agilidade operacional para oficinas mecânicas e setores de alta rotatividade.

### 🛡️ Engenharia de Confiabilidade (Reliability)

#### 1. Validação Atômica de Estoque

O sistema agora realiza uma verificação de "Delta" tripla antes de concluir qualquer venda:

- **Local:** O frontend calcula o consumo pretendido.
- **Fetch:** Verifica o estado real do DB no milissegundo zero da transação.
- **Update:** Só processa a baixa se o estoque atual comportar o delta solicitado.
- **Vantagem:** Previne o "overselling" (venda de item que acabou de ser vendido em outro terminal).

#### 2. Ciclo de Vida de Atendimento (Comanda)

As comandas agora seguem um diagrama de estados rigoroso para garantir a integridade financeira:

```mermaid
stateDiagram-v2
    [*] --> Aberta: Atendimento Iniciado
    Aberta --> Aberta: Salvo como Rascunho (Manter na Oficina)
    Aberta --> Finalizada: Pagamento Concluído (Entra no Financeiro)
    Aberta --> Cancelada: Serviço Rejeitado (Estorno de Estoque)
    Finalizada --> [*]
    Cancelada --> [*]
```

#### 3. Estorno Inteligente de Estoque

Ao cancelar uma comanda no status `Aberta`, o sistema identifica automaticamente quais peças haviam sido "reservadas" e as devolve ao estoque global, disparando logs de auditoria específicos para a reversão.

---

## 🗄️ Modelagem do Banco de Dados (ERD)

O banco de dados PostgreSQL no Supabase segue uma estrutura relacional estrita com RLS (Row Level Security):

```mermaid
erDiagram
    STORES ||--o{ PARTS : "possui"
    STORES ||--o{ COMANDAS : "gerencia"
    STORES ||--o{ CASH_FLOW : "registra"
    STORES ||--o{ AUDIT_LOGS : "rastreia"
    CUSTOMERS ||--o{ COMANDAS : "faz"
    CUSTOMERS ||--o{ NOTAS : "recebe"
    COMANDAS ||--|{ COMANDA_ITEMS : "contém"
    COMANDAS ||--o| NOTAS : "gera"
    PARTS ||--o{ COMANDA_ITEMS : "é vendido em"

    STORES {
        uuid id PK
        string name
        string slug
    }
    PARTS {
        uuid id PK
        string nome
        numeric valor
        int quantidade_estoque
        uuid store_id FK
    }
    CASH_FLOW {
        uuid id PK
        string type "entrada|saida"
        numeric amount
        string description
        uuid store_id FK
    }
    NOTAS {
        uuid id PK
        jsonb conteudo_recibo
        uuid comanda_id FK
        uuid store_id FK
    }
```

---

## 🛒 Fluxos de Processo (Nexus Edition)

### 🔄 Split Payment & Finalização

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Frontend (Nexus UI)
    participant S as Supabase (Backend)
    participant D as Database (Postgres)

    U->>F: Define Pagamento (PIX + Crédito + etc)
    F->>F: Valida soma de pagamentos vs Total
    U->>F: Clica em "Concluir Serviço"
    F->>S: Request Atômico (Status: Finalizada)
    S->>D: Update Estoque + Create Cash_Flow
    D-->>F: Confirmação de Integridade
    F->>U: Exibe Recibo & Dashboard Atualizado
```

---

## 🛠️ Ferramentas & Camadas de Tecnologia

### 💎 Nexus UI Architecture

- **Rodapé Fixo (Fixed Footer):** Barra de ações persistente no PDV para maior agilidade (Symmetry & Precision).
- **Tailwind CSS v4:** Design system otimizado para performance mobile.
- **Glassmorphism:** Uso de transparências e borrões (`backdrop-blur`) para interfaces modernas.
- **Mapeamento de Cores:** `emerald` para finalização, `amber` para rascunhos, `rose` para cancelamentos.

### 🧹 Qualidade & Auditoria

- **Audit Logging:** Rastreabilidade total de quem cancelou, quando e qual foi o impacto no estoque.
- **Integridade Financeira:** O Dashboard (Home) agora ignora rascunhos, apresentando apenas o lucro real de vendas `finalizadas`.

---

## 📖 Guia do Usuário (TL;DR)

1. **Atendimento Continuado**: Inicie uma comanda e use "Manter na Oficina" para salvar o progresso.
2. **Finalização Segura**: O sistema bloqueia a finalização se o pagamento não bater com o total ou se o estoque zerar durante a edição.
3. **Dashboard Premium**: Acompanhe o fluxo de caixa diário baseado apenas em serviços concluídos.

---

© 2026 StokOS ERP - Engenharia de Alta Performance.
