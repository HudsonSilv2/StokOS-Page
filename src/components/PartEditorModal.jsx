import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Save, Box, Package, Infinity as InfinityIcon, DollarSign, Layers, Eye, Loader2, ImageOff } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import Section from './part-editor/Section';
import Field, { NewBadge } from './part-editor/Field';
import SearchableSelect from './part-editor/SearchableSelect';
import NumberStepper from './part-editor/NumberStepper';
import ModelChips from './part-editor/ModelChips';
import ToggleRow from './part-editor/ToggleRow';
import { fieldBase } from './part-editor/styles';

const EMPTY_FORM = {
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
    ativo: true,
};

const DESKTOP_QUERY = '(min-width: 640px)';
const subscribeDesktop = (cb) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mq = window.matchMedia(DESKTOP_QUERY);
    mq.addEventListener?.('change', cb);
    return () => mq.removeEventListener?.('change', cb);
};
const getDesktop = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(DESKTOP_QUERY).matches : true);
const useIsDesktop = () => useSyncExternalStore(subscribeDesktop, getDesktop, () => true);

/** Garante que o valor atual apareça nas opções, mesmo que não esteja na lista configurada. */
const withCurrent = (options, current) =>
    current && !options.some(o => o.value === current) ? [{ value: current, label: current }, ...options] : options;

const ImagePreview = ({ url }) => {
    const [failedUrl, setFailedUrl] = useState(null);
    const valid = /^https?:\/\/\S+$/i.test(url || '');
    const failed = failedUrl === url;

    return (
        <div className="w-11 h-11 shrink-0 rounded-xl border border-gray-200 bg-background overflow-hidden flex items-center justify-center">
            {valid && !failed ? (
                <img src={url} alt="" className="w-full h-full object-cover" onError={() => setFailedUrl(url)} />
            ) : failed ? (
                <ImageOff className="w-4 h-4 text-gray-300" />
            ) : (
                <Package className="w-4 h-4 text-gray-300" />
            )}
        </div>
    );
};

const PartEditorModal = ({ isOpen, onClose, onSave, initialData }) => {
    const { categories, suppliers, motorcycleModels, brands, infiniteStockMode, addBrand, addSupplier } = useSettings();
    const isDesktop = useIsDesktop();
    const reduceMotion = useReducedMotion();
    const nameRef = useRef(null);

    // Texto digitado para marca/fornecedor novos, criados só ao salvar.
    const [brandPending, setBrandPending] = useState('');
    const [supplierPending, setSupplierPending] = useState('');
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [triedSubmit, setTriedSubmit] = useState(false);
    const panelRef = useRef(null);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (initialData) {
                setFormData({
                    ...EMPTY_FORM,
                    ...initialData,
                    categoria: initialData.categoria || '',
                    subcategoria: initialData.subcategoria || '',
                    nome: initialData.nome || '',
                    marca: initialData.marca || '',
                    fornecedor_id: initialData.fornecedor_id || '',
                    modelos_compativeis: initialData.modelos_compativeis || [],
                    image_url: initialData.image_url || '',
                    identificacao_ano: initialData.identificacao_ano || '',
                    estoque_minimo: initialData.estoque_minimo || 0,
                    estoque_maximo: initialData.estoque_maximo || 0,
                    ativo: initialData.ativo !== undefined ? initialData.ativo : true,
                });
            } else {
                setFormData(EMPTY_FORM);
            }
            setBrandPending('');
            setSupplierPending('');
            setSaving(false);
            setTriedSubmit(false);
        }, 0);
        return () => clearTimeout(timer);
    }, [initialData, isOpen]);

    // Trava o scroll da página por trás do modal.
    useEffect(() => {
        if (!isOpen) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, [isOpen]);

    // Foco inicial: no desktop, peça nova abre com o cursor no nome. No celular, foca o painel
    // (sem abrir o teclado), o que também faz o Esc funcionar.
    useEffect(() => {
        if (!isOpen) return;
        const t = setTimeout(() => {
            if (!initialData && isDesktop) nameRef.current?.focus();
            else panelRef.current?.focus({ preventScroll: true });
        }, 60);
        return () => clearTimeout(t);
    }, [isOpen, initialData, isDesktop]);

    const set = (patch) => setFormData(prev => ({ ...prev, ...patch }));
    const handleChange = (e) => set({ [e.target.name]: e.target.value });

    const handleBrandChange = (event) => {
        if (event.type === 'select') { set({ marca: event.label }); setBrandPending(''); }
        else if (event.type === 'create') { set({ marca: '' }); setBrandPending(event.label); }
        else { set({ marca: '' }); setBrandPending(''); }
    };

    const handleSupplierChange = (event) => {
        if (event.type === 'select') { set({ fornecedor_id: event.value }); setSupplierPending(''); }
        else if (event.type === 'create') { set({ fornecedor_id: '' }); setSupplierPending(event.label); }
        else { set({ fornecedor_id: '' }); setSupplierPending(''); }
    };

    const handleCategoryChange = (event) =>
        set({ categoria: event.type === 'select' ? event.value : '', subcategoria: '' });

    const handleSubcategoryChange = (event) =>
        set({ subcategoria: event.type === 'clear' ? '' : (event.value ?? event.label) });

    const handleModelToggle = (modelName) => {
        setFormData(prev => {
            const list = prev.modelos_compativeis || [];
            return {
                ...prev,
                modelos_compativeis: list.includes(modelName) ? list.filter(m => m !== modelName) : [...list, modelName],
            };
        });
    };

    const minNum = parseInt(formData.estoque_minimo || 0, 10) || 0;
    const maxNum = parseInt(formData.estoque_maximo || 0, 10) || 0;
    const stockRangeError = !infiniteStockMode && maxNum > 0 && maxNum < minNum
        ? 'O máximo não pode ser menor que o mínimo.'
        : null;
    const categoryMissing = triedSubmit && !formData.categoria;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTriedSubmit(true);
        if (!formData.categoria || stockRangeError || saving) return;

        setSaving(true);
        try {
            let finalMarca = formData.marca;
            let finalFornecedorId = formData.fornecedor_id;

            const brandName = brandPending.trim();
            if (brandName) {
                const match = brands.find(b => b.name.toLowerCase() === brandName.toLowerCase());
                if (!match) await addBrand(brandName);
                finalMarca = match ? match.name : brandName;
            }

            const supplierName = supplierPending.trim();
            if (supplierName) {
                const match = suppliers.find(s => s.name.toLowerCase() === supplierName.toLowerCase());
                if (match) finalFornecedorId = match.id;
                else finalFornecedorId = (await addSupplier(supplierName))?.id || null;
            }

            await onSave({
                ...formData,
                marca: finalMarca,
                valor: Math.max(0, parseFloat(formData.valor) || 0),
                quantidade_estoque: Math.max(0, parseInt(formData.quantidade_estoque, 10) || 0),
                estoque_minimo: Math.max(0, minNum),
                estoque_maximo: Math.max(0, maxNum),
                fornecedor_id: finalFornecedorId || null,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape' && !saving) onClose();
    };

    const categoryOptions = withCurrent(
        (categories || []).map(c => ({ value: c.name, label: c.name })),
        formData.categoria
    );
    const subOptions = withCurrent(
        ((categories || []).find(c => c.name === formData.categoria)?.subcategories || []).map(s => ({ value: s, label: s })),
        formData.subcategoria
    );
    const selectedModels = formData.modelos_compativeis || [];

    const panelMotion = reduceMotion
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
        : isDesktop
            ? { initial: { opacity: 0, y: 12, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 8, scale: 0.98 } }
            : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    key="part-editor"
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
                    onKeyDown={handleKeyDown}
                >
                    <motion.div
                        aria-hidden="true"
                        className="absolute inset-0 bg-black/40"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={() => !saving && onClose()}
                    />

                    <motion.div
                        ref={panelRef}
                        tabIndex={-1}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="part-editor-title"
                        {...panelMotion}
                        transition={{ duration: isDesktop ? 0.18 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="relative bg-background w-full sm:max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden focus:outline-none"
                    >
                        {/* Header */}
                        <div className="bg-white border-b border-gray-100 shrink-0">
                            <div className="sm:hidden flex justify-center pt-2" aria-hidden="true">
                                <span className="w-10 h-1 rounded-full bg-gray-200" />
                            </div>
                            <div className="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                                        <Package className="w-5 h-5 text-primary" />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 id="part-editor-title" className="text-base font-bold text-text-dark leading-tight">
                                            {initialData ? 'Editar peça' : 'Nova peça'}
                                        </h2>
                                        <p className="text-xs text-gray-500 truncate">
                                            {initialData?.nome || 'Preencha os dados para o catálogo'}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={saving}
                                    aria-label="Fechar"
                                    className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors shrink-0 disabled:opacity-50"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto overscroll-contain">
                            <form id="part-form" onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">

                                <Section icon={Box} title="Identificação" description="Como a peça aparece no catálogo e nas vendas.">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-4">
                                        <Field label="Nome do produto" htmlFor="pe-nome" required className="sm:col-span-2">
                                            <input
                                                ref={nameRef}
                                                id="pe-nome"
                                                required
                                                name="nome"
                                                autoComplete="off"
                                                value={formData.nome}
                                                onChange={handleChange}
                                                className={fieldBase}
                                                placeholder="Ex: Pneu traseiro 90/90-18"
                                            />
                                        </Field>

                                        <Field label="Categoria" htmlFor="pe-categoria" required error={categoryMissing ? 'Escolha uma categoria.' : null}>
                                            <SearchableSelect
                                                id="pe-categoria"
                                                placeholder="Selecione..."
                                                emptyLabel="Cadastre categorias em Configurações"
                                                value={formData.categoria}
                                                onChange={handleCategoryChange}
                                                options={categoryOptions}
                                                invalid={categoryMissing}
                                            />
                                        </Field>

                                        <Field label="Subcategoria" htmlFor="pe-subcategoria">
                                            <SearchableSelect
                                                id="pe-subcategoria"
                                                placeholder={formData.categoria ? 'Opcional' : 'Escolha a categoria'}
                                                emptyLabel="Digite para criar"
                                                value={formData.subcategoria}
                                                onChange={handleSubcategoryChange}
                                                options={subOptions}
                                                allowCreate
                                                createHint="Usado só nesta peça"
                                            />
                                        </Field>

                                        <Field label="Marca / fabricante" htmlFor="pe-marca" badge={brandPending && <NewBadge>Será criada</NewBadge>}>
                                            <SearchableSelect
                                                id="pe-marca"
                                                placeholder="Sem marca"
                                                value={formData.marca}
                                                onChange={handleBrandChange}
                                                options={(brands || []).map(b => ({ value: b.name, label: b.name }))}
                                                allowCreate
                                                pendingLabel={brandPending}
                                            />
                                        </Field>

                                        <Field label="Fornecedor principal" htmlFor="pe-fornecedor" badge={supplierPending && <NewBadge>Será criado</NewBadge>}>
                                            <SearchableSelect
                                                id="pe-fornecedor"
                                                placeholder="Não informado"
                                                value={formData.fornecedor_id}
                                                onChange={handleSupplierChange}
                                                options={(suppliers || []).map(sup => ({ value: sup.id, label: sup.name }))}
                                                allowCreate
                                                pendingLabel={supplierPending}
                                            />
                                        </Field>
                                    </div>
                                </Section>

                                <Section icon={DollarSign} title="Preço e estoque">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-4">
                                        <Field label="Preço de venda" htmlFor="pe-valor" required>
                                            <div className="relative">
                                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400 pointer-events-none">R$</span>
                                                <input
                                                    id="pe-valor"
                                                    required
                                                    type="number"
                                                    inputMode="decimal"
                                                    min="0"
                                                    step="0.01"
                                                    name="valor"
                                                    value={formData.valor}
                                                    onChange={handleChange}
                                                    className={`${fieldBase} pl-10 font-mono tabular-nums`}
                                                    placeholder="0,00"
                                                />
                                            </div>
                                        </Field>

                                        <Field label="Estoque atual" htmlFor="pe-estoque" required>
                                            <NumberStepper
                                                id="pe-estoque"
                                                name="quantidade_estoque"
                                                label="estoque atual"
                                                required
                                                value={formData.quantidade_estoque}
                                                onChange={(v) => set({ quantidade_estoque: v })}
                                            />
                                        </Field>

                                        {infiniteStockMode ? (
                                            <div className="sm:col-span-2 flex items-center gap-2.5 px-3 py-2.5 bg-blue-50 rounded-xl">
                                                <InfinityIcon className="w-4 h-4 text-blue-500 shrink-0" />
                                                <span className="text-xs text-blue-700 font-medium">Modo estoque infinito ativo: alertas de mínimo e máximo desligados.</span>
                                            </div>
                                        ) : (
                                            <>
                                                <Field label="Estoque mínimo" htmlFor="pe-min" hint="Abaixo disso, entra na lista de reposição.">
                                                    <NumberStepper
                                                        id="pe-min"
                                                        name="estoque_minimo"
                                                        label="estoque mínimo"
                                                        value={formData.estoque_minimo}
                                                        onChange={(v) => set({ estoque_minimo: v })}
                                                    />
                                                </Field>
                                                <Field label="Estoque máximo" htmlFor="pe-max" hint="Base da sugestão de compra." error={stockRangeError}>
                                                    <NumberStepper
                                                        id="pe-max"
                                                        name="estoque_maximo"
                                                        label="estoque máximo"
                                                        value={formData.estoque_maximo}
                                                        onChange={(v) => set({ estoque_maximo: v })}
                                                    />
                                                </Field>
                                            </>
                                        )}
                                    </div>
                                </Section>

                                <Section
                                    icon={Layers}
                                    title="Motos compatíveis"
                                    description={selectedModels.length ? `${selectedModels.length} selecionada${selectedModels.length > 1 ? 's' : ''}` : 'Toque para marcar os modelos.'}
                                    aside={selectedModels.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => set({ modelos_compativeis: [] })}
                                            className="text-xs font-semibold text-primary hover:text-primary/80 h-8 px-2 -mr-2 rounded-lg"
                                        >
                                            Limpar
                                        </button>
                                    )}
                                >
                                    <ModelChips models={motorcycleModels || []} selected={selectedModels} onToggle={handleModelToggle} />
                                </Section>

                                <Section icon={Eye} title="Detalhes e visibilidade">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-4">
                                        <Field label="Ano / período" htmlFor="pe-ano">
                                            <input
                                                id="pe-ano"
                                                name="identificacao_ano"
                                                value={formData.identificacao_ano}
                                                onChange={handleChange}
                                                className={fieldBase}
                                                placeholder="Ex: 2018-2022"
                                            />
                                        </Field>
                                        <Field label="Imagem (URL)" htmlFor="pe-img">
                                            <div className="flex gap-2">
                                                <input
                                                    id="pe-img"
                                                    name="image_url"
                                                    type="url"
                                                    inputMode="url"
                                                    value={formData.image_url}
                                                    onChange={handleChange}
                                                    className={`${fieldBase} min-w-0`}
                                                    placeholder="https://..."
                                                />
                                                <ImagePreview url={formData.image_url} />
                                            </div>
                                        </Field>
                                    </div>
                                    <div className="border-t border-gray-100 mt-5 pt-4">
                                        <ToggleRow
                                            checked={formData.ativo}
                                            onChange={(val) => set({ ativo: val })}
                                            label="Visível no catálogo"
                                            description="Aparece no catálogo e no PDV."
                                            offDescription="Oculta: não aparece nas vendas."
                                        />
                                    </div>
                                </Section>
                            </form>
                        </div>

                        {/* Footer */}
                        <div className="shrink-0 px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:py-4 border-t border-gray-100 bg-white flex gap-2 sm:gap-3 sm:justify-end">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="h-12 sm:h-11 px-5 text-sm font-semibold text-text-dim bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                form="part-form"
                                disabled={saving}
                                className="flex-1 sm:flex-none h-12 sm:h-11 px-6 text-sm font-semibold text-white bg-primary hover:bg-[#E63900] active:scale-[0.98] rounded-xl transition shadow-sm shadow-primary/20 flex items-center justify-center gap-2 disabled:opacity-70"
                            >
                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                {saving ? 'Salvando...' : initialData ? 'Salvar alterações' : 'Cadastrar peça'}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default PartEditorModal;
