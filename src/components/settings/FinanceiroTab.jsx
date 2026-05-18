import React, { useState } from 'react';
import { Calendar, Crown, User, BarChart3 } from 'lucide-react';

const FinanceiroTab = ({ notasHistory }) => {
    const [financePeriod, setFinancePeriod] = useState('all');
    const [customDateFrom, setCustomDateFrom] = useState('');
    const [customDateTo, setCustomDateTo] = useState('');

    const getFilteredNotas = () => {
        if (financePeriod === 'all') return notasHistory;
        const now = new Date();
        let from, to;

        if (financePeriod === 'today') {
            from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (financePeriod === 'week') {
            const dayOfWeek = now.getDay();
            const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday);
            to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (financePeriod === 'month') {
            from = new Date(now.getFullYear(), now.getMonth(), 1);
            to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
        } else if (financePeriod === 'custom') {
            if (!customDateFrom || !customDateTo) return notasHistory;
            from = new Date(customDateFrom + 'T00:00:00');
            to = new Date(customDateTo + 'T23:59:59.999');
        }

        return notasHistory.filter(nota => {
            const d = new Date(nota.created_at);
            return d >= from && d <= to;
        });
    };

    const filtered = getFilteredNotas();
    const grandTotal = filtered.reduce((sum, nota) => {
        const c = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
        return sum + (parseFloat(c.total || 0));
    }, 0);

    const periodLabels = {
        all: 'Todo o Período',
        today: 'Hoje',
        week: 'Esta Semana',
        month: 'Este Mês',
        custom: 'Personalizado',
    };

    // Analytics
    let ticketMedio = 0, maiorVenda = 0, totalItens = 0;
    const itemRanking = {};
    const clienteRanking = {};
    const dailyMap = {};

    if (filtered.length > 0) {
        ticketMedio = grandTotal / filtered.length;
        filtered.forEach(nota => {
            const c = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
            const total = parseFloat(c.total || 0);
            if (total > maiorVenda) maiorVenda = total;

            (c.items || []).forEach(item => {
                const key = item.nome || 'Sem nome';
                if (!itemRanking[key]) itemRanking[key] = { qty: 0, revenue: 0 };
                itemRanking[key].qty += item.qtd || 1;
                itemRanking[key].revenue += item.total || 0;
                totalItens += item.qtd || 1;
            });

            const cliente = c.customerName || c.cliente || 'Consumidor';
            if (!clienteRanking[cliente]) clienteRanking[cliente] = { count: 0, total: 0 };
            clienteRanking[cliente].count += 1;
            clienteRanking[cliente].total += total;

            const dayKey = new Date(nota.created_at).toLocaleDateString('pt-BR');
            if (!dailyMap[dayKey]) dailyMap[dayKey] = { count: 0, total: 0 };
            dailyMap[dayKey].count += 1;
            dailyMap[dayKey].total += total;
        });
    }

    const topItems = Object.entries(itemRanking).sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
    const topClients = Object.entries(clienteRanking).sort((a, b) => b[1].total - a[1].total).slice(0, 5);
    const dailyEntries = Object.entries(dailyMap).reverse();

    return (
        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300 animate-in fade-in slide-in-from-bottom-2">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Análise de Receitas</h2>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">
                        Faturamento por método — {periodLabels[financePeriod]}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <div className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest border border-blue-100">{filtered.length} vendas</div>
                    <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest border border-emerald-100">{grandTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                </div>
            </div>

            {/* Period Filter Tabs */}
            <div className="mb-6 space-y-3">
                <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Período</span>
                </div>
                <div className="flex overflow-x-auto pb-2 -mx-2 px-2 gap-2 scrollbar-none snap-x">
                    {[
                        { id: 'all', label: 'Tudo' },
                        { id: 'today', label: 'Hoje' },
                        { id: 'week', label: 'Semana' },
                        { id: 'month', label: 'Mês' },
                        { id: 'custom', label: 'Personalizado' },
                    ].map(p => (
                        <button key={p.id} onClick={() => setFinancePeriod(p.id)} className={`px-4 py-2.5 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all active:scale-95 whitespace-nowrap snap-start ${financePeriod === p.id ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-gray-900/10' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'}`}>
                            {p.label}
                        </button>
                    ))}
                </div>
                {financePeriod === 'custom' && (
                    <div className="flex flex-col sm:flex-row gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">De</label>
                            <input type="date" value={customDateFrom} onChange={(e) => setCustomDateFrom(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400" />
                        </div>
                        <div className="flex-1 space-y-1">
                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">Até</label>
                            <input type="date" value={customDateTo} onChange={(e) => setCustomDateTo(e.target.value)} className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400" />
                        </div>
                    </div>
                )}
            </div>

            {/* Payment Method Cards */}
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                {['Dinheiro', 'PIX', 'Crédito', 'Débito', 'Fiado', 'Múltiplos'].map(method => {
                    let totalMethodResult = 0;
                    let txCount = 0;
                    filtered.forEach(nota => {
                        const c = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                        const pgtos = (c.pagamento || '').split(',').map(s => s.trim()).filter(Boolean);
                        const value = parseFloat(c.total || 0);

                        if (pgtos.length > 1) {
                            if (method === 'Múltiplos') { totalMethodResult += value; txCount++; }
                        } else if (pgtos.length === 1 && pgtos[0] === method) {
                            totalMethodResult += value; txCount++;
                        } else if (pgtos.length === 0 && method === 'Dinheiro') {
                            totalMethodResult += value; txCount++;
                        }
                    });

                    return (
                        <div key={method} className="bg-white rounded-2xl p-4 md:p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                            <div className="text-[9px] md:text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">{method}</div>
                            <div className={`text-lg md:text-3xl font-black mb-1 md:mb-2 ${method === 'Fiado' ? 'text-red-500' : 'text-gray-900'}`}>
                                {totalMethodResult.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </div>
                            <div className="text-[9px] md:text-xs text-gray-500 font-medium truncate">
                                <span className="text-gray-800 font-bold">{txCount}</span> <span className="hidden md:inline">transações</span><span className="md:hidden">vendas</span>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Analytics Summary */}
            {filtered.length > 0 && (
                <>
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-6 mt-6">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl p-5 md:p-6 border border-blue-200/50 flex flex-col justify-center">
                            <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Ticket Médio</div>
                            <div className="text-2xl font-black text-blue-900 truncate">{ticketMedio.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                        </div>
                        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-2xl p-5 md:p-6 border border-emerald-200/50 flex flex-col justify-center">
                            <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Maior Venda</div>
                            <div className="text-2xl font-black text-emerald-900 truncate">{maiorVenda.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-2xl p-5 md:p-6 border border-purple-200/50 flex flex-col justify-center">
                            <div className="text-[10px] font-black text-purple-500 uppercase tracking-widest mb-1">Itens Vendidos</div>
                            <div className="text-2xl font-black text-purple-900">{totalItens}</div>
                        </div>
                    </div>

                    {/* Top Items & Clients */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                                <Crown className="w-4 h-4 text-amber-500" />
                                <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Top 5 Peças Mais Vendidas</span>
                            </div>
                            <div className="divide-y divide-gray-50">
                                {topItems.length === 0 && <div className="px-5 py-4 text-xs text-gray-400">Nenhum item no período</div>}
                                {topItems.map(([name, data], idx) => (
                                    <div key={name} className="px-5 py-3 flex items-center gap-3">
                                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-400'}`}>{idx + 1}</span>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-bold text-gray-900 truncate">{name}</div>
                                            <div className="text-[10px] text-gray-400 font-bold">{data.qty} un. vendidas</div>
                                        </div>
                                        <span className="text-xs font-black text-gray-900">{data.revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                                <User className="w-4 h-4 text-blue-500" />
                                <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Top 5 Clientes</span>
                            </div>
                            <div className="divide-y divide-gray-50">
                                {topClients.length === 0 && <div className="px-5 py-4 text-xs text-gray-400">Nenhum cliente no período</div>}
                                {topClients.map(([name, data], idx) => (
                                    <div key={name} className="px-5 py-3 flex items-center gap-3">
                                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-blue-100 text-blue-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : idx === 2 ? 'bg-blue-50 text-blue-500' : 'bg-gray-50 text-gray-400'}`}>{idx + 1}</span>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-xs font-bold text-gray-900 truncate">{name}</div>
                                            <div className="text-[10px] text-gray-400 font-bold">{data.count} compra{data.count > 1 ? 's' : ''}</div>
                                        </div>
                                        <span className="text-xs font-black text-gray-900">{data.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Daily Breakdown */}
                    {dailyEntries.length > 1 && (
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mt-6">
                            <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-indigo-500" />
                                <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Faturamento por Dia</span>
                            </div>
                            <div className="divide-y divide-gray-50 max-h-[350px] overflow-y-auto">
                                {dailyEntries.map(([day, data]) => {
                                    const pct = grandTotal > 0 ? (data.total / grandTotal) * 100 : 0;
                                    return (
                                        <div key={day} className="px-5 py-3 flex items-center gap-4">
                                            <span className="text-xs font-bold text-gray-500 w-24 shrink-0">{day}</span>
                                            <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                                <div className="bg-indigo-500 h-full rounded-full transition-all" style={{ width: `${Math.max(pct, 2)}%` }} />
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className="text-xs font-black text-gray-900">{data.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                                                <div className="text-[10px] text-gray-400 font-bold">{data.count} venda{data.count > 1 ? 's' : ''}</div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default FinanceiroTab;
