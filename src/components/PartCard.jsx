import React from 'react';
import { Tag, Building, Box, Edit2, Trash2, AlertCircle, CheckCircle2, Package, EyeOff } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { motion } from 'framer-motion';
import { useIsDesktop } from '../hooks/useMediaQuery';
import PartCardCompact from './part-card/PartCardCompact';
import { FALLBACK_IMAGE } from './part-card/stockStatus';

const PartCard = ({ item, onEdit, onDelete }) => {
    const { privacyMode, infiniteStockMode } = useSettings();
    const isDesktop = useIsDesktop();
    const isLowStock = !infiniteStockMode && item.quantidade_estoque <= (item.estoque_minimo || 0);

    if (!isDesktop) {
        return (
            <PartCardCompact
                item={item}
                privacyMode={privacyMode}
                infiniteStockMode={infiniteStockMode}
                isLowStock={isLowStock}
                onEdit={onEdit}
                onDelete={onDelete}
            />
        );
    }

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`bg-white rounded-2xl border transition-all duration-300 flex flex-col h-full group shadow-sm hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] ${isLowStock ? 'border-amber-200 bg-amber-50/10' : 'border-gray-200 hover:border-blue-400'}`}
        >

            {/* Image Section */}
            <div className="relative h-48 w-full overflow-hidden rounded-t-2xl bg-gray-100 border-b border-gray-100 flex items-center justify-center group/img">
                {item.image_url ? (
                    <motion.img
                        src={item.image_url}
                        alt={item.nome}
                        className="w-full h-full object-cover"
                        transition={{ duration: 0.5 }}
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = FALLBACK_IMAGE;
                        }}
                    />
                ) : (
                    <div className="flex flex-col items-center gap-2 text-gray-300">
                        <Package className="w-12 h-12" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Sem Imagem</span>
                    </div>
                )}

                {/* Overlay for Price or Category tag if needed */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity duration-300 pointer-events-none" />

                {isLowStock && (
                    <div className="absolute top-3 left-3">
                        <motion.div
                            animate={{ scale: [1, 1.1, 1] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="bg-amber-500 text-white p-1.5 rounded-lg shadow-lg"
                        >
                            <AlertCircle className="w-4 h-4" />
                        </motion.div>
                    </div>
                )}
            </div>

            <div className="p-5 flex-1 flex flex-col">
                {/* Top Row: Category (Left) and Status (Right) */}
                <div className="flex justify-between items-start gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-gray-50 text-gray-700 w-max truncate border border-gray-100">
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.categoria}</span>
                    </span>

                    <div className="shrink-0 flex gap-2">
                        {item.ativo === false && (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-gray-500 bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-lg">
                                <EyeOff className="w-3.5 h-3.5" />
                                OCULTO
                            </span>
                        )}
                        {!infiniteStockMode && item.quantidade_estoque === 0 ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-rose-700 bg-rose-50 border border-rose-100 px-3 py-1.5 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5" />
                                ESGOTADO
                            </span>
                        ) : !infiniteStockMode && item.quantidade_estoque < (item.estoque_minimo || 1) ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-amber-700 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5" />
                                REPOSIÇÃO
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {infiniteStockMode ? 'INFINITO' : 'SAUDÁVEL'}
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
                        <span className="line-clamp-1">{item.suppliers?.name || item.fornecedor || 'Fornecedor não informado'}</span>
                    </div>

                    {item.identificacao_ano && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded bg-blue-50 text-[10px] font-bold text-blue-600 border border-blue-100 uppercase tracking-tighter">
                            Ano: {item.identificacao_ano}
                        </div>
                    )}
                </div>

                <div className="mt-5 flex justify-end">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-bold shadow-sm ${infiniteStockMode || item.quantidade_estoque > 0
                        ? 'bg-blue-50/50 text-blue-700 border-blue-100'
                        : 'bg-rose-50/50 text-rose-700 border-rose-100'
                        }`}>
                        <Box className="w-4.5 h-4.5" />
                        {infiniteStockMode ? '∞' : item.quantidade_estoque}
                    </div>
                </div>
            </div>

            {/* Bottom Row - Light Gray Background for Depth */}
            <div className="bg-gray-50/80 p-5 border-t border-gray-100 rounded-b-2xl flex justify-between items-end">
                <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Preço de Venda</p>
                    <div className="text-2xl font-black text-gray-900 tracking-tight">
                        <span className="text-sm font-bold mr-1 text-gray-400">R$</span>
                        {privacyMode ? (
                            <span className="select-none blur-sm text-gray-300 transition-all">****</span>
                        ) : (
                            (Number(item.valor) || 0).toFixed(2).replace('.', ',')
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onEdit(item)}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 bg-white border border-gray-200 hover:text-blue-600 hover:border-blue-300 hover:shadow-md transition-all shadow-sm"
                        title="Editar"
                    >
                        <Edit2 className="w-4.5 h-4.5" />
                    </motion.button>
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(item);
                        }}
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 bg-white border border-gray-200 hover:text-rose-600 hover:border-rose-300 hover:shadow-md transition-all shadow-sm"
                        title="Excluir"
                    >
                        <Trash2 className="w-4.5 h-4.5" />
                    </motion.button>
                </div>
            </div>

        </motion.div>
    );
};

export default PartCard;
