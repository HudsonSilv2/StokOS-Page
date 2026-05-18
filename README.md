# 📦 StokOS - The Modern ERP Architecture & Wiki

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.2.0-blue?style=for-the-badge" alt="Versão">
  <img src="https://img.shields.io/badge/Stack-React_|_Tailwind_|_Supabase-purple?style=for-the-badge" alt="Stack">
  <img src="https://img.shields.io/badge/UX-Mobile_First-orange?style=for-the-badge" alt="UX">
</p>

O **StokOS** é uma plataforma distribuída de PDV e Gestão de Estoque, desenhada para alta performance em dispositivos mobile e total integridade de dados financeiros via Supabase.

---

## 🚀 Novidades da Versão 4.2.0 (Tactile & Realtime)

A versão 4.2.0 eleva a experiência do usuário com feedback instantâneo e interações mais orgânicas.

### 📡 Monitoramento em Tempo Real (Postgres Changes)
O sistema agora utiliza a camada de **Sessão (Layer 5)** de forma plena através do Supabase Realtime:
- **Alertas Instantâneos:** O contador de reposição de estoque no cabeçalho é atualizado em milissegundos via WebSockets (`postgres_changes`) sempre que uma venda ou entrada de estoque ocorre.
- **Sincronização Distribuída:** Múltiplos usuários veem o estado real do estoque sem necessidade de "refresh".

### ⚡ Nexus UI: Experiência Tátil (Framer Motion)
Introduzimos uma nova camada de **Micro-interações**:
- **Feedback de Compressão:** Todos os botões principais agora possuem feedback físico ao clique (`scale down`).
- **Navegação Fluida:** Transições de abas e modais utilizando animações de mola (`spring`).
- **Estabilidade Visual:** Removidos efeitos de deslocamento ("pulo") para foco total na informação.

### 📊 Exportação Inteligente (Advanced CSV)
O módulo de relatórios suporta auditorias mais profundas:
- **Filtro por Contexto:** Exportação exclusiva para o veículo selecionado no catálogo.
- **Metadados de Peça:** Inclusão de **Ano** e **Modelos Compatíveis** no CSV.

---

## 🏗️ Visão Arquitetural

### 🏛️ Contexto no Modelo OSI
- **Camada 7 (Aplicação):** Interface de usuário (React) e chamadas REST/GraphQL via Supabase client.
- **Camada 6 (Apresentação):** Formatação de dados no frontend (BRL, JSONB) e serialização via Axios/Fetch.
- **Camada 5 (Sessão):** Gerenciada pelo Supabase Auth (JWT) e WebSockets para tempo real (Realtime).
- **Camada 4 (Transporte):** Comunicação via HTTPS (TLS/SSL) garantindo segurança fim-a-fim.

### 🌐 Fluxo de Dados (Mermaid)
```mermaid
graph TD
    User((Usuário Mobile)) -->|Interaction| React[Frontend React + Tailwind + Motion]
    React -->|API Request| Supabase[Supabase API Gateway]
    Supabase -->|Auth| Auth[Supabase Auth - JWT]
    Supabase -->|Query| DB[(PostgreSQL Database)]
    DB -->|Realtime Update| React
    React -->|Offline/Local| Storage[HTML5 LocalStorage]
```

---

## 🚀 Workshop Flow 2.0 & Nexus UI

### 🛡️ Engenharia de Confiabilidade (Reliability)

#### 1. Validação Atômica de Estoque
O sistema realiza uma verificação de "Delta" tripla antes de concluir qualquer venda:
- **Local:** O frontend calcula o consumo pretendido.
- **Fetch:** Verifica o estado real do DB no milissegundo zero da transação.
- **Update:** Só processa a baixa se o estoque atual comportar o delta solicitado.

#### 2. Ciclo de Vida de Atendimento (Comanda)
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
Ao cancelar uma comanda no status `Aberta`, o sistema identifica automaticamente quais peças haviam sido "reservadas" e as devolve ao estoque global.

---

## 🗄️ Modelagem do Banco de Dados (ERD)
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
- **Rodapé Fixo (Fixed Footer):** Barra de ações persistente no PDV para maior agilidade.
- **Tailwind CSS v4:** Design system otimizado para performance mobile.
- **Glassmorphism:** Uso de transparências e borrões (`backdrop-blur`).
- **Mapeamento de Cores:** `emerald` para finalização, `amber` para rascunhos, `rose` para cancelamentos.

### 🧹 Qualidade & Auditoria
- **Audit Logging:** Rastreabilidade total de ações críticas.
- **Integridade Financeira:** O Dashboard ignora rascunhos, apresentando apenas lucro real.

---

## 📖 Guia do Usuário (TL;DR)
1. **Atendimento Continuado**: Inicie uma comanda e use "Manter na Oficina" para salvar o progresso.
2. **Finalização Segura**: O sistema bloqueia a finalização se o pagamento não bater ou estoque zerar.
3. **Monitoramento Realtime**: O ícone de alerta no topo mostra itens em falta atualizados em tempo real.

---

© 2026 StokOS ERP - Engenharia de Alta Performance.
