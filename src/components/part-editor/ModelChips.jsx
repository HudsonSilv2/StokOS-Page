import React, { useState } from 'react';
import { Search, Check } from 'lucide-react';

const SEARCH_THRESHOLD = 8;

/** Seleção múltipla de modelos de moto em chips, com busca quando a lista é grande. */
const ModelChips = ({ models, selected, onToggle }) => {
    const [query, setQuery] = useState('');

    if (models.length === 0) {
        return <p className="text-sm text-gray-400">Nenhum modelo cadastrado. Adicione em Configurações.</p>;
    }

    const term = query.trim().toLowerCase();
    const visible = term ? models.filter(m => m.name.toLowerCase().includes(term)) : models;

    return (
        <div className="space-y-3">
            {models.length > SEARCH_THRESHOLD && (
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        aria-label="Filtrar modelos"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Filtrar modelos..."
                        className="w-full h-10 pl-9 pr-3 text-base sm:text-sm bg-background border border-transparent rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/15 focus:bg-white focus:border-primary placeholder:text-gray-400"
                    />
                </div>
            )}

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto overscroll-contain -m-0.5 p-0.5">
                {visible.length === 0 && <p className="text-sm text-gray-400 py-1">Nenhum modelo encontrado.</p>}
                {visible.map(mod => {
                    const isSelected = selected.includes(mod.name);
                    return (
                        <button
                            key={mod.id ?? mod.name}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onToggle(mod.name)}
                            className={`h-9 px-3 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border transition-colors duration-150 active:scale-[0.97] ${
                                isSelected
                                    ? 'bg-primary/10 text-primary border-primary/40'
                                    : 'bg-white text-text-dim border-gray-200 hover:border-gray-300'
                            }`}
                        >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                            {mod.name}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default ModelChips;
