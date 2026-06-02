/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

import { useStore } from './StoreContext';

const SettingsContext = createContext();

export function SettingsProvider({ children }) {
    const { store } = useStore();
    const [privacyMode, setPrivacyMode] = useState(() => localStorage.getItem('privacyMode') === 'true');

    // Infinite Stock Mode (bypasses stock validation)
    const [infiniteStockMode, setInfiniteStockMode] = useState(() => localStorage.getItem('infiniteStockMode') === 'true');

    // Legacy Custom categories state
    const [categories, setCategories] = useState(() => {
        try {
            const saved = localStorage.getItem('categories');
            if (saved) return JSON.parse(saved);
        } catch (e) {
            console.error("Error parsing categories from localStorage:", e);
        }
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

    // Relational V3 states
    const [suppliers, setSuppliers] = useState([]);
    const [motorcycleModels, setMotorcycleModels] = useState([]);
    const [brands, setBrands] = useState([]);
    const [services, setServices] = useState([]);

    useEffect(() => {
        if (!store) return;
        // Fetch relational metadata on boot
        const fetchRelations = async () => {
            const [
                { data: supData, error: supErr },
                { data: modData, error: modErr },
                { data: brandData, error: brandErr },
                { data: serData, error: serErr }
            ] = await Promise.all([
                supabase.from('suppliers').select('*').eq('store_id', store.id).order('name'),
                supabase.from('motorcycle_models').select('*').eq('store_id', store.id).order('name'),
                supabase.from('marcas').select('*').eq('store_id', store.id).order('name'),
                supabase.from('services').select('*').eq('store_id', store.id).order('name')
            ]);

            if (supData && !supErr) setSuppliers(supData);
            if (modData && !modErr) setMotorcycleModels(modData);
            if (brandData && !brandErr) setBrands(brandData);
            if (serData && !serErr) setServices(serData);
        };
        fetchRelations();
    }, [store]);

    // Ensure dark mode is forcibly disabled for all legacy cached users
    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('dark');
        localStorage.removeItem('theme');
    }, []);

    // Persist privacy and infinite stock mode
    useEffect(() => {
        localStorage.setItem('privacyMode', privacyMode.toString());
    }, [privacyMode]);

    useEffect(() => {
        localStorage.setItem('infiniteStockMode', infiniteStockMode.toString());
    }, [infiniteStockMode]);

    // Persist categories
    useEffect(() => {
        localStorage.setItem('categories', JSON.stringify(categories));
    }, [categories]);

    const togglePrivacy = () => setPrivacyMode(prev => !prev);
    const toggleInfiniteStock = () => setInfiniteStockMode(prev => !prev);

    // --- Legacy Categories Methods ---
    const addCategory = (categoryName) => {
        if (!categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase())) {
            setCategories([...categories, { name: categoryName, subcategories: [] }]);
        }
    };
    const removeCategory = (categoryName) => setCategories(categories.filter(c => c.name !== categoryName));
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

    // --- Relational Methods (Supabase) ---
    const addSupplier = async (name) => {
        if (!store) return null;
        const { data, error } = await supabase.from('suppliers').insert([{ name, store_id: store.id }]).select();
        if (data && !error) {
            setSuppliers(prev => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
            return data[0]; // return created record so callers can access generated ID
        }
        return null;
    };
    const removeSupplier = async (id) => {
        const { error } = await supabase.from('suppliers').delete().eq('id', id);
        if (!error) setSuppliers(prev => prev.filter(s => s.id !== id));
    };

    const addMotorcycleModel = async (name) => {
        if (!store) return;
        const { data, error } = await supabase.from('motorcycle_models').insert([{ name, store_id: store.id }]).select();
        if (data && !error) setMotorcycleModels(prev => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
    };
    const removeMotorcycleModel = async (id) => {
        const { error } = await supabase.from('motorcycle_models').delete().eq('id', id);
        if (!error) setMotorcycleModels(prev => prev.filter(s => s.id !== id));
    };

    const addBrand = async (name) => {
        if (!store) return;
        const { data, error } = await supabase.from('marcas').insert([{ name, store_id: store.id }]).select();
        if (data && !error) setBrands(prev => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
    };
    const removeBrand = async (id) => {
        const { error } = await supabase.from('marcas').delete().eq('id', id);
        if (!error) setBrands(prev => prev.filter(s => s.id !== id));
    };

    const addService = async (name, basePrice) => {
        if (!store) return;
        const upperName = name.toUpperCase();
        const price = Math.max(0, basePrice);
        const { data, error } = await supabase.from('services').insert([{ name: upperName, base_price: price, store_id: store.id }]).select();
        if (data && !error) setServices(prev => [...prev, data[0]].sort((a, b) => a.name.localeCompare(b.name)));
        return { data, error };
    };

    const removeService = async (id) => {
        const { error } = await supabase.from('services').delete().eq('id', id);
        if (!error) setServices(prev => prev.filter(s => s.id !== id));
        return { error };
    };

    const updateService = async (id, updates) => {
        const finalUpdates = { ...updates };
        if (finalUpdates.name) finalUpdates.name = finalUpdates.name.toUpperCase();
        if (finalUpdates.base_price !== undefined) finalUpdates.base_price = Math.max(0, finalUpdates.base_price);

        const { data, error } = await supabase.from('services').update(finalUpdates).eq('id', id).select();
        if (data && !error) {
            setServices(prev => prev.map(s => s.id === id ? data[0] : s).sort((a, b) => a.name.localeCompare(b.name)));
        }
        return { data, error };
    };

    return (
        <SettingsContext.Provider value={{
            privacyMode, togglePrivacy,
            infiniteStockMode, toggleInfiniteStock,
            categories, addCategory, removeCategory, addSubcategory, removeSubcategory,
            suppliers, addSupplier, removeSupplier,
            motorcycleModels, addMotorcycleModel, removeMotorcycleModel,
            brands, addBrand, removeBrand,
            services, addService, removeService, updateService
        }}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
