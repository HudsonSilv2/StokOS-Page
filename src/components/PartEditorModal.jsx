import React, { useState, useEffect } from 'react';
import { X, Save, Box } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const PartEditorModal = ({ isOpen, onClose, onSave, initialData }) => {
    const { categories, suppliers, motorcycleModels, brands } = useSettings();
    const [formData, setFormData] = useState({
        categoria: '',
        subcategoria: '',
        nome: '',
        marca: '',
        fornecedor_id: '',
        modelos_compativeis: [],
        valor: '',
        quantidade_estoque: '',
        estoque_minimo: '',
        estoque_maximo: '',
        image_url: '',
        identificacao_ano: '',
        is_hidden: false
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
                    estoque_minimo: initialData.estoque_minimo || '',
                    estoque_maximo: initialData.estoque_maximo || '',
                    is_hidden: initialData.is_hidden || false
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
                    estoque_minimo: '',
                    estoque_maximo: '',
                    identificacao_ano: '',
                    is_hidden: false
                });
            }
        }, 0);
        return () => clearTimeout(timer);
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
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

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            ...formData,
            valor: Math.max(0, parseFloat(formData.valor) || 0),
            quantidade_estoque: Math.max(0, parseInt(formData.quantidade_estoque, 10) || 0),
            estoque_minimo: Math.max(0, parseInt(formData.estoque_minimo || 0, 10)),
            estoque_maximo: Math.max(0, parseInt(formData.estoque_maximo || 0, 10)),
            // if fornecedor_id is empty, send null so Supabase FK doesn't break
            fornecedor_id: formData.fornecedor_id || null
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-gray-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white sm:rounded-xl shadow-xl w-full max-w-2xl h-full sm:h-auto overflow-hidden flex flex-col max-h-full sm:max-h-[90vh]">
                <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        <Box className="w-5 h-5 text-gray-400" />
                        {initialData ? 'Editar Cadastro de Peça' : 'Nova Peça para Catálogo'}
                    </h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-lg transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto">
                    <form id="part-form" onSubmit={handleSubmit} className="space-y-6">

                        {/* Tópicos e Identificação */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Categoria *</label>
                                <select required name="categoria" value={formData.categoria} onChange={(e) => { setFormData(prev => ({ ...prev, categoria: e.target.value, subcategoria: '' })); }} className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm">
                                    <option value="">Selecione...</option>
                                    {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Subcategoria</label>
                                <select name="subcategoria" value={formData.subcategoria} onChange={handleChange} disabled={!formData.categoria} className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm disabled:opacity-50">
                                    <option value="">Selecione...</option>
                                    {categories.find(c => c.name === formData.categoria)?.subcategories.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Nome do Produto *</label>
                                <input required name="nome" value={formData.nome} onChange={handleChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" placeholder="Ex: Pneu Traseiro 90/90" />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Marca / Fabricante</label>
                                <select name="marca" value={formData.marca} onChange={handleChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm">
                                    <option value="">Genérica / S/ Marca</option>
                                    {brands?.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Fornec. Principal</label>
                                <select name="fornecedor_id" value={formData.fornecedor_id} onChange={handleChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm">
                                    <option value="">Livre / Desconhecido</option>
                                    {suppliers?.map(sup => <option key={sup.id} value={sup.id}>{sup.name}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">URL da Imagem do Produto</label>
                                <input name="image_url" value={formData.image_url} onChange={handleChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" placeholder="Ex: https://.../minhafoto.png" />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Ano de Identificação (Opcional)</label>
                                <input name="identificacao_ano" value={formData.identificacao_ano} onChange={handleChange} className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm" placeholder="Ex: 2018-2022" />
                            </div>
                        </div>

                        {/* Ocultar Produto */}
                        <div className="flex items-center gap-3 bg-red-50 p-4 rounded-xl border border-red-100">
                            <input 
                                type="checkbox" 
                                id="is_hidden" 
                                name="is_hidden" 
                                checked={formData.is_hidden} 
                                onChange={handleChange} 
                                className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                            />
                            <div className="flex flex-col">
                                <label htmlFor="is_hidden" className="text-sm font-bold text-red-900 cursor-pointer">Ocultar Produto do Catálogo</label>
                                <span className="text-[10px] text-red-700 uppercase tracking-widest font-semibold">O item não aparecerá nas vendas, apenas no inventário para edição.</span>
                            </div>
                        </div>

                        {/* Modelos de Motos (Multiselect) */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Compatibilidade (Motos)</label>
                            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-32 overflow-y-auto flex flex-wrap gap-2">
                                {motorcycleModels.length === 0 ? (
                                    <span className="text-gray-400 text-sm py-1">Nenhum modelo cadastrado. Adicione em Configurações Base.</span>
                                ) : (
                                    motorcycleModels.map(mod => {
                                        const isSelected = (formData.modelos_compativeis || []).includes(mod.name);
                                        return (
                                            <button
                                                key={mod.id}
                                                type="button"
                                                onClick={() => handleModelToggle(mod.name)}
                                                className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors border ${isSelected ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}
                                            >
                                                {mod.name}
                                            </button>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Financeiro e Estoque Expandido */}
                        <div className="pt-2 border-t border-gray-100">
                            <h3 className="text-sm font-bold text-gray-900 mb-3">Estoque e Finanças</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">Preço de Venda (R$) *</label>
                                    <input required type="number" min="0" step="0.01" name="valor" value={formData.valor} onChange={handleChange} className="w-full px-4 py-2 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] text-sm" placeholder="0.00" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">Atual *</label>
                                    <input required type="number" min="0" name="quantidade_estoque" value={formData.quantidade_estoque} onChange={handleChange} className="w-full px-4 py-2 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] text-sm" placeholder="0" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">Mínimo</label>
                                    <input type="number" min="0" name="estoque_minimo" value={formData.estoque_minimo} onChange={handleChange} className="w-full px-4 py-2 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] text-sm" placeholder="0" />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">Máximo</label>
                                    <input type="number" min="0" name="estoque_maximo" value={formData.estoque_maximo} onChange={handleChange} className="w-full px-4 py-2 font-mono bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] text-sm" placeholder="0" />
                                </div>
                            </div>
                        </div>

                    </form>
                </div>

                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3 rounded-b-xl">
                    <button type="button" onClick={onClose} className="px-5 py-2 font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors text-sm">
                        Cancelar
                    </button>
                    <button type="submit" form="part-form" className="px-5 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-lg transition-all text-sm flex items-center gap-2">
                        <Save className="w-4 h-4" />
                        Salvar Peça no Banco
                    </button>
                </div>

            </div>
        </div>
    );
};

export default PartEditorModal;
