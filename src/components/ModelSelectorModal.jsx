import React, { useEffect, useState } from 'react';
import { X, Search } from 'lucide-react';

const MODELS = [
    'pop', 'traxx', 'biz', 'factor', 'ybr', '50cc', '70cc', 'today', '99', '2000',
    'shineray', 'fan125', 'fan150', 'fan160', 'start125', 'start150', 'start160',
    'titan125', 'titan150', 'titan160', 'xtz', 'xre', 'bross', 'tornado', 'twistter',
    'lander', 'xlr', 'strada'
];

const ModelSelectorModal = ({ isOpen, onClose, onSelect }) => {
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

    const filteredModels = MODELS.filter(m => m.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal Surface */}
            <div className="bg-white w-full sm:w-[500px] sm:rounded-[32px] rounded-t-[32px] h-[85vh] sm:h-auto sm:max-h-[85vh] flex flex-col relative transform transition-all shadow-2xl overflow-hidden animate-slide-up">

                {/* Header */}
                <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
                    <h2 className="text-2xl font-bold text-[#1A1A1A]">Selecione a Moto</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200 transition-colors text-gray-500"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Search Input */}
                <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 sticky top-[73px] z-10">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Buscar modelo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] transition-shadow text-[#1A1A1A] font-medium"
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
                                    key={model}
                                    onClick={() => onSelect(model)}
                                    className="px-4 py-4 bg-white border border-gray-100 rounded-2xl text-left font-semibold text-gray-700 hover:text-[#FF3F00] hover:border-[#FF3F00] hover:bg-orange-50 active:scale-[0.98] transition-all duration-200 capitalize flex items-center justify-between group"
                                >
                                    {model}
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
