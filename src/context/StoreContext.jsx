/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const StoreContext = createContext();

export function StoreProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [store, setStore] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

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
                .single();

            if (pErr) {
                console.error("StoreContext: Profile fetch error", pErr);
                return;
            }

            // 2. Get Store
            let activeStore = null;
            if (profileData.role === 'super_admin' && !profileData.store_id) {
                const { data: firstStore } = await supabase.from('stores').select('*').limit(1).single();
                activeStore = { ...firstStore, isGlobalAdmin: true };
            } else if (profileData.store_id) {
                const { data: storeData } = await supabase.from('stores').select('*').eq('id', profileData.store_id).single();
                activeStore = storeData;
            }

            setProfile(profileData);
            setStore(activeStore);
        } catch (error) {
            console.error('StoreContext: fetchStoreData exception', error);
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
            }
        });
        return { error };
    };

    const logout = async () => {
        await supabase.auth.signOut();
        localStorage.removeItem('stokos_auth');
    };

    return (
        <StoreContext.Provider value={{ user, profile, store, isLoading, login, logout, loginWithMagicLink }}>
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
