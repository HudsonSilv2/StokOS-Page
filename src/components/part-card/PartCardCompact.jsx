import React, { useState } from 'react';
import { Building, Box, Edit2, Trash2, EyeOff, Package, AlertCircle } from 'lucide-react';
import { getStockStatus, STATUS_STYLES, FALLBACK_IMAGE, formatPrice, supplierName } from './stockStatus';

/**
 * Card em linha para celular e tablet (< 1024px): imagem pequena à esquerda,
 * informações à direita, sombra para "flutuar" sobre o fundo.
 */
const PartCardCompact = ({ item, privacyMode, infiniteStockMode, isLowStock, onEdit, onDelete }) => {
    // 0 = imagem original, 1 = imagem padrão da loja, 2 = ícone (as duas falharam)
    const [imgStage, setImgStage] = useState(0);
    const status = getStockStatus(item, infiniteStockMode);
    const StatusIcon = status.Icon;
    const supplier = supplierName(item);
    const hidden = item.ativo === false;

    return (
        <article
            className={`relative flex gap-3 p-3 rounded-2xl border bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.25)] animate-fade-in ${isLowStock ? 'border-amber-200' : 'border-gray-100'} ${hidden ? 'opacity-75' : ''}`}
        >
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center">
                {item.image_url && imgStage < 2 ? (
                    <img
                        src={imgStage === 0 ? item.image_url : FALLBACK_IMAGE}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        onError={() => setImgStage((s) => s + 1)}
                    />
                ) : (
                    <Package className="w-7 h-7 text-gray-300" aria-label="Sem imagem" />
                )}
                {isLowStock && (
                    <span className="absolute top-1 left-1 bg-amber-500 text-white p-1 rounded-md shadow" title="Estoque baixo">
                        <AlertCircle className="w-3 h-3" />
                    </span>
                )}
            </div>

            <div className="min-w-0 flex-1 flex flex-col">
                <h3 className="text-[15px] font-bold text-gray-900 leading-snug line-clamp-2">{item.nome}</h3>

                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-500 min-w-0">
                    <span className="font-bold uppercase tracking-wider text-gray-400 shrink-0">{item.marca || 'S/ Marca'}</span>
                    {supplier && (
                        <>
                            <span className="w-1 h-1 rounded-full bg-gray-300 shrink-0" />
                            <Building className="w-3 h-3 text-gray-400 shrink-0" />
                            <span className="truncate">{supplier}</span>
                        </>
                    )}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase border px-1.5 py-0.5 rounded-md ${STATUS_STYLES[status.tone]}`}>
                        <StatusIcon className="w-3 h-3" />
                        {status.label}
                    </span>
                    {hidden && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-wider uppercase text-gray-500 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded-md">
                            <EyeOff className="w-3 h-3" />
                            Oculto
                        </span>
                    )}
                    {item.identificacao_ano && (
                        <span className="text-[10px] font-bold uppercase text-blue-600 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded-md">
                            Ano {item.identificacao_ano}
                        </span>
                    )}
                </div>

                <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                        <p className="text-lg font-black text-gray-900 leading-none tracking-tight">
                            <span className="text-xs font-bold mr-0.5 text-gray-400">R$</span>
                            {privacyMode ? (
                                <span className="select-none blur-sm text-gray-300">****</span>
                            ) : (
                                formatPrice(item.valor)
                            )}
                        </p>
                        <p className={`mt-1 flex items-center gap-1 text-[11px] font-semibold ${infiniteStockMode || item.quantidade_estoque > 0 ? 'text-gray-500' : 'text-rose-600'}`}>
                            <Box className="w-3 h-3" />
                            {infiniteStockMode ? '∞' : item.quantidade_estoque} em estoque
                        </p>
                    </div>

                    <div className="flex gap-1.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 bg-gray-50 border border-gray-200 active:scale-95 active:bg-blue-50 active:text-blue-600 transition-transform"
                            title="Editar"
                            aria-label={`Editar ${item.nome}`}
                        >
                            <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(item);
                            }}
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 bg-gray-50 border border-gray-200 active:scale-95 active:bg-rose-50 active:text-rose-600 transition-transform"
                            title="Excluir"
                            aria-label={`Excluir ${item.nome}`}
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </article>
    );
};

export default PartCardCompact;
