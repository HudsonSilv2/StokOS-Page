import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';

const SystemAlerts = () => {
    const { store } = useStore();
    const [lowStockCount, setLowStockCount] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!store) return;

        const checkStock = async () => {
            const { data, error } = await supabase
                .from('parts')
                .select('quantidade_estoque, estoque_minimo')
                .eq('store_id', store.id);

            if (data) {
                // Matching ShoppingList logic: strictly less than minimum (defaulting minimum to 1 if not set)
                const lowStock = data.filter(item =>
                    parseInt(item.quantidade_estoque || 0) < (item.estoque_minimo || 1)
                ).length;

                setLowStockCount(lowStock);
                if (lowStock > 0) setIsVisible(true);
            }
        };

        checkStock();
        // Set up a listener for real-time updates if needed, but for now, simple fetch is fine.
    }, [store]);

    if (!isVisible || lowStockCount === 0) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-amber-50 border-b border-amber-100 overflow-hidden"
            >
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center text-amber-600 shrink-0">
                            <AlertTriangle className="w-5 h-5 animate-pulse" />
                        </div>
                        <p className="text-sm font-bold text-amber-900">
                            Atenção: Você tem <span className="text-amber-700 underline font-black">{lowStockCount} itens</span> com estoque crítico ou esgotado.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => navigate('/shopping-list')}
                            className="flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black uppercase tracking-widest rounded-lg transition-all shadow-sm shadow-amber-600/20 active:scale-95"
                        >
                            Ver Lista <ChevronRight className="w-3 h-3" />
                        </button>
                        <button
                            onClick={() => setIsVisible(false)}
                            className="p-1.5 text-amber-400 hover:text-amber-600 transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default SystemAlerts;
