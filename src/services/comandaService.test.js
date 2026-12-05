import { describe, it, expect, vi } from 'vitest';

vi.mock('../supabaseClient', () => ({ supabase: { rpc: vi.fn() } }));

import { supabase } from '../supabaseClient';
import { buildPayments, buildItems, buildReceiptItems, salvarComanda, cancelarComanda, isInsufficientStock } from './comandaService';

const cart = [
    { type: 'part', part: { id: 'P1', nome: 'Pastilha' }, quantidade: 2, preco_aplicado: 50 },
    { type: 'service', service: { id: 'S1', name: 'Troca de óleo' }, quantidade: 1, preco_aplicado: 40 }
];

describe('buildPayments', () => {
    it('returns no payments for an open comanda', () => {
        expect(buildPayments('aberta', ['PIX'], {}, 140)).toEqual([]);
    });
    it('uses the whole total for a single method', () => {
        expect(buildPayments('finalizada', ['PIX'], {}, 140)).toEqual([{ method: 'PIX', amount: 140 }]);
    });
    it('uses typed amounts for split payment', () => {
        expect(buildPayments('finalizada', ['PIX', 'FIADO'], { PIX: '100', FIADO: '40' }, 140))
            .toEqual([{ method: 'PIX', amount: 100 }, { method: 'FIADO', amount: 40 }]);
    });
});

describe('cart mapping', () => {
    it('maps parts and services to DB items', () => {
        expect(buildItems(cart)).toEqual([
            { part_id: 'P1', service_id: null, quantidade: 2, preco_aplicado: 50 },
            { part_id: null, service_id: 'S1', quantidade: 1, preco_aplicado: 40 }
        ]);
    });
    it('builds receipt lines', () => {
        expect(buildReceiptItems(cart)).toEqual([
            { nome: 'Pastilha', qtd: 2, preco: 50, total: 100 },
            { nome: 'Troca de óleo', qtd: 1, preco: 40, total: 40 }
        ]);
    });
});

describe('RPC calls', () => {
    it('calls salvar_comanda once with the full payload', async () => {
        supabase.rpc.mockResolvedValueOnce({ data: { comanda_id: 'c1', total: 130 }, error: null });
        const res = await salvarComanda({ status: 'finalizada', cart, discount: 10, payments: [{ method: 'PIX', amount: 130 }], customerName: 'João' });
        expect(supabase.rpc).toHaveBeenCalledTimes(1);
        const [fn, args] = supabase.rpc.mock.calls[0];
        expect(fn).toBe('salvar_comanda');
        expect(args.p_comanda_id).toBeNull();
        expect(args.p_items).toHaveLength(2);
        expect(args.p_discount).toBe(10);
        expect(res.data.total).toBe(130);
    });
    it('calls cancelar_comanda with the id', async () => {
        supabase.rpc.mockResolvedValueOnce({ data: null, error: null });
        await cancelarComanda('c9');
        expect(supabase.rpc).toHaveBeenLastCalledWith('cancelar_comanda', { p_comanda_id: 'c9' });
    });
    it('detects insufficient stock errors by hint', () => {
        expect(isInsufficientStock({ hint: 'ESTOQUE_INSUFICIENTE' })).toBe(true);
        expect(isInsufficientStock({ hint: null })).toBe(false);
    });
});
