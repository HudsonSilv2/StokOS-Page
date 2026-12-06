import React from 'react';
import { labelClass } from './styles';

/** Rótulo + campo + dica opcional. `badge` aparece ao lado do rótulo. */
const Field = ({ label, htmlFor, required, badge, hint, error, className = '', children }) => (
    <div className={className}>
        {label && (
            <label htmlFor={htmlFor} className={`${labelClass} flex items-center gap-2`}>
                <span>
                    {label}
                    {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
                </span>
                {badge}
            </label>
        )}
        {children}
        {error ? (
            <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">{error}</p>
        ) : hint ? (
            <p className="mt-1.5 text-xs text-gray-400">{hint}</p>
        ) : null}
    </div>
);

export const NewBadge = ({ children }) => (
    <span className="text-[10px] font-bold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
        {children}
    </span>
);

export default Field;
