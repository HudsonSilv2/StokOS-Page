import React, { useState, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, ChevronDown, Plus, Check, X } from 'lucide-react';
import { NewBadge } from './Field';

/**
 * Select com busca e, opcionalmente, criação de item novo.
 * onChange recebe { type: 'select' | 'create' | 'clear', value?, label? }.
 * Teclado: ↑/↓ navegam, Enter escolhe, Esc fecha.
 */
const SearchableSelect = ({
    id,
    options,
    value,
    onChange,
    placeholder,
    emptyLabel,
    allowCreate = false,
    createHint = 'Será cadastrado ao salvar a peça',
    pendingLabel = '',
    invalid = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const wrapperRef = useRef(null);
    const listRef = useRef(null);
    const listId = useId();
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
        };
        document.addEventListener('mousedown', handler);
        document.addEventListener('touchstart', handler);
        return () => {
            document.removeEventListener('mousedown', handler);
            document.removeEventListener('touchstart', handler);
        };
    }, [isOpen]);

    const selected = options.find(o => o.value === value);
    const isPending = Boolean(pendingLabel) && !value;
    const trimmed = query.trim();
    const filtered = options.filter(o => o.label.toLowerCase().includes(trimmed.toLowerCase()));
    const exactMatch = options.some(o => o.label.toLowerCase() === trimmed.toLowerCase());
    const canCreate = allowCreate && trimmed !== '' && !exactMatch;

    // Itens navegáveis por teclado: opções filtradas + "criar" no fim.
    const entries = [
        ...filtered.map(o => ({ kind: 'option', option: o })),
        ...(canCreate ? [{ kind: 'create' }] : []),
    ];

    const open = () => {
        setQuery('');
        const idx = filtered.findIndex(o => o.value === value);
        setActive(idx >= 0 ? idx : 0);
        setIsOpen(true);
    };

    const choose = (entry) => {
        if (!entry) return;
        if (entry.kind === 'create') onChange({ type: 'create', label: trimmed });
        else onChange({ type: 'select', value: entry.option.value, label: entry.option.label });
        setIsOpen(false);
    };

    const clear = () => {
        onChange({ type: 'clear' });
        setIsOpen(false);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape' && isOpen) {
            e.stopPropagation();
            setIsOpen(false);
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!isOpen) open();
            else setActive(i => Math.min(i + 1, entries.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive(i => Math.max(i - 1, 0));
        } else if (e.key === 'Enter' && isOpen) {
            e.preventDefault();
            choose(entries[active]);
        }
    };

    useEffect(() => {
        if (!isOpen || !listRef.current) return;
        const el = listRef.current.querySelector(`[data-index="${active}"]`);
        el?.scrollIntoView?.({ block: 'nearest' });
    }, [active, isOpen]);

    const shownLabel = isPending ? pendingLabel : selected?.label;
    const hasValue = Boolean(shownLabel);

    return (
        <div ref={wrapperRef} className="relative w-full" onKeyDown={onKeyDown}>
            <button
                id={id}
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-controls={listId}
                onClick={() => (isOpen ? setIsOpen(false) : open())}
                className={`w-full h-11 pl-3.5 pr-2.5 border rounded-xl flex items-center justify-between gap-2 text-base sm:text-sm text-left transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/15 focus-visible:border-primary ${
                    isOpen
                        ? 'bg-white border-primary ring-2 ring-primary/15'
                        : invalid
                            ? 'bg-white border-red-300'
                            : isPending
                                ? 'bg-orange-50 border-orange-300'
                                : 'bg-white border-gray-200 hover:border-gray-300'
                }`}
            >
                <span className={`truncate ${isPending ? 'text-orange-700 font-semibold' : hasValue ? 'text-text-dark font-medium' : 'text-gray-400'}`}>
                    {shownLabel || placeholder}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                    {isPending && <NewBadge>Novo</NewBadge>}
                    {hasValue && <span className="w-7" aria-hidden="true" />}
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
                </span>
            </button>
            {hasValue && (
                <button
                    type="button"
                    aria-label="Limpar seleção"
                    onClick={clear}
                    className="absolute right-8 top-2 w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            )}

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                        transition={{ duration: 0.12, ease: 'easeOut' }}
                        className="absolute z-[60] w-full mt-1.5 bg-white border border-gray-100 rounded-xl shadow-xl shadow-black/10 flex flex-col overflow-hidden"
                    >
                        <div className="p-2 border-b border-gray-50">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                <input
                                    autoFocus
                                    type="text"
                                    aria-label="Pesquisar"
                                    aria-controls={listId}
                                    aria-activedescendant={entries[active] ? `${listId}-${active}` : undefined}
                                    className="w-full h-10 pl-9 pr-3 text-base sm:text-sm bg-background border-none rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/15 text-text-dark placeholder:text-gray-400"
                                    placeholder={allowCreate ? 'Pesquisar ou digitar novo...' : 'Pesquisar...'}
                                    value={query}
                                    onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                                />
                            </div>
                        </div>

                        <ul ref={listRef} id={listId} role="listbox" className="overflow-y-auto overscroll-contain p-1.5 max-h-56">
                            {entries.length === 0 && (
                                <li className="px-3 py-5 text-sm text-gray-400 text-center">
                                    {trimmed ? 'Nenhum resultado' : (emptyLabel || 'Nenhum item cadastrado')}
                                </li>
                            )}
                            {entries.map((entry, i) => {
                                const isActive = i === active;
                                if (entry.kind === 'create') {
                                    return (
                                        <li
                                            key="__create"
                                            id={`${listId}-${i}`}
                                            data-index={i}
                                            role="option"
                                            aria-selected={false}
                                            onMouseEnter={() => setActive(i)}
                                            onClick={() => choose(entry)}
                                            className={`px-3 py-2.5 mt-1 rounded-lg cursor-pointer flex items-center gap-3 border-t border-gray-50 ${isActive ? 'bg-primary/5' : ''}`}
                                        >
                                            <span className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
                                                <Plus className="w-3.5 h-3.5 text-white" />
                                            </span>
                                            <span>
                                                <span className="block text-sm font-bold text-gray-900 leading-tight">Criar "{trimmed}"</span>
                                                <span className="block text-[11px] text-gray-400 mt-0.5">{createHint}</span>
                                            </span>
                                        </li>
                                    );
                                }
                                const isSelected = entry.option.value === value;
                                return (
                                    <li
                                        key={entry.option.value}
                                        id={`${listId}-${i}`}
                                        data-index={i}
                                        role="option"
                                        aria-selected={isSelected}
                                        onMouseEnter={() => setActive(i)}
                                        onClick={() => choose(entry)}
                                        className={`px-3 py-2.5 text-sm rounded-lg cursor-pointer flex items-center justify-between gap-2 ${
                                            isSelected ? 'text-primary font-semibold' : 'text-text-dark'
                                        } ${isActive ? 'bg-gray-100' : ''}`}
                                    >
                                        <span className="truncate">{entry.option.label}</span>
                                        {isSelected && <Check className="w-4 h-4 text-primary shrink-0" />}
                                    </li>
                                );
                            })}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SearchableSelect;
