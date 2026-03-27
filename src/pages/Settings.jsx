import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useSettings } from '../context/SettingsContext';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { ChevronLeft, Settings as SettingsIcon, Package, User, ShieldAlert, FileOutput, Plus, Trash2, AlertTriangle, ShoppingBag, Printer } from 'lucide-react';

const Settings = () => {
    const { store } = useStore();
    const {
        privacyMode, togglePrivacy,
        categories, addCategory, removeCategory, addSubcategory, removeSubcategory,
        suppliers, addSupplier, removeSupplier,
        motorcycleModels, addMotorcycleModel, removeMotorcycleModel,
        brands, addBrand, removeBrand
    } = useSettings();

    const navigate = useNavigate();

    const [newCategory, setNewCategory] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(categories[0]?.name || '');
    const [newSubcategory, setNewSubcategory] = useState('');

    const [newSupplier, setNewSupplier] = useState('');
    const [newModel, setNewModel] = useState('');
    const [newBrand, setNewBrand] = useState('');

    const [activeTab, setActiveTab] = useState('geral');
    const [notasHistory, setNotasHistory] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loadingNotas, setLoadingNotas] = useState(false);
    const [loadingAudit, setLoadingAudit] = useState(false);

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

    const reprintNota = (nota) => {
        const content = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;

        const printWindow = window.open('', '_blank');
        const formattedDate = new Date(content.data || nota.created_at).toLocaleString('pt-BR');
        const total = parseFloat(content.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        let itemsHtml = content.items.map(item => `
            <tr>
                <td style="padding: 4px 0; text-align: left; font-size: 12px; border-bottom: 1px dashed #ccc;">${item.nome}</td>
                <td style="padding: 4px 0; text-align: center; font-size: 12px; border-bottom: 1px dashed #ccc;">${item.qtd}</td>
                <td style="padding: 4px 0; text-align: right; font-size: 12px; border-bottom: 1px dashed #ccc;">R$ ${item.total.toFixed(2)}</td>
            </tr>
        `).join('');

        const html = `
            <html>
            <head>
                <title>Cópia Cupom - StokOS</title>
                <style>
                    body { font-family: 'Courier New', Courier, monospace; width: 300px; margin: 0 auto; color: #000; }
                    .header { text-align: center; margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .header h2 { margin: 0; font-size: 18px; }
                    .header p { margin: 2px 0; font-size: 12px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
                    th { font-size: 12px; border-bottom: 1px dashed #000; padding-bottom: 4px; text-align: left; }
                    .total-box { border-top: 1px dashed #000; padding-top: 10px; text-align: right; font-weight: bold; font-size: 16px; }
                    .footer { text-align: center; margin-top: 20px; font-size: 10px; color: #555; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>${store?.name || 'STOKOS ERP'}</h2>
                    <p>Comprovante Não Fiscal (VIA SECUNDÁRIA)</p>
                    <p>Data: ${formattedDate}</p>
                    <p>Doc: ${(nota.comanda_id || '').split('-')[0].toUpperCase()}</p>
                    <p>Pgto: ${content.pagamento || 'N/A'}</p>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th style="text-align: center;">Qtd</th>
                            <th style="text-align: right;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                <div class="total-box">
                    ${content.desconto > 0 || content.acrescimo > 0 ? `
                        <div style="font-size: 12px; font-weight: normal; margin-bottom: 2px;">Subtotal: ${parseFloat(content.subtotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                        ${content.desconto > 0 ? `<div style="font-size: 12px; font-weight: normal; margin-bottom: 2px; color: #555;">Desconto: - ${parseFloat(content.desconto || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>` : ''}
                        ${content.acrescimo > 0 ? `<div style="font-size: 12px; font-weight: normal; margin-bottom: 4px; color: #555;">Acréscimo: + ${parseFloat(content.acrescimo || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>` : ''}
                    ` : ''}
                    Valor Total: ${total}
                </div>
                <div class="footer">
                    Agradecemos a preferência!<br>
                    Gerado via StokOS
                </div>
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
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

    const activeCat = categories.find(c => c.name === selectedCategory);

    const exportData = async (type) => {
        if (!store) return;
        const { data, error } = await supabase
            .from('parts')
            .select('*')
            .eq('store_id', store.id)
            .order('categoria', { ascending: true });

        if (error) {
            alert("Erro ao buscar dados: " + error.message);
            return;
        }

        let exportList = data || [];

        if (type === 'low_stock') {
            exportList = exportList.filter(item => item.quantidade_estoque <= (item.estoque_minimo || 2));
            if (exportList.length === 0) {
                alert("Tudo certo! Não há peças com estoque crítico.");
                return;
            }

            const printWindow = window.open('', '_blank');
            const dataAtual = new Date().toLocaleDateString('pt-BR');

            let listHtml = exportList.map(item => {
                const modelosText = item.modelos_compativeis && item.modelos_compativeis.length > 0
                    ? item.modelos_compativeis.join(', ')
                    : 'Universal/Não especificado';

                return `
                    <div style="border-bottom: 1px solid #ddd; padding: 12px 0;">
                        <div style="font-weight: bold; font-size: 16px; margin-bottom: 6px; color: #111;">${item.nome || 'Produto sem nome'}</div>
                        <div style="font-size: 13px; color: #444; margin-bottom: 8px;">
                            <strong>Marca:</strong> ${item.marca || 'N/A'} &nbsp;|&nbsp; 
                            <strong>Modelos (Ano/Identificação):</strong> ${modelosText}
                        </div>
                        <div style="display: flex; gap: 20px; font-size: 14px; margin-top: 4px; color: #000; align-items: center;">
                            <span style="color: #dc2626; font-weight: bold; font-size: 15px;">[ &nbsp;&nbsp;&nbsp; ] Comprar</span>
                            <span><strong>Estoque Atual:</strong> ${item.quantidade_estoque || 0}</span>
                            <span style="color: #666;">(Mínimo Requerido: ${item.estoque_minimo || 0})</span>
                        </div>
                    </div>
                `;
            }).join('');

            const html = `
                <html>
                <head>
                    <title>Relatório de Falta - StokOS</title>
                    <style>
                        body { font-family: 'Segoe UI', system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; color: #111; }
                        .header { border-bottom: 2px solid #111; padding-bottom: 15px; margin-bottom: 20px; }
                        .header h1 { margin: 0 0 5px 0; font-size: 22px; color: #dc2626; text-transform: uppercase; }
                        .header p { margin: 0; color: #666; font-size: 14px; font-weight: bold; }
                        .footer { margin-top: 30px; font-size: 12px; color: #888; text-align: center; border-top: 1px dashed #ccc; padding-top: 15px; }
                        @media print { body { padding: 0; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h2>${store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                        <h1>Lista de Reposição - Falta de Estoque</h1>
                        <p>Data de Emissão: ${dataAtual} | Total de Itens: ${exportList.length}</p>
                    </div>
                    <div>
                        ${listHtml}
                    </div>
                    <div class="footer">Gerado via StokOS V3 ERP</div>
                    <script>
                        window.onload = function() { setTimeout(function() { window.print(); window.close(); }, 500); };
                    </script>
                </body>
                </html>
            `;
            printWindow.document.write(html);
            printWindow.document.close();
            return;
        }

        if (exportList.length === 0) {
            alert("Nenhum dado encontrado para exportar.");
            return;
        }

        const headers = ['ID', 'Categoria', 'Subcategoria', 'Nome do Produto', 'Marca (Fabr.)', 'Custo', 'Estoque Atual', 'Estoque Minimo', 'Estoque Maximo'];
        const csvRows = [headers.join(',')];

        exportList.forEach(row => {
            const values = [
                row.id,
                `"${row.categoria || ''}"`,
                `"${row.subcategoria || ''}"`,
                `"${row.nome || ''}"`,
                `"${row.marca || ''}"`,
                row.valor || 0,
                row.quantidade_estoque || 0,
                row.estoque_minimo || 0,
                row.estoque_maximo || 0
            ];
            csvRows.push(values.join(','));
        });

        const csvContent = '\uFEFF' + csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `stokos_inventario_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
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
                            { id: 'historico', label: 'Vendas', icon: FileOutput },
                            { id: 'financeiro', label: 'Finanças', icon: ShoppingBag },
                            { id: 'auditoria', label: 'Auditoria', icon: ShieldAlert },
                        ].map((tab) => (
                            <button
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
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-4 md:px-8 pb-12">
                {activeTab === 'geral' && (
                    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4">
                        {/* Configurações Gerais Content */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                                <div className="mb-6 flex items-center justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Estrutura de Catálogo</h2>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">Categorias e Subcategorias</p>
                                    </div>
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                                        <Package className="w-5 h-5 sm:w-6 sm:h-6" />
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
                                        <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">Relatórios e Exportação</h3>
                                        <div className="flex flex-col gap-3">
                                            <button onClick={() => navigate('/shopping-list')} className="bg-white hover:bg-[#FF3F00]/5 text-[#FF3F00] font-bold py-3 px-6 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-[#FF3F00]/20 transition-all shadow-sm text-sm">
                                                <Package className="w-4 h-4" /> Ver Lista de Reposição
                                            </button>
                                            <button onClick={() => exportData('low_stock')} className="bg-white hover:bg-rose-50 text-rose-600 font-bold py-3 px-6 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-rose-200 transition-all shadow-sm text-sm">
                                                <AlertTriangle className="w-4 h-4" /> Exportar Relatório de Falta
                                            </button>
                                            <button onClick={() => exportData('all')} className="bg-white hover:bg-blue-50 text-blue-600 font-bold py-3 px-6 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-blue-200 transition-all shadow-sm text-sm">
                                                <FileOutput className="w-4 h-4" /> Exportar Inventário Completo
                                            </button>
                                        </div>
                                    </div>
                                </div>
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
                                                                    onClick={() => reprintNota(nota)}
                                                                    className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                                    title="Reimprimir Cupom"
                                                                >
                                                                    <Printer className="w-4 h-4" />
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
                                                            onClick={() => reprintNota(nota)}
                                                            className="flex items-center gap-2 bg-gray-50 border border-gray-200 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-600 active:bg-blue-50 active:text-blue-600 transition-colors"
                                                        >
                                                            <Printer className="w-3.5 h-3.5" /> Re-imprimir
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
                {activeTab === 'financeiro' && (
                    <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300 animate-in fade-in slide-in-from-bottom-2">
                        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Análise de Receitas</h2>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">
                                    Resumo geral do faturamento por método de pagamento.
                                </p>
                            </div>
                            <div className="bg-blue-50 text-blue-700 px-4 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm border border-blue-100 w-fit">
                                {notasHistory.length} Vendas Efetuadas
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {['Dinheiro', 'PIX', 'Crédito', 'Débito', 'Fiado', 'Múltiplos'].map(method => {
                                let totalMethodResult = 0;
                                let txCount = 0;
                                notasHistory.forEach(nota => {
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
                                    <div key={method} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">{method}</div>
                                        <div className={`text-3xl font-black mb-2 ${method === 'Fiado' ? 'text-red-500' : 'text-gray-900'}`}>
                                            {totalMethodResult.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </div>
                                        <div className="text-xs text-gray-500 font-medium">
                                            Equivalente a <span className="text-gray-800 font-bold">{txCount}</span> transações
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Settings;
