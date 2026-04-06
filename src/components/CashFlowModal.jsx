import React, { useState } from 'react';
import { X, ArrowDownCircle, Info, DollarSign, Wallet } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';

const CashFlowModal = ({ isOpen, onClose, onSuccess }) => {
    const { store } = useStore();
    const { showAlert } = useModal();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        type: 'saida' // Default to saída as requested by client
    });

    if (!isOpen) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!store) return;
        setLoading(true);

        const { error } = await supabase
            .from('cash_flow')
            .insert({
                store_id: store.id,
                description: formData.description,
                amount: Math.max(0, parseFloat(formData.amount) || 0),
                type: formData.type
            });

        if (error) {
            showAlert('Erro ao registrar: ' + error.message, 'error');
        } else {
            setFormData({ description: '', amount: '', type: 'saida' });
            onSuccess?.();
            onClose();
        }
        setLoading(false);
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">

                {/* Header */}
                <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <ArrowDownCircle className="w-6 h-6 text-rose-600" />
                        Registrar Saída de Caixa
                    </h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-200 rounded-lg transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3">
                        <Info className="w-5 h-5 text-blue-600 shrink-0" />
                        <p className="text-xs text-blue-800 leading-relaxed font-medium">
                            Use este registro para retiradas em espécie do caixa (pagamentos de lanches, fornecedores locais, correios, etc). Isso manterá seu fechamento de dia preciso.
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Descrição do Gasto *</label>
                        <input
                            required
                            placeholder="Ex: Compra de marmitas, Correios, etc."
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-medium"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5 uppercase tracking-wider">Valor em Espécie (R$) *</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <span className="text-gray-400 font-bold">R$</span>
                            </div>
                            <input
                                required
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0,00"
                                className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-black text-lg"
                                value={formData.amount}
                                onChange={(e) => setFormData({ ...formData, amount: Math.max(0, parseFloat(e.target.value) || 0).toString() })}
                            />
                        </div>
                    </div>

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-6 py-3 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50 transition-all active:scale-95"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className={`flex-1 px-6 py-3 bg-rose-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all active:scale-95 flex items-center justify-center gap-2 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <>
                                    <Wallet className="w-4 h-4" />
                                    Confirmar Saída
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CashFlowModal;
