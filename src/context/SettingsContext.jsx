import React, { createContext, useContext, useState, useEffect } from 'react';

const SettingsContext = createContext();

export function SettingsProvider({ children }) {
    // Privacy mode
    const [privacyMode, setPrivacyMode] = useState(() => localStorage.getItem('privacyMode') === 'true');

    // Custom categories state
    const [categories, setCategories] = useState(() => {
        const saved = localStorage.getItem('categories');
        if (saved) return JSON.parse(saved);
        return [
            { name: 'Motor', subcategories: ['Pistão', 'Vela', 'Biela', 'Junta'] },
            { name: 'Transmissão', subcategories: ['Corrente', 'Coroa', 'Pinhão'] },
            { name: 'Freios', subcategories: ['Pastilha', 'Disco', 'Fluido', 'Lona'] },
            { name: 'Suspensão', subcategories: ['Amortecedor', 'Retentor', 'Óleo de Bengala'] },
            { name: 'Pneus e Rodas', subcategories: ['Pneu Dianteiro', 'Pneu Traseiro', 'Câmara de Ar', 'Raio'] },
            { name: 'Elétrica', subcategories: ['Bateria', 'Lâmpada', 'Estator', 'Chicote'] },
            { name: 'Carenagem', subcategories: ['Paralama', 'Capa de Banco', 'Retrovisor'] },
            { name: 'Filtros e Lubrificantes', subcategories: ['Óleo de Motor', 'Filtro de Óleo', 'Filtro de Ar'] }
        ];
    });

    // Ensure dark mode is forcibly disabled for all legacy cached users
    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('dark');
        localStorage.removeItem('theme');
    }, []);

    // Persist privacy
    useEffect(() => {
        localStorage.setItem('privacyMode', privacyMode.toString());
    }, [privacyMode]);

    // Persist categories
    useEffect(() => {
        localStorage.setItem('categories', JSON.stringify(categories));
    }, [categories]);

    const togglePrivacy = () => setPrivacyMode(prev => !prev);

    const addCategory = (categoryName) => {
        if (!categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase())) {
            setCategories([...categories, { name: categoryName, subcategories: [] }]);
        }
    };

    const removeCategory = (categoryName) => {
        setCategories(categories.filter(c => c.name !== categoryName));
    };

    const addSubcategory = (categoryName, subcategoryName) => {
        setCategories(categories.map(c => {
            if (c.name === categoryName && !c.subcategories.includes(subcategoryName)) {
                return { ...c, subcategories: [...c.subcategories, subcategoryName] };
            }
            return c;
        }));
    };

    const removeSubcategory = (categoryName, subcategoryName) => {
        setCategories(categories.map(c => {
            if (c.name === categoryName) {
                return { ...c, subcategories: c.subcategories.filter(s => s !== subcategoryName) };
            }
            return c;
        }));
    };

    return (
        <SettingsContext.Provider value={{
            privacyMode, togglePrivacy,
            categories, addCategory, removeCategory, addSubcategory, removeSubcategory
        }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
