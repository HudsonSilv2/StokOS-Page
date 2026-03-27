import React from 'react';
import { Link } from 'react-router-dom';
import { Package, User } from 'lucide-react';

import { useStore } from '../context/StoreContext';

const Header = () => {
    const { store, profile } = useStore();
    return (
        <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border-b border-gray-200/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-center">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-white border border-gray-100 p-1.5 rounded-xl group-hover:scale-105 shadow-sm transition-transform duration-300">
                        <img src={"https://qmknlcsxnyeqmfjlnhml.supabase.co/storage/v1/object/public/stokos-images/stokos_icon.png"} alt="StokOS Logo" className="w-6 h-6 object-contain rounded-md" />
                    </div>
                    <img
                        src={store?.logo_url || "https://qmknlcsxnyeqmfjlnhml.supabase.co/storage/v1/object/public/stokos-images/ailtonmotopecas.png"}
                        alt={store?.name || "StokOS"}
                        className="h-10 w-auto object-contain"
                    />
                </Link>

                {profile && (
                    <div className="absolute right-4 md:right-8 flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
                        <div className="bg-white p-1 rounded-full shadow-sm">
                            <User className="w-4 h-4 text-[#FF3F00]" />
                        </div>
                        <span className="text-sm font-medium text-gray-700 hidden sm:inline">
                            {profile.full_name || 'Usuário'}
                        </span>
                    </div>
                )}
            </div>
        </header>
    );
}

export default Header;
