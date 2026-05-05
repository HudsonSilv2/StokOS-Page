# 🎨 Design Patterns & Engineering Principles

StokOS follows modern software engineering patterns to ensure maintainability, scalability, and performance.

## 🧱 Component-Based Architecture

The UI is built using React components, promoting reusability and separation of concerns.
- **Pages**: Top-level components representing routes (e.g., `Home.jsx`, `PartsCatalog.jsx`).
- **Components**: Reusable UI elements (e.g., `PartCard.jsx`, `SearchBar.jsx`).
- **Modals**: Specialized components for complex user interactions (e.g., `ComandaModal.jsx`).

## ♻️ DRY (Don't Repeat Yourself)

Shared logic is centralized in `src/utils.js` to avoid duplication:
- **Currency Formatting**: Standardized BRL formatting.
- **Document Generation**: Shared logic for building and downloading receipts.
- **Data Export**: Unified CSV export functionality.

## 📋 Audit Logging Pattern

The application implements an observability pattern via `src/auditLogger.js`.
- **Traceability**: Every significant action (sales, stock changes, adjustments) is logged with metadata.
- **Audit Table**: Logs are persisted in a dedicated PostgreSQL table for historical tracking and debugging.

## 🌓 State Management

- **React Context API**: Used for global state that needs to be accessed by many components (e.g., user authentication, store context).
- **Local State**: Managed via `useState` and `useReducer` for component-specific logic.

## 💎 Nexus UI Design Principles

- **Mobile First**: Optimized for handheld devices used on the workshop floor.
- **Glassmorphism**: Modern aesthetics using `backdrop-blur` and translucent layers.
- **Fixed Action Bar**: Critical actions are always within reach in a persistent footer.
- **Semantic Coloring**: 
    - `emerald`: Success / Finalization.
    - `amber`: Warning / Draft.
    - `rose`: Error / Cancellation.
