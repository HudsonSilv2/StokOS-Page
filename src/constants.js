/**
 * StokOS — Constantes Centralizadas
 * Elimina strings mágicas espalhadas pelo código.
 */

// ── Status de Comandas ──────────────────────────────────────────────
export const COMANDA_STATUS = {
    ABERTA: 'aberta',
    FINALIZADA: 'finalizada',
    CANCELADA: 'cancelada',
    PENDENTE: 'pendente',
};

// ── Métodos de Pagamento ────────────────────────────────────────────
export const PAYMENT_METHODS = {
    PIX: 'PIX',
    DINHEIRO: 'Dinheiro',
    CREDITO: 'Crédito',
    DEBITO: 'Débito',
};

// ── Tipos de Fluxo de Caixa ─────────────────────────────────────────
export const CASH_FLOW_TYPES = {
    ENTRADA: 'entrada',
    SAIDA: 'saida',
};

// ── Defaults ────────────────────────────────────────────────────────
export const DEFAULT_MODEL = 'Oficina Geral';
export const DEBOUNCE_MS = 300;
export const SEARCH_LIMIT = 10;
