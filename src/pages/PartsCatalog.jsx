import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, ChevronDown, ChevronUp, Loader2, Plus, Settings } from 'lucide-react';
import SearchBar from '../components/SearchBar';
import PartCard from '../components/PartCard';
import PartEditorModal from '../components/PartEditorModal';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';

const useQuery = () => {
    return new URLSearchParams(useLocation().search);
};

const PartsCatalog = () => {
    const query = useQuery();
    const navigate = useNavigate();
    const selectedModel = query.get('model') || 'Oficina Geral';

    const [searchTerm, setSearchTerm] = useState('');
    const [items, setItems] = useState([]);
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [collapsedCategories, setCollapsedCategories] = useState({});

    // CRUD states
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingPart, setEditingPart] = useState(null);

    const fetchParts = async () => {
        setLoading(true);
        const { data, error } = await supabase.from('parts').select('*').order('categoria', { ascending: true });
        if (error) {
            console.error('Erro ao buscar peças:', error);
        } else {
            setAllData(data || []);
            setItems(data || []);
        }
        setLoading(false);
    };

    useEffect(() => {
        auditLogger(AUDIT_ACTIONS.CATALOG_VIEWED, { model: selectedModel });
        fetchParts();
    }, [selectedModel]);

    const handleSearch = (term) => {
        setSearchTerm(term);
        const filtered = allData.filter(item =>
            item.marca?.toLowerCase().includes(term.toLowerCase()) ||
            item.fornecedor?.toLowerCase().includes(term.toLowerCase()) ||
            item.categoria?.toLowerCase().includes(term.toLowerCase()) ||
            item.subcategoria?.toLowerCase().includes(term.toLowerCase())
        );

        setItems(filtered);
    };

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

    const handleDelete = async (id) => {
        if (window.confirm('Tem certeza que deseja excluir esta peça detalhada?')) {
            const { error } = await supabase.from('parts').delete().eq('id', id);
            if (error) {
                alert('Erro ao excluir: ' + error.message);
            } else {
                fetchParts();
            }
        }
    };

    const handleSavePart = async (formData) => {
        if (editingPart) {
            const { error } = await supabase
                .from('parts')
                .update(formData)
                .eq('id', editingPart.id);

            if (error) alert('Erro ao atualizar: ' + error.message);
            else {
                setIsEditorOpen(false);
                fetchParts();
            }
        } else {
            const newId = `pt-${Date.now()}`;
            const { error } = await supabase
                .from('parts')
                .insert({ id: newId, ...formData });

            if (error) alert('Erro ao inserir: ' + error.message);
            else {
                setIsEditorOpen(false);
                fetchParts();
            }
        }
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
                    <button
                        className="absolute right-4 sm:right-6 lg:right-8 top-5 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                        title="Configurações do Sistema"
                        onClick={() => navigate('/settings')}
                    >
                        <Settings className="w-5 h-5" />
                    </button>

                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-blue-600 transition-colors mb-5 w-fit"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar para Dashboard
                    </button>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 capitalize tracking-tight flex items-center gap-3">
                                {selectedModel}
                                <span className="text-[10px] h-fit mt-1 font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded uppercase tracking-wider">
                                    Inventário
                                </span>
                            </h1>
                            <p className="text-gray-500 mt-1 text-sm font-medium">Gestão administrativa de peças e custos de fornecedores.</p>
                        </div>

                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="flex-1 md:w-80">
                                <SearchBar onSearch={handleSearch} />
                            </div>
                            <button
                                onClick={openNewPartModal}
                                className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white p-2 md:px-4 md:py-2.5 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm transition-all shadow-sm"
                            >
                                <Plus className="w-4 h-4" />
                                <span className="hidden md:inline">Nova Peça</span>
                            </button>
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
        </div>
    );
};

export default PartsCatalog;
