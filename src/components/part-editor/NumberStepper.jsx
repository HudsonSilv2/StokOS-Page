import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { fieldBase } from './styles';

/** Campo inteiro com botões − e + (alvos de 44px para toque). */
const NumberStepper = ({ id, name, value, onChange, min = 0, required, placeholder = '0', label }) => {
    const current = parseInt(value, 10);
    const safe = Number.isNaN(current) ? 0 : current;

    const set = (next) => onChange(String(Math.max(min, next)));

    return (
        <div className="flex items-stretch gap-1.5">
            <button
                type="button"
                onClick={() => set(safe - 1)}
                disabled={safe <= min}
                aria-label={`Diminuir ${label}`}
                className="w-11 h-11 shrink-0 rounded-xl border border-gray-200 bg-white text-gray-500 flex items-center justify-center hover:border-gray-300 hover:text-text-dark active:scale-95 transition disabled:opacity-40 disabled:pointer-events-none"
            >
                <Minus className="w-4 h-4" />
            </button>
            <input
                id={id}
                name={name}
                type="number"
                inputMode="numeric"
                min={min}
                step="1"
                required={required}
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(e.target.value)}
                className={`${fieldBase} text-center font-mono tabular-nums px-2 min-w-0`}
            />
            <button
                type="button"
                onClick={() => set(safe + 1)}
                aria-label={`Aumentar ${label}`}
                className="w-11 h-11 shrink-0 rounded-xl border border-gray-200 bg-white text-gray-500 flex items-center justify-center hover:border-gray-300 hover:text-text-dark active:scale-95 transition"
            >
                <Plus className="w-4 h-4" />
            </button>
        </div>
    );
};

export default NumberStepper;
