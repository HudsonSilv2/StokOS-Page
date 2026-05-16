import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Database, LogIn, HardDrive, PackageX, TrendingUp, Settings, ShoppingCart, Pencil, Check, X, AlertTriangle, Users, ShoppingBag, ChevronRight, Activity } from 'lucide-react';
import ModelSelectorModal from '../components/ModelSelectorModal';
import CriticalStockModal from '../components/CriticalStockModal';
import ComandaModal from '../components/ComandaModal';
import CashFlowModal from '../components/CashFlowModal';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { useSettings } from '../context/SettingsContext';
import { ArrowDownRight } from 'lucide-react';

import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';

const Home = () => {
    const { showAlert } = useModal();
    const { user, profile, store, isLoading, login, logout, loginWithMagicLink, isInfiniteMode, toggleInfiniteMode } = useStore();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState(false);
    const [isLoggingIn, setIsLoggingIn] = useState(false);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isComandaOpen, setIsComandaOpen] = useState(false);
    const [isCashFlowOpen, setIsCashFlowOpen] = useState(false);
    const navigate = useNavigate();
    const { privacyMode } = useSettings();

    // Dashboard Stats
    const [stats, setStats] = useState({
        totalItems: 0,
        totalValue: 0,
        lowStock: 0,
        warningStock: 0,
        partsData: [],
        caixa: { dinheiro: 0, pix: 0, cartao: 0, total: 0, inicial: 0, saidas: 0 },
        openComandas: [] // Added for workshop management
    });
    const [isCriticalModalOpen, setIsCriticalModalOpen] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [editingComandaId, setEditingComandaId] = useState(null); // To resume service

    const [isEditingCash, setIsEditingCash] = useState(false);
    const [tempCash, setTempCash] = useState('');

    useEffect(() => {
        if (user && store) {
            const fetchStats = async () => {
                const now = new Date();
                const year = now.getFullYear();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const day = String(now.getDate()).padStart(2, '0');
                const todayIsoStr = `${year}-${month}-${day}`;

                const todayMidnight = new Date();
                todayMidnight.setHours(0, 0, 0, 0);

                let cxDinheiro = 0, cxPix = 0, cxCartao = 0, cxTotal = 0, cxSaidas = 0;
                let valorInicialNoBanco = 0;

                try {
                    // 1. Fetch Initial Cash for today
                    const { data: caixaData } = await supabase.from('caixa_diario')
                        .select('valor_inicial')
                        .eq('store_id', store.id)
                        .eq('data', todayIsoStr)
                        .maybeSingle();

                    if (caixaData) {
                        valorInicialNoBanco = parseFloat(caixaData.valor_inicial) || 0;
                        setTempCash(valorInicialNoBanco.toFixed(2));
                    } else {
                        setTempCash('0.00');
                    }

                    // 2. Fetch Cash Flow — single source of truth for all payment entries
                    const { data: cashFlowData } = await supabase.from('cash_flow')
                        .select('amount, type, description')
                        .eq('store_id', store.id)
                        .gte('created_at', todayMidnight.toISOString());

                    if (cashFlowData) {
                        cashFlowData.forEach(cf => {
                            const amt = parseFloat(cf.amount) || 0;
                            if (cf.type === 'saida') {
                                cxSaidas += amt;
                            } else if (cf.type === 'entrada') {
                                const desc = (cf.description || '').toUpperCase();
                                cxTotal += amt;
                                if (desc.includes('[PIX]')) {
                                    cxPix += amt;
                                } else if (desc.includes('[CRÉDITO]') || desc.includes('[DÉBITO]') || desc.includes('[CARTÃO]') || desc.includes('[CREDITO]') || desc.includes('[DEBITO]')) {
                                    cxCartao += amt;
                                } else {
                                    // [DINHEIRO] or any other / legacy entries
                                    cxDinheiro += amt;
                                }
                            }
                        });
                    }
                } catch (err) {
                    console.error('Erro ao calcular financeiro:', err);
                }

                // 4. Calculate Inventory Stats
                const { data: partsData, error: partsErr } = await supabase.from('parts').select('*').eq('store_id', store.id);

                // 5. Fetch Open Comandas (Workshop management)
                const { data: openComandasData } = await supabase
                    .from('comandas')
                    .select('*, customers(*)')
                    .eq('store_id', store.id)
                    .eq('status', 'aberta')
                    .order('created_at', { ascending: false });

                let totalItemsCount = 0;
                let totalInventoryValue = 0;
                let lowStockCount = 0;
                let warningStockCount = 0;

                if (partsData && !partsErr) {
                    totalItemsCount = partsData.length;
                    partsData.forEach(item => {
                        const val = parseFloat(item.valor) || 0;
                        const qty = parseFloat(item.quantidade_estoque) || 0;
                        const min = parseFloat(item.estoque_minimo || 1);
                        totalInventoryValue += (val * qty);

                        if (qty === 0) {
                            lowStockCount++;
                        } else if (qty < min) {
                            warningStockCount++;
                        }
                    });

                    setStats({
                        totalItems: totalItemsCount,
                        totalValue: totalInventoryValue,
                        lowStock: lowStockCount,
                        warningStock: warningStockCount,
                        partsData: partsData,
                        openComandas: openComandasData || [],
                        caixa: {
                            dinheiro: cxDinheiro,
                            pix: cxPix,
                            cartao: cxCartao,
                            total: cxTotal,
                            inicial: valorInicialNoBanco,
                            saidas: cxSaidas
                        }
                    });
                }
            };
            fetchStats();
        }
    }, [user, store, refreshTrigger]);

    const handleSaveCash = async () => {
        if (!store || !user) return;
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const todayIso = `${year}-${month}-${day}`;
        const val = parseFloat(tempCash) || 0;

        const { error } = await supabase.from('caixa_diario').upsert({
            data: todayIso,
            valor_inicial: val,
            store_id: store.id
        }, { onConflict: 'data,store_id' });

        if (!error) {
            setStats(prev => ({ ...prev, caixa: { ...prev.caixa, inicial: val } }));
            setIsEditingCash(false);
            auditLogger(AUDIT_ACTIONS.CASH_ADJUSTED, { note: `Caixa Inicial ajustado para R$ ${val}` }, user.id, store.id);
        } else {
            showAlert('Erro Financeiro', 'Erro ao salvar caixa inicial: ' + error.message, 'error');
        }
    };

    const [loginMethod, setLoginMethod] = useState('password'); // 'password' or 'magic_link'
    const [magicLinkSent, setMagicLinkSent] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoggingIn(true);
        setLoginError(false);

        const { error } = await login(username, password);

        if (error) {
            setLoginError(true);
        }
        setIsLoggingIn(false);
    };

    const handleMagicLink = async (e) => {
        e.preventDefault();
        setIsLoggingIn(true);
        setLoginError(false);

        const { error } = await loginWithMagicLink(username);

        if (error) {
            setLoginError(true);
        } else {
            setMagicLinkSent(true);
        }
        setIsLoggingIn(false);
    };

    const handleLogout = async () => {
        await logout();
    };

    const handleOpenModal = () => setIsModalOpen(true);
    const handleCloseModal = () => setIsModalOpen(false);

    const handleModelSelect = (model) => {
        auditLogger(AUDIT_ACTIONS.MODEL_SELECTED, { model });
        setIsModalOpen(false);
        navigate(`/catalog?model=${encodeURIComponent(model)}`);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest animate-pulse">Sincronizando StokOS...</p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center bg-slate-50 min-h-screen p-4 overflow-hidden relative">
                {/* Decorative background elements for premium feel */}
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-600"></div>
                
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="w-full max-w-sm bg-white border border-gray-200 rounded-3xl shadow-2xl shadow-gray-200/60 p-8 flex flex-col items-center relative z-10"
                >
                    <motion.img 
                        whileHover={{ scale: 1.05 }}
                        src={store?.logo_url || "/stokos_icon.png"} 
                        alt="Store Logo" 
                        className="w-auto h-20 object-contain mb-8 rounded-2xl drop-shadow-sm" 
                    />

                    <div className="w-full flex flex-col gap-1 text-center mb-8">
                        <h1 className="text-2xl font-black text-gray-900 tracking-tight">
                            {store?.name || 'Acesso StokOS'}
                        </h1>
                        <p className="text-gray-500 text-sm font-medium">Escolha como deseja acessar o sistema.</p>
                    </div>

                    {/* Login Method Toggle */}
                    <div className="w-full flex p-1.5 bg-slate-100 rounded-2xl mb-8">
                        <motion.button
                            whileTap={{ scale: 0.97 }}
                            onClick={() => { setLoginMethod('magic_link'); setMagicLinkSent(false); }}
                            className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${loginMethod === 'magic_link' ? 'bg-white shadow-md text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Link por E-mail
                        </motion.button>
                        <motion.button
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setLoginMethod('password')}
                            className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${loginMethod === 'password' ? 'bg-white shadow-md text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Login Manual
                        </motion.button>
                    </div>

                    <AnimatePresence mode="wait">
                        {magicLinkSent ? (
                            <motion.div 
                                key="magic-sent"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="text-center w-full"
                            >
                                <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6 mx-auto">
                                    <Check className="w-10 h-10 text-blue-500" />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3">E-mail Enviado!</h3>
                                <p className="text-sm text-gray-500 mb-8 leading-relaxed">
                                    Enviamos um link de acesso para <br/>
                                    <strong className="text-gray-800">{username}</strong>.
                                </p>
                                <button 
                                    onClick={() => setMagicLinkSent(false)} 
                                    className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors"
                                >
                                    Tentar outro e-mail
                                </button>
                            </motion.div>
                        ) : (
                            <motion.form 
                                key={loginMethod}
                                initial={{ opacity: 0, x: 10 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -10 }}
                                transition={{ duration: 0.2 }}
                                onSubmit={loginMethod === 'password' ? handleLogin : handleMagicLink} 
                                className="w-full space-y-5"
                            >
                                <div>
                                    <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">E-mail de Acesso</label>
                                    <input
                                        type="email"
                                        required
                                        className="w-full px-4 py-3.5 bg-slate-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-gray-900 outline-none placeholder:text-gray-300"
                                        value={username}
                                        onChange={e => setUsername(e.target.value)}
                                        placeholder="seu@email.com"
                                    />
                                </div>

                                {loginMethod === 'password' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                    >
                                        <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Senha</label>
                                        <input
                                            type="password"
                                            required
                                            className="w-full px-4 py-3.5 bg-slate-50 border border-gray-200 rounded-2xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-gray-900 outline-none placeholder:text-gray-300"
                                            value={password}
                                            onChange={e => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                        />
                                    </motion.div>
                                )}

                                {loginError && (
                                    <motion.div 
                                        initial={{ x: -4, opacity: 0 }}
                                        animate={{ x: [0, -4, 4, -4, 4, 0], opacity: 1 }}
                                        className="text-red-500 bg-red-50/50 p-4 rounded-2xl border border-red-100 text-xs font-bold text-center flex items-center justify-center gap-2"
                                    >
                                        <AlertTriangle className="w-4 h-4" />
                                        {loginMethod === 'password' ? 'Credenciais inválidas.' : 'Erro ao enviar link. Verifique o e-mail.'}
                                    </motion.div>
                                )}

                                <motion.button
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.98 }}
                                    type="submit"
                                    disabled={isLoggingIn}
                                    className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all mt-4 shadow-lg shadow-blue-600/25 ${isLoggingIn ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {isLoggingIn ? (
                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <LogIn className="w-5 h-5" />
                                    )}
                                    {isLoggingIn ? 'Autenticando...' : (loginMethod === 'password' ? 'Entrar no Sistema' : 'Enviar Link de Acesso')}
                                </motion.button>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </motion.div>

                <div className="mt-16 flex flex-col items-center opacity-70 hover:opacity-100 transition-opacity">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Tecnologia desenvolvida por</span>
                    <img src="/agile_logo.png" alt="Agile Software Logo" className="h-6 object-contain grayscale hover:grayscale-0 transition-all" />
                </div>
            </div>
        );
    }

    if (user && !store) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest animate-pulse">Sincronizando Perfil e Oficina...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col items-center justify-between bg-slate-50 min-h-screen py-6 px-4 md:py-10 md:px-8">

            {/* Header Logado */}
            <div className="w-full max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center mb-6 md:mb-16 animate-fade-in bg-white/50 backdrop-blur-md px-6 py-4 rounded-2xl border border-gray-200 shadow-sm gap-4 sm:gap-0">
                <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
                    <img src={store?.logo_url || "https://qmknlcsxnyeqmfjlnhml.supabase.co/storage/v1/object/public/stokos-images/ailtonmotopecas.png"} alt={store?.name} className="h-12 w-12 sm:h-16 sm:w-16 object-contain rounded-lg bg-white p-1 flex-shrink-0 border border-gray-100 shadow-sm" />
                    <div className="h-8 w-px bg-gray-200 hidden sm:block"></div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-tight mb-0.5">
                            Seja Bem-vindo,
                        </span>
                        <h2 className="text-sm sm:text-lg font-black text-gray-900 uppercase tracking-tight leading-none mb-1 truncate">
                            {profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}
                        </h2>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest truncate max-w-[150px] sm:max-w-none">{store?.name || 'StokOS'}</span>
                            <span className="w-1 h-1 bg-gray-300 rounded-full hidden xs:block"></span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest hidden xs:block">Dashboard</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-gray-100 pt-3 sm:pt-0">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/settings')}
                        title="Configurações do Sistema"
                        className="flex items-center gap-2 p-2.5 text-gray-500 hover:text-blue-600 bg-white/80 backdrop-blur-md border border-gray-100 hover:border-blue-200 rounded-2xl transition-all duration-300 group shadow-sm hover:shadow-lg hover:shadow-blue-500/10"
                    >
                        <motion.div
                            whileHover={{ rotate: 180, scale: 1.2 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            className="flex items-center justify-center"
                        >
                            <Settings className="w-5 h-5" />
                        </motion.div>
                        <span className="text-[10px] font-bold uppercase tracking-widest sm:hidden">Ajustes</span>
                    </motion.button>
                    <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleLogout} 
                        className="text-[11px] font-black bg-white border border-gray-200 shadow-sm px-6 py-2 rounded-xl text-gray-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all flex items-center gap-2 uppercase tracking-widest"
                    >
                        Sair do Sistema
                    </motion.button>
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

                    <h1 className="text-3xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight leading-[1.1] max-w-sm relative z-10">
                        Controle Central <br className="hidden md:block" /> de Inventário
                    </h1>
                    <p className="text-gray-500 text-sm md:text-base mb-10 max-w-sm font-medium leading-relaxed relative z-10">
                        Gerencie seu estoque de peças, controle fornecedores e visualize o fluxo financeiro da sua oficina em tempo real.
                    </p>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleOpenModal}
                        className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-10 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-md shadow-blue-600/20 text-lg relative z-10"
                    >
                        <HardDrive className="w-6 h-6" />
                        Acessar Inventário
                    </motion.button>
                </div>

                {/* Surprise: Quick Analytics Dashboard Widget */}
                <div className="flex flex-col gap-4 w-full lg:w-[340px]">

                    {/* Painel Financeiro Consolidado */}
                    <div className="bg-white border border-gray-200 rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col gap-6 relative overflow-hidden group">

                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Resumo Financeiro Individual</span>
                            <div className="flex justify-between items-center">
                                <div className="flex flex-col">
                                    <h3 className="text-xl font-black text-gray-900 tracking-tight">Caixa do Dia</h3>
                                    <span className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">Desde 00:00 - Hoje</span>
                                </div>
                                <button
                                    onClick={() => setIsEditingCash(true)}
                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                                    title="Ajustar Abertura"
                                >
                                    <Pencil className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-end justify-between">
                                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Saldo em Espécie</span>
                                {isEditingCash && (
                                    <div className="flex items-center gap-2 mb-2 animate-in fade-in slide-in-from-right-2">
                                        <input
                                            type="number"
                                            min="0"
                                            value={tempCash}
                                            onChange={e => setTempCash(Math.max(0, parseFloat(e.target.value) || 0).toString())}
                                            className="w-24 bg-slate-50 border border-blue-200 rounded-lg px-2 py-1 text-sm font-bold text-blue-700 outline-none"
                                            step="0.01"
                                        />
                                        <button onClick={handleSaveCash} className="text-green-600 hover:scale-110 transition-transform"><Check className="w-4 h-4" /></button>
                                        <button onClick={() => setIsEditingCash(false)} className="text-red-400 hover:scale-110 transition-transform"><X className="w-4 h-4" /></button>
                                    </div>
                                )}
                            </div>

                            <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden group/card border border-slate-800">
                                {/* Decorative elements */}
                                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/20 rounded-full blur-2xl -z-0"></div>

                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest block mb-1 opacity-80">Total em Dinheiro</span>
                                            <h4 className="text-4xl font-black tracking-tighter tabular-nums leading-none">
                                                {privacyMode ? '****,**' : (stats.caixa.inicial + stats.caixa.dinheiro - stats.caixa.saidas).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </h4>
                                        </div>
                                        <div className="p-2 bg-white/10 rounded-xl border border-white/10">
                                            <Database className="w-5 h-5 text-blue-400" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                                        <div className="flex flex-col">
                                            <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Abertura</span>
                                            <span className="text-xs font-bold text-white/90 tabular-nums">{stats.caixa.inicial.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                        </div>
                                        <div className="flex flex-col text-right">
                                            <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Saídas</span>
                                            <span className="text-xs font-bold text-rose-400 tabular-nums">-{stats.caixa.saidas.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-50 border border-gray-100 rounded-2xl p-4 flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">PIX (Banco)</span>
                                <span className="text-lg font-black text-gray-900 leading-none">
                                    {privacyMode ? '****,**' : stats.caixa.pix.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </span>
                            </div>
                            <div className="bg-slate-50 border border-gray-100 rounded-2xl p-4 flex flex-col gap-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cartões</span>
                                <span className="text-lg font-black text-gray-900 leading-none">
                                    {privacyMode ? '****,**' : stats.caixa.cartao.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </span>
                            </div>
                        </div>

                        <button
                            onClick={() => setIsCashFlowOpen(true)}
                            className="w-full bg-slate-50 hover:bg-rose-50 border border-gray-100 hover:border-rose-100 text-gray-500 hover:text-rose-600 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-95"
                        >
                            <ArrowDownRight className="w-4 h-4" />
                            Lançar Saída / Despesa
                        </button>

                    </div>

                    {/* CRM Shortcut Widget */}
                    <div
                        onClick={() => navigate('/customers')}
                        className="bg-white border border-gray-200 rounded-[1.5rem] p-6 flex flex-col gap-4 shadow-[0_8px_30px_rgb(0,0,0,0.03)] hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group animate-slide-up"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-100 group-hover:bg-blue-100 transition-colors">
                                <Users className="w-6 h-6" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-black text-gray-900 leading-tight">Gestão de Clientes</h3>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Acessar CRM</p>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                        </div>
                        <p className="text-xs text-gray-500 font-medium leading-relaxed">
                            Controle o cadastro de clientes, veja o histórico de compras e gerencie ordens de serviço.
                        </p>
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

                    {!isInfiniteMode && (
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
                    )}

                    {!isInfiniteMode && (
                        <div
                            onClick={() => setIsCriticalModalOpen(true)}
                            className="relative bg-white border border-gray-200 rounded-[1.5rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] flex items-center gap-5 overflow-hidden group hover:border-red-300 hover:shadow-md transition-all cursor-pointer"
                        >
                            {(stats.lowStock > 0 || stats.warningStock > 0) && (
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${stats.lowStock > 0 ? 'bg-red-500' : 'bg-amber-400'}`}></div>
                            )}

                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border transition-colors ${stats.lowStock > 0 ? 'bg-red-50 border-red-100 text-red-600 group-hover:bg-red-100' : (stats.warningStock > 0 ? 'bg-amber-50 border-amber-100 text-amber-600' : 'bg-slate-50 border-gray-100 text-gray-400')}`}>
                                <PackageX className="w-6 h-6" />
                            </div>
                            <div className="flex-1">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Análise de Reposição</p>
                                <div className="flex items-baseline gap-2">
                                    <h3 className="text-3xl font-black text-gray-900 tracking-tight">
                                        {stats.lowStock}
                                    </h3>
                                    <span className="text-[10px] font-black text-red-600 uppercase tracking-tighter bg-red-50 px-2 py-0.5 rounded-full">Esgotados</span>
                                </div>
                                {stats.warningStock > 0 && (
                                    <p className="text-[10px] font-bold text-amber-600 mt-1 flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3" />
                                        {stats.warningStock} itens em alerta (abaixo do mín.)
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                </div>

            </div>

            {/* Workshop Status Section - PREMIUM REDESIGN */}
            {stats.openComandas.length > 0 && (
                <div className="w-full max-w-5xl mx-auto mt-12 animate-slide-up px-4 sm:px-0">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex flex-col">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse-amber"></span>
                                <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] leading-none">Status em Tempo Real</span>
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Serviços em Aberto</h2>
                        </div>
                        <div className="glass-card px-4 py-2 flex items-center gap-3">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Capacidade</span>
                            <span className="bg-amber-500 text-white text-xs font-black px-2.5 py-0.5 rounded-lg shadow-sm">
                                {stats.openComandas.length}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {stats.openComandas.map((comanda) => (
                            <div
                                key={comanda.id}
                                onClick={() => {
                                    setEditingComandaId(comanda.id);
                                    setIsComandaOpen(true);
                                }}
                                className="glass-card p-6 cursor-pointer group hover:bg-white/80 transition-all duration-500 relative overflow-hidden"
                            >
                                {/* Decorative Gradient Blur */}
                                <div className="absolute -right-4 -top-4 w-24 h-24 bg-amber-100/30 rounded-full blur-2xl group-hover:bg-amber-200/40 transition-colors"></div>

                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-amber-500 group-hover:scale-110 shadow-sm border border-gray-100 transition-all duration-500">
                                                <Activity className="w-6 h-6" />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-amber-500/60 uppercase tracking-widest tabular-nums mb-1">
                                                    OS {comanda.id.slice(0, 5)}
                                                </span>
                                                <h3 className="text-base font-black text-gray-800 group-hover:text-gray-900 transition-colors truncate max-w-[140px]">
                                                    {comanda.customers?.name || 'Cliente Avulso'}
                                                </h3>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-lg font-black text-gray-900 block leading-none mb-1 group-hover:text-amber-600 transition-colors">
                                                {comanda.total_value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </span>
                                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">Total Parcial</span>
                                        </div>
                                    </div>

                                    <div className="bg-white/40 backdrop-blur-sm border border-white/60 rounded-2xl p-4 group-hover:border-amber-200/50 transition-colors">
                                        <div className="flex items-center gap-2 mb-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Veículo</span>
                                        </div>
                                        <p className="text-xs font-black text-gray-700 leading-relaxed italic">
                                            {comanda.notes || 'Identificação não informada'}
                                        </p>
                                    </div>

                                    <div className="mt-5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0 duration-500">
                                        <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-2">
                                            Editar Atendimento
                                            <ChevronRight className="w-3 h-3" />
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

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
                initialComandaId={editingComandaId}
                onClose={() => {
                    setIsComandaOpen(false);
                    setEditingComandaId(null);
                }}
                onSuccess={() => setRefreshTrigger(prev => prev + 1)}
            />

            <CashFlowModal
                isOpen={isCashFlowOpen}
                onClose={() => setIsCashFlowOpen(false)}
                onSuccess={() => setRefreshTrigger(prev => prev + 1)}
            />

            <motion.button
                whileHover={{ scale: 1.1, rotate: 5 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                    setEditingComandaId(null);
                    setIsComandaOpen(true);
                }}
                className="fixed bottom-6 right-6 md:bottom-8 md:right-8 w-16 h-16 bg-[#FF3F00] hover:bg-[#E63900] text-white rounded-2xl shadow-xl shadow-[#FF3F00]/30 flex items-center justify-center transition-all z-40 group"
                title="Novo Atendimento (Moto/Bike)"
            >
                <ShoppingCart className="w-6 h-6 group-hover:scale-110 transition-transform" />
                <span className="absolute -top-2 -right-2 bg-yellow-400 text-yellow-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-yellow-200">OS</span>
            </motion.button>
        </div>
    );
};

export default Home;
