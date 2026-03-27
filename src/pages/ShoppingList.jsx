import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Search, Copy, MessageCircle, AlertCircle, Loader2, Package, RefreshCw } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';

const ShoppingList = () => {
    const { store } = useStore();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (store) fetchLowStock();
    }, [store]);

    const fetchLowStock = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('parts')
            .select('*')
            .eq('store_id', store.id)
            .order('nome', { ascending: true });

        if (error) console.error('Erro:', error);
        else {
            // Filter items below or at minimum stock
            const lowStockItems = (data || []).filter(item =>
                parseInt(item.quantidade_estoque || 0) <= (item.estoque_minimo || 2)
            );
            setItems(lowStockItems);
        }
        setLoading(false);
    };

    const copyToClipboard = () => {
        const text = items.map(it => {
            const needed = (it.estoque_minimo || 2) - parseInt(it.quantidade_estoque || 0) + 1;
            return `• ${it.nome} (${it.marca || 'S/M'}) - Comprar: ${needed} un (Estoque atual: ${it.quantidade_estoque})`;
        }).join('\n');

        const header = `📦 *LISTA DE REPOSIÇÃO - ${store?.name?.toUpperCase()}*\nIdentificamos ${items.length} itens com estoque baixo:\n\n`;
        const footer = `\n\nGerado automaticamente via StokOS em ${new Date().toLocaleDateString()}`;

        navigator.clipboard.writeText(header + text + footer);
        alert('Lista copiada para a área de transferência!');
    };

    const shareWhatsApp = () => {
        const text = items.map(it => {
            const needed = (it.estoque_minimo || 2) - parseInt(it.quantidade_estoque || 0) + 1;
            return `• *${it.nome}* (${it.marca || 'S/M'}) %0A   Comprar: ${needed} un (Atual: ${it.quantidade_estoque})`;
        }).join('%0A');

        const header = `📦 *LISTA DE REPOSIÇÃO - ${store?.name?.toUpperCase()}* %0AIdentificamos ${items.length} itens com estoque baixo: %0A%0A`;
        const footer = `%0A%0A_Gerado via StokOS em ${new Date().toLocaleDateString()}_`;

        window.open(`https://wa.me/?text=${header + text + footer}`, '_blank');
    };

    const filteredItems = items.filter(it =>
        it.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        it.marca?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex-1 bg-slate-50 min-h-screen p-4 md:p-8 animate-fade-in">
            <div className="max-w-4xl mx-auto">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-blue-600 transition-colors mb-6"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar para Dashboard
                </button>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
                            Lista de Compras
                            <span className="bg-rose-100 text-rose-600 text-sm px-3 py-1 rounded-full font-bold">
                                {items.length} itens
                            </span>
                        </h1>
                        <p className="text-gray-500 font-medium">Itens que atingiram o estoque mínimo e precisam de reposição.</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={copyToClipboard}
                            disabled={items.length === 0}
                            className="bg-white border border-gray-200 text-gray-700 px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm hover:border-gray-300 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <Copy className="w-5 h-5" />
                            Copiar
                        </button>
                        <button
                            onClick={shareWhatsApp}
                            disabled={items.length === 0}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <MessageCircle className="w-5 h-5" />
                            WhatsApp
                        </button>
                    </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm flex flex-col">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row gap-4 items-center">
                        <div className="relative flex-1 w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                placeholder="Filtrar na lista..."
                                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none font-medium text-sm"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <button
                            onClick={fetchLowStock}
                            className="p-2.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            title="Recarregar Lista"
                        >
                            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                                <tr>
                                    <th className="px-6 py-4">Produto</th>
                                    <th className="px-6 py-4 text-center">Mínimo</th>
                                    <th className="px-6 py-4 text-center">Atual</th>
                                    <th className="px-6 py-4 text-right">Sugestão Compra</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="4" className="px-6 py-12 text-center">
                                            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto mr-2 inline" />
                                            <span className="font-bold text-gray-400 uppercase tracking-widest text-xs">Analisando Estoque...</span>
                                        </td>
                                    </tr>
                                ) : filteredItems.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="px-6 py-12 text-center">
                                            <div className="flex flex-col items-center opacity-40">
                                                <ShoppingBag className="w-12 h-12 mb-3" />
                                                <p className="font-bold text-gray-500">Tudo ok! Nenhum item com estoque baixo.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredItems.map(item => {
                                        const min = item.estoque_minimo || 2;
                                        const current = parseInt(item.quantidade_estoque || 0);
                                        const suggested = min - current + 1;

                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div>
                                                        <p className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{item.nome}</p>
                                                        <p className="text-xs text-gray-400 font-medium uppercase">{item.marca || 'S/M'} • {item.categoria}</p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="text-sm font-bold text-gray-600">{min}</span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`text-sm font-black ${current === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                                                        {current}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-lg font-black text-sm">
                                                        + {suggested}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="mt-6 flex items-start gap-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                    <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
                    <p className="text-xs text-blue-600 font-medium leading-relaxed">
                        <b>Dica:</b> A sugestão de compra é calculada para que você atinja o estoque mínimo mais uma unidade de reserva (Min - Atual + 1). Use os botões acima para enviar a lista rapidamente para fornecedores via WhatsApp.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ShoppingList;
