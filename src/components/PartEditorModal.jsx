import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Box, Search, ChevronDown, Package, Infinity as InfinityIcon, DollarSign, Layers, Plus, Check } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

/* ─── Apple-style Searchable Select com auto-criação ─── */
const SearchableSelect = ({ options, value, onChange, placeholder, allowCreate = false, pendingLabel = '' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [inputText, setInputText] = useState('');
    const wrapperRef = useRef(null);

    // Sync external value → inputText when the modal opens / value changes.
    // Adjusting state during render (instead of in an effect) avoids a cascading re-render.
    // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
    // Compared by resolved label (not by `options` identity, which is a new array on every parent render).
    const externalLabel = value
        ? (options.find(o => o.value === value)?.label ?? value)
        : (pendingLabel || '');
    const [syncedLabel, setSyncedLabel] = useState(null);
    if (syncedLabel !== externalLabel) {
        setSyncedLabel(externalLabel);
        setInputText(externalLabel);
    }

    useEffect(() => {
        const handler = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const selectedOption = options.find(o => o.value === value);
    const displayValue = selectedOption ? selectedOption.label : '';
    const trimmed = inputText.trim();
    const filtered = options.filter(o => o.label.toLowerCase().includes(trimmed.toLowerCase()));
    const exactMatch = options.find(o => o.label.toLowerCase() === trimmed.toLowerCase());
    const canCreate = allowCreate && trimmed !== '' && !exactMatch;

    const isUnsaved = pendingLabel && !value;

    return (
        <div ref={wrapperRef} className="relative w-full">
            <button
                type="button"
                className={`w-full h-11 px-4 border rounded-2xl flex items-center justify-between cursor-pointer transition-all duration-200 text-sm ${isOpen ? 'bg-white border-primary ring-2 ring-primary/15 shadow-sm' : isUnsaved ? 'bg-orange-50 border-orange-300' : 'bg-surface border-gray-200/80 hover:border-gray-300'}`}
                onClick={() => { setIsOpen(!isOpen); }}
            >
                <span className={`truncate ${isUnsaved ? 'text-orange-700 font-semibold' : displayValue ? 'text-text-dark font-medium' : 'text-gray-400'}`}>
                    {isUnsaved ? pendingLabel : (displayValue || placeholder)}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                    {isUnsaved && (
                        <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider">Novo</span>
                    )}
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {isOpen && (
                <div className="absolute z-[60] w-full mt-1.5 bg-white border border-gray-100 rounded-2xl shadow-2xl shadow-black/8 max-h-72 flex flex-col overflow-hidden">
                    <div className="p-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                autoFocus
                                type="text"
                                className="w-full h-9 pl-9 pr-3 text-sm bg-background border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/15 text-text-dark placeholder:text-gray-400"
                                placeholder="Pesquisar ou digitar novo..."
                                value={inputText}
                                onChange={(e) => {
                                    setInputText(e.target.value);
                                    // If user starts typing, clear the selected value
                                    if (value) onChange({ type: 'clear' });
                                }}
                            />
                        </div>
                    </div>

                    <div className="overflow-y-auto px-1.5 pb-1.5 max-h-56">
                        {/* Clear option */}
                        <div
                            className="px-3 py-2.5 text-sm text-gray-400 hover:bg-background rounded-xl cursor-pointer transition-colors"
                            onClick={() => { onChange({ type: 'clear' }); setInputText(''); setIsOpen(false); }}
                        >
                            {placeholder}
                        </div>

                        {/* Existing options */}
                        {filtered.length === 0 && !canCreate ? (
                            <div className="px-3 py-5 text-sm text-gray-400 text-center">
                                {trimmed ? 'Nenhum resultado' : 'Nenhum item cadastrado'}
                            </div>
                        ) : (
                            filtered.map(opt => (
                                <div
                                    key={opt.value}
                                    className={`px-3 py-2.5 text-sm rounded-xl cursor-pointer transition-colors flex items-center justify-between ${value === opt.value ? 'bg-primary/8 text-primary font-semibold' : 'text-text-dark hover:bg-background'}`}
                                    onClick={() => { onChange({ type: 'select', value: opt.value, label: opt.label }); setInputText(opt.label); setIsOpen(false); }}
                                >
                                    {opt.label}
                                    {value === opt.value && <Check className="w-4 h-4 text-primary" />}
                                </div>
                            ))
                        )}

                        {/* Create new option */}
                        {canCreate && (
                            <div
                                className="px-3 py-3 rounded-xl cursor-pointer transition-colors flex items-center gap-3 border-t border-gray-50 mt-1 hover:bg-blue-50 group"
                                onClick={() => { onChange({ type: 'create', label: trimmed }); setIsOpen(false); }}
                            >
                                <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shadow-sm shadow-primary/20 shrink-0 group-hover:scale-110 transition-transform">
                                    <Plus className="w-3.5 h-3.5 text-white" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-900 leading-tight">Criar → "{trimmed}"</p>
                                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">Será cadastrado ao salvar a peça</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

/* ─── Apple-style Toggle Switch ─── */
const ToggleSwitch = ({ checked, onChange, label, sublabel, dangerous }) => {
    const color = dangerous
        ? (checked ? 'bg-red-500' : 'bg-gray-300')
        : (checked ? 'bg-primary' : 'bg-gray-300');

    return (
        <label className="flex items-center gap-3 cursor-pointer select-none">
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors duration-300 ease-in-out focus:outline-none ${color}`}
            >
                <span className={`inline-block h-[22px] w-[22px] transform rounded-full bg-white shadow-md transition-transform duration-300 ease-in-out ${checked ? 'translate-x-[22px]' : 'translate-x-[2px]'}`} />
            </button>
            <div className="flex flex-col">
                <span className={`text-sm font-semibold ${dangerous ? 'text-red-700' : 'text-text-dark'}`}>{label}</span>
                {sublabel && <span className={`text-xs ${dangerous ? 'text-red-500' : 'text-text-dim'}`}>{sublabel}</span>}
            </div>
        </label>
    );
};

const SectionLabel = ({ icon: Icon, title }) => (
    <div className="flex items-center gap-2 mb-3 mt-1">
        {Icon && <Icon className="w-4 h-4 text-primary" />}
        <h3 className="text-xs font-bold text-text-dim uppercase tracking-widest">{title}</h3>
    </div>
);

const inputClass = "w-full h-11 px-4 text-sm text-text-dark bg-surface border border-gray-200/80 rounded-2xl transition-all duration-200 placeholder:text-gray-400 hover:border-gray-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary";
const inputMonoClass = "w-full h-11 px-4 text-sm font-mono text-text-dark bg-surface border border-gray-200/80 rounded-2xl transition-all duration-200 placeholder:text-gray-400 hover:border-gray-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary";

const PartEditorModal = ({ isOpen, onClose, onSave, initialData }) => {
    const { categories, suppliers, motorcycleModels, brands, infiniteStockMode, addBrand, addSupplier } = useSettings();

    // Pending states for auto-creation (text typed but not yet saved to DB)
    const [brandPending, setBrandPending] = useState('');
    const [supplierPending, setSupplierPending] = useState('');

    const [formData, setFormData] = useState({
        categoria: '',
        subcategoria: '',
        nome: '',
        marca: '',
        fornecedor_id: '',
        modelos_compativeis: [],
        valor: '',
        quantidade_estoque: '',
        estoque_minimo: 0,
        estoque_maximo: 0,
        image_url: '',
        identificacao_ano: '',
        ativo: true
    });

    useEffect(() => {
        const timer = setTimeout(() => {
            if (initialData) {
                setFormData({
                    ...initialData,
                    subcategoria: initialData.subcategoria || '',
                    nome: initialData.nome || '',
                    marca: initialData.marca || '',
                    fornecedor_id: initialData.fornecedor_id || '',
                    modelos_compativeis: initialData.modelos_compativeis || [],
                    estoque_minimo: initialData.estoque_minimo || 0,
                    estoque_maximo: initialData.estoque_maximo || 0,
                    ativo: initialData.ativo !== undefined ? initialData.ativo : true
                });
            } else {
                setFormData({
                    categoria: '',
                    subcategoria: '',
                    nome: '',
                    marca: '',
                    fornecedor_id: '',
                    modelos_compativeis: [],
                    valor: '',
                    quantidade_estoque: '',
                    estoque_minimo: 0,
                    estoque_maximo: 0,
                    identificacao_ano: '',
                    ativo: true
                });
            }
            // Reset pending states when modal opens
            setBrandPending('');
            setSupplierPending('');
        }, 0);
        return () => clearTimeout(timer);
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    /* ── Brand selection handler ── */
    const handleBrandChange = (event) => {
        if (event.type === 'select') {
            setFormData(prev => ({ ...prev, marca: event.label }));
            setBrandPending('');
        } else if (event.type === 'create') {
            setFormData(prev => ({ ...prev, marca: '' }));
            setBrandPending(event.label);
        } else if (event.type === 'clear') {
            setFormData(prev => ({ ...prev, marca: '' }));
            setBrandPending('');
        }
    };

    /* ── Supplier selection handler ── */
    const handleSupplierChange = (event) => {
        if (event.type === 'select') {
            setFormData(prev => ({ ...prev, fornecedor_id: event.value }));
            setSupplierPending('');
        } else if (event.type === 'create') {
            setFormData(prev => ({ ...prev, fornecedor_id: '' }));
            setSupplierPending(event.label);
        } else if (event.type === 'clear') {
            setFormData(prev => ({ ...prev, fornecedor_id: '' }));
            setSupplierPending('');
        }
    };

    const handleModelToggle = (modelName) => {
        setFormData(prev => {
            const list = prev.modelos_compativeis || [];
            if (list.includes(modelName)) {
                return { ...prev, modelos_compativeis: list.filter(m => m !== modelName) };
            } else {
                return { ...prev, modelos_compativeis: [...list, modelName] };
            }
        });
    };

    /* ── Auto-create brand/supplier before saving ── */
    const handleSubmit = async (e) => {
        e.preventDefault();

        let finalMarca = formData.marca;
        let finalFornecedorId = formData.fornecedor_id;

        // 1. Create brand if pending
        if (brandPending.trim()) {
            const exactMatch = brands.find(b => b.name.toLowerCase() === brandPending.trim().toLowerCase());
            if (exactMatch) {
                finalMarca = exactMatch.name;
            } else {
                await addBrand(brandPending.trim());
                finalMarca = brandPending.trim();
            }
        }

        // 2. Create supplier if pending
        if (supplierPending.trim()) {
            const exactMatch = suppliers.find(s => s.name.toLowerCase() === supplierPending.trim().toLowerCase());
            if (exactMatch) {
                finalFornecedorId = exactMatch.id;
            } else {
                const newSupplier = await addSupplier(supplierPending.trim());
                finalFornecedorId = newSupplier?.id || null;
            }
        }

        onSave({
            ...formData,
            marca: finalMarca,
            valor: Math.max(0, parseFloat(formData.valor) || 0),
            quantidade_estoque: Math.max(0, parseInt(formData.quantidade_estoque, 10) || 0),
            estoque_minimo: Math.max(0, parseInt(formData.estoque_minimo || 0, 10)),
            estoque_maximo: Math.max(0, parseInt(formData.estoque_maximo || 0, 10)),
            fornecedor_id: finalFornecedorId || null
        });
    };

    const selectedCount = (formData.modelos_compativeis || []).length;

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 backdrop-blur-sm animate-fade-in">
            <div className="bg-background sm:rounded-3xl shadow-2xl w-full max-w-2xl h-full sm:h-auto overflow-hidden flex flex-col max-h-full sm:max-h-[92vh]">

                {/* ─── Header ─── */}
                <div className="px-6 py-4 flex items-center justify-between bg-white border-b border-gray-100">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-primary/10 flex items-center justify-center">
                            <Package className="w-4.5 h-4.5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-text-dark leading-tight">
                                {initialData ? 'Editar Peça' : 'Nova Peça'}
                            </h2>
                            <p className="text-xs text-text-dim">Cadastro do catálogo</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* ─── Body ─── */}
                <div className="flex-1 overflow-y-auto">
                    <form id="part-form" onSubmit={handleSubmit} className="p-6 space-y-7">

                        {/* ── Identificação ── */}
                        <section>
                            <SectionLabel icon={Box} title="Identificação" />
                            <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">Categoria *</label>
                                        <select
                                            required
                                            name="categoria"
                                            value={formData.categoria}
                                            onChange={(e) => setFormData(prev => ({ ...prev, categoria: e.target.value, subcategoria: '' }))}
                                            className={inputClass + ' appearance-none'}
                                        >
                                            <option value="">Selecione...</option>
                                            {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">Nome do Produto *</label>
                                        <input
                                            required
                                            name="nome"
                                            value={formData.nome}
                                            onChange={handleChange}
                                            className={inputClass}
                                            placeholder="Ex: Pneu Traseiro 90/90"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">
                                            Marca / Fabricante
                                            {brandPending && (
                                                <span className="ml-2 text-[10px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider">Será criada</span>
                                            )}
                                        </label>
                                        <SearchableSelect
                                            placeholder="Genérica / S/ Marca"
                                            value={formData.marca}
                                            onChange={handleBrandChange}
                                            options={(brands || []).map(b => ({ value: b.name, label: b.name }))}
                                            allowCreate
                                            pendingLabel={brandPending}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">
                                            Fornecedor Principal
                                            {supplierPending && (
                                                <span className="ml-2 text-[10px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider">Será criado</span>
                                            )}
                                        </label>
                                        <SearchableSelect
                                            placeholder="Livre / Desconhecido"
                                            value={formData.fornecedor_id}
                                            onChange={handleSupplierChange}
                                            options={(suppliers || []).map(sup => ({ value: sup.id, label: sup.name }))}
                                            allowCreate
                                            pendingLabel={supplierPending}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">URL da Imagem</label>
                                        <input
                                            name="image_url"
                                            value={formData.image_url}
                                            onChange={handleChange}
                                            className={inputClass}
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">Ano / Período</label>
                                        <input
                                            name="identificacao_ano"
                                            value={formData.identificacao_ano}
                                            onChange={handleChange}
                                            className={inputClass}
                                            placeholder="Ex: 2018-2022"
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* ── Compatibilidade ── */}
                        <section>
                            <SectionLabel icon={Layers} title="Compatibilidade (Motos)" />
                            <div className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden">
                                <div className="p-3 max-h-40 overflow-y-auto flex flex-wrap gap-1.5">
                                    {motorcycleModels.length === 0 ? (
                                        <span className="text-gray-400 text-sm py-2 px-1">Nenhum modelo cadastrado. Adicione em Configurações.</span>
                                    ) : (
                                        motorcycleModels.map(mod => {
                                            const isSelected = (formData.modelos_compativeis || []).includes(mod.name);
                                            return (
                                                <button
                                                    key={mod.id}
                                                    type="button"
                                                    onClick={() => handleModelToggle(mod.name)}
                                                    className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 border ${isSelected
                                                        ? 'bg-primary text-white border-primary shadow-sm shadow-primary/20'
                                                        : 'bg-surface text-text-dim border-gray-200/80 hover:border-gray-300 hover:bg-white'
                                                    }`}
                                                >
                                                    {mod.name}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                                {selectedCount > 0 && (
                                    <div className="px-4 py-2 bg-surface border-t border-gray-100 flex items-center justify-between">
                                        <span className="text-xs text-text-dim font-medium">{selectedCount} modelo{selectedCount !== 1 ? 's' : ''} selecionado{selectedCount !== 1 ? 's' : ''}</span>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(prev => ({ ...prev, modelos_compativeis: [] }))}
                                            className="text-xs text-primary font-semibold hover:text-primary/80 transition-colors"
                                        >
                                            Limpar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* ── Estoque e Finanças ── */}
                        <section>
                            <SectionLabel icon={DollarSign} title="Estoque e Finanças" />
                            <div className="bg-white border border-gray-200/80 rounded-2xl p-4 space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">Preço de Venda (R$) *</label>
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            name="valor"
                                            value={formData.valor}
                                            onChange={handleChange}
                                            className={inputMonoClass}
                                            placeholder="0,00"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-text-dim mb-1.5">Estoque Atual *</label>
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            name="quantidade_estoque"
                                            value={formData.quantidade_estoque}
                                            onChange={handleChange}
                                            className={inputMonoClass}
                                            placeholder="0"
                                        />
                                    </div>
                                </div>

                                {!infiniteStockMode && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-semibold text-text-dim mb-1.5">Estoque Mínimo</label>
                                            <input
                                                type="number"
                                                min="0"
                                                name="estoque_minimo"
                                                value={formData.estoque_minimo}
                                                onChange={handleChange}
                                                className={inputMonoClass}
                                                placeholder="0"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-text-dim mb-1.5">Estoque Máximo</label>
                                            <input
                                                type="number"
                                                min="0"
                                                name="estoque_maximo"
                                                value={formData.estoque_maximo}
                                                onChange={handleChange}
                                                className={inputMonoClass}
                                                placeholder="0"
                                            />
                                        </div>
                                    </div>
                                )}

                                {infiniteStockMode && (
                                    <div className="flex items-center gap-2.5 px-3 py-2.5 bg-blue-50/60 rounded-xl">
                                        <InfinityIcon className="w-4 h-4 text-blue-500" />
                                        <span className="text-xs text-blue-700 font-medium">Modo estoque infinito ativo — alertas de mín/máx desativados</span>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* ── Visibilidade ── */}
                        <section>
                            <div className="bg-white border border-gray-200/80 rounded-2xl p-4">
                                <ToggleSwitch
                                    checked={!formData.ativo}
                                    onChange={(val) => setFormData(prev => ({ ...prev, ativo: !val }))}
                                    label="Ocultar do Catálogo"
                                    sublabel="Não aparece nas vendas"
                                    dangerous
                                />
                            </div>
                        </section>

                    </form>
                </div>

                {/* ─── Footer ─── */}
                <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-10 px-5 text-sm font-semibold text-text-dim bg-surface hover:bg-gray-200 rounded-2xl transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        form="part-form"
                        className="h-10 px-6 text-sm font-semibold text-white bg-primary hover:bg-[#E63900] active:scale-[0.97] rounded-2xl transition-all shadow-sm shadow-primary/20 flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" />
                        {initialData ? 'Salvar Alterações' : 'Cadastrar Peça'}
                    </button>
                </div>

            </div>
        </div>
    );
};

export default PartEditorModal;
