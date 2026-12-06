import React from 'react';
import { Receipt } from 'lucide-react';

/** Formas de pagamento e divisão entre elas. Extraído do ComandaModal sem mudança visual. */
const ComandaPaymentMethods = ({ paymentMethods, togglePaymentMethod, paymentAmounts, handlePaymentAmountChange, currentTotal, discount, increment }) => {
    return (
        <>
            <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                        <Receipt className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Pagamento</span>
                        <h3 className="text-sm font-black text-gray-900">Formas de Recebimento</h3>
                    </div>
                </div>
                <div className="flex flex-wrap gap-3">
                    {['Dinheiro', 'PIX', 'Crédito', 'Débito', 'Fiado'].map(method => {
                        const isSelected = paymentMethods.includes(method);
                        return (
                            <button
                                key={method}
                                onClick={() => togglePaymentMethod(method)}
                                className={`py-3 px-6 text-xs font-black rounded-xl border transition-all active:scale-95 ${isSelected ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:text-blue-600 shadow-sm'}`}
                            >
                                {method}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Payment Amount Allocation (when 2+ methods) */}
            {paymentMethods.length >= 2 && (() => {
                const finalTotal = Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0));
                const allocatedSum = paymentMethods.reduce((sum, m) => sum + (parseFloat(paymentAmounts[m]) || 0), 0);
                const isBalanced = Math.abs(allocatedSum - finalTotal) < 0.01;

                return (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-amber-400 rounded-full flex items-center justify-center text-white text-xs font-black">$</div>
                            <div>
                                <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Dividir Pagamento</span>
                                <p className="text-[10px] text-amber-500 font-bold">Informe o valor pago em cada forma</p>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {paymentMethods.map((method) => (
                                <div key={method} className="flex items-center gap-3">
                                    <span className="text-xs font-black text-gray-700 w-20 truncate">{method}</span>
                                    <div className="relative flex-1">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">R$</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={paymentAmounts[method] || ''}
                                            onChange={(e) => handlePaymentAmountChange(method, e.target.value)}
                                            placeholder="0,00"
                                            className="w-full bg-white border border-amber-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-black text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all font-mono"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className={`flex justify-between items-center pt-3 border-t border-amber-200 text-xs font-black ${isBalanced ? 'text-emerald-600' : 'text-rose-500'}`}>
                            <span>Alocado: {allocatedSum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                            <span>Total: {finalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                        </div>
                        {!isBalanced && allocatedSum > 0 && (
                            <p className="text-[10px] font-bold text-rose-500">⚠ A soma dos valores deve ser igual ao total da venda</p>
                        )}
                    </div>
                );
            })()}
        </>
    );
};

export default ComandaPaymentMethods;
