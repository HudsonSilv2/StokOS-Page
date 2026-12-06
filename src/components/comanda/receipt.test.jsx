import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ReceiptView from './ReceiptView';
import { buildPrintHtml, escapeHtml } from './receiptActions';

const data = {
    comandaId: 'abcd1234-0000',
    data: '2026-12-05T12:00:00Z',
    pagamento: 'PIX',
    customerName: 'João',
    items: [{ nome: 'Pastilha <b>', qtd: 2, total: 100 }],
    subtotal: 100, desconto: 10, acrescimo: 0, total: 90
};

describe('ReceiptView', () => {
    it('mostra o telefone da loja quando existe', () => {
        render(<ReceiptView data={data} storeName="Loja A" phone="84 99999-0000" />);
        expect(screen.getByText('CONTATO: 84 99999-0000')).toBeInTheDocument();
        expect(screen.getByText('LOJA A')).toBeInTheDocument();
        expect(screen.getByText('ABCD1234')).toBeInTheDocument();
    });
    it('não mostra linha de contato sem telefone', () => {
        render(<ReceiptView data={data} storeName="Loja B" />);
        expect(screen.queryByText(/CONTATO:/)).toBeNull();
    });
    it('prévia sem rodapé', () => {
        render(<ReceiptView data={data} storeName="Loja" showFooter={false} />);
        expect(screen.queryByText(/Agradecemos/i)).toBeNull();
        expect(screen.getByText('- R$ 10.00')).toBeInTheDocument();
    });
});

describe('cupom impresso', () => {
    it('escapa HTML vindo do usuário', () => {
        expect(escapeHtml('<script>"x"</script>')).toBe('&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
        const html = buildPrintHtml(data, { name: 'Loja', phone: null });
        expect(html).toContain('Pastilha &lt;b&gt;');
        expect(html).not.toContain('Pastilha <b>');
    });
    it('usa o telefone da loja, nunca um número fixo', () => {
        expect(buildPrintHtml(data, { name: 'Loja', phone: '11 1234' })).toContain('CONTATO: 11 1234');
        expect(buildPrintHtml(data, { name: 'Loja' })).not.toContain('CONTATO:');
    });
});
