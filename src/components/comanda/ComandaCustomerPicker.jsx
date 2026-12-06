import React from 'react';
import { X, Plus, User } from 'lucide-react';

/** Busca/seleção de cliente (cria novo ao finalizar). Extraído do ComandaModal sem mudança visual. */
const ComandaCustomerPicker = ({ selectedCustomer, setSelectedCustomer, customerSearch, setCustomerSearch, showCustomerResults, setShowCustomerResults, customers }) => {
    return (
        <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                    <User className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Identificação</span>
                    <h3 className="text-sm font-black text-gray-900">Vínculo de Cliente</h3>
                </div>
            </div>
            <div className="relative">
                <input
                    type="text"
                    placeholder="Buscar cliente cadastrado..."
                    value={selectedCustomer ? selectedCustomer.name : customerSearch}
                    onChange={(e) => {
                        setCustomerSearch(e.target.value);
                        setSelectedCustomer(null);
                        setShowCustomerResults(true);
                    }}
                    onFocus={() => setShowCustomerResults(true)}
                    className={`w-full px-4 py-3 bg-white border rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm font-bold transition-all ${selectedCustomer ? 'border-blue-200 bg-blue-50/10 text-blue-700' : 'border-gray-200 text-gray-900'}`}
                />
                {selectedCustomer && (
                    <button
                        onClick={() => { setSelectedCustomer(null); setCustomerSearch(''); }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-blue-400 hover:text-blue-600 bg-blue-50/50 rounded-lg"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}

                {showCustomerResults && customerSearch.trim() !== '' && !selectedCustomer && (
                    <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto animate-in slide-in-from-top-2">
                        {customers
                            .filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()))
                            .map(c => (
                                <button
                                    key={c.id}
                                    onClick={() => {
                                        setSelectedCustomer(c);
                                        setShowCustomerResults(false);
                                    }}
                                    className="w-full px-4 py-3 text-left text-sm font-bold hover:bg-slate-50 flex items-center gap-3 transition-colors border-b last:border-0 border-gray-50"
                                >
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                                        <User className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <p className="text-gray-900 leading-none">{c.name}</p>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase mt-1 tracking-tighter">{c.phone || 'Sem telefone'}</p>
                                    </div>
                                </button>
                            ))
                        }
                        {customerSearch.trim() !== '' && !customers.find(c => c.name.toLowerCase() === customerSearch.toLowerCase()) && (
                            <button
                                onClick={() => setShowCustomerResults(false)}
                                className="w-full px-4 py-4 text-left text-sm font-black text-blue-600 hover:bg-blue-50 flex items-center gap-3 transition-colors group"
                            >
                                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-600/20 group-hover:scale-110 transition-transform">
                                    <Plus className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="leading-none">Criar novo cliente</p>
                                    <p className="text-[10px] text-blue-400 font-bold uppercase mt-1 tracking-tighter">"{customerSearch}" será cadastrado ao finalizar</p>
                                </div>
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ComandaCustomerPicker;
