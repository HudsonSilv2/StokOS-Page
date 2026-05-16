import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, ChevronRight, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';

const SystemAlerts = () => {
    const { store, isInfiniteMode } = useStore();
    const [lowStockCount, setLowStockCount] = useState(0);
    const [isVisible, setIsVisible] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!store || isInfiniteMode) return;

        const checkStock = async () => {
            const { data } = await supabase
                .from('parts')
                .select('quantidade_estoque, estoque_minimo, ativo')
                .eq('store_id', store.id)
                .eq('ativo', true);

            if (data) {
                const lowStock = data.filter(item =>
                    parseInt(item.quantidade_estoque || 0) < (item.estoque_minimo || 1)
                ).length;

                setLowStockCount(lowStock);
                if (lowStock > 0) setIsVisible(true);
            }
        };

        checkStock();

        // Real-time subscription
        const channel = supabase
            .channel('parts-stock-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'parts',
                    filter: `store_id=eq.${store.id}`
                },
                () => {
                    checkStock(); // Re-run check when anything changes
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [store, isInfiniteMode]);

    if (!store || isInfiniteMode || !isVisible || lowStockCount === 0) return null;

    return (
        <AnimatePresence>
            {isVisible && lowStockCount > 0 && (
                <motion.div
                    initial={{ x: -100, opacity: 0, scale: 0.9 }}
                    animate={{ x: 0, opacity: 1, scale: 1 }}
                    exit={{ x: -100, opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="fixed bottom-24 left-6 z-[100] w-[calc(100%-3rem)] max-w-sm"
                >
                    <div className="bg-white/90 backdrop-blur-xl border border-amber-100 p-4 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] flex items-center gap-4 relative overflow-hidden group">
                        {/* Indicador lateral de status */}
                        <div className="absolute left-0 top-0 w-1.5 h-full bg-amber-500"></div>

                        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 shrink-0 border border-amber-100 group-hover:scale-110 transition-transform">
                            <AlertTriangle className="w-6 h-6 animate-pulse" />
                        </div>

                        <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-0.5">Alerta de Estoque</p>
                            <p className="text-xs font-bold text-gray-800 leading-tight">
                                <span className="text-amber-700 font-black">{lowStockCount} itens</span> críticos aguardando reposição.
                            </p>
                            <button
                                onClick={() => navigate('/shopping-list')}
                                className="mt-2 text-[10px] font-black text-blue-600 hover:text-blue-700 flex items-center gap-1 uppercase tracking-tighter transition-colors"
                            >
                                Ver lista de compras
                                <ChevronRight className="w-3 h-3" />
                            </button>
                        </div>

                        <motion.button
                            onClick={() => setIsVisible(false)}
                            className="p-1.5 bg-gray-50 text-gray-400 hover:text-gray-600 rounded-xl border border-gray-100 transition-all"
                        >
                            <X className="w-4 h-4" />
                        </motion.button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default SystemAlerts;
