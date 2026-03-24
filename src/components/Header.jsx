import React from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';

const Header = () => {
    return (
        <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border-b border-gray-200/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-center">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-white border border-gray-100 p-1.5 rounded-xl group-hover:scale-105 shadow-sm transition-transform duration-300">
                        <img src="/stokos_icon.png" alt="StokOS Logo" className="w-6 h-6 object-contain" />
                    </div>
                    <span className="font-bold text-xl tracking-tight text-[#1A1A1A]">
                        Stok<span className="text-[#FF3F00]">OS</span>
                    </span>
                </Link>
            </div>
        </header>
    );
};

export default Header;
