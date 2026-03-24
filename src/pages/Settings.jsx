import React, { useState } from 'react';
import { Settings as SettingsIcon, Moon, Sun, EyeOff, ShieldAlert, CheckCircle2, Search, Plus, Trash2, ChevronLeft, AlertTriangle, FileOutput } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

const Settings = () => {
    const { privacyMode, togglePrivacy, categories, addCategory, removeCategory, addSubcategory, removeSubcategory } = useSettings();
    const navigate = useNavigate();

    const [newCategory, setNewCategory] = useState('');
    const [selectedCategory, setSelectedCategory] = useState(categories[0]?.name || '');
    const [newSubcategory, setNewSubcategory] = useState('');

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

    const activeCat = categories.find(c => c.name === selectedCategory);

    const exportData = async (type) => {
        const { data, error } = await supabase.from('parts').select('*').order('categoria', { ascending: true });
        if (error) {
            alert("Erro ao buscar dados: " + error.message);
            return;
        }

        let exportList = data || [];
        if (type === 'low_stock') {
            exportList = exportList.filter(item => item.quantidade_estoque <= 2);
        }

        if (exportList.length === 0) {
            alert(type === 'low_stock' ? "Tudo certo! Não há peças com estoque crítico (≤2)." : "Nenhum dado encontrado para exportar.");
            return;
        }

        const headers = ['ID', 'Categoria', 'Subcategoria', 'Marca/Nome', 'Fornecedor', 'Valor Unitario', 'Estoque Atual'];
        const csvRows = [headers.join(',')];

        exportList.forEach(row => {
            const values = [
                row.id,
                `"${row.categoria || ''}"`,
                `"${row.subcategoria || ''}"`,
                `"${row.marca || ''}"`,
                `"${row.fornecedor || ''}"`,
                row.valor || 0,
                row.quantidade_estoque || 0
            ];
            csvRows.push(values.join(','));
        });

        // Add BOM for Excel UTF-8 support
        const csvContent = '\uFEFF' + csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `stokos_${type}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="flex-1 bg-slate-50 min-h-screen transition-colors duration-300 w-full animate-fade-in pb-16">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#FF3F00] :text-[#FF3F00] transition-colors mb-4 w-fit"
                    >
                        <ChevronLeft className="w-5 h-5" />
                        Voltar
                    </button>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center text-gray-700">
                            <SettingsIcon className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Configurações Base</h1>
                            <p className="text-sm font-medium text-gray-500">Gerencie a aparência, privacidade e as categorias do inventário</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">

                {/* Appearance & Privacy */}
                <div className="flex flex-col gap-6">
                    {/* Privacy Toggle */}
                    <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <ShieldAlert className={`w-6 h-6 ${privacyMode ? 'text-green-600' : 'text-gray-400'}`} />
                                <h2 className="text-lg font-bold text-gray-900">Privacidade (Esconder Valores)</h2>
                            </div>
                            <button
                                onClick={togglePrivacy}
                                className={`w-14 h-7 rounded-full transition-colors relative flex items-center px-1 ${privacyMode ? 'bg-green-500' : 'bg-gray-300'}`}
                            >
                                <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${privacyMode ? 'translate-x-7' : 'translate-x-0'}`} />
                            </button>
                        </div>
                        <p className="text-sm text-gray-500 ml-9">
                            Oculte temporariamente métricas críticas (como Capital Total e Custo Unitário) caso o terminal esteja visível para clientes.
                        </p>
                    </div>
                </div>

                {/* Relatórios e Exportação */}
                <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Relatórios e Exportação</h2>
                        <p className="text-sm text-gray-500">
                            Exporte os dados do seu inventário para planilhas e identifique rapidamente quais peças precisam de reposição.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-4">
                        <button
                            onClick={() => exportData('low_stock')}
                            className="flex items-center gap-2.5 px-6 py-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-bold hover:bg-rose-100 :bg-rose-500/20 transition-colors shadow-[0_4px_20px_rgb(0,0,0,0.04)]"
                        >
                            <AlertTriangle className="w-5 h-5 fill-rose-700 text-white" />
                            Relatório de Falta
                        </button>

                        <button
                            onClick={() => exportData('all')}
                            className="flex items-center gap-2.5 px-6 py-2.5 bg-white text-gray-700 border border-gray-200 rounded-full font-bold hover:bg-slate-50 :bg-gray-700 transition-colors shadow-[0_4px_20px_rgb(0,0,0,0.04)]"
                        >
                            <FileOutput className="w-5 h-5 fill-gray-700 text-white" />
                            Exportar
                        </button>
                    </div>
                </div>

                {/* Categories Management */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                    <div className="mb-6">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Estrutura de Categorias</h2>
                        <p className="text-sm text-gray-500">
                            Configure os Tópicos e Subtópicos para padronizar o cadastro de peças na oficina.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Categorias (Tópicos) */}
                        <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                            <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                Tópicos Principais
                                <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{categories.length}</span>
                            </h3>

                            <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    placeholder="Ex: Pneus e Rodas"
                                    value={newCategory}
                                    onChange={(e) => setNewCategory(e.target.value)}
                                    className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00] focus:border-transparent transition-all"
                                />
                                <button type="submit" className="bg-gray-800 text-white p-2 rounded-lg hover:bg-[#FF3F00] :bg-[#FF3F00] transition-colors">
                                    <Plus className="w-5 h-5" />
                                </button>
                            </form>

                            <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                {categories.map(cat => (
                                    <li
                                        key={cat.name}
                                        className={`flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer ${selectedCategory === cat.name ? 'border-[#FF3F00] bg-[#FF3F00]/5 #FF3F00]/10' : 'border-gray-200  bg-white  hover:border-gray-300 :border-gray-600'}`}
                                        onClick={() => setSelectedCategory(cat.name)}
                                    >
                                        <span className="font-medium text-sm text-gray-800">{cat.name}</span>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); removeCategory(cat.name); }}
                                            className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Subcategorias (Subtópicos) */}
                        <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                            <h3 className="font-bold text-gray-800 mb-4 h-6 flex items-center justify-between">
                                {selectedCategory ? `Subtópicos: ${selectedCategory}` : 'Selecione um tópico...'}
                                {activeCat && <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{activeCat.subcategories.length}</span>}
                            </h3>

                            <form onSubmit={handleAddSubcategory} className="flex gap-2 mb-4">
                                <input
                                    type="text"
                                    placeholder="Ex: Pneu Dianteiro"
                                    value={newSubcategory}
                                    onChange={(e) => setNewSubcategory(e.target.value)}
                                    disabled={!selectedCategory}
                                    className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00] focus:border-transparent transition-all disabled:opacity-50 disabled:bg-gray-100"
                                />
                                <button type="submit" disabled={!selectedCategory} className="bg-gray-800 text-white p-2 rounded-lg hover:bg-[#FF3F00] :bg-[#FF3F00] transition-colors disabled:opacity-50 disabled:hover:bg-gray-800">
                                    <Plus className="w-5 h-5" />
                                </button>
                            </form>

                            {activeCat ? (
                                <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                    {activeCat.subcategories.length === 0 ? (
                                        <div className="text-center py-6 text-gray-400 text-sm">Nenhum subtópico adicionado</div>
                                    ) : (
                                        activeCat.subcategories.map(sub => (
                                            <li key={sub} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white">
                                                <span className="font-medium text-sm text-gray-800">{sub}</span>
                                                <button
                                                    onClick={() => removeSubcategory(selectedCategory, sub)}
                                                    className="text-gray-400 hover:text-red-500 transition-colors p-1"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </li>
                                        ))
                                    )}
                                </ul>
                            ) : (
                                <div className="text-center py-10 px-4">
                                    <Search className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                    <p className="text-gray-400 text-sm">Selecione uma categoria ao lado para gerenciar seus respectivos subtópicos.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Settings;
