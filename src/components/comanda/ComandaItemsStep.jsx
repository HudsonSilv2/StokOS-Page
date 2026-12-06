import React from 'react';
import { ShoppingCart, X, Search, Plus, Minus, Receipt, Wrench } from 'lucide-react';

/** Etapa 1: busca de peças, serviços e carrinho. Extraído do ComandaModal sem mudança visual. */
const ComandaItemsStep = ({ searchTerm, setSearchTerm, services, searchResults, handleAddToCart, handleAddServiceToCart, cart, handleRemoveFromCart, handleUpdateQuantity, currentTotal, setStep }) => {
    return (
        <div className="flex-1 flex flex-col overflow-hidden bg-slate-50">
            {/* Search Area */}
            <div className="p-4 bg-white border-b border-gray-200">
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="text-gray-400 w-4 h-4" />
                    </div>
                    <input
                        type="text"
                        placeholder="Buscar produto (ex: óleo, freio, motul...)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-bold text-sm text-gray-900"
                    />
                </div>
            </div>

            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Search Results & Services */}
                <div className="flex-1 overflow-y-auto p-4 border-r border-gray-100">

                    {/* Services Widget */}
                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="p-1.5 bg-orange-50 rounded-lg">
                                <Wrench className="w-4 h-4 text-orange-600" />
                            </div>
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mão de Obra / Serviços</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {services.length === 0 ? (
                                <div className="col-span-full py-4 text-center border-2 border-dashed border-gray-100 rounded-2xl">
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest italic">Nenhum serviço cadastrado</p>
                                </div>
                            ) : (
                                services.map(service => (
                                    <button
                                        key={service.id}
                                        onClick={() => handleAddServiceToCart(service)}
                                        className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-[11px] font-bold text-gray-700 hover:border-orange-500 hover:shadow-lg hover:shadow-orange-500/5 transition-all flex items-center justify-between active:scale-95 group shadow-sm"
                                    >
                                        <div className="flex flex-col items-start">
                                            <span className="text-gray-900 font-black uppercase">{service.name}</span>
                                            <span className="text-[9px] text-gray-400 uppercase tracking-tighter">Serviço de Oficina</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-orange-600 font-black">R$ {parseFloat(service.base_price).toFixed(2)}</span>
                                            <Plus className="w-3 h-3 text-gray-300 group-hover:text-orange-500 transition-colors" />
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Products Divider */}
                    <div className="flex items-center gap-2 mb-4 pt-4 border-t border-gray-100">
                        <div className="p-1.5 bg-blue-50 rounded-lg">
                            <ShoppingCart className="w-4 h-4 text-blue-600" />
                        </div>
                        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Peças e Produtos</h3>
                    </div>

                    {searchTerm.trim().length < 2 ? (
                        <div className="flex flex-col items-center justify-center h-full opacity-40">
                            <Search className="w-12 h-12 mb-2" />
                            <p className="text-xs font-black uppercase tracking-widest">Aguardando busca...</p>
                        </div>
                    ) : searchResults.length === 0 ? (
                        <div className="text-center mt-10 text-gray-400 text-xs font-black uppercase tracking-widest">Nenhum produto encontrado.</div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {searchResults.map(part => (
                                <button
                                    key={part.id}
                                    onClick={() => handleAddToCart(part)}
                                    disabled={part.quantidade_estoque <= 0}
                                    className="bg-white border border-gray-200 p-3 rounded-xl flex flex-col gap-2 text-left hover:border-blue-500 transition-all group disabled:opacity-50 relative overflow-hidden active:scale-95"
                                >
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <h3 className="font-black text-gray-900 text-xs leading-tight line-clamp-2">{part.nome}</h3>
                                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter mt-0.5">{part.marca || 'GENÉRICA'}</p>
                                        </div>
                                        <span className="text-xs font-black text-blue-600">R$ {parseFloat(part.valor || 0).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between items-center mt-auto pt-2 border-t border-gray-50">
                                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${part.quantidade_estoque > 0 ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`}>
                                            Estoque: {part.quantidade_estoque}
                                        </span>
                                        <Plus className="w-3 h-3 text-gray-300 group-hover:text-blue-500" />
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Mini Cart Area */}
                <div className="w-full md:w-80 bg-white flex flex-col border-t md:border-t-0 md:border-l border-gray-100">
                    <div className="p-3 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                        <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Carrinho ({cart.length})</span>
                        <Receipt className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center opacity-30 italic">
                                <p className="text-[10px] font-bold">Vazio</p>
                            </div>
                        ) : (
                            cart.map((item, idx) => {
                                const isPart = item.type === 'part';
                                const itemId = isPart ? item.part.id : item.service.id;
                                const name = isPart ? item.part.nome : item.service.name;

                                return (
                                    <div key={`${item.type}-${itemId}-${idx}`} className="flex flex-col gap-1 p-2 bg-slate-50 border border-gray-100 rounded-lg group">
                                        <div className="flex justify-between items-start gap-2">
                                            <span className="text-[11px] font-black text-gray-800 leading-tight flex-1 flex items-center gap-1.5">
                                                {!isPart && <Wrench className="w-2.5 h-2.5 text-orange-500" />}
                                                {name.toUpperCase()}
                                            </span>
                                            <button onClick={() => handleRemoveFromCart(itemId, item.type)} className="text-gray-300 hover:text-red-500 transition-colors"><X className="w-3 h-3" /></button>
                                        </div>
                                        <div className="flex justify-between items-center mt-1">
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => handleUpdateQuantity(itemId, -1, item.type)} className="w-5 h-5 bg-white border border-gray-200 rounded flex items-center justify-center text-[10px] hover:bg-gray-50 transition-colors"><Minus className="w-2 h-2" /></button>
                                                <span className="text-xs font-black text-gray-600 w-4 text-center">{item.quantidade}</span>
                                                <button onClick={() => handleUpdateQuantity(itemId, 1, item.type)} className="w-5 h-5 bg-white border border-gray-200 rounded flex items-center justify-center text-[10px] hover:bg-gray-50 transition-colors"><Plus className="w-2 h-2" /></button>
                                            </div>
                                            <span className="text-xs font-black text-blue-600">R$ {(item.preco_aplicado * item.quantidade).toFixed(2)}</span>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    <div className="p-4 border-t border-gray-100 bg-gray-50/80">
                        <div className="flex justify-between items-center mb-4">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Subtotal</span>
                            <span className="text-lg font-black text-gray-900 tracking-tighter">{currentTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                        </div>
                        <button
                            onClick={() => setStep(2)}
                            disabled={cart.length === 0}
                            className="w-full py-4 bg-[#FF3F00] hover:bg-[#e63900] text-white font-black rounded-xl text-xs uppercase tracking-widest shadow-lg shadow-[#FF3F00]/20 transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
                        >
                            Avançar para Pagamento
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ComandaItemsStep;
