import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useSettings } from '../context/SettingsContext';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { ChevronLeft, Settings as SettingsIcon, Package, User, ShieldAlert, FileOutput, Plus, Trash2, AlertTriangle, ShoppingBag } from 'lucide-react';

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
    const [loadingNotas, setLoadingNotas] = useState(false);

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
        loadNotas();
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
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-xl flex items-center justify-center text-gray-700">
                            <SettingsIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">Configurações Base</h1>
                            <p className="text-[10px] sm:text-sm font-medium text-gray-500">Gerencie sua estrutura de dados</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="border-b border-gray-200 sticky top-[80px] z-30 bg-white/80 backdrop-blur-md">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <nav className="-mb-px flex space-x-4 sm:space-x-8 overflow-x-auto no-scrollbar">
                        <button
                            onClick={() => setActiveTab('geral')}
                            className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-xs sm:text-sm transition-colors ${activeTab === 'geral' ? 'border-[#FF3F00] text-[#FF3F00]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                        >
                            Geral & Relacionamentos
                        </button>
                        <button
                            onClick={() => setActiveTab('historico')}
                            className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-xs sm:text-sm transition-colors ${activeTab === 'historico' ? 'border-[#FF3F00] text-[#FF3F00]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                        >
                            Histórico de Vendas
                        </button>
                        <button
                            onClick={() => setActiveTab('analise')}
                            className={`whitespace-nowrap py-4 px-1 border-b-2 font-bold text-xs sm:text-sm transition-colors ${activeTab === 'analise' ? 'border-[#FF3F00] text-[#FF3F00]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                        >
                            Análise Financeira
                        </button>
                    </nav>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">

                {activeTab === 'geral' && (
                    <>
                        {/* Relacionamentos: Fornecedores e Modelos */}
                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Relacionamentos do Sistema V3</h2>
                                <p className="text-sm text-gray-500">
                                    Cadastre fornecedoras homolgadas e os modelos de motos atendidos pela oficina para cruzar dados posteriormente.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                                {/* Suppliers */}
                                <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        Fornecedoras
                                        <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{suppliers.length}</span>
                                    </h3>

                                    <form onSubmit={handleAddSupplier} className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            placeholder="Ex: Honda Original Parts"
                                            value={newSupplier}
                                            onChange={(e) => setNewSupplier(e.target.value)}
                                            className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00] transition-all"
                                        />
                                        <button type="submit" disabled={!newSupplier.trim()} className="bg-gray-800 disabled:opacity-50 text-white p-2 rounded-lg hover:bg-[#FF3F00] transition-colors">
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </form>

                                    <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                        {suppliers.map(sup => (
                                            <li key={sup.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors">
                                                <span className="font-medium text-sm text-gray-800">{sup.name}</span>
                                                <button onClick={() => removeSupplier(sup.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Motorcycle Models */}
                                <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        Modelos de Motos
                                        <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{motorcycleModels.length}</span>
                                    </h3>

                                    <form onSubmit={handleAddModel} className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            placeholder="Ex: Honda Biz 125"
                                            value={newModel}
                                            onChange={(e) => setNewModel(e.target.value)}
                                            className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00] transition-all"
                                        />
                                        <button type="submit" disabled={!newModel.trim()} className="bg-gray-800 disabled:opacity-50 text-white p-2 rounded-lg hover:bg-[#FF3F00] transition-colors">
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </form>

                                    <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                        {motorcycleModels.map(mod => (
                                            <li key={mod.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors">
                                                <span className="font-medium text-sm text-gray-800">{mod.name}</span>
                                                <button onClick={() => removeMotorcycleModel(mod.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Marcas de Peças */}
                                <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        Marcas (Fabr.)
                                        <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{brands?.length || 0}</span>
                                    </h3>

                                    <form onSubmit={handleAddBrand} className="flex gap-2 mb-4">
                                        <input
                                            type="text"
                                            placeholder="Ex: Magnetron"
                                            value={newBrand}
                                            onChange={(e) => setNewBrand(e.target.value)}
                                            className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00] transition-all"
                                        />
                                        <button type="submit" disabled={!newBrand.trim()} className="bg-gray-800 disabled:opacity-50 text-white p-2 rounded-lg hover:bg-[#FF3F00] transition-colors">
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </form>

                                    <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                        {brands?.map(brand => (
                                            <li key={brand.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors">
                                                <span className="font-medium text-sm text-gray-800">{brand.name}</span>
                                                <button onClick={() => removeBrand(brand.id)} className="text-gray-400 hover:text-red-500 transition-colors p-1">
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-6">
                            <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-3">
                                        <ShieldAlert className={`w-6 h-6 ${privacyMode ? 'text-green-600' : 'text-gray-400'}`} />
                                        <h2 className="text-lg font-bold text-gray-900">Privacidade (Esconder Valores)</h2>
                                    </div>
                                    <button onClick={togglePrivacy} className={`w-14 h-7 rounded-full transition-colors relative flex items-center px-1 ${privacyMode ? 'bg-green-500' : 'bg-gray-300'}`}>
                                        <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${privacyMode ? 'translate-x-7' : 'translate-x-0'}`} />
                                    </button>
                                </div>
                                <p className="text-sm text-gray-500 ml-9">
                                    Oculte temporariamente métricas críticas caso o terminal esteja visível para clientes.
                                </p>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Estrutura de Categorias</h2>
                                <p className="text-sm text-gray-500">
                                    Configure os Tópicos e Subtópicos para padronizar o cadastro de peças na oficina.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        Tópicos Principais
                                        <span className="bg-gray-200 text-gray-600 text-xs py-1 px-2 rounded-full">{categories.length}</span>
                                    </h3>

                                    <form onSubmit={handleAddCategory} className="flex gap-2 mb-4">
                                        <input type="text" placeholder="Ex: Pneus e Rodas" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#FF3F00] transition-all" />
                                        <button type="submit" className="bg-gray-800 text-white p-2 rounded-lg hover:bg-[#FF3F00] transition-colors"><Plus className="w-5 h-5" /></button>
                                    </form>

                                    <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                        {categories.map(cat => (
                                            <li key={cat.name} className={`flex items-center justify-between p-3 rounded-lg border transition-colors cursor-pointer ${selectedCategory === cat.name ? 'border-[#FF3F00] bg-[#FF3F00]/5' : 'border-gray-200  bg-white'}`} onClick={() => setSelectedCategory(cat.name)}>
                                                <span className="font-medium text-sm text-gray-800">{cat.name}</span>
                                                <button onClick={(e) => { e.stopPropagation(); removeCategory(cat.name); }} className="text-gray-400 hover:text-red-500 transition-colors p-1"><Trash2 className="w-4 h-4" /></button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="bg-slate-50 rounded-xl p-5 border border-gray-200">
                                    <h3 className="font-bold text-gray-800 mb-4 flex items-center justify-between">
                                        {selectedCategory ? `Subtópicos: ${selectedCategory}` : 'Selecione um tópico...'}
                                    </h3>

                                    <form onSubmit={handleAddSubcategory} className="flex gap-2 mb-4">
                                        <input type="text" placeholder="Ex: Pneu Dianteiro" value={newSubcategory} onChange={(e) => setNewSubcategory(e.target.value)} disabled={!selectedCategory} className="flex-1 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm disabled:opacity-50" />
                                        <button type="submit" disabled={!selectedCategory} className="bg-gray-800 text-white p-2 rounded-lg disabled:opacity-50"><Plus className="w-5 h-5" /></button>
                                    </form>

                                    {activeCat && (
                                        <ul className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                            {activeCat.subcategories.map(sub => (
                                                <li key={sub} className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white">
                                                    <span className="font-medium text-sm text-gray-800">{sub}</span>
                                                    <button onClick={() => removeSubcategory(selectedCategory, sub)} className="text-gray-400 hover:text-red-500 transition-colors p-1"><Trash2 className="w-4 h-4" /></button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                            <div className="mb-6">
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Relatórios e Exportação</h2>
                                <p className="text-sm text-gray-500">
                                    Exporte os dados do seu inventário para planilhas e identifique rapidamente quais peças precisam de reposição.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-4">
                                <button onClick={() => exportData('low_stock')} className="bg-red-50 hover:bg-red-100 text-red-600 font-bold py-2.5 px-6 rounded-full flex items-center justify-center gap-2 border border-red-100 transition-colors shadow-sm text-sm">
                                    <AlertTriangle className="w-4 h-4" /> Relatório de Falta
                                </button>
                                <button onClick={() => exportData('all')} className="bg-white hover:bg-gray-50 text-gray-700 font-bold py-2.5 px-6 rounded-full flex items-center justify-center gap-2 border border-gray-200 transition-colors shadow-sm text-sm">
                                    <FileOutput className="w-4 h-4 text-gray-500" /> Exportar
                                </button>
                                <button onClick={() => navigate('/shopping-list')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-full flex items-center justify-center gap-2 transition-colors shadow-md text-sm">
                                    <ShoppingBag className="w-4 h-4" /> Lista de Compras (Reposição)
                                </button>
                            </div>
                        </div>
                    </>
                )}
                {activeTab === 'historico' && (
                    <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Histórico de Vendas (Recibos)</h2>
                                <p className="text-sm text-gray-500">
                                    Consulta de todas as comandas finalizadas com sucesso e seus respectivos cupons.
                                </p>
                            </div>
                            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                                <FileOutput className="w-6 h-6" />
                            </div>
                        </div>

                        <div className="bg-slate-50 border border-gray-200 rounded-xl overflow-hidden">
                            {loadingNotas ? (
                                <div className="p-8 text-center text-gray-500 font-medium">Carregando histórico...</div>
                            ) : notasHistory.length === 0 ? (
                                <div className="p-8 text-center text-gray-500 font-medium">Nenhum cupom gerado ainda.</div>
                            ) : (
                                <div className="overflow-x-auto max-h-[400px]">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="sticky top-0 shadow-sm z-10">
                                            <tr className="bg-gray-100 border-b border-gray-200 text-xs uppercase tracking-wider text-gray-600 font-black">
                                                <th className="px-5 py-3">Data</th>
                                                <th className="px-5 py-3">Comanda #</th>
                                                <th className="px-5 py-3 text-right">Valor Total</th>
                                                <th className="px-5 py-3 text-right">Ação</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 bg-white">
                                            {notasHistory.map(nota => {
                                                const content = typeof nota.conteudo_recibo === 'string' ? JSON.parse(nota.conteudo_recibo) : nota.conteudo_recibo;
                                                return (
                                                    <tr key={nota.id} className="hover:bg-blue-50/50 transition-colors">
                                                        <td className="px-5 py-4 text-sm font-medium text-gray-800">
                                                            {new Date(nota.created_at).toLocaleString('pt-BR')}
                                                        </td>
                                                        <td className="px-5 py-4 text-sm font-bold text-gray-600 font-mono">
                                                            {(nota.comanda_id || '').split('-')[0].toUpperCase()}
                                                        </td>
                                                        <td className="px-5 py-4 text-sm font-black text-[#FF3F00] text-right">
                                                            {parseFloat(content?.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <button
                                                                onClick={() => reprintNota(nota)}
                                                                title="Reimprimir Nota de Venda"
                                                                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:border-gray-800 hover:shadow-[0_2px_8px_rgb(0,0,0,0.08)] transition-all rounded-lg text-[10px] font-bold uppercase tracking-widest"
                                                            >
                                                                <FileOutput className="w-3.5 h-3.5" />
                                                                Imprimir
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Análise Financeira */}
                {activeTab === 'analise' && (
                    <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-colors duration-300 animate-in fade-in slide-in-from-bottom-2">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 mb-2">Análise de Receitas</h2>
                                <p className="text-sm text-gray-500">
                                    Resumo geral do faturamento agrupado pelo método de pagamento escolhido no caixa.
                                </p>
                            </div>
                            <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-bold shadow-sm border border-blue-100">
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
