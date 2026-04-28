import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Search, Copy, MessageCircle, AlertCircle, Loader2, Package, RefreshCw } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';
import { downloadCSV } from '../utils';
import { useModal } from '../context/ModalContext';

const ShoppingList = () => {
    const { store } = useStore();
    const navigate = useNavigate();
    const { showAlert } = useModal();
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchLowStock = useCallback(async () => {
        if (!store) return;
        setLoading(true);
        const { data, error } = await supabase
            .from('parts')
            .select('*')
            .eq('store_id', store.id)
            .order('nome', { ascending: true });

        if (error) console.error('Erro:', error);
        else {
            // Filter items strictly below minimum stock
            const lowStockItems = (data || []).filter(item =>
                parseInt(item.quantidade_estoque || 0) < (item.estoque_minimo || 1)
            );
            setItems(lowStockItems);
        }
        setLoading(false);
    }, [store]);

    useEffect(() => {
        if (store) {
            const timer = setTimeout(() => fetchLowStock(), 0);
            return () => clearTimeout(timer);
        }
    }, [store, fetchLowStock]);

    const copyToClipboard = () => {
        const text = items.map(it => {
            const max = it.estoque_maximo || it.estoque_minimo || 1;
            const current = parseInt(it.quantidade_estoque || 0);
            const needed = Math.max(max - current, 1);
            const status = current === 0 ? '🔴 [ESGOTADO]' : '🟡 [REPOSIÇÃO]';
            return `${status} • ${it.nome} (${it.marca || 'S/M'}) - Comprar: ${needed} un (Estoque atual: ${it.quantidade_estoque})`;
        }).join('\n');

        const header = `📦 *LISTA DE REPOSIÇÃO INTELIGENTE- ${store?.name?.toUpperCase()}*\nFocando em itens esgotados e abaixo do mínimo:\n\n`;
        const footer = `\n\nGerado automaticamente via StokOS em ${new Date().toLocaleDateString()}`;

        navigator.clipboard.writeText(header + text + footer);
        showAlert('Lista copiada para a área de transferência!', 'success');
    };

    const shareWhatsApp = () => {
        const text = items.map(it => {
            const max = it.estoque_maximo || it.estoque_minimo || 1;
            const current = parseInt(it.quantidade_estoque || 0);
            const needed = Math.max(max - current, 1);
            const status = current === 0 ? '*🔴 [ESGOTADO]*' : '*🟡 [REPOSIÇÃO]*';
            return `${status} %0A   • *${it.nome}* (${it.marca || 'S/M'}) %0A   Comprar: ${needed} un (Atual: ${it.quantidade_estoque})`;
        }).join('%0A%0A');

        const header = `📦 *LISTA DE REPOSIÇÃO INTELIGENTE - ${store?.name?.toUpperCase()}* %0AFocando em itens esgotados e abaixo do mínimo: %0A%0A`;
        const footer = `%0A%0A_Gerado via StokOS em ${new Date().toLocaleDateString()}_`;

        window.open(`https://wa.me/?text=${header + text + footer}`, '_blank');
    };

    const exportToCSV = () => {
        if (items.length === 0) return;

        const headers = ['Produto', 'Marca', 'Categoria', 'Mínimo', 'Máximo', 'Estoque Atual', 'Sugestão Compra'];
        const csvData = items.map(it => {
            const min = it.estoque_minimo || 1;
            const max = it.estoque_maximo || min;
            const current = parseInt(it.quantidade_estoque || 0);
            const suggested = Math.max(max - current, 0);
            return [
                `"${it.nome}"`,
                `"${it.marca || 'S/M'}"`,
                `"${it.categoria || ''}"`,
                min,
                max,
                current,
                suggested
            ];
        });
        downloadCSV(headers, csvData, `lista_reposicao_${new Date().toISOString().split('T')[0]}`);
    };

    const filteredItems = items.filter(it =>
        it.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        it.marca?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex-1 bg-[#F8FAFC] min-h-screen p-4 md:p-8 animate-fade-in w-full pb-20">
            <div className="max-w-5xl mx-auto">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-blue-600 transition-all mb-8 w-fit group"
                >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Voltar para Dashboard
                </button>

                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-12 h-12 bg-gradient-to-br from-[#FF3F00] to-[#FF6B00] rounded-2xl flex items-center justify-center text-white shadow-lg shadow-[#FF3F00]/20">
                                <ShoppingBag className="w-6 h-6" />
                            </div>
                            <h1 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight">
                                Reposição <span className="text-[#FF3F00]">Estoque</span>
                            </h1>
                        </div>
                        <p className="text-gray-500 font-bold text-sm uppercase tracking-wider opacity-70">
                            {items.length} itens aguardando ordem de compra
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={exportToCSV}
                            disabled={items.length === 0}
                            className="flex-1 sm:flex-none bg-white border border-gray-200 text-gray-700 px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-sm hover:border-blue-200 hover:text-blue-600 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <AlertCircle className="w-4 h-4" />
                            Exportar CSV
                        </button>
                        <button
                            onClick={copyToClipboard}
                            disabled={items.length === 0}
                            className="flex-1 sm:flex-none bg-white border border-gray-200 text-gray-700 px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-sm hover:border-emerald-200 hover:text-emerald-600 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <Copy className="w-4 h-4" />
                            Copiar Texto
                        </button>
                        <button
                            onClick={shareWhatsApp}
                            disabled={items.length === 0}
                            className="w-full sm:w-auto bg-[#25D366] hover:bg-[#128C7E] text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <MessageCircle className="w-5 h-5 fill-current" />
                            Enviar p/ WhatsApp
                        </button>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-[2.5rem] overflow-hidden shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col mb-8">
                    <div className="p-6 border-b border-gray-100 bg-gray-50/30 flex flex-col md:flex-row gap-4 items-center">
                        <div className="relative flex-1 w-full group">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                            <input
                                placeholder="Procurar item na lista..."
                                className="w-full pl-12 pr-6 py-4 bg-white border border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none font-bold text-sm transition-all"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <button
                            onClick={fetchLowStock}
                            className="p-4 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all active:scale-90"
                            title="Atualizar Dados"
                        >
                            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[#F8FAFC] text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                <tr>
                                    <th className="px-8 py-5">Informações do Produto</th>
                                    <th className="px-6 py-5 text-center">Status / Mín. / Máx.</th>
                                    <th className="px-6 py-5 text-center">Estoque Atual</th>
                                    <th className="px-8 py-5 text-right">Sugestão p/ Máximo</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-4">
                                                <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                                                <span className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Analisando Armazém...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredItems.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center opacity-30 gap-4">
                                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                                                    <Package className="w-10 h-10 text-gray-400" />
                                                </div>
                                                <div>
                                                    <p className="font-black text-gray-900 uppercase text-xs tracking-widest mb-1">Estoque Equilibrado</p>
                                                    <p className="text-gray-500 text-xs font-bold">Nenhum item abaixo do nível crítico no momento.</p>
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredItems.map(item => {
                                        const min = item.estoque_minimo || 1;
                                        const max = item.estoque_maximo || min;
                                        const current = parseInt(item.quantidade_estoque || 0);
                                        const suggested = Math.max(max - current, 1);
                                        const isEsgotado = current === 0;

                                        return (
                                            <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                                                <td className="px-8 py-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${isEsgotado ? 'bg-red-50 border-red-100 text-red-500' : 'bg-gray-50 border-gray-100 text-gray-400'} group-hover:scale-110`}>
                                                            <Package className="w-5 h-5" />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <p className="font-black text-gray-900 group-hover:text-blue-600 transition-colors leading-tight">{item.nome}</p>
                                                                {isEsgotado ? (
                                                                    <span className="text-[8px] font-black bg-red-600 text-white px-1.5 py-0.5 rounded uppercase tracking-tighter shadow-sm shadow-red-200">Esgotado</span>
                                                                ) : (
                                                                    <span className="text-[8px] font-black bg-amber-400 text-white px-1.5 py-0.5 rounded uppercase tracking-tighter shadow-sm shadow-amber-200">Reposição</span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-[9px] font-black uppercase text-gray-400 border border-gray-200 px-1.5 py-0.5 rounded leading-none group-hover:border-blue-200 group-hover:text-blue-400 transition-colors">{item.marca || 'S/M'}</span>
                                                                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">• {item.categoria}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6 text-center">
                                                    <div className="flex flex-col items-center gap-2">
                                                        <div className="flex gap-4">
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter leading-none mb-1">Mín.</span>
                                                                <span className="text-xs font-black text-gray-700">{min}</span>
                                                            </div>
                                                            <div className="flex flex-col items-center">
                                                                <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter leading-none mb-1 text-blue-500">Máx.</span>
                                                                <span className="text-xs font-black text-blue-700">{max}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6 text-center">
                                                    <div className={`inline-flex flex-col items-center px-4 py-2 rounded-xl border transition-colors ${isEsgotado ? 'bg-red-50 border-red-100 group-hover:bg-red-100 text-red-600' : 'bg-slate-50 border-gray-100 group-hover:bg-white text-amber-600'}`}>
                                                        <span className="text-[9px] font-black uppercase tracking-tighter leading-none mb-1 opacity-60 italic">Atual</span>
                                                        <span className="text-sm font-black">
                                                            {current}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6 text-right">
                                                    <div className="inline-flex items-center gap-3">
                                                        <div className="text-right">
                                                            <p className="text-[9px] font-black text-[#FF3F00] uppercase tracking-widest leading-none mb-1">Pedir</p>
                                                            <p className="text-lg font-black text-gray-900 leading-none">+{suggested}</p>
                                                        </div>
                                                        <div className="w-8 h-8 bg-[#FF3F00]/10 text-[#FF3F00] rounded-lg flex items-center justify-center">
                                                            <RefreshCw className="w-4 h-4" />
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                    <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500 shrink-0">
                        <AlertCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="font-black text-gray-900 text-sm uppercase tracking-widest mb-1">Inteligência de Estoque</h4>
                        <p className="text-xs text-gray-500 font-bold leading-relaxed">
                            A sugestão de compra é calculada automaticamente baseada no seu <b>Estoque Máximo</b> definido. Itens identificados como 🔴 ESGOTADO (quantidade zero) são priorizados no topo de compartilhamentos.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShoppingList;
