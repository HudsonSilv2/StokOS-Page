import React from 'react';
import { CheckCircle, Trash2, FileText, ArrowLeft, Save } from 'lucide-react';

/** Rodapé da etapa 2: voltar, cancelar, prévia, salvar e concluir. Extraído do ComandaModal sem mudança visual. */
const ComandaFooter = ({ setStep, initialComandaId, handleCancelService, isFinalizing, setShowPreview, handleCheckout, cart, paymentMethods, paymentAmounts, currentTotal, discount, increment }) => {
    return (
        <div className="px-8 py-6 bg-white border-t border-gray-200 flex flex-col sm:flex-row items-center gap-6 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] z-10">
            {/* secondary actions */}
            <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
                <button
                    onClick={() => setStep(1)}
                    className="group flex items-center gap-2 px-4 py-2 text-[11px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-900 transition-all"
                >
                    <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                    Voltar
                </button>

                {initialComandaId && (
                    <button
                        onClick={handleCancelService}
                        disabled={isFinalizing}
                        className="flex items-center gap-2 px-4 py-2 text-rose-400 hover:text-rose-600 font-black text-[11px] uppercase tracking-widest transition-all disabled:opacity-50"
                    >
                        <Trash2 className="w-4 h-4" />
                        Cancelar
                    </button>
                )}

                <button
                    onClick={() => setShowPreview(true)}
                    className="flex items-center gap-2 px-4 py-2 text-blue-500 hover:text-blue-700 font-black text-[11px] uppercase tracking-widest transition-all disabled:opacity-50"
                >
                    <FileText className="w-4 h-4" />
                    Prévia Recibo
                </button>
            </div>

            {/* primary actions */}
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto sm:ml-auto">
                <button
                    onClick={() => handleCheckout('aberta')}
                    disabled={isFinalizing || cart.length === 0}
                    className="group w-full sm:w-auto h-14 px-8 bg-white border-2 border-amber-500 text-amber-600 hover:bg-amber-50 font-black rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30 flex items-center justify-center gap-3"
                >
                    <Save className="w-5 h-5 transition-transform group-hover:scale-110" />
                    {isFinalizing ? 'Processando...' : 'Manter na Oficina'}
                </button>

                <button
                    onClick={() => handleCheckout('finalizada')}
                    disabled={isFinalizing || paymentMethods.length === 0 || (paymentMethods.length >= 2 && Math.abs(paymentMethods.reduce((s, m) => s + (parseFloat(paymentAmounts[m]) || 0), 0) - Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0))) > 0.01)}
                    className="group w-full sm:w-auto h-14 px-10 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-95 shadow-xl shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-3"
                >
                    <CheckCircle className="w-6 h-6 transition-transform group-hover:rotate-12" />
                    {isFinalizing ? 'Finalizando...' : 'Concluir Serviço'}
                </button>
            </div>
        </div>
    );
};

export default ComandaFooter;
