import React from 'react';
import { Tag, Building, Box, Edit2, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const PartCard = ({ item, onEdit, onDelete }) => {
    const { privacyMode } = useSettings();
    return (
        <div className="bg-white rounded-2xl border border-gray-200 hover:border-blue-400 transition-all duration-300 flex flex-col h-full group shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)]">

            <div className="p-5 flex-1 flex flex-col">
                {/* Top Row: Category (Left) and Status (Right) */}
                <div className="flex justify-between items-start gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-gray-50 text-gray-700 w-max truncate border border-gray-100">
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.categoria}</span>
                    </span>

                    <div className="shrink-0">
                        {item.quantidade_estoque === 0 ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-rose-700 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Sem Estoque
                            </span>
                        ) : item.quantidade_estoque <= 5 ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-amber-700 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5" />
                                Baixo
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Normal
                            </span>
                        )}
                    </div>
                </div>

                {/* Middle: Title & Supplier */}
                <div className="flex-1 flex flex-col">
                    <h3 className="text-xl font-bold text-gray-900 line-clamp-2 leading-tight">
                        {item.nome}
                    </h3>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1 mb-2">
                        {item.marca || 'S/ Marca'}
                    </p>
                    <div className="flex items-center text-gray-500 font-medium text-sm gap-2">
                        <Building className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="line-clamp-1">{item.fornecedor || 'Fornecedor não informado'}</span>
                    </div>
                </div>

                {/* Middle-Right: Stock Box */}
                <div className="mt-5 flex justify-end">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-bold shadow-sm ${item.quantidade_estoque > 0
                        ? 'bg-blue-50/50 text-blue-700 border-blue-100'
                        : 'bg-rose-50/50 text-rose-700 border-rose-100'
                        }`}>
                        <Box className="w-4.5 h-4.5" />
                        {item.quantidade_estoque}
                    </div>
                </div>
            </div>

            {/* Bottom Row - Light Gray Background for Depth */}
            <div className="bg-gray-50/80 p-5 border-t border-gray-100 rounded-b-2xl flex justify-between items-end">
                <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Custo Unitário</p>
                    <div className="text-2xl font-black text-gray-900 tracking-tight">
                        <span className="text-sm font-bold mr-1 text-gray-400">R$</span>
                        {privacyMode ? (
                            <span className="select-none blur-sm text-gray-300 transition-all">****</span>
                        ) : (
                            (item.valor || 0).toFixed(2).replace('.', ',')
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={() => onEdit(item)}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 bg-white border border-gray-200 hover:text-blue-600 hover:border-blue-300 hover:shadow-md transition-all shadow-sm"
                        title="Editar"
                    >
                        <Edit2 className="w-4.5 h-4.5" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item.id);
                        }}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 bg-white border border-gray-200 hover:text-rose-600 hover:border-rose-300 hover:shadow-md transition-all shadow-sm"
                        title="Excluir"
                    >
                        <Trash2 className="w-4.5 h-4.5" />
                    </button>
                </div>
            </div>

        </div>
    );
};

export default PartCard;
