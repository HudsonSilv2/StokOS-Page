import React from 'react';

/** Linha inteira clicável com switch à direita. */
const ToggleRow = ({ checked, onChange, label, description, offDescription }) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="w-full flex items-center justify-between gap-4 text-left rounded-xl -m-1 p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
    >
        <span className="flex flex-col">
            <span className="text-sm font-semibold text-text-dark">{label}</span>
            <span className={`text-xs mt-0.5 transition-colors ${checked ? 'text-gray-500' : 'text-red-600 font-medium'}`}>
                {checked ? description : offDescription}
            </span>
        </span>
        <span
            aria-hidden="true"
            className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors duration-200 ${checked ? 'bg-emerald-500' : 'bg-gray-300'}`}
        >
            <span className={`inline-block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-[22px]' : 'translate-x-[2px]'}`} />
        </span>
    </button>
);

export default ToggleRow;
