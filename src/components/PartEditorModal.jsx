import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const PartEditorModal = ({ isOpen, onClose, onSave, initialData }) => {
    const { categories } = useSettings();
    const [formData, setFormData] = useState({
        categoria: '',
        subcategoria: '',
        marca: '',
        fornecedor: '',
        valor: '',
        quantidade_estoque: ''
    });

    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                subcategoria: initialData.subcategoria || '',
            });
        } else {
            setFormData({
                categoria: '',
                subcategoria: '',
                marca: '',
                fornecedor: '',
                valor: '',
                quantidade_estoque: ''
            });
        }
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            ...formData,
            valor: parseFloat(formData.valor),
            quantidade_estoque: parseInt(formData.quantidade_estoque, 10)
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                    <h2 className="text-xl font-bold text-gray-800">
                        {initialData ? 'Editar Peça' : 'Nova Peça'}
                    </h2>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-lg transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto">
                    <form id="part-form" onSubmit={handleSubmit} className="space-y-4">

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Categoria *</label>
                                <select
                                    required
                                    name="categoria"
                                    value={formData.categoria}
                                    onChange={(e) => {
                                        const { name, value } = e.target;
                                        setFormData(prev => ({ ...prev, [name]: value, subcategoria: '' }));
                                    }}
                                    className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-gray-900"
                                >
                                    <option value="">Selecione...</option>
                                    {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Subcategoria</label>
                                <select
                                    name="subcategoria"
                                    value={formData.subcategoria}
                                    onChange={handleChange}
                                    disabled={!formData.categoria}
                                    className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm text-gray-900 disabled:opacity-50"
                                >
                                    <option value="">Selecione...</option>
                                    {categories.find(c => c.name === formData.categoria)?.subcategories.map(s => (
                                        <option key={s} value={s}>{s}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Nome / Marca *</label>
                            <input
                                required
                                name="marca"
                                value={formData.marca}
                                onChange={handleChange}
                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                                placeholder="Nome do produto"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Fornecedor</label>
                            <input
                                name="fornecedor"
                                value={formData.fornecedor}
                                onChange={handleChange}
                                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                                placeholder="Distribuidora"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Custo (R$) *</label>
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    name="valor"
                                    value={formData.valor}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                                    placeholder="0.00"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Estoque *</label>
                                <input
                                    required
                                    type="number"
                                    name="quantidade_estoque"
                                    value={formData.quantidade_estoque}
                                    onChange={handleChange}
                                    className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-sm"
                                    placeholder="0"
                                />
                            </div>
                        </div>

                    </form>
                </div>

                <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3 rounded-b-xl">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors text-sm"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        form="part-form"
                        className="px-5 py-2 font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-lg transition-all text-sm flex items-center gap-2"
                    >
                        <Save className="w-4 h-4" />
                        Salvar Peça
                    </button>
                </div>

            </div>
        </div>
    );
};

export default PartEditorModal;
