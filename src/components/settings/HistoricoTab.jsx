import React from 'react';
import { FileOutput, Download } from 'lucide-react';

const HistoricoTab = ({ notasHistory, loadingNotas, openReceiptPreview }) => {
    return (
        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] animate-in fade-in slide-in-from-bottom-4">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Histórico de Vendas (Recibos)</h2>
                    <p className="text-sm text-gray-500">Consulta de todas as comandas finalizadas com sucesso.</p>
                </div>
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                    <FileOutput className="w-6 h-6" />
                </div>
            </div>

            <div className="bg-slate-50 border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                {loadingNotas ? (
                    <div className="p-12 text-center text-gray-500 font-black uppercase text-[10px] tracking-widest animate-pulse">Carregando histórico...</div>
                ) : notasHistory.length === 0 ? (
                    <div className="p-12 text-center text-gray-500 font-bold uppercase text-[10px] tracking-widest">Nenhum cupom gerado ainda.</div>
                ) : (
                    <>
                        {/* Desktop View Table */}
                        <div className="hidden sm:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100/50 border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-400 font-black">
                                        <th className="px-6 py-4">Data/Hora</th>
                                        <th className="px-6 py-4">ID Venda</th>
                                        <th className="px-6 py-4 text-right">Valor</th>
                                        <th className="px-6 py-4 text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {notasHistory.map(nota => {
                                        const content = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                                        return (
                                            <tr key={nota.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 text-xs font-bold text-gray-500">{new Date(nota.created_at).toLocaleString('pt-BR')}</td>
                                                <td className="px-6 py-4 text-xs font-bold text-gray-400 font-mono">#{(nota.comanda_id || '').split('-')[0].toUpperCase()}</td>
                                                <td className="px-6 py-4 text-sm font-black text-blue-600 text-right">{parseFloat(content?.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <button onClick={() => openReceiptPreview(nota)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Baixar Cupom como Imagem">
                                                        <Download className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile View Cards */}
                        <div className="sm:hidden grid grid-cols-1 gap-4 p-4">
                            {notasHistory.map(nota => {
                                const content = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                                return (
                                    <div key={nota.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm active:scale-95 transition-all">
                                        <div className="flex justify-between items-start mb-3">
                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">CUPOM FISCAL</span>
                                                <span className="text-xs font-mono font-bold text-gray-600">ID: {(nota.comanda_id || '').split('-')[0].toUpperCase()}</span>
                                            </div>
                                            <span className="text-xs font-black text-blue-600">
                                                {parseFloat(content?.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center border-t border-gray-50 pt-3">
                                            <div className="flex items-center gap-2 text-gray-500">
                                                <FileOutput className="w-3.5 h-3.5" />
                                                <span className="text-[10px] font-bold">{new Date(nota.created_at).toLocaleDateString('pt-BR')} {new Date(nota.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                            <button onClick={() => openReceiptPreview(nota)} className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-600 active:bg-blue-50 active:text-blue-600 transition-colors">
                                                <Download className="w-3.5 h-3.5" /> Baixar Cupom
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default HistoricoTab;
