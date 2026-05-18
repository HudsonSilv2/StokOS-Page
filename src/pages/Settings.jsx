import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useSettings } from '../context/SettingsContext';
import { supabase } from '../supabaseClient';
import { motion } from 'framer-motion';
import { ChevronLeft, Settings as SettingsIcon, Wrench, FileOutput, ShoppingBag, ShieldAlert } from 'lucide-react';

// Sub-components (one per tab)
import GeralTab from '../components/settings/GeralTab';
import ServicosTab from '../components/settings/ServicosTab';
import HistoricoTab from '../components/settings/HistoricoTab';
import AuditoriaTab from '../components/settings/AuditoriaTab';
import FinanceiroTab from '../components/settings/FinanceiroTab';
import ReceiptPreviewModal from '../components/settings/ReceiptPreviewModal';

const Settings = () => {
    const { store } = useStore();
    const { privacyMode, togglePrivacy } = useSettings();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('geral');

    // Shared data for Historico, Financeiro, and Receipt tabs
    const [notasHistory, setNotasHistory] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loadingNotas, setLoadingNotas] = useState(false);
    const [loadingAudit, setLoadingAudit] = useState(false);
    const [previewNota, setPreviewNota] = useState(null);

    React.useEffect(() => {
        if (!store) return;
        const loadNotas = async () => {
            setLoadingNotas(true);
            const { data } = await supabase
                .from('notas')
                .select('*')
                .eq('store_id', store.id)
                .order('created_at', { ascending: false });
            if (data) setNotasHistory(data);
            setLoadingNotas(false);
        };
        const loadAudit = async () => {
            setLoadingAudit(true);
            const { data } = await supabase
                .from('audit_logs')
                .select('*')
                .eq('store_id', store.id)
                .order('created_at', { ascending: false })
                .limit(50);
            if (data) setAuditLogs(data);
            setLoadingAudit(false);
        };
        loadNotas();
        loadAudit();
    }, [store]);

    const tabs = [
        { id: 'geral', label: 'Geral', icon: SettingsIcon },
        { id: 'servicos', label: 'Serviços', icon: Wrench },
        { id: 'historico', label: 'Vendas', icon: FileOutput },
        { id: 'financeiro', label: 'Finanças', icon: ShoppingBag },
        { id: 'auditoria', label: 'Auditoria', icon: ShieldAlert },
    ];

    return (
        <div className="flex-1 bg-slate-50 min-h-screen transition-colors duration-300 w-full animate-fade-in pb-16">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#FF3F00] transition-colors mb-4 w-fit">
                        <ChevronLeft className="w-5 h-5" /> Voltar
                    </button>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 sm:w-14 sm:h-14 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center text-gray-700 shadow-sm border border-gray-200">
                                <SettingsIcon className="w-5 h-5 sm:w-7 sm:h-7" />
                            </div>
                            <div>
                                <h1 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">Configurações Base</h1>
                                <p className="text-[10px] sm:text-base font-bold text-gray-500 uppercase tracking-widest opacity-70">Sistema & Estrutura</p>
                            </div>
                        </div>
                        <button
                            onClick={togglePrivacy}
                            className={`flex items-center justify-center gap-2 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg active:scale-95 w-full sm:w-auto ${privacyMode ? 'bg-blue-600 text-white shadow-blue-600/20' : 'bg-white text-gray-700 border border-gray-200 shadow-sm'}`}
                        >
                            <ShieldAlert className="w-5 h-5" />
                            {privacyMode ? 'Privacidade Ativa' : 'Ativar Privacidade'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="bg-white border-b border-gray-200 mb-6 sm:mb-8 sticky top-[88px] sm:top-[112px] z-30 shadow-sm">
                <div className="max-w-6xl mx-auto">
                    <nav className="flex overflow-x-auto no-scrollbar scroll-smooth">
                        {tabs.map((tab) => (
                            <motion.button
                                whileTap={{ scale: 0.95 }}
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex-1 min-w-[100px] sm:min-w-[150px] flex items-center justify-center gap-2 px-4 py-4 sm:py-5 text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all border-b-2 whitespace-nowrap ${activeTab === tab.id
                                    ? 'border-blue-600 text-blue-600 bg-blue-50/30'
                                    : 'border-transparent text-gray-400 hover:text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <tab.icon className="w-4 h-4" />
                                <span className="hidden xs:inline">{tab.label}</span>
                                <span className="xs:hidden">{tab.label.split(' ')[0]}</span>
                            </motion.button>
                        ))}
                    </nav>
                </div>
            </div>

            {/* Tab Content */}
            <div className="max-w-6xl mx-auto px-4 md:px-8 pb-12">
                {activeTab === 'geral' && <GeralTab />}
                {activeTab === 'servicos' && <ServicosTab />}
                {activeTab === 'historico' && (
                    <HistoricoTab
                        notasHistory={notasHistory}
                        loadingNotas={loadingNotas}
                        openReceiptPreview={(nota) => setPreviewNota(nota)}
                    />
                )}
                {activeTab === 'financeiro' && <FinanceiroTab notasHistory={notasHistory} />}
                {activeTab === 'auditoria' && <AuditoriaTab auditLogs={auditLogs} loadingAudit={loadingAudit} />}
            </div>

            {/* Receipt Preview Modal */}
            <ReceiptPreviewModal previewNota={previewNota} onClose={() => setPreviewNota(null)} />
        </div>
    );
};

export default Settings;
