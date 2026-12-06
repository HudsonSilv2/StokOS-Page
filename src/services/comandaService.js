import { supabase } from '../supabaseClient';

/**
 * Builds the payment list sent to `salvar_comanda`.
 * Single method: the whole total. Split payment: the amount typed for each method.
 * FIADO/PENDENTE are kept here (they show on the receipt) and filtered out of
 * the cash flow by the database function.
 */
export function buildPayments(status, paymentMethods, paymentAmounts, totalValue) {
    if (status !== 'finalizada') return [];
    if (paymentMethods.length === 1) return [{ method: paymentMethods[0], amount: totalValue }];
    return paymentMethods.map(m => ({ method: m, amount: parseFloat(paymentAmounts[m]) || 0 }));
}

/** Maps the cart to the item shape the database function expects. */
export function buildItems(cart) {
    return cart.map(item => ({
        part_id: item.type === 'part' ? item.part.id : null,
        service_id: item.type === 'service' ? item.service.id : null,
        quantidade: item.quantidade,
        preco_aplicado: item.preco_aplicado
    }));
}

/** Receipt lines (nome/qtd/preco/total) used by the success screen and stored in `notas`. */
export function buildReceiptItems(cart) {
    return cart.map(i => ({
        nome: i.type === 'part' ? i.part.nome : i.service.name,
        qtd: i.quantidade,
        preco: i.preco_aplicado,
        total: i.quantidade * i.preco_aplicado
    }));
}

/**
 * Saves (aberta) or finalizes (finalizada) a comanda in ONE database transaction:
 * comanda + items + stock delta + nota + cash flow. Either all of it is saved or nothing is.
 * See supabase/migrations/20261206_atomic_comanda.sql.
 */
export async function salvarComanda(params) {
    const { data, error } = await supabase.rpc('salvar_comanda', {
        p_comanda_id: params.comandaId || null,
        p_status: params.status,
        p_customer_id: params.customerId || null,
        p_notes: params.notes ?? null,
        p_items: buildItems(params.cart),
        p_discount: params.discount || 0,
        p_increment: params.increment || 0,
        p_payments: params.payments || [],
        p_receipt: params.receipt || null,
        p_customer_name: params.customerName || null
    });
    return { data, error };
}

/** Cancels an open comanda and returns its reserved parts to stock, atomically. */
export async function cancelarComanda(comandaId) {
    return supabase.rpc('cancelar_comanda', { p_comanda_id: comandaId });
}

export const isInsufficientStock = (error) => error?.hint === 'ESTOQUE_INSUFICIENTE';
