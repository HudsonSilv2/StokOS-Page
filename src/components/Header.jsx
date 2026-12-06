import React from 'react';
import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { motion } from 'framer-motion';
import SystemAlerts from './SystemAlerts';

const Header = () => {
    const { profile, user } = useStore();
    // Na tela de login (sem usuário) o cabeçalho some: a tela usa a página inteira.
    if (!user) return null;
    return (
        <>
            <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border-b border-gray-200/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-center">
                    <Link to="/" className="flex items-center group">
                        <div className="bg-white border border-gray-100 p-1.5 rounded-xl group-hover:scale-105 shadow-sm transition-transform duration-300">
                            <img src={"https://qmknlcsxnyeqmfjlnhml.supabase.co/storage/v1/object/public/stokos-images/stokos_icon.png"} alt="StokOS Logo" className="w-6 h-6 object-contain rounded-md" />
                        </div>
                    </Link>

                    {profile && (
                        <div className="absolute right-4 md:right-8 flex items-center gap-2">
                            {/* Profile Button / Popup Toggle */}
                            <div className="relative group/profile">
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => {
                                        const element = document.getElementById('profile-popup');
                                        if (element) element.classList.toggle('hidden');
                                    }}
                                    className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100 hover:border-blue-200 transition-all shadow-sm"
                                >
                                    <div className="bg-white p-1 rounded-full shadow-sm">
                                        <User className="w-4 h-4 text-[#FF3F00]" />
                                    </div>
                                    <span className="text-sm font-medium text-gray-700 hidden sm:inline">
                                        {profile.full_name || 'Usuário'}
                                    </span>
                                </motion.button>

                                {/* Mobile Popup Tooltip */}
                                <div
                                    id="profile-popup"
                                    className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-2xl p-4 hidden animate-in slide-in-from-top-2 z-[60]"
                                >
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-50">
                                            <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                                                <User className="w-4 h-4" />
                                            </div>
                                            <div className="flex flex-col overflow-hidden">
                                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Perfil</span>
                                                <span className="text-xs font-bold text-gray-900 truncate">{profile.full_name || 'Usuário'}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                document.getElementById('profile-popup').classList.add('hidden');
                                                // Handle logout or settings if needed, but the requirement was just the name popup
                                            }}
                                            className="text-left text-[11px] font-bold text-gray-500 hover:text-blue-600 transition-colors uppercase tracking-widest"
                                        >
                                            Fechar
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </header>
            <SystemAlerts />
        </>
    );
}

export default Header;
