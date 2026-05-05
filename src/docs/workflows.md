# 🔄 Operational Workflows

Detailed flows of the main business processes within StokOS.

## 🛠️ Workshop Flow (Comanda Lifecycle)

The "Comanda" (Service Order) is the core unit of work in the workshop.

```mermaid
stateDiagram-v2
    [*] --> Open: Service Started
    Open --> Open: Saved as Draft (Stay in Workshop)
    Open --> Finalized: Payment Completed (Finance Entry)
    Open --> Cancelled: Service Rejected (Stock Reversal)
    Finalized --> [*]
    Cancelled --> [*]
```

- **Drafts**: Allow technicians to save progress without impacting financial reports or final stock counts (though items are "reserved").
- **Finalization**: Triggers the actual financial transaction and final stock deduction.
- **Cancellation**: Automatically reverses stock deductions for items in the Comanda.

## 💳 Payment & Finalization Flow

Ensures financial integrity through atomic validation.

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend (Nexus UI)
    participant S as Supabase (Backend)
    participant D as Database (Postgres)

    U->>F: Define Payment (PIX + Credit + etc)
    F->>F: Validate Payment Sum vs Total
    U->>F: Click "Complete Service"
    F->>S: Atomic Request (Status: Finalized)
    S->>D: Update Stock + Create Cash_Flow
    D-->>F: Integrity Confirmation
    F->>U: Display Receipt & Update Dashboard
```

## 🛡️ Stock Integrity (Delta Validation)

To prevent "overselling" in high-concurrency environments:
1. **Frontend Calculation**: The UI calculates the intended consumption.
2. **Real-time Fetch**: The system checks the database state at the exact moment of transaction.
3. **Atomic Update**: The deduction only proceeds if the current stock >= requested delta.
