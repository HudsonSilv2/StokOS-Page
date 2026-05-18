import React from 'react';
import { ShieldAlert } from 'lucide-react';

const AuditoriaTab = ({ auditLogs, loadingAudit }) => {
    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Auditoria de Sistema</h2>
                        <p className="text-sm text-gray-500">Ações críticas e log de segurança da loja.</p>
                    </div>
                    <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 border border-rose-100">
                        <ShieldAlert className="w-6 h-6" />
                    </div>
                </div>

                <div className="bg-slate-50 border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                    {loadingAudit ? (
                        <div className="p-12 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest animate-pulse">Consultando logs...</div>
                    ) : auditLogs.length === 0 ? (
                        <div className="p-12 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest">Sem registros recentes.</div>
                    ) : (
                        <>
                            {/* Desktop View Table */}
                            <div className="hidden sm:block">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-gray-100/50 border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Data</th>
                                            <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Ação</th>
                                            <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Log</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 bg-white">
                                        {auditLogs.map(log => (
                                            <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="px-6 py-4 text-xs font-bold text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString('pt-BR')}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter ${log.action.includes('SALE') ? 'bg-green-100 text-green-700' :
                                                        log.action.includes('CASH') ? 'bg-blue-100 text-blue-700' :
                                                            log.action.includes('DELETE') ? 'bg-rose-100 text-rose-700' :
                                                                'bg-slate-100 text-slate-700'
                                                        }`}>
                                                        {log.action}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-[10px] font-medium text-gray-600 break-all max-w-[200px]">{JSON.stringify(log.metadata)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile View Cards */}
                            <div className="sm:hidden grid grid-cols-1 gap-4 p-4">
                                {auditLogs.map(log => (
                                    <div key={log.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                                        <div className="flex justify-between items-center mb-3">
                                            <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter ${log.action.includes('SALE') ? 'bg-green-100 text-green-700' :
                                                log.action.includes('CASH') ? 'bg-blue-100 text-blue-700' :
                                                    log.action.includes('DELETE') ? 'bg-rose-100 text-rose-700' :
                                                        'bg-slate-100 text-slate-700'
                                                }`}>
                                                {log.action}
                                            </span>
                                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                                                {new Date(log.created_at).toLocaleDateString('pt-BR')} {new Date(log.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                            <p className="text-[10px] font-medium text-gray-600 break-words leading-relaxed font-mono">
                                                {typeof log.metadata === 'string' ? log.metadata : JSON.stringify(log.metadata)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuditoriaTab;
