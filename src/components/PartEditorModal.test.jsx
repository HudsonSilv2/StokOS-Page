import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PartEditorModal from './PartEditorModal';

const settings = {
    categories: [
        { name: 'Freios', subcategories: ['Pastilha', 'Disco'] },
        { name: 'Motor', subcategories: [] },
    ],
    suppliers: [{ id: 'sup-1', name: 'Distribuidora X' }],
    motorcycleModels: [{ id: 'm1', name: 'CG 160' }, { id: 'm2', name: 'Biz 125' }],
    brands: [{ name: 'Cobreq' }],
    infiniteStockMode: false,
    addBrand: vi.fn(() => Promise.resolve()),
    addSupplier: vi.fn((name) => Promise.resolve({ id: 'sup-new', name })),
};

vi.mock('../context/SettingsContext', () => ({ useSettings: () => settings }));

const existingPart = {
    id: 'pt-1',
    nome: 'Rolamento 6202',
    categoria: 'Rolamentos', // fora da lista de categorias configuradas
    subcategoria: '',
    marca: 'Cobreq',
    fornecedor_id: 'sup-1',
    modelos_compativeis: ['CG 160'],
    valor: 25,
    quantidade_estoque: 3,
    estoque_minimo: 2,
    estoque_maximo: 10,
    ativo: true,
};

const renderModal = (props = {}) => {
    const onSave = vi.fn(() => Promise.resolve());
    const onClose = vi.fn();
    render(<PartEditorModal isOpen onClose={onClose} onSave={onSave} initialData={null} {...props} />);
    return { onSave, onClose };
};

const submit = () => fireEvent.click(screen.getByRole('button', { name: /cadastrar peça|salvar alterações/i }));

describe('PartEditorModal', () => {
    beforeEach(() => vi.clearAllMocks());

    it('mantém a categoria atual da peça mesmo fora da lista e salva sem erro', async () => {
        const { onSave } = renderModal({ initialData: existingPart });

        await waitFor(() => expect(screen.getByLabelText(/nome do produto/i)).toHaveValue('Rolamento 6202'));
        expect(screen.getByRole('button', { name: /^categoria/i })).toHaveTextContent('Rolamentos');

        submit();
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(onSave.mock.calls[0][0]).toMatchObject({
            categoria: 'Rolamentos',
            valor: 25,
            quantidade_estoque: 3,
            estoque_minimo: 2,
            estoque_maximo: 10,
            fornecedor_id: 'sup-1',
        });
    });

    it('cadastra peça nova escolhendo categoria, subcategoria, modelo e usando o stepper', async () => {
        const { onSave } = renderModal();

        fireEvent.change(screen.getByLabelText(/nome do produto/i), { target: { value: 'Pastilha dianteira' } });

        fireEvent.click(screen.getByRole('button', { name: /^categoria/i }));
        fireEvent.click(screen.getByRole('option', { name: 'Freios' }));

        fireEvent.click(screen.getByRole('button', { name: /^subcategoria/i }));
        fireEvent.click(screen.getByRole('option', { name: 'Pastilha' }));

        fireEvent.change(screen.getByLabelText(/preço de venda/i), { target: { value: '49.9' } });
        fireEvent.click(screen.getByRole('button', { name: /aumentar estoque atual/i }));
        fireEvent.click(screen.getByRole('button', { name: /aumentar estoque atual/i }));

        fireEvent.click(screen.getByRole('button', { name: 'Biz 125' }));

        submit();
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(onSave.mock.calls[0][0]).toMatchObject({
            nome: 'Pastilha dianteira',
            categoria: 'Freios',
            subcategoria: 'Pastilha',
            valor: 49.9,
            quantidade_estoque: 2,
            modelos_compativeis: ['Biz 125'],
            ativo: true,
        });
    });

    it('cria marca e fornecedor novos só ao salvar', async () => {
        const { onSave } = renderModal({ initialData: { ...existingPart, marca: '', fornecedor_id: '' } });
        await waitFor(() => expect(screen.getByLabelText(/nome do produto/i)).toHaveValue('Rolamento 6202'));

        fireEvent.click(screen.getByRole('button', { name: /^marca/i }));
        fireEvent.change(screen.getByLabelText('Pesquisar'), { target: { value: 'SKF' } });
        fireEvent.keyDown(screen.getByLabelText('Pesquisar'), { key: 'Enter' });
        expect(screen.getByText('Será criada')).toBeInTheDocument();
        await waitFor(() => expect(screen.queryAllByLabelText('Pesquisar')).toHaveLength(0));

        fireEvent.click(screen.getByRole('button', { name: /^fornecedor/i }));
        fireEvent.change(screen.getByLabelText('Pesquisar'), { target: { value: 'Rolamentos Norte' } });
        fireEvent.click(screen.getByRole('option', { name: /criar "rolamentos norte"/i }));

        submit();
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(settings.addBrand).toHaveBeenCalledWith('SKF');
        expect(settings.addSupplier).toHaveBeenCalledWith('Rolamentos Norte');
        expect(onSave.mock.calls[0][0]).toMatchObject({ marca: 'SKF', fornecedor_id: 'sup-new' });
    });

    it('bloqueia máximo menor que mínimo', async () => {
        const { onSave } = renderModal({ initialData: { ...existingPart, estoque_minimo: 5, estoque_maximo: 2 } });
        await waitFor(() => expect(screen.getByText(/máximo não pode ser menor/i)).toBeInTheDocument());
        submit();
        await new Promise(r => setTimeout(r, 20));
        expect(onSave).not.toHaveBeenCalled();
    });

    it('ocultar do catálogo envia ativo=false', async () => {
        const { onSave } = renderModal({ initialData: existingPart });
        await waitFor(() => expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true'));
        fireEvent.click(screen.getByRole('switch'));
        expect(screen.getByText(/não aparece nas vendas/i)).toBeInTheDocument();
        submit();
        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(onSave.mock.calls[0][0].ativo).toBe(false);
    });

    it('fecha com Esc', async () => {
        const { onClose } = renderModal({ initialData: existingPart });
        fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
        expect(onClose).toHaveBeenCalled();
    });
});
