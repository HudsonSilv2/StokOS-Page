import React, { useState } from 'react';
import { X, AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';

const CriticalStockModal = ({ isOpen, onClose, partsData }) => {
    const [activeTab, setActiveTab] = useState('abaixo');

    if (!isOpen) return null;

    // Classification Logic
    const getStatus = (part) => {
        const qty = parseInt(part.quantidade_estoque || 0);
        const min = part.estoque_minimo || 1;
        if (qty === 0) return 'esgotado';
        if (qty < min) return 'reposicao';
        return 'saudavel';
    };

    const esgotados = partsData.filter(p => getStatus(p) === 'esgotado');
    const reposicao = partsData.filter(p => getStatus(p) === 'reposicao');
    const saudaveis = partsData.filter(p => getStatus(p) === 'saudavel');

    const tabs = [
        { id: 'esgotado', label: 'Esgotados (Zero)', count: esgotados.length, color: 'text-rose-600', bg: 'bg-rose-100', icon: AlertOctagon },
        { id: 'reposicao', label: 'Reposição (Abaixo Mín.)', count: reposicao.length, color: 'text-amber-600', bg: 'bg-amber-100', icon: AlertTriangle },
        { id: 'saudavel', label: 'Saudável', count: saudaveis.length, color: 'text-emerald-600', bg: 'bg-emerald-100', icon: CheckCircle2 }
    ];

    const getActiveList = () => {
        if (activeTab === 'esgotado') return esgotados;
        if (activeTab === 'reposicao') return reposicao;
        return saudaveis;
    };

    // Fix activeTab if current list is empty but others are not
    if (getActiveList().length === 0 && activeTab === 'abaixo') {
        setActiveTab('esgotado');
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col h-[85vh]">

                {/* Header */}
                <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            Análise de Saúde do Estoque
                        </h2>
                        <p className="text-sm text-gray-500 font-medium mt-1">Classificação baseada nos seus níveis de Mínimo e Máximo configurados.</p>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-gray-200 px-6 pt-4 gap-6 bg-white overflow-x-auto">
                    {tabs.map(tab => {
                        const active = activeTab === tab.id || (activeTab === 'abaixo' && tab.id === 'esgotado');
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`pb-4 px-2 font-bold text-sm flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${active ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
                            >
                                <div className={`p-1.5 rounded-md ${active ? tab.bg : 'bg-gray-100'}`}>
                                    <Icon className={`w-4 h-4 ${active ? tab.color : 'text-gray-500'}`} />
                                </div>
                                {tab.label}
                                <span className={`ml-1 text-xs px-2 py-0.5 rounded-full ${active ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                    {tab.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                    {getActiveList().length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center px-4">
                            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
                                <CheckCircle2 className="w-8 h-8 text-gray-300" />
                            </div>
                            <h3 className="text-lg font-bold text-gray-800">Nenhum item nesta classificação!</h3>
                            <p className="text-sm text-gray-500 max-w-sm mt-1">O seu inventário não possui peças registradas dentro deste limite métrico atualmente.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {getActiveList().map(part => {
                                const current = parseInt(part.quantidade_estoque || 0);
                                const min = part.estoque_minimo || 1;
                                const max = part.estoque_maximo || min;
                                const status = getStatus(part);

                                return (
                                    <div key={part.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-blue-300 transition-colors flex flex-col group">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[9px] uppercase font-bold tracking-wider text-gray-400">{part.categoria}</span>
                                                    {status === 'esgotado' && <span className="text-[8px] font-black bg-rose-600 text-white px-1 py-0.5 rounded uppercase tracking-tighter">Zerado</span>}
                                                </div>
                                                <h4 className="font-bold text-gray-900 leading-tight group-hover:text-blue-600 transition-colors line-clamp-1">{part.nome}</h4>
                                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{part.marca || 'Genérica'}</p>
                                            </div>
                                            <div className={`border rounded-lg px-3 py-2 text-center ml-3 ${status === 'esgotado' ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-gray-50 border-gray-100 text-gray-800'}`}>
                                                <span className="block text-[10px] font-bold opacity-60 uppercase tracking-widest leading-none mb-1">QTD</span>
                                                <span className="block text-xl font-black leading-none">{current}</span>
                                            </div>
                                        </div>

                                        <div className="mt-auto grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
                                            <div>
                                                <span className="block text-[9px] font-black text-gray-400 uppercase tracking-tighter mb-0.5">Mínimo</span>
                                                <span className="text-sm font-bold text-gray-700 italic">{min} un.</span>
                                            </div>
                                            <div>
                                                <span className="block text-[9px] font-black text-blue-400 uppercase tracking-tighter mb-0.5">Ideal (Máx)</span>
                                                <span className="text-sm font-bold text-blue-600 italic">{max} un.</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
};

export default CriticalStockModal;
