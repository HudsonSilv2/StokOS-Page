import React from 'react';
import ReceiptView from './ReceiptView';
import { CheckCircle, Printer, Receipt, Download, FileText } from 'lucide-react';

/** Tela 3: venda concluída (ações + recibo digital). Extraído do ComandaModal sem mudança visual. */
const ComandaSuccess = ({ successData, store, downloadReceipt, isDownloading, printPhysicalReceipt, handleCloseFull }) => {
    return (
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50">
            {/* Success Message Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 border-b md:border-b-0 md:border-r border-gray-100">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center border-4 border-white shadow-sm mb-4 animate-bounce">
                    <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-black text-gray-900 mb-1 tracking-tight">Sucesso!</h2>
                <p className="text-gray-500 font-medium mb-6 text-center text-sm">Venda registrada e estoque atualizado.</p>

                <div className="grid grid-cols-1 gap-3 w-full max-w-xs">
                    <button onClick={downloadReceipt} disabled={isDownloading} className="w-full px-6 py-3 bg-white border border-gray-200 shadow-sm text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95 disabled:opacity-50">
                        <Download className="w-4 h-4" />
                        {isDownloading ? 'Gerando...' : 'Baixar Recibo (Foto)'}
                    </button>
                    <button onClick={printPhysicalReceipt} className="w-full px-6 py-3 bg-white border border-gray-200 shadow-sm text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95">
                        <Printer className="w-4 h-4" />
                        Imprimir Cupom
                    </button>
                    <button onClick={handleCloseFull} className="w-full px-6 py-3 bg-blue-600 text-white font-black rounded-xl border-2 border-blue-600 flex items-center justify-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-600/20 active:scale-95 transition-all">
                        Nova Venda
                    </button>
                </div>
            </div>

            {/* Digital Receipt Preview (The "Read" experience) */}
            <div className="w-full md:w-96 bg-gray-200 p-4 sm:p-6 overflow-y-auto flex flex-col items-center">
                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2 self-start">
                    <FileText className="w-3 h-3" />
                    Prévia do Recibo
                </div>

                <div
                    id="digital-receipt"
                    className="bg-white shadow-xl w-full max-w-[320px] font-sans text-black overflow-hidden"
                    style={{ minHeight: '400px', padding: '24px' }}
                >
                    <ReceiptView data={successData} storeName={store?.name} phone={store?.phone} />
                </div>
            </div>
        </div>
    );
};

export default ComandaSuccess;
