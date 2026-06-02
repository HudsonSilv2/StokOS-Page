import React, { useEffect, useState } from 'react';
import { X, Search } from 'lucide-react';

import { useSettings } from '../context/SettingsContext';

const ModelSelectorModal = ({ isOpen, onClose, onSelect }) => {
    const { motorcycleModels } = useSettings();
    const [searchTerm, setSearchTerm] = useState('');

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden'; // Prevent scrolling
        }
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const filteredModels = motorcycleModels.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal Surface */}
            <div className="bg-white w-full sm:max-w-lg sm:rounded-[32px] rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[85vh] flex flex-col relative transform transition-all shadow-2xl overflow-hidden animate-slide-up">

                {/* Header & Search Integrated */}
                <div className="px-6 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-2xl font-black text-gray-900 tracking-tight">Selecione a Moto</h2>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors text-gray-500"
                            aria-label="Close"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500" />
                        <input
                            type="text"
                            placeholder="Buscar modelo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-transparent rounded-2xl focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-gray-900 font-medium placeholder-gray-400"
                        />
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto px-4 py-4 overscroll-contain">
                    {filteredModels.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            Nenhum modelo encontrado.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            {filteredModels.map((model) => (
                                <button
                                    key={model.id}
                                    onClick={() => onSelect(model.name)}
                                    className="px-4 py-4 bg-white border border-gray-100 rounded-2xl text-left font-semibold text-gray-700 hover:text-[#FF3F00] hover:border-[#FF3F00] hover:bg-orange-50 active:scale-[0.98] transition-all duration-200 capitalize flex items-center justify-between group"
                                >
                                    {model.name}
                                    <div className="w-2 h-2 rounded-full bg-[#FF3F00] opacity-0 group-hover:opacity-100 transition-opacity" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ModelSelectorModal;
