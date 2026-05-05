# 🏗️ StokOS Architecture

StokOS is a distributed ERP and POS platform designed for high performance on mobile devices and financial data integrity via Supabase.

## 🏛️ OSI Model Contextualization

The application operates across several layers of the OSI model:

- **Layer 7 (Application):** React User Interface and REST/GraphQL API calls via the Supabase client.
- **Layer 6 (Presentation):** Data formatting in the frontend (BRL currency, JSONB serialization) and communication via Axios/Fetch.
- **Layer 5 (Session):** Managed by Supabase Auth (JWT) and WebSockets for real-time updates.
- **Layer 4 (Transport):** Secure communication via HTTPS (TLS/SSL).

## 🌐 Data Flow

```mermaid
graph TD
    User((Mobile User)) -->|Interaction| React[Frontend React + Tailwind]
    React -->|API Request| Supabase[Supabase API Gateway]
    Supabase -->|Auth| Auth[Supabase Auth - JWT]
    Supabase -->|Query| DB[(PostgreSQL Database)]
    DB -->|Realtime Update| React
    React -->|Offline/Local| Storage[HTML5 LocalStorage]
```

## 🗄️ Entity Relationship Diagram (ERD)

The PostgreSQL database on Supabase follows a strict relational structure with Row Level Security (RLS).

```mermaid
erDiagram
    STORES ||--o{ PARTS : "has"
    STORES ||--o{ COMANDAS : "manages"
    STORES ||--o{ CASH_FLOW : "records"
    STORES ||--o{ AUDIT_LOGS : "tracks"
    CUSTOMERS ||--o{ COMANDAS : "performs"
    CUSTOMERS ||--o{ NOTAS : "receives"
    COMANDAS ||--|{ COMANDA_ITEMS : "contains"
    COMANDAS ||--o| NOTAS : "generates"
    PARTS ||--o{ COMANDA_ITEMS : "sold in"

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
        string type "income|expense"
        numeric amount
        string description
        uuid store_id FK
    }
    NOTAS {
        uuid id PK
        jsonb receipt_content
        uuid comanda_id FK
        uuid store_id FK
    }
```

## 🔐 Security & Integrity

- **Row Level Security (RLS):** Ensures that users only access data belonging to their store.
- **Atomic Transactions:** Critical updates (stock + finance) are performed as atomic operations to prevent data inconsistency.
