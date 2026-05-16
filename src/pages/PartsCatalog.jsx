import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, ChevronDown, ChevronUp, Loader2, Plus, Settings, ShoppingCart, AlertTriangle, FileOutput } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import PartCard from '../components/PartCard';
import PartEditorModal from '../components/PartEditorModal';
import ComandaModal from '../components/ComandaModal';
import ModelSelectorModal from '../components/ModelSelectorModal';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { downloadCSV } from '../utils';

import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';

const useQuery = () => {
    return new URLSearchParams(useLocation().search);
};

const PartsCatalog = () => {
    const { store, user } = useStore();
    const query = useQuery();
    const navigate = useNavigate();
    const { showAlert, showConfirm } = useModal();
    const selectedModel = query.get('model') || 'Oficina Geral';

    const [items, setItems] = useState([]);
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [collapsedCategories, setCollapsedCategories] = useState({});

    // CRUD states
    const [isModelModalOpen, setIsModelModalOpen] = useState(false);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingPart, setEditingPart] = useState(null);
    const [isComandaOpen, setIsComandaOpen] = useState(false);
    const [showInactive, setShowInactive] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchParts = useCallback(async () => {
        if (!store) return;
        setLoading(true);
        let queryBuilder = supabase.from('parts')
            .select(`
                *,
                suppliers:fornecedor_id (
                    name
                )
            `)
            .eq('store_id', store.id)
            .order('categoria', { ascending: true });

        if (selectedModel !== 'Oficina Geral') {
            const isBicicleta = selectedModel.toLowerCase().trim() === 'bicicleta';
            if (isBicicleta) {
                // For Bicycles, we ONLY show items explicitly tagged for them.
                // This excludes 'generic' motorcycle items (null/empty) correctly.
                queryBuilder = queryBuilder.contains('modelos_compativeis', ['Bicicleta']);
            } else {
                // For Motorcycles, we show specific items OR generics (null/empty)
                queryBuilder = queryBuilder.or(`modelos_compativeis.cs.{"${selectedModel}"},modelos_compativeis.is.null,modelos_compativeis.eq.{}`);
            }
        }

        let { data, error } = await queryBuilder;
        if (error) {
            console.error('Erro ao buscar peças:', error);
            showAlert('Erro', 'Não foi possível carregar o catálogo: ' + error.message, 'error');
        } else {
            setAllData(data || []);
            // Initially filter by visibility if showInactive is false
            const initialFiltered = (data || []).filter(item => showInactive || item.ativo !== false);
            setItems(initialFiltered);
        }
        setLoading(false);
    }, [store, selectedModel, showAlert, showInactive]);

    useEffect(() => {
        if (store) {
            auditLogger(AUDIT_ACTIONS.CATALOG_VIEWED, { model: selectedModel });
            const timer = setTimeout(() => fetchParts(), 0);
            return () => clearTimeout(timer);
        }
    }, [selectedModel, store, fetchParts]);

    const handleSearch = (term) => {
        setSearchTerm(term);
        const filtered = allData.filter(item => {
            const matchesSearch = 
                item.nome?.toLowerCase().includes(term.toLowerCase()) ||
                item.marca?.toLowerCase().includes(term.toLowerCase()) ||
                item.fornecedor?.toLowerCase().includes(term.toLowerCase()) ||
                item.categoria?.toLowerCase().includes(term.toLowerCase()) ||
                item.subcategoria?.toLowerCase().includes(term.toLowerCase()) ||
                item.identificacao_ano?.toLowerCase().includes(term.toLowerCase());
            
            const matchesVisibility = showInactive || item.ativo !== false;
            
            return matchesSearch && matchesVisibility;
        });

        setItems(filtered);
    };

    // Re-filter when showInactive changes
    useEffect(() => {
        handleSearch(searchTerm);
    }, [showInactive]);

    const toggleCategory = (category) => {
        setCollapsedCategories(prev => ({
            ...prev,
            [category]: !prev[category]
        }));
    };

    const openNewPartModal = () => {
        setEditingPart(null);
        setIsEditorOpen(true);
    };

    const openEditModal = (part) => {
        setEditingPart(part);
        setIsEditorOpen(true);
    };

    const handleDelete = (part) => {
        showConfirm(
            'Excluir Produto',
            `Tem certeza que deseja excluir "${part.nome}"? Esta ação apagará permanentemente a peça do estoque.`,
            async () => {
                if (!store) return;
                const { error } = await supabase.from('parts').delete().eq('id', part.id).eq('store_id', store.id);
                if (error) {
                    if (error.code === '23503') {
                        showAlert('Não é possível excluir', 'Esta peça está vinculada a históricos de serviços ou vendas. Para manter a integridade do sistema, você não pode apagá-la.', 'warning');
                    } else {
                        showAlert('Erro ao excluir', error.message, 'error');
                    }
                } else {
                    auditLogger(AUDIT_ACTIONS.PART_DELETED, { partId: part.id, name: part.nome }, user?.id, store.id);
                    fetchParts();
                }
            },
            null,
            { type: 'error', confirmText: 'Excluir' }
        );
    };

    const handleSavePart = async (formData) => {
        if (!store) return;
        const { id: _id, created_at: _created_at, media_estoque: _media_estoque, suppliers: _suppliers, ...payload } = formData;

        if (editingPart) {
            const { error } = await supabase
                .from('parts')
                .update(payload)
                .eq('id', editingPart.id)
                .eq('store_id', store.id);

            if (error) {
                showAlert('Erro ao atualizar', error.message, 'error');
            } else {
                auditLogger(AUDIT_ACTIONS.PART_UPDATED, { partId: editingPart.id, name: payload.nome }, user?.id, store.id);
                setIsEditorOpen(false);
                fetchParts();
            }
        } else {
            const newId = `pt-${Date.now()}`;
            const { error } = await supabase
                .from('parts')
                .insert({ id: newId, ...payload, store_id: store.id });

            if (error) {
                showAlert('Erro ao inserir', error.message, 'error');
            } else {
                auditLogger(AUDIT_ACTIONS.PART_CREATED, { partId: newId, name: payload.nome }, user?.id, store.id);
                setIsEditorOpen(false);
                fetchParts();
            }
        }
    };

    const handleExport = () => {
        if (items.length === 0) return;

        const headers = ['ID', 'Categoria', 'Subcategoria', 'Nome', 'Marca', 'Ano', 'Modelos Compatíveis', 'Preço de Venda', 'Estoque Atual', 'Estoque Mínimo'];
        const csvData = items.map(row => [
            row.id,
            `"${row.categoria || ''}"`,
            `"${row.subcategoria || ''}"`,
            `"${row.nome || ''}"`,
            `"${row.marca || ''}"`,
            `"${row.identificacao_ano || ''}"`,
            `"${(row.modelos_compativeis || []).join(' / ')}"`,
            row.valor || 0,
            row.quantidade_estoque || 0,
            row.estoque_minimo || 0
        ]);

        const fileName = `inventario_${selectedModel.replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}`;
        downloadCSV(headers, csvData, fileName);
    };

    const groupedItems = useMemo(() => {
        return items.reduce((acc, item) => {
            if (!acc[item.categoria]) {
                acc[item.categoria] = [];
            }
            acc[item.categoria].push(item);
            return acc;
        }, {});
    }, [items]);

    return (
        <div className="flex-1 bg-slate-50 min-h-screen animate-fade-in w-full pb-16">

            <div className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm flex items-center justify-between">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex-1 relative">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.9 }}
                        className="absolute right-4 sm:right-6 lg:right-8 top-5 p-2.5 text-gray-400 hover:text-blue-600 bg-white/80 backdrop-blur-md border border-gray-100 hover:border-blue-200 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-blue-500/10 group"
                        title="Configurações do Sistema"
                        onClick={() => navigate('/settings')}
                    >
                        <motion.div
                            whileHover={{ rotate: 180, scale: 1.2 }}
                            transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        >
                            <Settings className="w-5 h-5" />
                        </motion.div>
                    </motion.button>

                    <motion.button
                        whileHover={{ x: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-blue-600 transition-colors mb-5 w-fit"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar para Dashboard
                    </motion.button>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div onClick={() => setIsModelModalOpen(true)} className="cursor-pointer group">
                            <h1 className="text-2xl font-bold text-gray-900 capitalize tracking-tight flex items-center gap-3 group-hover:text-blue-600 transition-colors">
                                {selectedModel}
                                <span className="text-[10px] h-fit mt-1 font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded uppercase tracking-wider group-hover:bg-blue-600 group-hover:text-white transition-all">
                                    Mudar
                                </span>
                            </h1>
                            <p className="text-gray-500 mt-1 text-sm font-medium">Gestão administrativa de peças e estoque.</p>
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <div className="flex-1 md:w-80">
                                <SearchBar onSearch={handleSearch} />
                            </div>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => setShowInactive(!showInactive)}
                                className={`border p-2 md:px-4 md:py-2.5 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm transition-all shadow-sm ${showInactive ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-white border-gray-200 text-gray-600 hover:border-blue-200 hover:text-blue-600'}`}
                                title={showInactive ? "Ocultar itens inativos" : "Mostrar itens inativos"}
                            >
                                <Settings className={`w-4 h-4 ${showInactive ? 'animate-pulse' : ''}`} />
                                <span className="hidden md:inline">{showInactive ? 'Ver Ativos' : 'Ver Ocultos'}</span>
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={handleExport}
                                className="bg-white border border-gray-200 text-gray-600 p-2 md:px-4 md:py-2.5 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm transition-all shadow-sm hover:border-blue-200 hover:text-blue-600"
                                title="Exportar CSV"
                            >
                                <FileOutput className="w-4 h-4" />
                                <span className="hidden md:inline">Exportar</span>
                            </motion.button>
                            <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={openNewPartModal}
                                className="bg-blue-600 hover:bg-blue-700 text-white p-2 md:px-4 md:py-2.5 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm transition-all shadow-sm"
                            >
                                <Plus className="w-4 h-4" />
                                <span className="hidden md:inline">Nova Peça</span>
                            </motion.button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-4" />
                        <p className="text-gray-500 font-semibold text-sm">Carregando dados do servidor...</p>
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 bg-white rounded-xl border border-dashed border-gray-200 shadow-sm animate-slide-up">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <Package className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-800 mb-1">Nenhum item cadastrado</h3>
                        <p className="text-gray-500 text-center max-w-sm text-sm">Nenhuma peça encontrada nestes filtros. Adicione uma nova ou altere a busca.</p>
                    </div>
                ) : (
                    Object.entries(groupedItems).map(([category, categoryItems], index) => {
                        const isCollapsed = collapsedCategories[category];
                        return (
                            <div key={category} className="animate-slide-up" style={{ animationDelay: `${index * 50}ms` }}>
                                <div
                                    className="flex items-center justify-between cursor-pointer group mb-4 bg-white p-3 px-5 rounded-lg border border-gray-200 shadow-sm hover:border-blue-300 transition-colors"
                                    onClick={() => toggleCategory(category)}
                                >
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-lg font-bold text-gray-800 group-hover:text-blue-600 transition-colors">
                                            {category}
                                        </h2>
                                        <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-0.5 rounded">
                                            {categoryItems.length} itens
                                        </span>
                                    </div>
                                    <div className="text-gray-400 group-hover:text-blue-600 transition-colors">
                                        {isCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                                    </div>
                                </div>

                                <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 transition-all duration-300 origin-top ${isCollapsed ? 'hidden opacity-0 scale-y-95' : 'block opacity-100 scale-y-100'}`}>
                                    {categoryItems.map((item) => (
                                        <PartCard
                                            key={item.id}
                                            item={item}
                                            onEdit={openEditModal}
                                            onDelete={handleDelete}
                                        />
                                    ))}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <PartEditorModal
                isOpen={isEditorOpen}
                onClose={() => setIsEditorOpen(false)}
                onSave={handleSavePart}
                initialData={editingPart}
            />

            <ComandaModal
                isOpen={isComandaOpen}
                onClose={() => setIsComandaOpen(false)}
                onSuccess={() => fetchParts()}
            />

            <ModelSelectorModal
                isOpen={isModelModalOpen}
                onClose={() => setIsModelModalOpen(false)}
                onSelect={(model) => {
                    setIsModelModalOpen(false);
                    navigate(`/catalog?model=${model}`);
                }}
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

export default PartsCatalog;
