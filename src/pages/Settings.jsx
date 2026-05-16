import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useSettings } from '../context/SettingsContext';
import { supabase } from '../supabaseClient';
import { motion } from 'framer-motion';
import { ChevronLeft, Settings as SettingsIcon, Package, User, ShieldAlert, FileOutput, Plus, Trash2, AlertTriangle, ShoppingBag, Download, X, Loader2, Printer, Calendar, TrendingUp, Crown, BarChart3, Wrench, Edit2, Check, FileText, FileSpreadsheet } from 'lucide-react';
import { formatBRL, downloadCSV, buildReceiptHTML } from '../utils';
import { toPng } from 'html-to-image';
import { useModal } from '../context/ModalContext';

const Settings = () => {
    const { store, isInfiniteMode, toggleInfiniteMode } = useStore();
    const {
        privacyMode, togglePrivacy,
        categories, addCategory, addSubcategory, removeSubcategory,
        suppliers, addSupplier, removeSupplier,
        motorcycleModels, addMotorcycleModel, removeMotorcycleModel,
        brands, addBrand, removeBrand,
        services, addService, removeService, updateService
    } = useSettings();

    const navigate = useNavigate();
    const { showAlert } = useModal();

    const [newCategory, setNewCategory] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(categories[0]?.name || '');
    const [newSubcategory, setNewSubcategory] = useState('');

    const [newSupplier, setNewSupplier] = useState('');
    const [newModel, setNewModel] = useState('');
    const [newBrand, setNewBrand] = useState('');

    const [newServiceName, setNewServiceName] = useState('');
    const [newServicePrice, setNewServicePrice] = useState('');

    const [editingServiceId, setEditingServiceId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editPrice, setEditPrice] = useState('');

    const [activeTab, setActiveTab] = useState('geral');
    const [notasHistory, setNotasHistory] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loadingNotas, setLoadingNotas] = useState(false);
    const [loadingAudit, setLoadingAudit] = useState(false);
    const [previewNota, setPreviewNota] = useState(null);
    const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);
    const receiptRef = useRef(null);

    // Finance period filter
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

    const openReceiptPreview = (nota) => {
        setPreviewNota(nota);
    };

    const handleDownloadReceipt = async () => {
        if (!receiptRef.current) return;
        setIsDownloadingReceipt(true);
        try {
            // Apply capture-specific styles
            const originalWidth = receiptRef.current.style.width;
            receiptRef.current.style.width = '320px'; // Fixed capture width

            const dataUrl = await toPng(receiptRef.current, {
                backgroundColor: '#fff',
                pixelRatio: 3,
                style: {
                    margin: '0',
                    padding: '24px',
                    transform: 'none'
                }
            });

            receiptRef.current.style.width = originalWidth;

            const link = document.createElement('a');
            const id = (previewNota.comanda_id || 'nota').split('-')[0].toUpperCase();
            link.download = `cupom-reimpressao-${id}.png`;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error('Erro ao gerar imagem:', err);
            showAlert('Erro ao baixar o cupom.', 'error');
        } finally {
            setIsDownloadingReceipt(false);
        }
    };

    const handlePrintReceipt = () => {
        const content = getPreviewContent();
        if (!content) return;

        const formattedDate = new Date(content.data || previewNota.created_at).toLocaleString('pt-BR');
        const docId = (previewNota.comanda_id || '').split('-')[0].toUpperCase();

        const html = buildReceiptHTML({
            storeName: store?.name || 'STOKOS ERP',
            subtitle: 'REIMPRESSÃO / COMPROVANTE NÃO FISCAL',
            date: formattedDate,
            docId: docId,
            paymentMethod: content.pagamento || 'N/A',
            items: content.items,
            subtotal: parseFloat(content.subtotal || 0),
            desconto: parseFloat(content.desconto || 0),
            acrescimo: parseFloat(content.acrescimo || 0),
            total: parseFloat(content.total || 0),
            customerName: content.cliente?.nome || 'CONSUMIDOR',
            phone: '84 991509170'
        });

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Reimpressão - ${docId}</title>
                    <style>
                        body { font-family: Arial, Helvetica, sans-serif; width: 300px; margin: 10px auto; color: #000; font-weight: bold; }
                        @media print { margin: 0; }
                    </style>
                </head>
                <body>
                    ${html}
                    <script>
                        window.onload = function() { 
                            window.print(); 
                            setTimeout(() => window.close(), 100);
                        }
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    const getPreviewContent = () => {
        if (!previewNota) return null;
        const content = typeof previewNota.conteudo_recibo === 'string' ? JSON.parse(previewNota.conteudo_recibo) : previewNota.conteudo_recibo;
        return content;
    };

    const handleAddCategory = (e) => {
        e.preventDefault();
        if (newCategory.trim()) {
            addCategory(newCategory.trim());
            setNewCategory('');
            if (!selectedCategory) setSelectedCategory(newCategory.trim());
        }
    };

    const handleAddSubcategory = (e) => {
        e.preventDefault();
        if (newSubcategory.trim() && selectedCategory) {
            addSubcategory(selectedCategory, newSubcategory.trim());
            setNewSubcategory('');
        }
    };

    const handleAddSupplier = (e) => {
        e.preventDefault();
        if (newSupplier.trim()) { addSupplier(newSupplier.trim()); setNewSupplier(''); }
    }

    const handleAddModel = (e) => {
        e.preventDefault();
        if (newModel.trim()) { addMotorcycleModel(newModel.trim()); setNewModel(''); }
    }

    const handleAddBrand = (e) => {
        e.preventDefault();
        if (newBrand.trim()) { addBrand(newBrand.trim()); setNewBrand(''); }
    }

    const handleAddService = async (e) => {
        e.preventDefault();
        if (!newServiceName.trim()) {
            showAlert('Informe o nome do serviço', 'error');
            return;
        }
        const price = parseFloat(newServicePrice.replace(',', '.')) || 0;

        if (price < 0) {
            showAlert('O preço do serviço não pode ser menor que zero', 'error');
            return;
        }

        const { error } = await addService(newServiceName.trim(), price);
        if (error) {
            showAlert('Erro ao cadastrar serviço: ' + error.message, 'error');
        } else {
            setNewServiceName('');
            setNewServicePrice('');
            showAlert('Serviço cadastrado com sucesso!', 'success');
        }
    };

    const activeCat = categories.find(c => c.name === selectedCategory);

    const exportData = async (type) => {
        if (!store) return;

        showAlert("Preparando relatório completo...", "info");

        // Fetch necessary data in parallel
        const [partsRes, servicesRes] = await Promise.all([
            supabase.from('parts').select('*').eq('store_id', store.id).order('categoria'),
            supabase.from('services').select('*').eq('store_id', store.id).order('name')
        ]);

        if (partsRes.error) {
            showAlert("Erro ao buscar dados do inventário: " + partsRes.error.message, 'error');
            return;
        }

        const parts = partsRes.data || [];
        const services = servicesRes.data || [];

        if (type === 'low_stock') {
            const lowStockList = parts.filter(item => item.quantidade_estoque <= (item.estoque_minimo || 2));
            if (lowStockList.length === 0) {
                showAlert("Tudo certo! Não há peças com estoque crítico.", 'success');
                return;
            }

            const csvHeaders = ['Produto', 'Marca', 'Modelos Compatíveis', 'Estoque Atual', 'Estoque Mínimo', 'Sugestão de Compra'];
            const csvData = lowStockList.map(item => {
                const modelosText = item.modelos_compativeis && item.modelos_compativeis.length > 0
                    ? item.modelos_compativeis.join(' / ')
                    : 'Universal';
                const suggested = (item.estoque_minimo || 0) - (item.quantidade_estoque || 0) + 1;
                return [
                    item.nome || 'Sem nome',
                    item.marca || 'N/A',
                    modelosText,
                    item.quantidade_estoque || 0,
                    item.estoque_minimo || 0,
                    suggested > 0 ? suggested : 1
                ];
            });
            downloadCSV(csvHeaders, csvData, `relatorio_falta_${new Date().toISOString().split('T')[0]}`);
            return;
        }

        // FULL REPORT
        if (parts.length === 0 && services.length === 0) {
            showAlert("Nenhum dado encontrado para exportar.", 'info');
            return;
        }

        const reportRows = [];
        const dateStr = new Date().toLocaleDateString('pt-BR');

        // SECTION 1: HEADER & SUMMARY
        reportRows.push(`RELATÓRIO DE INVENTÁRIO E SERVIÇOS - ${store.name.toUpperCase()}`);
        reportRows.push(`Data de Emissão: ${dateStr}`);
        reportRows.push("");

        reportRows.push("RESUMO DO INVENTÁRIO");
        const totalStockValue = parts.reduce((acc, p) => acc + (Number(p.valor) || 0) * (p.quantidade_estoque || 0), 0);
        const lowStockCount = parts.filter(p => p.quantidade_estoque <= (p.estoque_minimo || 0)).length;

        reportRows.push(["Métrica", "Valor"]);
        reportRows.push(["Total de Itens no Catálogo", parts.length]);
        reportRows.push(["Itens com Estoque Baixo", lowStockCount]);
        reportRows.push(["Valor Total em Estoque (PV)", totalStockValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })]);
        reportRows.push("");

        // SECTION 2: PARTS
        reportRows.push("DETALHAMENTO DO INVENTÁRIO (PEÇAS E PRODUTOS)");
        const partsHeaders = ['ID', 'Categoria', 'Subcategoria', 'Nome', 'Marca', 'Ano', 'Modelos Compatíveis', 'Preço Venda', 'Estoque Atual', 'Estoque Min', 'Fornecedor'];
        reportRows.push(partsHeaders);
        parts.forEach(p => {
            reportRows.push([
                p.id,
                p.categoria || '',
                p.subcategoria || '',
                p.nome || '',
                p.marca || '',
                p.identificacao_ano || '',
                (p.modelos_compativeis || []).join(' / '),
                p.valor || 0,
                p.quantidade_estoque || 0,
                p.estoque_minimo || 0,
                p.fornecedor || p.suppliers?.name || ''
            ]);
        });
        reportRows.push("");

        // SECTION 3: SERVICES
        if (services.length > 0) {
            reportRows.push("CATÁLOGO DE SERVIÇOS (MÃO DE OBRA)");
            reportRows.push(["ID", "Nome do Serviço", "Preço Base"]);
            services.forEach(s => {
                reportRows.push([s.id, s.name, s.base_price || 0]);
            });
            reportRows.push("");
        }

        downloadCSV([], reportRows, `relatorio_estoque_servicos_${new Date().toISOString().split('T')[0]}`);
        showAlert("Relatório exportado com sucesso!", "success");
    };

    return (
        <div className="flex-1 bg-slate-50 min-h-screen transition-colors duration-300 w-full animate-fade-in pb-16">
            <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                    <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#FF3F00] transition-colors mb-4 w-fit">
                        <ChevronLeft className="w-5 h-5" />
                        Voltar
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
            {/* Abas de Navegação */}
            <div className="bg-white border-b border-gray-200 mb-6 sm:mb-8 sticky top-[88px] sm:top-[112px] z-30 shadow-sm">
                <div className="max-w-6xl mx-auto">
                    <nav className="flex overflow-x-auto no-scrollbar scroll-smooth">
                        {[
                            { id: 'geral', label: 'Geral', icon: SettingsIcon },
                            { id: 'servicos', label: 'Serviços', icon: Wrench },
                            { id: 'historico', label: 'Vendas', icon: FileOutput },
                            { id: 'financeiro', label: 'Finanças', icon: ShoppingBag },
                            { id: 'auditoria', label: 'Auditoria', icon: ShieldAlert },
                        ].map((tab) => (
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

            <div className="max-w-6xl mx-auto px-4 md:px-8 pb-12">
                {activeTab === 'geral' && (
                    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                                <div className="mb-6 flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Estrutura de Catálogo</h2>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">Categorias e Subcategorias</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-gray-100">
                                            <span className="text-[9px] font-black uppercase text-gray-400">Modo Ágil</span>
                                            <button
                                                onClick={toggleInfiniteMode}
                                                className={`w-8 h-4 rounded-full relative transition-all ${isInfiniteMode ? 'bg-blue-600' : 'bg-gray-300'}`}
                                            >
                                                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${isInfiniteMode ? 'left-4.5' : 'left-0.5'}`}></div>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2">
                                        <input
                                            type="text"
                                            value={newCategory}
                                            onChange={(e) => setNewCategory(e.target.value)}
                                            placeholder="Nova Categoria..."
                                            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium"
                                        />
                                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 sm:p-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                            <Plus className="w-5 h-5" />
                                            <span className="sm:hidden">Adicionar Categoria</span>
                                        </button>
                                    </form>

                                    <div className="border-t border-gray-100 pt-6">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-4">Gerenciar Subcategorias</label>
                                        <select
                                            value={selectedCategory}
                                            onChange={(e) => setSelectedCategory(e.target.value)}
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none mb-4 font-bold"
                                        >
                                            <option value="">Selecione uma Categoria...</option>
                                            {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                        </select>

                                        {selectedCategory && (
                                            <form onSubmit={handleAddSubcategory} className="flex flex-col sm:flex-row gap-2 mb-6">
                                                <input
                                                    type="text"
                                                    value={newSubcategory}
                                                    onChange={(e) => setNewSubcategory(e.target.value)}
                                                    placeholder={`Nova Sub em ${selectedCategory}...`}
                                                    className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium"
                                                />
                                                <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2.5 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                                    <Plus className="w-5 h-5" />
                                                    <span className="sm:hidden">Adicionar Sub</span>
                                                </button>
                                            </form>
                                        )}

                                        {activeCat && activeCat.subcategories.length > 0 && (
                                            <ul className="grid grid-cols-1 gap-2">
                                                {activeCat.subcategories.map(sub => (
                                                    <li key={sub} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-4 py-3 group hover:border-red-200 transition-all shadow-sm">
                                                        <span className="font-bold text-xs text-gray-700">{sub}</span>
                                                        <button onClick={() => removeSubcategory(selectedCategory, sub)} className="text-gray-300 hover:text-red-500 transition-colors p-1 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                                <div className="mb-6 flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-2">Relacionamentos</h2>
                                        <p className="text-sm text-gray-500">Fornecedores, Marcas e Modelos.</p>
                                    </div>
                                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                                        <User className="w-6 h-6" />
                                    </div>
                                </div>

                                <div className="space-y-8">
                                    {/* Fornecedores */}
                                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm transition-all hover:bg-white hover:border-blue-100 hover:shadow-md">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600">
                                                <User className="w-4 h-4" />
                                            </div>
                                            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Fornecedores</h3>
                                        </div>
                                        <form onSubmit={handleAddSupplier} className="flex flex-col sm:flex-row gap-2 mb-4">
                                            <input
                                                type="text"
                                                value={newSupplier}
                                                onChange={(e) => setNewSupplier(e.target.value)}
                                                placeholder="Novo Fornecedor..."
                                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium"
                                            />
                                            <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                                <Plus className="w-4 h-4" />
                                                <span className="sm:hidden">Adicionar</span>
                                            </button>
                                        </form>
                                        <div className="flex flex-wrap gap-2">
                                            {suppliers.map(s => (
                                                <div key={s.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                                    {s.name}
                                                    <button onClick={() => removeSupplier(s.id)} className="text-gray-300 hover:text-red-500 transition-all">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Modelos */}
                                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm transition-all hover:bg-white hover:border-blue-100 hover:shadow-md">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600">
                                                <SettingsIcon className="w-4 h-4" />
                                            </div>
                                            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Modelos de Veículos</h3>
                                        </div>
                                        <form onSubmit={handleAddModel} className="flex flex-col sm:flex-row gap-2 mb-4">
                                            <input
                                                type="text"
                                                value={newModel}
                                                onChange={(e) => setNewModel(e.target.value)}
                                                placeholder="Novo Modelo (ex: Honda Biz)..."
                                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium"
                                            />
                                            <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                                <Plus className="w-4 h-4" />
                                                <span className="sm:hidden">Adicionar</span>
                                            </button>
                                        </form>
                                        <div className="flex flex-wrap gap-2">
                                            {motorcycleModels.map(m => (
                                                <div key={m.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                                    {m.name}
                                                    <button onClick={() => removeMotorcycleModel(m.id)} className="text-gray-300 hover:text-red-500 transition-all">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Marcas */}
                                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm transition-all hover:bg-white hover:border-blue-100 hover:shadow-md">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600">
                                                <ShoppingBag className="w-4 h-4" />
                                            </div>
                                            <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Marcas / Fabricantes</h3>
                                        </div>
                                        <form onSubmit={handleAddBrand} className="flex flex-col sm:flex-row gap-2 mb-4">
                                            <input
                                                type="text"
                                                value={newBrand}
                                                onChange={(e) => setNewBrand(e.target.value)}
                                                placeholder="Nova Marca..."
                                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium"
                                            />
                                            <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                                <Plus className="w-4 h-4" />
                                                <span className="sm:hidden">Adicionar</span>
                                            </button>
                                        </form>
                                        <div className="flex flex-wrap gap-2">
                                            {brands.map(b => (
                                                <div key={b.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                                    {b.name}
                                                    <button onClick={() => removeBrand(b.id)} className="text-gray-300 hover:text-red-500 transition-all">
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>



                                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                                        <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 italic">Relatórios e Exportação</h3>
                                        <div className="flex flex-col gap-3">
                                            <button onClick={() => navigate('/shopping-list')} className="bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-6 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-blue-600/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest mb-2">
                                                <ShoppingBag className="w-5 h-5" /> Ver Lista de Reposição
                                            </button>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <button
                                                    onClick={() => exportData('low_stock')}
                                                    className="bg-white hover:bg-rose-50 text-rose-600 font-bold py-3 px-4 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-rose-200 transition-all shadow-sm text-sm group"
                                                >
                                                    <div className="p-2 bg-rose-100 text-rose-600 rounded-lg group-hover:scale-110 transition-transform shrink-0">
                                                        <AlertTriangle className="w-5 h-5" />
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-xs font-black uppercase tracking-tight">Exportar Faltas</span>
                                                        <span className="text-[9px] text-gray-400 font-normal uppercase tracking-widest">Apenas itens críticos</span>
                                                    </div>
                                                </button>

                                                <button
                                                    onClick={() => exportData('all')}
                                                    className="bg-white hover:bg-emerald-50 text-emerald-600 font-bold py-3 px-4 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-emerald-200 transition-all shadow-sm text-sm group"
                                                >
                                                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform shrink-0">
                                                        <FileSpreadsheet className="w-5 h-5" />
                                                    </div>
                                                    <div className="text-left">
                                                        <span className="block text-xs font-black uppercase tracking-tight">Relatório Completo</span>
                                                        <span className="text-[9px] text-gray-400 font-normal uppercase tracking-widest">Inventário e Catálogo de Serviços</span>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'servicos' && (
                    <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4">
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                            <div className="mb-6 flex items-center justify-between">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Catálogo de Serviços</h2>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">Mão de obra e serviços recorrentes</p>
                                </div>
                                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                                    <Wrench className="w-6 h-6" />
                                </div>
                            </div>

                            <form onSubmit={handleAddService} className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                                <div className="sm:col-span-1">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Nome do Serviço</label>
                                    <input
                                        type="text"
                                        value={newServiceName}
                                        onChange={(e) => setNewServiceName(e.target.value.toUpperCase())}
                                        placeholder="Ex: Troca de Óleo..."
                                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold"
                                    />
                                </div>
                                <div className="sm:col-span-1">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Preço Base (R$)</label>
                                    <input
                                        type="text"
                                        value={newServicePrice}
                                        onChange={(e) => setNewServicePrice(e.target.value)}
                                        placeholder="0,00"
                                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold"
                                    />
                                </div>
                                <div className="flex items-end">
                                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-6 rounded-xl transition-all shadow-lg shadow-blue-600/20 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95">
                                        <Plus className="w-5 h-5" />
                                        Adicionar Serviço
                                    </button>
                                </div>
                            </form>

                            <div className="bg-slate-50 border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                                {services.length === 0 ? (
                                    <div className="p-12 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest">Nenhum serviço cadastrado ainda.</div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-gray-100/50 border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-400 font-black">
                                                    <th className="px-6 py-4">Serviço</th>
                                                    <th className="px-6 py-4 text-right">Preço Base</th>
                                                    <th className="px-6 py-4 text-center">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 bg-white">
                                                {services.map(service => (
                                                    <tr key={service.id} className="hover:bg-slate-50 transition-colors">
                                                        <td className="px-6 py-4 text-sm font-bold text-gray-700 uppercase">
                                                            {editingServiceId === service.id ? (
                                                                <input
                                                                    type="text"
                                                                    value={editName}
                                                                    onChange={e => setEditName(e.target.value.toUpperCase())}
                                                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none uppercase"
                                                                />
                                                            ) : (
                                                                service.name
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm font-black text-blue-600 text-right">
                                                            {editingServiceId === service.id ? (
                                                                <div className="flex items-center justify-end gap-2">
                                                                    <span className="text-gray-400">R$</span>
                                                                    <input
                                                                        type="number"
                                                                        value={editPrice}
                                                                        onChange={e => setEditPrice(e.target.value)}
                                                                        className="w-24 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-right"
                                                                    />
                                                                </div>
                                                            ) : (
                                                                formatBRL(service.base_price)
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 text-center">
                                                            <div className="flex items-center justify-center gap-2">
                                                                {editingServiceId === service.id ? (
                                                                    <>
                                                                        <button
                                                                            onClick={async () => {
                                                                                const price = parseFloat(String(editPrice).replace(',', '.'));
                                                                                if (price < 0) {
                                                                                    showAlert('O preço não pode ser menor que zero', 'error');
                                                                                    return;
                                                                                }
                                                                                await updateService(service.id, {
                                                                                    name: editName,
                                                                                    base_price: price
                                                                                });
                                                                                setEditingServiceId(null);
                                                                                showAlert('Serviço atualizado!', 'success');
                                                                            }}
                                                                            className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all"
                                                                            title="Salvar Alterações"
                                                                        >
                                                                            <Check className="w-4 h-4" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setEditingServiceId(null)}
                                                                            className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-all"
                                                                            title="Cancelar"
                                                                        >
                                                                            <X className="w-4 h-4" />
                                                                        </button>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <button
                                                                            onClick={() => {
                                                                                setEditingServiceId(service.id);
                                                                                setEditName(service.name);
                                                                                setEditPrice(service.base_price);
                                                                            }}
                                                                            className="p-2 text-gray-300 hover:text-blue-500 transition-all rounded-lg hover:bg-blue-50"
                                                                            title="Editar Serviço"
                                                                        >
                                                                            <Edit2 className="w-4 h-4" />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => removeService(service.id)}
                                                                            className="p-2 text-gray-300 hover:text-red-500 transition-all rounded-lg hover:bg-red-50"
                                                                            title="Excluir Serviço"
                                                                        >
                                                                            <Trash2 className="w-4 h-4" />
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'historico' && (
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
                                                            <td className="px-6 py-4 text-xs font-bold text-gray-500">
                                                                {new Date(nota.created_at).toLocaleString('pt-BR')}
                                                            </td>
                                                            <td className="px-6 py-4 text-xs font-bold text-gray-400 font-mono">
                                                                #{(nota.comanda_id || '').split('-')[0].toUpperCase()}
                                                            </td>
                                                            <td className="px-6 py-4 text-sm font-black text-blue-600 text-right">
                                                                {parseFloat(content?.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                            </td>
                                                            <td className="px-6 py-4 text-center">
                                                                <button
                                                                    onClick={() => openReceiptPreview(nota)}
                                                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                                    title="Baixar Cupom como Imagem"
                                                                >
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
                                                        <button
                                                            onClick={() => openReceiptPreview(nota)}
                                                            className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-600 active:bg-blue-50 active:text-blue-600 transition-colors"
                                                        >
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
                )}

                {activeTab === 'auditoria' && (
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
                                                            <td className="px-6 py-4 text-xs font-bold text-gray-500 whitespace-nowrap">
                                                                {new Date(log.created_at).toLocaleString('pt-BR')}
                                                            </td>
                                                            <td className="px-6 py-4">
                                                                <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter ${log.action.includes('SALE') ? 'bg-green-100 text-green-700' :
                                                                    log.action.includes('CASH') ? 'bg-blue-100 text-blue-700' :
                                                                        log.action.includes('DELETE') ? 'bg-rose-100 text-rose-700' :
                                                                            'bg-slate-100 text-slate-700'
                                                                    }`}>
                                                                    {log.action}
                                                                </span>
                                                            </td>
                                                            <td className="px-6 py-4 text-[10px] font-medium text-gray-600 break-all max-w-[200px]">
                                                                {JSON.stringify(log.metadata)}
                                                            </td>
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
                )}
                {/* Análise Financeira */}
                {activeTab === 'financeiro' && (() => {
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
                                    <div className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest border border-blue-100">
                                        {filtered.length} vendas
                                    </div>
                                    <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg font-black text-[10px] uppercase tracking-widest border border-emerald-100">
                                        {grandTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                    </div>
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
                                        <button
                                            key={p.id}
                                            onClick={() => setFinancePeriod(p.id)}
                                            className={`px-4 py-2.5 text-[10px] font-black uppercase tracking-widest rounded-xl border transition-all active:scale-95 whitespace-nowrap snap-start ${financePeriod === p.id
                                                ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-gray-900/10'
                                                : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
                                                }`}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                                {financePeriod === 'custom' && (
                                    <div className="flex flex-col sm:flex-row gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                                        <div className="flex-1 space-y-1">
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">De</label>
                                            <input
                                                type="date"
                                                value={customDateFrom}
                                                onChange={(e) => setCustomDateFrom(e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
                                            />
                                        </div>
                                        <div className="flex-1 space-y-1">
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block">Até</label>
                                            <input
                                                type="date"
                                                value={customDateTo}
                                                onChange={(e) => setCustomDateTo(e.target.value)}
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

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
                                            totalMethodResult += value;
                                            txCount++;
                                        } else if (pgtos.length === 0 && method === 'Dinheiro') {
                                            totalMethodResult += value;
                                            txCount++;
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
                                    )
                                })}
                            </div>

                            {/* Analytics Summary Cards */}
                            {filtered.length > 0 && (() => {
                                const ticketMedio = grandTotal / filtered.length;
                                let maiorVenda = 0;
                                let totalItens = 0;
                                const itemRanking = {};
                                const clienteRanking = {};
                                const dailyMap = {};

                                filtered.forEach(nota => {
                                    const c = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                                    const total = parseFloat(c.total || 0);
                                    if (total > maiorVenda) maiorVenda = total;

                                    // Items ranking
                                    (c.items || []).forEach(item => {
                                        const key = item.nome || 'Sem nome';
                                        if (!itemRanking[key]) itemRanking[key] = { qty: 0, revenue: 0 };
                                        itemRanking[key].qty += item.qtd || 1;
                                        itemRanking[key].revenue += item.total || 0;
                                        totalItens += item.qtd || 1;
                                    });

                                    // Client ranking
                                    const cliente = c.customerName || c.cliente || 'Consumidor';
                                    if (!clienteRanking[cliente]) clienteRanking[cliente] = { count: 0, total: 0 };
                                    clienteRanking[cliente].count += 1;
                                    clienteRanking[cliente].total += total;

                                    // Daily breakdown
                                    const dayKey = new Date(nota.created_at).toLocaleDateString('pt-BR');
                                    if (!dailyMap[dayKey]) dailyMap[dayKey] = { count: 0, total: 0 };
                                    dailyMap[dayKey].count += 1;
                                    dailyMap[dayKey].total += total;
                                });

                                const topItems = Object.entries(itemRanking).sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);
                                const topClients = Object.entries(clienteRanking).sort((a, b) => b[1].total - a[1].total).slice(0, 5);
                                const dailyEntries = Object.entries(dailyMap).reverse();

                                return (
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

                                        {/* Top Items & Top Clients — side by side on desktop */}
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                                            {/* Top 5 Peças */}
                                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                                <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                                                    <Crown className="w-4 h-4 text-amber-500" />
                                                    <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Top 5 Peças Mais Vendidas</span>
                                                </div>
                                                <div className="divide-y divide-gray-50">
                                                    {topItems.length === 0 && <div className="px-5 py-4 text-xs text-gray-400">Nenhum item no período</div>}
                                                    {topItems.map(([name, data], idx) => (
                                                        <div key={name} className="px-5 py-3 flex items-center gap-3">
                                                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-100 text-amber-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : idx === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-400'
                                                                }`}>{idx + 1}</span>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-xs font-bold text-gray-900 truncate">{name}</div>
                                                                <div className="text-[10px] text-gray-400 font-bold">{data.qty} un. vendidas</div>
                                                            </div>
                                                            <span className="text-xs font-black text-gray-900">{data.revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Top 5 Clientes */}
                                            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                                                <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
                                                    <User className="w-4 h-4 text-blue-500" />
                                                    <span className="text-[10px] font-black text-gray-900 uppercase tracking-widest">Top 5 Clientes</span>
                                                </div>
                                                <div className="divide-y divide-gray-50">
                                                    {topClients.length === 0 && <div className="px-5 py-4 text-xs text-gray-400">Nenhum cliente no período</div>}
                                                    {topClients.map(([name, data], idx) => (
                                                        <div key={name} className="px-5 py-3 flex items-center gap-3">
                                                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-blue-100 text-blue-700' : idx === 1 ? 'bg-gray-100 text-gray-600' : idx === 2 ? 'bg-blue-50 text-blue-500' : 'bg-gray-50 text-gray-400'
                                                                }`}>{idx + 1}</span>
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
                                );
                            })()}
                        </div>
                    );
                })()}
            </div>

            {/* Receipt Preview Modal */}
            {previewNota && (() => {
                const content = getPreviewContent();
                if (!content) return null;
                const formattedDate = new Date(content.data || previewNota.created_at).toLocaleString('pt-BR');
                const total = formatBRL(content.total || 0);
                const docId = (previewNota.comanda_id || '').split('-')[0].toUpperCase();

                return (
                    <div className="fixed inset-0 bg-gray-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
                        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
                            {/* Modal Header */}
                            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Pré-visualização</h3>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cupom #{docId}</p>
                                </div>
                                <button
                                    onClick={() => setPreviewNota(null)}
                                    className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Receipt Preview (scrollable, this is what gets captured) */}
                            <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                                <div
                                    ref={receiptRef}
                                    id="reprint-receipt"
                                    className="bg-white mx-auto shadow-lg"
                                    style={{ fontFamily: "Arial, Helvetica, sans-serif", width: '320px', padding: '24px', color: '#000', overflow: 'hidden' }}
                                >
                                    <div style={{ textAlign: 'center', marginBottom: '15px', borderBottom: '1px dashed #000', paddingBottom: '10px' }}>
                                        <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '900', letterSpacing: '-0.5px' }}>{store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                                        <p style={{ margin: '2px 0', fontSize: '11px', fontWeight: '900', textTransform: 'uppercase' }}>Comprovante Não Fiscal</p>
                                        <p style={{ margin: '2px 0', fontSize: '10px', fontWeight: '900' }}>(VIA SECUNDÁRIA)</p>
                                        <div style={{ marginTop: '10px', textAlign: 'left', fontSize: '11px', fontWeight: '900', borderTop: '1px dashed #000', paddingTop: '8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DATA:</span> <span>{formattedDate}</span></div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>DOC:</span> <span>{docId}</span></div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>PGTO:</span> <span>{content.pagamento || 'N/A'}</span></div>
                                            {content.cliente && <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '900' }}><span>CLIENTE:</span> <span>{content.cliente?.toUpperCase()}</span></div>}
                                        </div>
                                    </div>

                                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px' }}>
                                        <thead>
                                            <tr>
                                                <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'left', fontWeight: '900' }}>Item</th>
                                                <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'center', fontWeight: '900' }}>Qtd</th>
                                                <th style={{ fontSize: '12px', borderBottom: '1px dashed #000', paddingBottom: '4px', textAlign: 'right', fontWeight: '900' }}>Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {content.items.map((item, idx) => (
                                                <tr key={idx}>
                                                    <td style={{ padding: '4px 0', textAlign: 'left', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>{item.nome}</td>
                                                    <td style={{ padding: '4px 0', textAlign: 'center', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>{item.qtd}</td>
                                                    <td style={{ padding: '4px 0', textAlign: 'right', fontSize: '12px', borderBottom: '1px dashed #000', fontWeight: 'bold' }}>R$ {item.total.toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    <div style={{ borderTop: '1px dashed #000', paddingTop: '10px', textAlign: 'right', fontWeight: 'bold', fontSize: '16px' }}>
                                        {(content.desconto > 0 || content.acrescimo > 0) && (
                                            <>
                                                <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '2px' }}>Subtotal: {formatBRL(content.subtotal || 0)}</div>
                                                {content.desconto > 0 && <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '2px', color: '#000' }}>Desconto: - {formatBRL(content.desconto)}</div>}
                                                {content.acrescimo > 0 && <div style={{ fontSize: '12px', fontWeight: '900', marginBottom: '4px', color: '#000' }}>Acréscimo: + {formatBRL(content.acrescimo)}</div>}
                                            </>
                                        )}
                                        Valor Total: {total}
                                    </div>

                                    <div style={{ textAlign: 'center', marginTop: '25px', fontSize: '11px', color: '#000', fontWeight: '900', textTransform: 'uppercase' }}>
                                        <p style={{ margin: '0', fontWeight: 'bold' }}>Agradecemos a preferência!</p>
                                        <p style={{ margin: '8px 0', fontWeight: '900', fontSize: '12px' }}>CONFERIR PRODUTO NA HORA DA COMPRA</p>
                                        <span style={{ display: 'inline-block', padding: '2px 10px', border: '1px solid #000', fontWeight: '999', fontSize: '13px' }}>CONTATO: 84 991509170</span>
                                        <p style={{ marginTop: '15px', fontSize: '9px', fontWeight: 'bold', opacity: '0.6' }}>Gerado via StokOS</p>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex gap-3">
                                <button
                                    onClick={() => setPreviewNota(null)}
                                    className="py-3 px-4 bg-white border border-gray-200 rounded-xl font-black text-xs uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-colors active:scale-95"
                                >
                                    Fechar
                                </button>
                                <button
                                    onClick={handlePrintReceipt}
                                    className="flex-1 py-3 bg-white border border-gray-200 rounded-xl font-black text-xs uppercase tracking-widest text-gray-600 flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95"
                                >
                                    <Printer className="w-4 h-4" />
                                    Imprimir
                                </button>
                                <button
                                    onClick={handleDownloadReceipt}
                                    disabled={isDownloadingReceipt}
                                    className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isDownloadingReceipt ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                                    {isDownloadingReceipt ? 'Gerando...' : 'Baixar'}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default Settings;
