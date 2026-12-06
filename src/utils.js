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
 * @param {string} delimiter - CSV separator (default to semicolon for BR Excel)
 */
export const downloadCSV = (headers, rows, filename, delimiter = ';') => {
    const escape = (val) => {
        const str = String(val === null || val === undefined ? '' : val);
        // If it contains the delimiter, newline or double quotes, wrap in quotes and escape internal quotes
        if (str.includes(delimiter) || str.includes('\n') || str.includes('"')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
    };

    const csvRows = [headers.map(escape).join(delimiter)];
    rows.forEach(row => {
        if (Array.isArray(row)) {
            csvRows.push(row.map(escape).join(delimiter));
        } else if (typeof row === 'string') {
            // For custom separator lines (like section headers)
            csvRows.push(row);
        }
    });

    // UTF-8 BOM (\uFEFF) helps Excel recognize encoding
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

/** Escapa texto do usuário antes de montar HTML. */
export const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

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
export const buildReceiptHTML = ({ storeName, subtitle, date, docId, paymentMethod, items, subtotal, desconto, acrescimo, total, customerName, phone }) => {
    const itemsHtml = items.map(item => `
        <tr>
            <td style="padding:4px 0;text-align:left;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;line-height:1.2;">${escapeHtml(item.nome)}</td>
            <td style="padding:4px 0;text-align:center;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;">${item.qtd}</td>
            <td style="padding:4px 0;text-align:right;font-size:12px;border-bottom:1px dashed #000;font-weight:bold;">R$ ${item.total.toFixed(2)}</td>
        </tr>
    `).join('');

    const totalFormatted = formatBRL(total);

    return `
        <div style="text-align:center;margin-bottom:12px;border-bottom:1px dashed #000;padding-bottom:10px;">
            <h2 style="margin:0;font-size:20px;font-weight:900;letter-spacing:-0.5px;line-height:1;">${escapeHtml(storeName?.toUpperCase() || 'STOKOS ERP')}</h2>
            <p style="margin:4px 0 0;font-size:11px;font-weight:900;text-transform:uppercase;">${subtitle?.toUpperCase()}</p>
        </div>
        
        <div style="margin-bottom:15px;font-size:11px;font-weight:bold;line-height:1.4;">
            <div style="display:flex;justify-content:space-between;"><span>DATA:</span> <span>${date}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>DOC:</span> <span>${docId}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>PGTO:</span> <span>${paymentMethod || 'N/A'}</span></div>
            ${customerName ? `<div style="display:flex;justify-content:space-between;"><span>CLIENTE:</span> <span>${escapeHtml(customerName?.toUpperCase())}</span></div>` : ''}
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:10px;">
            <thead>
                <tr>
                    <th style="font-size:11px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:left;font-weight:900;">ITEM</th>
                    <th style="font-size:11px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:center;font-weight:900;">QTD</th>
                    <th style="font-size:11px;border-bottom:1px dashed #000;padding-bottom:4px;text-align:right;font-weight:900;">TOTAL</th>
                </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
        </table>

        <div style="border-top:1px dashed #000;padding-top:8px;text-align:right;font-weight:bold;font-size:14px;line-height:1.4;">
            ${desconto > 0 || acrescimo > 0 ? `
                <div style="font-size:11px;display:flex;justify-content:space-between;"><span>SUBTOTAL:</span> <span>${formatBRL(subtotal)}</span></div>
                ${desconto > 0 ? `<div style="font-size:11px;display:flex;justify-content:space-between;"><span>DESCONTO:</span> <span>- ${formatBRL(desconto)}</span></div>` : ''}
                ${acrescimo > 0 ? `<div style="font-size:11px;display:flex;justify-content:space-between;"><span>ACRÉSCIMO:</span> <span>+ ${formatBRL(acrescimo)}</span></div>` : ''}
            ` : ''}
            <div style="font-size:16px;font-weight:900;display:flex;justify-content:space-between;margin-top:4px;border-top:1px solid #000;padding-top:4px;">
                <span>TOTAL:</span> <span>${totalFormatted}</span>
            </div>
        </div>

        <div style="text-align:center;margin-top:25px;font-size:10px;color:#000;font-weight:bold;border-top:1px dashed #000;padding-top:10px;">
            AGRADECEMOS A PREFERÊNCIA!<br>
            <strong style="display:block;margin:6px 0;color:#000;font-size:11px;font-weight:900;">CONFERIR PRODUTO NA HORA DA COMPRA</strong>
            ${phone ? `<div style="font-size:13px;font-weight:900;margin:4px 0;">CONTATO: ${escapeHtml(phone)}</div>` : ''}
            <div style="font-size:9px;margin-top:10px;border-top:1px solid #eee;padding-top:4px;">GERADO VIA STOKOS</div>
        </div>
    `;
};
