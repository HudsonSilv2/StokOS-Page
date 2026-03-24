import { render, screen } from '@testing-library/react';
import PartCard from './PartCard';
import { describe, it, expect } from 'vitest';
import { SettingsProvider } from '../context/SettingsContext';

const mockItem = {
    id: 'pt-123',
    marca: 'Polimet',
    fornecedor: 'Distribuidora Y',
    categoria: 'ACABAMENTO',
    quantidade_estoque: 30,
    valor: 65.00
};

describe('PartCard Integration', () => {
    it('renders item title completely and verifies security in values', () => {
        render(
            <SettingsProvider>
                <PartCard item={mockItem} onEdit={() => { }} onDelete={() => { }} />
            </SettingsProvider>
        );
        expect(screen.getByText('Polimet')).toBeInTheDocument();
        expect(screen.getByText('Distribuidora Y')).toBeInTheDocument();
        expect(screen.getByText('30')).toBeInTheDocument();
        // Values are formatted
        expect(screen.getByText('65,00')).toBeInTheDocument();
    });

    it('displays lower stock alerts appropriately', () => {
        const lowStockmockItem = { ...mockItem, quantidade_estoque: 2 };
        render(
            <SettingsProvider>
                <PartCard item={lowStockmockItem} onEdit={() => { }} onDelete={() => { }} />
            </SettingsProvider>
        );
        expect(screen.getByText('Baixo')).toBeInTheDocument();
    });
});
