import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// --- mocks: contexts e Supabase (o fluxo de tela é o que interessa aqui)
const rpc = vi.fn();
vi.mock('../supabaseClient', () => {
    const chain = () => {
        const q = {
            select: () => q, eq: () => q, or: () => q, limit: () => Promise.resolve({ data: [], error: null }),
            order: () => Promise.resolve({ data: [{ id: 'c1', name: 'João', phone: null }], error: null }),
            insert: () => q, single: () => Promise.resolve({ data: { id: 'c-new' }, error: null })
        };
        return q;
    };
    return { supabase: { from: vi.fn(chain), rpc: (...a) => rpc(...a) } };
});
vi.mock('../auditLogger', () => ({ auditLogger: vi.fn(), AUDIT_ACTIONS: {} }));
const showAlert = vi.fn();
vi.mock('../context/ModalContext', () => ({ useModal: () => modalCtx }));
// Objetos estáveis: identidade nova a cada render dispararia os useEffect em loop.
const storeCtx = { store: { id: 's1', name: 'Loja A', phone: '84 0000' }, user: { id: 'u1' } };
const settingsCtx = { services: [{ id: 'sv1', name: 'Troca de óleo', base_price: 40 }], infiniteStockMode: false };
const modalCtx = { showAlert: (...a) => showAlert(...a), showConfirm: () => {} };
vi.mock('../context/StoreContext', () => ({ useStore: () => storeCtx }));
vi.mock('../context/SettingsContext', () => ({ useSettings: () => settingsCtx }));

import ComandaModal from './ComandaModal';

const openCheckout = async () => {
    render(<ComandaModal isOpen onClose={vi.fn()} />);
    expect(screen.getByText('Adicionar Itens')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Troca de óleo'));
    expect(screen.getByText('Carrinho (1)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Avançar para Pagamento'));
    expect(screen.getByText('Finalizar Pedido')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Buscar cliente cadastrado...'), { target: { value: 'Maria' } });
};

describe('ComandaModal (fluxo)', () => {
    beforeEach(() => { rpc.mockReset(); showAlert.mockReset(); });

    it('Manter na Oficina salva como aberta numa única chamada', async () => {
        rpc.mockResolvedValueOnce({ data: { comanda_id: 'c9', total: 40, subtotal: 40 }, error: null });
        await openCheckout();
        fireEvent.click(screen.getByText('Manter na Oficina'));
        await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
        const [fn, args] = rpc.mock.calls[0];
        expect(fn).toBe('salvar_comanda');
        expect(args.p_status).toBe('aberta');
        expect(args.p_payments).toEqual([]);
        expect(args.p_items).toEqual([{ part_id: null, service_id: 'sv1', quantidade: 1, preco_aplicado: 40 }]);
        await waitFor(() => expect(showAlert).toHaveBeenCalledWith('Atendimento salvo na oficina!', 'success'));
    });

    it('Concluir Serviço finaliza e mostra o recibo com o telefone da loja', async () => {
        rpc.mockResolvedValueOnce({ data: { comanda_id: 'abcd1234-x', nota_id: 'n1', total: 40, subtotal: 40 }, error: null });
        await openCheckout();
        fireEvent.click(screen.getByText('Concluir Serviço'));
        await waitFor(() => expect(screen.getByText('Venda Concluída')).toBeInTheDocument());
        expect(rpc.mock.calls[0][1].p_status).toBe('finalizada');
        expect(rpc.mock.calls[0][1].p_payments).toEqual([{ method: 'PIX', amount: 40 }]);
        expect(screen.getByText('CONTATO: 84 0000')).toBeInTheDocument();
    });

    it('estoque insuficiente mostra o aviso e não sai da tela', async () => {
        rpc.mockResolvedValueOnce({ data: null, error: { message: 'Estoque insuficiente para "Óleo"', hint: 'ESTOQUE_INSUFICIENTE' } });
        await openCheckout();
        fireEvent.click(screen.getByText('Concluir Serviço'));
        await waitFor(() => expect(showAlert).toHaveBeenCalledWith(expect.stringContaining('Estoque insuficiente'), 'error'));
        expect(screen.getByText('Finalizar Pedido')).toBeInTheDocument();
    });
});
