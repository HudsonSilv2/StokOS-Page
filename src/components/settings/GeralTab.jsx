import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { useStore } from '../../context/StoreContext';
import { useModal } from '../../context/ModalContext';
import { supabase } from '../../supabaseClient';
import { downloadCSV } from '../../utils';
import { Package, User, Settings as SettingsIcon, ShoppingBag, Plus, Trash2, AlertTriangle, FileSpreadsheet } from 'lucide-react';

const GeralTab = () => {
    const { store } = useStore();
    const {
        categories, addCategory, addSubcategory, removeSubcategory,
        suppliers, addSupplier, removeSupplier,
        motorcycleModels, addMotorcycleModel, removeMotorcycleModel,
        brands, addBrand, removeBrand,
        infiniteStockMode, toggleInfiniteStock
    } = useSettings();
    const navigate = useNavigate();
    const { showAlert } = useModal();

    const [newCategory, setNewCategory] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(categories[0]?.name || '');
    const [newSubcategory, setNewSubcategory] = useState('');
    const [newSupplier, setNewSupplier] = useState('');
    const [newModel, setNewModel] = useState('');
    const [newBrand, setNewBrand] = useState('');

    const activeCat = categories.find(c => c.name === selectedCategory);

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
    };

    const handleAddModel = (e) => {
        e.preventDefault();
        if (newModel.trim()) { addMotorcycleModel(newModel.trim()); setNewModel(''); }
    };

    const handleAddBrand = (e) => {
        e.preventDefault();
        if (newBrand.trim()) { addBrand(newBrand.trim()); setNewBrand(''); }
    };

    const exportData = async (type) => {
        if (!store) return;
        showAlert("Preparando relatório completo...", "info");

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

        reportRows.push("DETALHAMENTO DO INVENTÁRIO (PEÇAS E PRODUTOS)");
        const partsHeaders = ['ID', 'Categoria', 'Subcategoria', 'Nome', 'Marca', 'Ano', 'Modelos Compatíveis', 'Preço Venda', 'Estoque Atual', 'Estoque Min', 'Fornecedor'];
        reportRows.push(partsHeaders);
        parts.forEach(p => {
            reportRows.push([
                p.id, p.categoria || '', p.subcategoria || '', p.nome || '', p.marca || '',
                p.identificacao_ano || '', (p.modelos_compativeis || []).join(' / '),
                p.valor || 0, p.quantidade_estoque || 0, p.estoque_minimo || 0,
                p.fornecedor || p.suppliers?.name || ''
            ]);
        });
        reportRows.push("");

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
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4">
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
                            <input type="text" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Nova Categoria..." className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium" />
                            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 sm:p-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                <Plus className="w-5 h-5" />
                                <span className="sm:hidden">Adicionar Categoria</span>
                            </button>
                        </form>

                        <div className="border-t border-gray-100 pt-6">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-4">Gerenciar Subcategorias</label>
                            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none mb-4 font-bold">
                                <option value="">Selecione uma Categoria...</option>
                                {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                            </select>

                            {selectedCategory && (
                                <form onSubmit={handleAddSubcategory} className="flex flex-col sm:flex-row gap-2 mb-6">
                                    <input type="text" value={newSubcategory} onChange={(e) => setNewSubcategory(e.target.value)} placeholder={`Nova Sub em ${selectedCategory}...`} className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium" />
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
                                <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600"><User className="w-4 h-4" /></div>
                                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Fornecedores</h3>
                            </div>
                            <form onSubmit={handleAddSupplier} className="flex flex-col sm:flex-row gap-2 mb-4">
                                <input type="text" value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} placeholder="Novo Fornecedor..." className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium" />
                                <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                    <Plus className="w-4 h-4" /><span className="sm:hidden">Adicionar</span>
                                </button>
                            </form>
                            <div className="flex flex-wrap gap-2">
                                {suppliers.map(s => (
                                    <div key={s.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                        {s.name}
                                        <button onClick={() => removeSupplier(s.id)} className="text-gray-300 hover:text-red-500 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Modelos */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm transition-all hover:bg-white hover:border-blue-100 hover:shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600"><SettingsIcon className="w-4 h-4" /></div>
                                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Modelos de Veículos</h3>
                            </div>
                            <form onSubmit={handleAddModel} className="flex flex-col sm:flex-row gap-2 mb-4">
                                <input type="text" value={newModel} onChange={(e) => setNewModel(e.target.value)} placeholder="Novo Modelo (ex: Honda Biz)..." className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium" />
                                <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                    <Plus className="w-4 h-4" /><span className="sm:hidden">Adicionar</span>
                                </button>
                            </form>
                            <div className="flex flex-wrap gap-2">
                                {motorcycleModels.map(m => (
                                    <div key={m.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                        {m.name}
                                        <button onClick={() => removeMotorcycleModel(m.id)} className="text-gray-300 hover:text-red-500 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Marcas */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100 shadow-sm transition-all hover:bg-white hover:border-blue-100 hover:shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-8 h-8 bg-blue-100/50 rounded-lg flex items-center justify-center text-blue-600"><ShoppingBag className="w-4 h-4" /></div>
                                <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Marcas / Fabricantes</h3>
                            </div>
                            <form onSubmit={handleAddBrand} className="flex flex-col sm:flex-row gap-2 mb-4">
                                <input type="text" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="Nova Marca..." className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold placeholder:font-medium" />
                                <button type="submit" className="bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 py-3 px-6 sm:p-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                                    <Plus className="w-4 h-4" /><span className="sm:hidden">Adicionar</span>
                                </button>
                            </form>
                            <div className="flex flex-wrap gap-2">
                                {brands.map(b => (
                                    <div key={b.id} className="flex items-center gap-2 bg-white border border-gray-100 px-3 py-2 rounded-xl text-[10px] font-black text-gray-700 group shadow-sm uppercase tracking-tight">
                                        {b.name}
                                        <button onClick={() => removeBrand(b.id)} className="text-gray-300 hover:text-red-500 transition-all"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Configurações do Sistema */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 italic">Opções do Sistema</h3>
                            <div className="flex flex-col gap-3">
                                <div className="flex items-center justify-between bg-white border border-gray-100 p-4 rounded-xl shadow-sm">
                                    <div>
                                        <p className="font-bold text-gray-800 text-sm">Modo Estoque Infinito</p>
                                        <p className="text-[10px] text-gray-500 uppercase tracking-widest">Ignorar checagem de quantidade ao vender</p>
                                    </div>
                                    <button
                                        onClick={toggleInfiniteStock}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${infiniteStockMode ? 'bg-blue-600' : 'bg-gray-200'}`}
                                    >
                                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${infiniteStockMode ? 'translate-x-6' : 'translate-x-1'}`} />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Relatórios */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 italic">Relatórios e Exportação</h3>
                            <div className="flex flex-col gap-3">
                                <button onClick={() => navigate('/shopping-list')} className="bg-blue-600 hover:bg-blue-700 text-white font-black py-4 px-6 rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-blue-600/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest mb-2">
                                    <ShoppingBag className="w-5 h-5" /> Ver Lista de Reposição
                                </button>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button onClick={() => exportData('low_stock')} className="bg-white hover:bg-rose-50 text-rose-600 font-bold py-3 px-4 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-rose-200 transition-all shadow-sm text-sm group">
                                        <div className="p-2 bg-rose-100 text-rose-600 rounded-lg group-hover:scale-110 transition-transform shrink-0"><AlertTriangle className="w-5 h-5" /></div>
                                        <div className="text-left">
                                            <span className="block text-xs font-black uppercase tracking-tight">Exportar Faltas</span>
                                            <span className="text-[9px] text-gray-400 font-normal uppercase tracking-widest">Apenas itens críticos</span>
                                        </div>
                                    </button>
                                    <button onClick={() => exportData('all')} className="bg-white hover:bg-emerald-50 text-emerald-600 font-bold py-3 px-4 rounded-xl flex items-center gap-3 border border-gray-200 hover:border-emerald-200 transition-all shadow-sm text-sm group">
                                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg group-hover:scale-110 transition-transform shrink-0"><FileSpreadsheet className="w-5 h-5" /></div>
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
    );
};

export default GeralTab;
