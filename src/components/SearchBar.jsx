import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';

const SearchBar = ({ onSearch }) => {
    const [value, setValue] = useState('');

    // Debouncing search
    useEffect(() => {
        const timer = setTimeout(() => {
            onSearch(value);
        }, 400); // 400ms delay

        return () => clearTimeout(timer);
    }, [value, onSearch]);

    return (
        <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400 group-focus-within:text-[#FF3F00] transition-colors" />
            </div>
            <input
                type="text"
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FF3F00]/20 focus:border-[#FF3F00] sm:text-sm transition-all shadow-sm group-hover:shadow text-gray-900 font-medium"
                placeholder="Buscar por marca, fabricante..."
                value={value}
                onChange={(e) => setValue(e.target.value)}
            />
        </div>
    );
};

export default SearchBar;
