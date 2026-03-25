import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, LogIn, HardDrive, PackageX, TrendingUp, Settings, ShoppingCart, Pencil, Check, X } from 'lucide-react';
import ModelSelectorModal from '../components/ModelSelectorModal';
import CriticalStockModal from '../components/CriticalStockModal';
import ComandaModal from '../components/ComandaModal';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { useSettings } from '../context/SettingsContext';

const Home = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(
        localStorage.getItem('stokos_auth') === 'true'
    );

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isComandaOpen, setIsComandaOpen] = useState(false);
    const navigate = useNavigate();
    const { privacyMode } = useSettings();

    // Dashboard Stats
    const [stats, setStats] = useState({
        totalItems: 0,
        totalValue: 0,
        lowStock: 0,
        partsData: [],
        caixa: { dinheiro: 0, pix: 0, cartao: 0, total: 0, inicial: 0 }
    });
    const [isCriticalModalOpen, setIsCriticalModalOpen] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const [isEditingCash, setIsEditingCash] = useState(false);
    const [tempCash, setTempCash] = useState('');

    useEffect(() => {
        if (isAuthenticated) {
            const fetchStats = async () => {
                const { data, error } = await supabase.from('parts').select('*');

                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const { data: notasData } = await supabase.from('notas').select('conteudo_recibo').gte('created_at', today.toISOString());

                let cxDinheiro = 0, cxPix = 0, cxCartao = 0, cxTotal = 0;

                const todayIsoStr = today.toISOString().split('T')[0];
                const { data: caixaData } = await supabase.from('caixa_diario').select('valor_inicial').eq('data', todayIsoStr).maybeSingle();
                const valorInicialNoBanco = caixaData ? parseFloat(caixaData.valor_inicial) : 0;
                setTempCash(valorInicialNoBanco.toFixed(2));

                if (notasData) {
                    notasData.forEach(nota => {
                        const c = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                        const pgtos = (c.pagamento || '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
                        const value = parseFloat(c.total || 0);

                        const activePgtos = pgtos.filter(p => p !== 'FIADO');
                        if (activePgtos.length === 0) activePgtos.push('DINHEIRO');

                        const splitVal = value / activePgtos.length;
                        cxTotal += value; // Keep full sale total as Revenue

                        activePgtos.forEach(p => {
                            if (p === 'DINHEIRO') cxDinheiro += splitVal;
                            else if (p === 'PIX') cxPix += splitVal;
                            else if (p === 'CRÉDITO' || p === 'DÉBITO') cxCartao += splitVal;
                        });
                    });
                }

                if (data && !error) {
                    const totalItems = data.length;
                    const totalValue = data.reduce((acc, item) => acc + (parseFloat(item.valor || 0) * parseInt(item.quantidade_estoque || 0, 10)), 0);
                    const lowStock = data.filter(item => parseInt(item.quantidade_estoque || 0, 10) < (item.estoque_minimo || 2)).length;

                    setStats({ totalItems, totalValue, lowStock, partsData: data, caixa: { dinheiro: cxDinheiro, pix: cxPix, cartao: cxCartao, total: cxTotal, inicial: valorInicialNoBanco } });
                }
            };
            fetchStats();
        }
    }, [isAuthenticated, refreshTrigger]);

    const handleSaveCash = async () => {
        const todayIso = new Date().toISOString().split('T')[0];
        const val = parseFloat(tempCash) || 0;

        const { error } = await supabase.from('caixa_diario').upsert({ data: todayIso, valor_inicial: val }, { onConflict: 'data' });

        if (!error) {
            setStats(prev => ({ ...prev, caixa: { ...prev.caixa, inicial: val } }));
            setIsEditingCash(false);
            auditLogger(AUDIT_ACTIONS.DELETE_PART, { note: `Caixa Inicial ajustado para R$ ${val}` });
        } else {
            alert('Erro ao salvar caixa inicial: ' + error.message);
        }
    };

    const handleLogin = (e) => {
        e.preventDefault();
        if (username === 'ailtonmotopecasofc@gmail.com' && password === 'ailtonmotopecas12345') {
            localStorage.setItem('stokos_auth', 'true');
            setIsAuthenticated(true);
            setLoginError(false);
        } else {
            setLoginError(true);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('stokos_auth');
        setIsAuthenticated(false);
    };

    const handleOpenModal = () => setIsModalOpen(true);
    const handleCloseModal = () => setIsModalOpen(false);

    const handleModelSelect = (model) => {
        auditLogger(AUDIT_ACTIONS.MODEL_SELECTED, { model });
        setIsModalOpen(false);
        navigate(`/catalog?model=${encodeURIComponent(model)}`);
    };

    if (!isAuthenticated) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen p-4 animate-fade-in">
                <div className="w-full max-w-sm bg-white border border-gray-200 rounded-2xl shadow-xl shadow-gray-200/50 p-8 flex flex-col items-center">

                    <img src="/ailtonmotopecas.png" alt="Ailton Moto Peças Logo" className="w-auto h-20 object-contain mb-8 origin-bottom hover:scale-105 transition-transform" />

                    <div className="w-full flex flex-col gap-1 text-center mb-8">
                        <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                            Acesso Restrito
                        </h1>
                        <p className="text-gray-500 text-sm font-medium">Informe credenciais para gerir o estoque.</p>
                    </div>

                    <form onSubmit={handleLogin} className="w-full space-y-5">
                        <div>
                            <label className="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">E-mail de Acesso</label>
                            <input
                                type="text"
                                className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-gray-900 outline-none"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                placeholder="E-mail da Oficina"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-black text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Senha</label>
                            <input
                                type="password"
                                className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-gray-900 outline-none"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>

                        {loginError && (
                            <p className="text-red-500 bg-red-50 p-3 rounded-lg border border-red-100/50 text-xs font-bold text-center mt-2 animate-pulse">Credenciais inválidas.</p>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-blue-600 hover:bg-blue-700 active:scale-95 active:bg-blue-800 text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all mt-4 shadow-md shadow-blue-600/20"
                        >
                            <LogIn className="w-5 h-5" />
                            Entrar no Sistema
                        </button>
                    </form>
                </div>

                <div className="mt-16 flex flex-col items-center opacity-70 hover:opacity-100 transition-opacity">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Tecnologia desenvolvida por</span>
                    <img src="/agile_logo.png" alt="Agile Software Logo" className="h-6 object-contain grayscale hover:grayscale-0 transition-all" />
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col items-center justify-between bg-slate-50 min-h-screen py-6 px-4 md:py-10 md:px-8">

            {/* Header Logado */}
            <div className="w-full max-w-5xl mx-auto flex justify-between items-center mb-10 md:mb-16 animate-fade-in bg-white/50 backdrop-blur-md px-6 py-4 rounded-2xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-4">
                    <img src="/ailtonmotopecas.png" alt="Ailton Moto Peças" className="h-16 object-contain" />
                    <div className="h-4 w-px bg-gray-300 hidden sm:block"></div>
                    <span className="text-sm font-bold text-gray-400 hidden sm:block uppercase tracking-wider">Dashboard</span>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/settings')} title="Configurações do Sistema" className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                        <Settings className="w-5 h-5" />
                    </button>
                    <button onClick={handleLogout} className="text-sm font-bold bg-white border border-gray-200 shadow-sm px-4 py-2 rounded-lg text-gray-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-colors">
                        Sair
                    </button>
                </div>
            </div>

            <div className="w-full max-w-5xl mx-auto flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch flex-1 animate-slide-up">

                {/* Painel de Acesso Principal */}
                <div className="bg-white border border-gray-200 rounded-[2rem] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] p-8 md:p-12 flex flex-col items-start justify-center flex-1 relative overflow-hidden group">

                    {/* Subtle Background Accent */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -z-0 opacity-50 group-hover:scale-110 transition-transform duration-700 pointer-events-none translate-x-1/3 -translate-y-1/3"></div>

                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-8 border border-gray-100 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.1)] relative z-10 overflow-hidden p-2">
                        <img src="/stokos_icon.png" alt="StokOS Admin Icon" className="w-full h-full object-contain" />
                    </div>

                    <h1 className="text-4xl font-black text-gray-900 mb-4 tracking-tight leading-tight relative z-10">
                        Controle Central <br className="hidden md:block" /> de Inventário
                    </h1>
                    <p className="text-gray-500 text-base mb-10 max-w-md font-medium leading-relaxed relative z-10">
                        Acesso administrativo ao banco de dados StokOS. Consulte peças, atualize valores de fornecedores e controle o nível crítico de estoque da oficina.
                    </p>

                    <button
                        onClick={handleOpenModal}
                        className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold py-4 px-10 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-md shadow-blue-600/20 text-lg relative z-10"
                    >
                        <HardDrive className="w-6 h-6" />
                        Acessar Inventário
                    </button>
                </div>

                {/* Surprise: Quick Analytics Dashboard Widget */}
                <div className="flex flex-col gap-4 w-full lg:w-[340px]">

                    {/* Caixa Diário */}
                    <div className="bg-gradient-to-br from-gray-900 to-gray-800 border border-gray-800 rounded-[1.5rem] p-6 shadow-xl shadow-gray-900/20 text-white flex flex-col gap-4 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -z-0 pointer-events-none translate-x-1/2 -translate-y-1/2"></div>

                        <div className="flex justify-between items-start relative z-10">
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 flex justify-between items-center gap-2">
                                    <span>Caixa Diário (Físico)</span>
                                </p>

                                <div className="mt-0 mb-1">
                                    {isEditingCash ? (
                                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-left-2">
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-white/50">R$</span>
                                                <input
                                                    type="number"
                                                    value={tempCash}
                                                    onChange={e => setTempCash(e.target.value)}
                                                    className="w-32 bg-white/10 border border-white/20 rounded-xl pl-8 pr-4 py-1.5 text-2xl font-black text-white outline-none focus:border-blue-400 focus:bg-white/20 transition-all font-mono"
                                                    step="0.01"
                                                />
                                            </div>
                                            <button onClick={handleSaveCash} className="p-2 rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/40 hover:text-green-300 transition-colors"><Check className="w-5 h-5" /></button>
                                            <button onClick={() => setIsEditingCash(false)} className="p-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/40 hover:text-red-300 transition-colors"><X className="w-5 h-5" /></button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3 group/edit">
                                            <h3 className="text-4xl font-black text-white tracking-tight cursor-pointer" onClick={() => setIsEditingCash(true)} title="Clique para editar o valor em Caixa">
                                                {privacyMode ? '****,**' : (stats.caixa.inicial || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </h3>
                                            <button
                                                onClick={() => setIsEditingCash(true)}
                                                className="text-gray-400 hover:text-white transition-opacity p-1.5 bg-white/5 hover:bg-white/10 rounded-lg"
                                                title="Editar Valor do Caixa Físico"
                                            >
                                                <Pencil className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <p className="text-[10px] text-gray-400 font-bold mt-1 tracking-widest uppercase flex items-center gap-1.5">
                                    Soma Vendas Hoje: <span className="text-green-400 bg-green-400/10 px-1.5 py-0.5 rounded">{stats.caixa.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 mt-1 relative z-10">
                            <div className="bg-white/10 rounded-xl p-3 border border-white/5 flex flex-col justify-center items-center">
                                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">D</div>
                                <div className="text-xs font-bold text-white text-center">
                                    {privacyMode ? '***' : stats.caixa.dinheiro.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                            <div className="bg-white/10 rounded-xl p-3 border border-white/5 flex flex-col justify-center items-center">
                                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">P</div>
                                <div className="text-xs font-bold text-white text-center">
                                    {privacyMode ? '***' : stats.caixa.pix.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                            <div className="bg-white/10 rounded-xl p-3 border border-white/5 flex flex-col justify-center items-center">
                                <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">C</div>
                                <div className="text-xs font-bold text-white text-center">
                                    {privacyMode ? '***' : stats.caixa.cartao.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-[1.5rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex items-center gap-5 hover:border-blue-300 hover:shadow-md transition-all group cursor-default">
                        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-gray-100 text-gray-600 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-100 transition-colors">
                            <Database className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Total Registrado</p>
                            <h3 className="text-3xl font-black text-gray-900 tracking-tight">{stats.totalItems} <span className="text-sm text-gray-400 font-bold tracking-normal">peças</span></h3>
                        </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-[1.5rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex items-center gap-5 hover:border-green-300 hover:shadow-md transition-all group cursor-default">
                        <div className="w-14 h-14 bg-green-50 rounded-2xl flex items-center justify-center border border-green-100 text-green-600 group-hover:bg-green-100/80 transition-colors">
                            <TrendingUp className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Capital em Estoque (R$)</p>
                            <h3 className="text-2xl font-black text-gray-900 group-hover:text-green-700 transition-colors tracking-tight">
                                {privacyMode ? (
                                    <span className="text-gray-400 select-none tracking-widest text-2xl blur-sm transition-all">****,**</span>
                                ) : (
                                    stats.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                                )}
                            </h3>
                        </div>
                    </div>

                    <div
                        onClick={() => setIsCriticalModalOpen(true)}
                        className="relative bg-white border border-gray-200 rounded-[1.5rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex items-center gap-5 overflow-hidden group hover:border-red-300 hover:shadow-md transition-all cursor-pointer"
                    >
                        {stats.lowStock > 0 && <div className="absolute top-0 left-0 w-1.5 h-full bg-red-400"></div>}

                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-colors ${stats.lowStock > 0 ? 'bg-red-50 border-red-100 text-red-600 group-hover:bg-red-100' : 'bg-slate-50  border-gray-100 text-gray-400'}`}>
                            <PackageX className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Estoque Crítico</p>
                            <h3 className="text-3xl font-black text-gray-900 tracking-tight">
                                {stats.lowStock} <span className="text-sm text-gray-400 font-bold tracking-normal">alertas</span>
                            </h3>
                        </div>
                    </div>

                </div>

            </div>

            {/* Footer Logado */}
            <div className="mt-16 w-full flex justify-center pb-4 opacity-50 hover:opacity-100 transition-opacity">
                <div className="flex flex-col items-center">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Desenvolvido por</span>
                    <img src="/agile_logo.png" alt="Agile Software Logo" className="h-5 object-contain grayscale hover:grayscale-0 transition-all" />
                </div>
            </div>

            <ModelSelectorModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSelect={handleModelSelect}
            />

            <CriticalStockModal
                isOpen={isCriticalModalOpen}
                onClose={() => setIsCriticalModalOpen(false)}
                partsData={stats.partsData}
            />

            <ComandaModal
                isOpen={isComandaOpen}
                onClose={() => setIsComandaOpen(false)}
                onSuccess={() => setRefreshTrigger(prev => prev + 1)}
            />

            <button
                onClick={() => setIsComandaOpen(true)}
                className="fixed bottom-6 right-6 md:bottom-8 md:right-8 w-16 h-16 bg-[#FF3F00] hover:bg-[#E63900] active:scale-95 text-white rounded-2xl shadow-xl shadow-[#FF3F00]/30 flex items-center justify-center transition-all z-40 group"
                title="Ponto de Venda (Comandas)"
            >
                <ShoppingCart className="w-6 h-6 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-2 -right-2 bg-yellow-400 text-yellow-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-yellow-200">POS</span>
            </button>
        </div>
    );
};

export default Home;
