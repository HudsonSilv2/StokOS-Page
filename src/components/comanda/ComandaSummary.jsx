import React from 'react';
import { Receipt, FileText } from 'lucide-react';

/** Desconto, acréscimo, total final e identificação da moto. Extraído do ComandaModal sem mudança visual. */
const ComandaSummary = ({ discount, setDiscount, increment, setIncrement, currentTotal, notes, setNotes }) => {
    return (
        <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block ml-1">Desconto</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs font-bold">R$</span>
                            <input
                                type="number"
                                min="0"
                                value={discount}
                                onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0).toString())}
                                className="w-full bg-slate-50 border border-gray-100 rounded-xl pl-8 pr-4 py-2.5 text-sm font-black text-rose-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/10 focus:border-rose-300 transition-all font-mono"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block ml-1">Acréscimo</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs font-bold">R$</span>
                            <input
                                type="number"
                                min="0"
                                value={increment}
                                onChange={(e) => setIncrement(Math.max(0, parseFloat(e.target.value) || 0).toString())}
                                className="w-full bg-slate-50 border border-gray-100 rounded-xl pl-8 pr-4 py-2.5 text-sm font-black text-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-300 transition-all font-mono"
                            />
                        </div>
                    </div>
                </div>

                <div className="pt-6 border-t border-gray-100 space-y-3">
                    <div className="flex justify-between items-center text-xs font-bold text-gray-400 uppercase tracking-widest">
                        <span>Subtotal</span>
                        <span>{currentTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                    </div>
                    {(parseFloat(discount) > 0 || parseFloat(increment) > 0) && (
                        <div className="space-y-2">
                            {parseFloat(discount) > 0 && <div className="flex justify-between items-center text-xs font-black text-rose-500"><span>Desconto</span><span>- {(parseFloat(discount) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>}
                            {parseFloat(increment) > 0 && <div className="flex justify-between items-center text-xs font-black text-emerald-500"><span>Acréscimo</span><span>+ {(parseFloat(increment) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>}
                        </div>
                    )}
                    <div className="pt-4 border-t border-gray-100 flex justify-between items-end">
                        <div>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Total Final</span>
                            <span className="text-4xl font-black text-gray-900 tracking-tighter leading-none">
                                {Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </span>
                        </div>
                        <Receipt className="w-10 h-10 text-gray-100" />
                    </div>
                </div>
            </div>

            {/* Bike/Moto Identification */}
            <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                        <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Identificação do Atendimento</span>
                        <h3 className="text-sm font-black text-gray-900">Moto / Bike / Placa</h3>
                    </div>
                </div>
                <input
                    type="text"
                    placeholder="Ex: Honda CB 500 - Placa ABC-1234..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm font-bold transition-all"
                />
            </div>


        </div>
    );
};

export default ComandaSummary;
