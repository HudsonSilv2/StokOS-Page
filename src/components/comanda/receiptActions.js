import { toPng } from 'html-to-image';
import { escapeHtml } from '../../utils';

export { escapeHtml };

const brl = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** HTML do cupom para impressora térmica (80mm). */
export function buildPrintHtml(data, store) {
    const e = escapeHtml;
    const formattedDate = new Date(data.data).toLocaleString('pt-BR');
    const doc = data.comandaId.split('-')[0];
    const itemsHtml = data.items.map(item => `
            <tr>
                <td style="padding: 4px 0; text-align: left; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">${e(item.nome)}</td>
                <td style="padding: 4px 0; text-align: center; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">${e(item.qtd)}</td>
                <td style="padding: 4px 0; text-align: right; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">R$ ${Number(item.total).toFixed(2)}</td>
            </tr>`).join('');

    return `
            <html>
            <head>
                <title>Recibo - ${e(doc)}</title>
                <style>
                    body { font-family: Arial, Helvetica, sans-serif; width: 300px; margin: 10px auto; color: #000; background: #fff; }
                    .header { text-align: center; margin-bottom: 10px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .header h2 { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -0.5px; }
                    .header p { margin: 2px 0; font-size: 11px; font-weight: bold; }
                    .info { margin-bottom: 15px; font-size: 11px; font-weight: bold; line-height: 1.4; }
                    .info-row { display: flex; justify-content: space-between; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; color: #000; }
                    th { font-size: 11px; border-bottom: 1px dashed #000; padding-bottom: 4px; text-align: left; font-weight: 900; }
                    td { padding: 4px 0; font-size: 11px; border-bottom: 1px dashed #000; font-weight: bold; line-height: 1.2; }
                    .total-box { border-top: 1px dashed #000; padding-top: 8px; text-align: right; font-weight: 900; font-size: 14px; line-height: 1.4; }
                    .sub-row { font-size: 11px; display: flex; justify-content: space-between; }
                    .grand-total { font-size: 16px; font-weight: 900; display: flex; justify-content: space-between; margin-top: 4px; border-top: 1px solid #000; padding-top: 4px; }
                    .footer { text-align: center; margin-top: 25px; font-size: 10px; color: #000; border-top: 1px dashed #000; padding-top: 10px; font-weight: 900; }
                    .footer strong { display: block; margin: 6px 0; font-size: 11px; }
                    .contato { font-size: 13px; font-weight: 900; margin: 4px 0; }
                    .stokos { font-size: 8px; margin-top: 10px; border-top: 1px solid #eee; padding-top: 4px; font-weight: bold; }
                    @media print { margin: 0; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>${e(store?.name?.toUpperCase() || 'STOKOS ERP')}</h2>
                    <p>COMPROVANTE NÃO FISCAL</p>
                </div>
                <div class="info">
                    <div class="info-row"><span>DATA:</span> <span>${e(formattedDate)}</span></div>
                    <div class="info-row"><span>DOC:</span> <span>${e(doc.toUpperCase())}</span></div>
                    <div class="info-row"><span>PGTO:</span> <span>${e(data.pagamento || 'N/A')}</span></div>
                    <div class="info-row"><span>CLIENTE:</span> <span>${e(data.customerName?.toUpperCase() || 'CONSUMIDOR')}</span></div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ITEM</th>
                            <th style="text-align: center;">QTD</th>
                            <th style="text-align: right;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>${itemsHtml}</tbody>
                </table>
                <div class="total-box">
                    ${data.desconto > 0 || data.acrescimo > 0 ? `
                        <div class="sub-row"><span>SUBTOTAL:</span> <span>${brl(data.subtotal)}</span></div>
                        ${data.desconto > 0 ? `<div class="sub-row"><span>DESCONTO:</span> <span>- ${brl(data.desconto)}</span></div>` : ''}
                        ${data.acrescimo > 0 ? `<div class="sub-row"><span>ACRÉSCIMO:</span> <span>+ ${brl(data.acrescimo)}</span></div>` : ''}
                    ` : ''}
                    <div class="grand-total"><span>TOTAL:</span> <span>${brl(data.total)}</span></div>
                </div>
                <div class="footer">
                    AGRADECEMOS A PREFERÊNCIA!<br>
                    <strong>CONFERIR PRODUTO NA HORA DA COMPRA</strong>
                    ${store?.phone ? `<div class="contato">CONTATO: ${e(store.phone)}</div>` : ''}
                    <div class="stokos">GERADO VIA STOKOS</div>
                </div>
                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 100);
                    }
                </script>
            </body>
            </html>`;
}

/** Abre a janela de impressão do cupom. */
export function printReceipt(data, store) {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(buildPrintHtml(data, store));
    printWindow.document.close();
}

/** Gera PNG do elemento #digital-receipt e baixa. */
export async function downloadReceiptImage(comandaId) {
    const element = document.getElementById('digital-receipt');
    if (!element) return;
    const originalWidth = element.style.width;
    element.style.width = '320px';
    try {
        const dataUrl = await toPng(element, {
            backgroundColor: '#fff',
            pixelRatio: 3,
            style: { margin: '0', padding: '24px', transform: 'none' }
        });
        const link = document.createElement('a');
        link.download = `recibo-${comandaId.split('-')[0]}.png`;
        link.href = dataUrl;
        link.click();
    } finally {
        element.style.width = originalWidth;
    }
}
