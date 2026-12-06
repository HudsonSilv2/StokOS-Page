import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const store = { id: 'store-1', name: 'Loja Teste' };
const user = { id: 'user-1' };
const storeCtx = { store, user, loading: false, storeError: null };

vi.mock('./context/StoreContext', () => ({
    StoreProvider: ({ children }) => children,
    useStore: () => storeCtx,
}));
vi.mock('./context/SettingsContext', () => ({
    SettingsProvider: ({ children }) => children,
    useSettings: () => ({}),
}));
vi.mock('./components/Header', () => ({ default: () => null }));
vi.mock('./pages/Home', () => ({ default: () => <div>HOME</div> }));
vi.mock('./pages/ShoppingList', () => ({ default: () => <div>LISTA DE REPOSICAO</div> }));

import App from './App';

const renderAt = (path) =>
    render(
        <MemoryRouter initialEntries={[path]}>
            <App />
        </MemoryRouter>
    );

describe('rotas', () => {
    it('abre a lista de reposição em /shopping-list', async () => {
        renderAt('/shopping-list');
        expect(await screen.findByText('LISTA DE REPOSICAO')).toBeInTheDocument();
    });

    it('redireciona rota desconhecida para a Home', async () => {
        renderAt('/rota-que-nao-existe');
        expect(await screen.findByText('HOME')).toBeInTheDocument();
    });
});
