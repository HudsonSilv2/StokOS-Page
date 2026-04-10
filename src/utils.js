/**
 * StokOS Shared Utilities
 * Centralizes repeated logic to follow DRY principles.
 */

// ── Currency Formatting ──────────────────────────────────────────────
export const formatBRL = (value) =>
    parseFloat(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ── CSV Export ───────────────────────────────────────────────────────
/**
 * Downloads a CSV file from an array of data rows.
 * @param {string[]} headers - Column header labels
 * @param {any[][]} rows - Array of arrays, each inner array is one row of values
 * @param {string} filename - Output filename (without extension)
 */
export const downloadCSV = (headers, rows, filename) => {
    const csvRows = [headers.join(',')];
    rows.forEach(values => csvRows.push(values.join(',')));

    const csvContent = '\uFEFF' + csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

// ── Receipt Image Download ───────────────────────────────────────────
/**
 * Renders receipt HTML into a temporary visible container and downloads as PNG.
 * Must be visible for html-to-image to capture correctly.
 * @param {string} innerHTML - The receipt HTML content
 * @param {string} filename - Output filename (without extension)
 * @returns {Promise<void>}
 */
export const downloadReceiptAsImage = async (innerHTML, filename) => {
    const { toPng } = await import('html-to-image');

    const container = document.createElement('div');
    container.style.cssText = [
        'position:fixed',
        'z-index:99999',
        'left:50%',
        'top:50%',
        'transform:translate(-50%,-50%)',
        'font-family:Arial, Helvetica, sans-serif',
        'width:300px',
        'padding:20px',
        'background:white',
        'color:#000',
        'opacity:0',
        'pointer-events:none',
    ].join(';');
    container.innerHTML = innerHTML;
    document.body.appendChild(container);

    // Small delay to let the browser layout/paint the element
    await new Promise(r => setTimeout(r, 150));

    // Make visible for capture
    container.style.opacity = '1';
    await new Promise(r => setTimeout(r, 100));

    try {
        const dataUrl = await toPng(container, { backgroundColor: '#fff', pixelRatio: 2, cacheBust: true });
        const link = document.createElement('a');
        link.download = `${filename}.png`;
        link.href = dataUrl;
        link.click();
    } catch (err) {
        console.error('Erro ao gerar imagem:', err);
        throw new Error('Erro ao gerar imagem do cupom.');
    } finally {
        document.body.removeChild(container);
    }
};

// ── Receipt HTML Builder ─────────────────────────────────────────────
/**
 * Generates the inner HTML for a receipt from structured data.
 * @param {Object} params
 * @param {string} params.storeName
 * @param {string} params.subtitle - e.g. "Comprovante Não Fiscal"
 * @param {string} params.date
 * @param {string} params.docId
 * @param {string} params.paymentMethod
 * @param {Array<{nome:string, qtd:number, total:number}>} params.items
 * @param {number} params.subtotal
 * @param {number} params.desconto
 * @param {number} params.acrescimo
 * @param {number} params.total
 * @param {string} [params.customerName]
 * @returns {string}
 */
export const buildReceiptHTML = ({ storeName, subtitle, date, docId, paymentMethod, items, subtotal, desconto, acrescimo, total, customerName }) => {
    const itemsHtml = items.map(item => `
        <tr>
            <td style="padding:4px 0;text-align:left;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;">${item.nome}</td>
            <td style="padding:4px 0;text-align:center;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;">${item.qtd}</td>
            <td style="padding:4px 0;text-align:right;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;">R$ ${item.total.toFixed(2)}</td>
        </tr>
    `).join('');

    const totalFormatted = formatBRL(total);

    return `
        <div style="text-align:center;margin-bottom:15px;border-bottom:1px dashed #000;padding-bottom:10px;">
            <h2 style="margin:0;font-size:18px;">${storeName}</h2>
            <p style="margin:2px 0;font-size:12px;">${subtitle}</p>
            <p style="margin:2px 0;font-size:12px;">Data: ${date}</p>
            <p style="margin:2px 0;font-size:12px;">Doc: ${docId}</p>
            ${customerName ? `<p style="margin:2px 0;font-size:12px;">Cliente: ${customerName}</p>` : ''}
            <p style="margin:2px 0;font-size:12px;">Pgto: ${paymentMethod}</p>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:15px;">
            <thead>
                <tr>
                    <th style="font-size:12px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:left;">Item</th>
                    <th style="font-size:12px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:center;">Qtd</th>
                    <th style="font-size:12px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:right;">Total</th>
                </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
        </table>
        <div style="border-top:1px dashed #000;padding-top:10px;text-align:right;font-weight:bold;font-size:16px;">
            ${desconto > 0 || acrescimo > 0 ? `
                <div style="font-size:12px;font-weight:bold;margin-bottom:2px;">Subtotal: ${formatBRL(subtotal)}</div>
                ${desconto > 0 ? `<div style="font-size:12px;font-weight:bold;margin-bottom:2px;color:#000;">Desconto: - ${formatBRL(desconto)}</div>` : ''}
                ${acrescimo > 0 ? `<div style="font-size:12px;font-weight:bold;margin-bottom:4px;color:#000;">Acréscimo: + ${formatBRL(acrescimo)}</div>` : ''}
            ` : ''}
            Valor Total: ${totalFormatted}
        </div>
        <div style="text-align:center;margin-top:20px;font-size:11px;color:#000;font-weight:bold;">
            Agradecemos a preferência!<br>
            <strong style="display:block;margin:5px 0;color:#000;font-size:12px;font-weight:900;">CONFERIR PRODUTO NA HORA DA COMPRA</strong>
            Gerado via StokOS
        </div>
    `;
};
