import { render, screen } from '@testing-library/react';
import PartCard from './PartCard';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SettingsProvider } from '../context/SettingsContext';
import { StoreProvider } from '../context/StoreContext';
import { ModalProvider } from '../context/ModalContext';

// Mock Supabase
vi.mock('../supabaseClient', () => ({
    supabase: {
        auth: {
            getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
            onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } }))
        },
        from: vi.fn(() => ({
            select: vi.fn(() => ({
                eq: vi.fn(() => ({
                    order: vi.fn(() => Promise.resolve({ data: [], error: null }))
                }))
            }))
        }))
    }
}));

const mockItem = {
    id: 'pt-123',
    nome: 'Pneu Dianteiro',
    marca: 'Polimet',
    fornecedor: 'Distribuidora Y',
    categoria: 'ACABAMENTO',
    quantidade_estoque: 30,
    valor: 65.00,
    estoque_minimo: 5
};

describe('PartCard Integration', () => {
    it('renders item title completely and verifies security in values', () => {
        render(
            <StoreProvider>
                <ModalProvider>
                    <SettingsProvider>
                        <PartCard item={mockItem} onEdit={() => { }} onDelete={() => { }} />
                    </SettingsProvider>
                </ModalProvider>
            </StoreProvider>
        );
        expect(screen.getByText('Pneu Dianteiro')).toBeInTheDocument();
        expect(screen.getByText('Polimet')).toBeInTheDocument();
        expect(screen.getByText('Distribuidora Y')).toBeInTheDocument();
        expect(screen.getByText('30')).toBeInTheDocument();
        // Values are formatted
        expect(screen.getByText('65,00')).toBeInTheDocument();
    });

    it('displays lower stock alerts appropriately', () => {
        const lowStockmockItem = { ...mockItem, quantidade_estoque: 2 };
        render(
            <StoreProvider>
                <ModalProvider>
                    <SettingsProvider>
                        <PartCard item={lowStockmockItem} onEdit={() => { }} onDelete={() => { }} />
                    </SettingsProvider>
                </ModalProvider>
            </StoreProvider>
        );
        expect(screen.getByText('REPOSIÇÃO')).toBeInTheDocument();
    });
});

describe('PartCard mobile/tablet (lista em linha)', () => {
    const renderCard = (item) => render(
        <StoreProvider>
            <ModalProvider>
                <SettingsProvider>
                    <PartCard item={item} onEdit={() => { }} onDelete={() => { }} />
                </SettingsProvider>
            </ModalProvider>
        </StoreProvider>
    );

    beforeEach(() => {
        // Simula tela < 1024px
        window.matchMedia = vi.fn((query) => ({
            matches: false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
    });

    afterEach(() => {
        delete window.matchMedia;
    });

    it('renderiza o card compacto com nome, fornecedor, preço e estoque', () => {
        renderCard(mockItem);
        expect(screen.getByRole('article')).toBeInTheDocument();
        expect(screen.getByText('Pneu Dianteiro')).toBeInTheDocument();
        expect(screen.getByText('Distribuidora Y')).toBeInTheDocument();
        expect(screen.getByText('65,00')).toBeInTheDocument();
        expect(screen.getByText(/30 em estoque/)).toBeInTheDocument();
        expect(screen.getByLabelText('Editar Pneu Dianteiro')).toBeInTheDocument();
    });

    it('mostra o selo de oculto sem quebrar', () => {
        renderCard({ ...mockItem, ativo: false });
        expect(screen.getByText('Oculto')).toBeInTheDocument();
    });
});

describe('PartCard desktop', () => {
    it('item oculto não quebra o card (EyeOff importado)', () => {
        render(
            <StoreProvider>
                <ModalProvider>
                    <SettingsProvider>
                        <PartCard item={{ ...mockItem, ativo: false }} onEdit={() => { }} onDelete={() => { }} />
                    </SettingsProvider>
                </ModalProvider>
            </StoreProvider>
        );
        expect(screen.getByText('OCULTO')).toBeInTheDocument();
    });
});
