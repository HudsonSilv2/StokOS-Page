/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const StoreContext = createContext();

export function StoreProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [store, setStore] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    // Set when the logged user has no store linked (or the store can't be read).
    // We never fall back to "some other store": that would leak tenant data.
    const [storeError, setStoreError] = useState(null);

    useEffect(() => {
        let mounted = true;

        const initialize = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (mounted) {
                    setUser(session?.user || null);
                }
            } catch (err) {
                console.error("StoreContext: Init error", err);
            } finally {
                if (mounted) setIsLoading(false);
            }
        };

        initialize();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (mounted) {
                setUser(session?.user || null);
                if (!session?.user) setProfile(null);
                setIsLoading(false);
            }
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    // Separated fetch for Store Data to avoid blocking Init
    useEffect(() => {
        if (user) {
            fetchStoreData(user.id);
        } else {
            setStore(null);
            setStoreError(null);
        }
    }, [user]);

    const fetchStoreData = async (userId) => {
        if (!userId) return;
        try {
            // 1. Get Profile
            const { data: profileData, error: pErr } = await supabase
                .from('profiles')
                .select('store_id, role, full_name')
                .eq('id', userId)
                .maybeSingle();

            if (pErr) {
                console.error("StoreContext: Profile fetch error", pErr);
            }

            // 2. Get Store. No fallback: a user without a linked store gets no data.
            let activeStore = null;
            let error = null;
            const storeId = profileData?.store_id;

            if (profileData?.role === 'super_admin' && !storeId) {
                const { data: firstStore, error: sErr } = await supabase.from('stores').select('*').limit(1).maybeSingle();
                if (sErr || !firstStore) error = 'Nenhuma loja disponível para o administrador.';
                else activeStore = { ...firstStore, isGlobalAdmin: true };
            } else if (storeId) {
                const { data: storeData, error: sErr } = await supabase.from('stores').select('*').eq('id', storeId).maybeSingle();
                if (sErr || !storeData) error = 'Não foi possível carregar a loja vinculada à sua conta.';
                else activeStore = storeData;
            } else {
                error = 'Sua conta não está vinculada a nenhuma loja. Fale com o administrador.';
            }

            setProfile(profileData || { full_name: 'Usuário' });
            setStore(activeStore);
            setStoreError(error);
        } catch (error) {
            console.error('StoreContext: fetchStoreData exception', error);
        } finally {
            setIsLoading(false);
        }
    };

    const login = async (email, password) => {
        setIsLoading(true);
        try {
            const result = await supabase.auth.signInWithPassword({ email, password });
            return result;
        } finally {
            setIsLoading(false);
        }
    };

    const loginWithMagicLink = async (email) => {
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                emailRedirectTo: window.location.origin,
                // Never self-register via magic link: accounts are created by the admin.
                shouldCreateUser: false,
            }
        });
        return { error };
    };

    const logout = async () => {
        await supabase.auth.signOut();
        localStorage.removeItem('stokos_auth');
    };

    return (
        <StoreContext.Provider value={{ user, profile, store, storeError, isLoading, login, logout, loginWithMagicLink }}>
            {children}
        </StoreContext.Provider>
    );
}

export function useStore() {
    const context = useContext(StoreContext);
    if (context === undefined) {
        throw new Error('useStore must be used within a StoreProvider');
    }
    return context;
}
