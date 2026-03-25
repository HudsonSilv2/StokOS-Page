import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, LogIn, HardDrive, PackageX, TrendingUp, Settings } from 'lucide-react';
import ModelSelectorModal from '../components/ModelSelectorModal';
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
    const navigate = useNavigate();
    const { privacyMode } = useSettings();

    // Dashboard Stats
    const [stats, setStats] = useState({
        totalItems: 0,
        totalValue: 0,
        lowStock: 0
    });

    useEffect(() => {
        if (isAuthenticated) {
            const fetchStats = async () => {
                const { data, error } = await supabase.from('parts').select('valor, quantidade_estoque');
                if (data && !error) {
                    const totalItems = data.length;
                    const totalValue = data.reduce((acc, item) => acc + (parseFloat(item.valor || 0) * parseInt(item.quantidade_estoque || 0, 10)), 0);
                    const lowStock = data.filter(item => parseInt(item.quantidade_estoque || 0, 10) <= 5).length;

                    setStats({ totalItems, totalValue, lowStock });
                }
            };
            fetchStats();
        }
    }, [isAuthenticated]);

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

                    <div className="relative bg-white border border-gray-200 rounded-[1.5rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex items-center gap-5 overflow-hidden group hover:border-red-300 hover:shadow-md transition-all cursor-default">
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
        </div>
    );
};

export default Home;
