import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Search, Copy, MessageCircle, AlertCircle, Loader2, Package, RefreshCw } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';
import { downloadCSV } from '../utils';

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

    const exportToCSV = () => {
        if (items.length === 0) return;

        const headers = ['Produto', 'Marca', 'Categoria', 'Mínimo', 'Estoque Atual', 'Sugestão Compra'];
        const csvData = items.map(it => {
            const min = it.estoque_minimo || 2;
            const current = parseInt(it.quantidade_estoque || 0);
            const suggested = min - current + 1;
            return [
                `"${it.nome}"`,
                `"${it.marca || 'S/M'}"`,
                `"${it.categoria || ''}"`,
                min,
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
                                    <th className="px-6 py-5 text-center">Nível Mínimo</th>
                                    <th className="px-6 py-5 text-center">Estoque Atual</th>
                                    <th className="px-8 py-5 text-right">Sugestão de Reposição</th>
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
                                        const min = item.estoque_minimo || 2;
                                        const current = parseInt(item.quantidade_estoque || 0);
                                        const suggested = min - current + 1;

                                        return (
                                            <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                                                <td className="px-8 py-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 group-hover:bg-white group-hover:scale-110 transition-all">
                                                            <Package className="w-5 h-5 text-gray-400 group-hover:text-blue-600" />
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-gray-900 group-hover:text-blue-600 transition-colors leading-tight mb-1">{item.nome}</p>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-[9px] font-black uppercase text-gray-400 border border-gray-200 px-1.5 py-0.5 rounded leading-none group-hover:border-blue-200 group-hover:text-blue-400 transition-colors">{item.marca || 'S/M'}</span>
                                                                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">• {item.categoria}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6 text-center">
                                                    <div className="inline-flex flex-col items-center">
                                                        <span className="text-xs font-black text-gray-400 uppercase tracking-tighter leading-none mb-1">Mínimo</span>
                                                        <span className="text-sm font-black text-gray-700">{min}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-6 text-center">
                                                    <div className="inline-flex flex-col items-center px-4 py-2 bg-slate-50 rounded-xl border border-gray-100 group-hover:bg-white transition-colors">
                                                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter leading-none mb-1">Stock</span>
                                                        <span className={`text-sm font-black ${current === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                                                            {current}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-6 text-right">
                                                    <div className="inline-flex items-center gap-3">
                                                        <div className="text-right">
                                                            <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest leading-none mb-1">Comprar</p>
                                                            <p className="text-lg font-black text-blue-800 leading-none">+{suggested}</p>
                                                        </div>
                                                        <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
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
                            A sugestão de compra (<b>+{items.length > 0 ? 'X' : '0'}</b>) é calculada para restaurar o nível mínimo mais uma unidade estratégica. Use a exportação CSV para planilhas ou envie diretamente p/ fornecedores.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShoppingList;
