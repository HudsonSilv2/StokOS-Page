# 📦 StokOS - The Modern ERP Architecture & Wiki

<p align="center">
  <img src="https://img.shields.io/badge/Status-Pronto_para_Produção-emerald?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/Versão-4.1.0-blue?style=for-the-badge" alt="Versão">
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

## 🛒 Fluxos de Processo

### 🔄 Venda e Baixa Automática
```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Frontend (React)
    participant S as Supabase (Backend)
    participant D as Database (PostgreSQL)

    U->>F: Adiciona Itens ao Checkout
    F->>F: Valida soma de pagamentos
    U->>F: Clica em "Concluir Venda"
    F->>S: Envia Transação (Comanda + CashFlow)
    S->>D: Insert Comanda & Itens
    S->>D: Update Estoque em 'parts'
    S->>D: Insert log em 'audit_logs'
    D-->>F: Sucesso / Confirmação
    F->>U: Exibe "Venda Finalizada" + Recibo
```

---

## 🛠️ Ferramentas & Camadas de Tecnologia

### 💎 Frontend
- **React 18 & Vite:** Core do SPA para velocidade extrema.
- **Tailwind CSS v4:** Design system utility-first e mobile-first.
- **Lucide-React:** Ícones modernos e leves.
- **html-to-image:** Renderização de DOM para Imagem (PNG Receipts).

### ⚡ Backend & Infrastrutura
- **Supabase:** Plataforma de Backend-as-a-Service (BaaS).
- **PostgreSQL:** Banco de dados relacional robusto.
- **PostgREST:** Exposição automática de tabelas via API RESTful.
- **GoTrue:** Serviço de autenticação JWT integrado.

### 🧹 Qualidade & Manutenção
- **Audit Logging:** Sistema próprio de rastreabilidade para cada alteração de estoque.
- **Utils Layer:** Módulo `src/utils.js` para centralização de lógica financeira (DRY).

---

## 📖 Guia do Usuário (TL;DR)

1. **PDV Express**: Adicionar peças -> Checkout -> Definir Valores de Pagamento -> Finalizar.
2. **Consultoria Analítica**: Vá em **Configurações > Finanças** para ver Ticket Médio e Rankings.
3. **Gestão de Reposição**: Use a **Aba Estoque** para identificar rapidamente o que está acabando.

---
## 📸 Preview do Sistema

<p align="center">
  <em>Interface moderna, responsiva e otimizada para operações de estoque e vendas em tempo real.</em>
</p>

## 📸 Preview do Sistema

<p align="center">
  <em>Interface moderna, responsiva e otimizada para operações de estoque e vendas em tempo real.</em>
</p>

---

### 🖥️ Dashboard & Gestão
<p align="center">
  <img src="https://github.com/user-attachments/assets/abb63db3-056f-4dc1-90e5-b012f03bb04e" alt="estoque" width="70%" />
</p>

---

### 🛒 Fluxo de Venda (PDV)
<p align="center">
  <img src="https://github.com/user-attachments/assets/4466fee2-9d9f-4fb2-88d4-a858cebc6674" alt="carrinho" width="32%" />
  <img src="https://github.com/user-attachments/assets/d719b669-20cc-446c-9bb3-ff478879695d" alt="carrinho-pagamento" width="32%" />
  <img src="https://github.com/user-attachments/assets/a5a2f50e-f164-4e12-ae03-59e9ab823fdb" alt="carrinho-finalizado-nota" width="32%" />
</p>

---

### 📱 Experiência Mobile
<p align="center">
  <img src="https://github.com/user-attachments/assets/c3fb59f8-e10d-4cb2-b0a1-097ca103e28f" alt="dashboard-mobile" width="23%" />
  <img src="https://github.com/user-attachments/assets/048be451-7c7d-412f-a181-8f8fcda345bd" alt="modelos" width="23%" />
  <img src="https://github.com/user-attachments/assets/da548adc-ee59-4a38-9b47-afa0927c3432" alt="catalogo" width="23%" />
  <img src="https://github.com/user-attachments/assets/b8a70792-3418-4d3e-ba95-51dce81f79ae" alt="comanda" width="23%" />
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/0ce37b18-0ddf-41d8-86d6-270b8a10ef3c" alt="comanda-pagamento" width="23%" />
  <img src="https://github.com/user-attachments/assets/ad5a1218-911b-404e-8d34-ba1ec0928057" alt="comanda-finalizacao" width="23%" />
  <img src="https://github.com/user-attachments/assets/4c2f8017-5714-416b-a0ea-83ca3d6a1542" alt="configuracoes" width="23%" />
</p>

---

© 2026 StokOS ERP - Engenharia e Performance.
