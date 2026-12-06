import React, { useRef, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { useModal } from '../../context/ModalContext';
import { formatBRL, buildReceiptHTML } from '../../utils';
import { toPng } from 'html-to-image';
import { X, Loader2, Download, Printer } from 'lucide-react';

const ReceiptPreviewModal = ({ previewNota, onClose }) => {
    const { store } = useStore();
    const { showAlert } = useModal();
    const receiptRef = useRef(null);
    const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);

    if (!previewNota) return null;

    const content = typeof previewNota.conteudo_recibo === 'string'
        ? JSON.parse(previewNota.conteudo_recibo)
        : previewNota.conteudo_recibo;

    if (!content) return null;

    const formattedDate = new Date(content.data || previewNota.created_at).toLocaleString('pt-BR');
    const total = formatBRL(content.total || 0);
    const docId = (previewNota.comanda_id || '').split('-')[0].toUpperCase();

    const handleDownloadReceipt = async () => {
        if (!receiptRef.current) return;
        setIsDownloadingReceipt(true);
        try {
            const originalWidth = receiptRef.current.style.width;
            receiptRef.current.style.width = '320px';

            const dataUrl = await toPng(receiptRef.current, {
                backgroundColor: '#fff',
                pixelRatio: 3,
                style: { margin: '0', padding: '24px', transform: 'none' }
            });

            receiptRef.current.style.width = originalWidth;

            const link = document.createElement('a');
            link.download = `cupom-reimpressao-${docId}.png`;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error('Erro ao gerar imagem:', err);
            showAlert('Erro ao baixar o cupom.', 'error');
        } finally {
            setIsDownloadingReceipt(false);
        }
    };

    const handlePrintReceipt = () => {
        const html = buildReceiptHTML({
            storeName: store?.name || 'STOKOS ERP',
            subtitle: 'REIMPRESSÃO / COMPROVANTE NÃO FISCAL',
            date: formattedDate,
            docId: docId,
            paymentMethod: content.pagamento || 'N/A',
            items: content.items,
            subtotal: parseFloat(content.subtotal || 0),
            desconto: parseFloat(content.desconto || 0),
            acrescimo: parseFloat(content.acrescimo || 0),
            total: parseFloat(content.total || 0),
            customerName: content.cliente?.nome || 'CONSUMIDOR',
            phone: store?.phone
        });

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Reimpressão - ${docId}</title>
                    <style>
                        body { font-family: Arial, Helvetica, sans-serif; width: 300px; margin: 10px auto; color: #000; font-weight: bold; }
                        @media print { margin: 0; }
                    </style>
                </head>
                <body>
                    ${html}
                    <script>
                        window.onload = function() { 
                            window.print(); 
                            setTimeout(() => window.close(), 100);
                        }
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    return (
        <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                    <div>
                        <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Pré-visualização</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cupom #{docId}</p>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Receipt Preview */}
                <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                    <div ref={receiptRef} id="reprint-receipt" className="bg-white mx-auto shadow-lg" style={{ fontFamily: "Arial, Helvetica, sans-serif", width: '320px', padding: '24px', color: '#000', overflow: 'hidden' }}>
                        <div style={{ textAlign: 'center', marginBottom: '15px', borderBottom: '1px dashed #000', paddingBottom: '10px' }}>
                            <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '900', letterSpacing: '-0.5px' }}>{store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                            <p style={{ margin: '2px 0', fontSize: '11px', fontWeight: '900', textTransform: 'uppercase' }}>Comprovante Não Fiscal</p>
                            <p style={{ margin: '2px 0', fontSize: '10px', fontWeight: '900' }}>(VIA SECUNDÁRIA)</p>
                            <div style={{ marginTop: '10px', textAlign: 'left', fontSize: '11px', fontWeight: '900', borderTop: '1px dashed #000', paddingTop: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DATA:</span> <span>{formattedDate}</span></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DOC:</span> <span>{docId}</span></div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>PGTO:</span> <span>{content.pagamento || 'N/A'}</span></div>
                                {content.cliente && <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '900' }}><span>CLIENTE:</span> <span>{content.cliente?.toUpperCase()}</span></div>}
                            </div>
                        </div>

                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px' }}>
                            <thead>
                                <tr>
                                    <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'left', fontWeight: '900' }}>Item</th>
                                    <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'center', fontWeight: '900' }}>Qtd</th>
                                    <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'right', fontWeight: '900' }}>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {content.items.map((item, idx) => (
                                    <tr key={idx}>
                                        <td style={{ padding: '4px 0', textAlign: 'left', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>{item.nome}</td>
                                        <td style={{ padding: '4px 0', textAlign: 'center', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>{item.qtd}</td>
                                        <td style={{ padding: '4px 0', textAlign: 'right', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>R$ {item.total.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div style={{ borderTop: '1px dashed #000', paddingTop: '10px', textAlign: 'right', fontWeight: 'bold', fontSize: '16px' }}>
                            {(content.desconto > 0 || content.acrescimo > 0) && (
                                <>
                                    <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '2px' }}>Subtotal: {formatBRL(content.subtotal || 0)}</div>
                                    {content.desconto > 0 && <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '2px', color: '#000' }}>Desconto: - {formatBRL(content.desconto)}</div>}
                                    {content.acrescimo > 0 && <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '4px', color: '#000' }}>Acréscimo: + {formatBRL(content.acrescimo)}</div>}
                                </>
                            )}
                            Valor Total: {total}
                        </div>

                        <div style={{ textAlign: 'center', marginTop: '25px', fontSize: '11px', color: '#000', fontWeight: '900', textTransform: 'uppercase' }}>
                            <p style={{ margin: '0', fontWeight: 'bold' }}>Agradecemos a preferência!</p>
                            <p style={{ margin: '8px 0', fontWeight: '900', fontSize: '12px' }}>CONFERIR PRODUTO NA HORA DA COMPRA</p>
                            {store?.phone && <span style={{ display: 'inline-block', padding: '2px 10px', border: '1px solid #000', fontWeight: '999', fontSize: '13px' }}>CONTATO: {store.phone}</span>}
                            <p style={{ marginTop: '15px', fontSize: '9px', fontWeight: 'bold', opacity: '0.6' }}>Gerado via StokOS</p>
                        </div>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex gap-3">
                    <button onClick={onClose} className="py-3 px-4 bg-white border border-gray-200 rounded-xl font-black text-xs uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-colors active:scale-95">Fechar</button>
                    <button onClick={handlePrintReceipt} className="flex-1 py-3 bg-white border border-gray-200 rounded-xl font-black text-xs uppercase tracking-widest text-gray-600 flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95">
                        <Printer className="w-4 h-4" /> Imprimir
                    </button>
                    <button onClick={handleDownloadReceipt} disabled={isDownloadingReceipt} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95 transition-all disabled:opacity-50">
                        {isDownloadingReceipt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        {isDownloadingReceipt ? 'Gerando...' : 'Baixar'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ReceiptPreviewModal;
