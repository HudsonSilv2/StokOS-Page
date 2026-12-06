import React from 'react';
import ReceiptView from './ReceiptView';
import { X, FileText } from 'lucide-react';

/** Prévia do recibo antes de finalizar. Extraído do ComandaModal sem mudança visual. */
const ComandaReceiptPreview = ({ showPreview, setShowPreview, getPreviewData, store }) => {
    if (!showPreview) return null;
    return (
        <div className="absolute inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex flex-col items-center justify-start p-4 sm:p-8 overflow-y-auto">
            <div className="w-full max-w-md bg-white border border-gray-200 shadow-2xl rounded-2xl overflow-hidden animate-in zoom-in-95">
                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-black text-gray-900 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-500" />
                        Prévia do Recibo
                    </h3>
                    <button onClick={() => setShowPreview(false)} className="p-2 bg-white rounded-lg border border-gray-200 text-gray-400 hover:text-gray-900 transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>
                {(() => {
                    const prevData = getPreviewData();
                    return (
                        <div className="p-6 bg-white font-sans text-black" style={{ minHeight: '400px' }}>
                            <ReceiptView data={prevData} storeName={store?.name} showFooter={false} />
                        </div>
                    );
                })()}
                <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-3">
                    <button onClick={() => setShowPreview(false)} className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-gray-50 transition-colors shadow-sm">
                        Voltar ao Pagamento
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ComandaReceiptPreview;
