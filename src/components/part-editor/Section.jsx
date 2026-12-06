import React from 'react';

/** Bloco do formulário: ícone, título, descrição curta e conteúdo. */
const Section = ({ icon: Icon, title, description, aside, children }) => (
    <section className="bg-white border border-gray-200/70 rounded-2xl p-4 sm:p-5">
        <header className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-start gap-3">
                {Icon && (
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                    </div>
                )}
                <div>
                    <h3 className="text-sm font-bold text-text-dark leading-tight">{title}</h3>
                    {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
                </div>
            </div>
            {aside}
        </header>
        {children}
    </section>
);

export default Section;
