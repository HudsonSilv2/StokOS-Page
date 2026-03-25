import React, { useState, useEffect } from 'react';
import { X, Search, Plus, Minus, Trash2, ShoppingCart, Receipt, CheckCircle, Printer } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';

const ComandaModal = ({ isOpen, onClose, onSuccess }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [cart, setCart] = useState([]);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [successData, setSuccessData] = useState(null); // When order is complete
    const [paymentMethods, setPaymentMethods] = useState(['PIX']);
    const [discount, setDiscount] = useState('');
    const [increment, setIncrement] = useState('');

    const togglePaymentMethod = (method) => {
        setPaymentMethods(prev => {
            if (prev.includes(method)) {
                return prev.filter(m => m !== method);
            }
            return [...prev, method];
        });
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchTerm.trim().length >= 2) {
                const { data } = await supabase
                    .from('parts')
                    .select('*')
                    .or(`nome.ilike.%${searchTerm}%,marca.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`)
                    .limit(10);
                setSearchResults(data || []);
            } else {
                setSearchResults([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm]);

    if (!isOpen) return null;

    const handleAddToCart = (part) => {
        setCart(prev => {
            const existing = prev.find(item => item.part.id === part.id);
            if (existing) {
                if (existing.quantidade >= part.quantidade_estoque) {
                    alert('Estoque insuficiente!');
                    return prev;
                }
                return prev.map(item => item.part.id === part.id ? { ...item, quantidade: item.quantidade + 1 } : item);
            }
            if (part.quantidade_estoque <= 0) {
                alert('Produto sem estoque!');
                return prev;
            }
            return [...prev, { part, quantidade: 1, preco_aplicado: part.valor }];
        });
    };

    const handleUpdateQuantity = (partId, delta) => {
        setCart(prev => prev.map(item => {
            if (item.part.id === partId) {
                const newQtd = item.quantidade + delta;
                if (newQtd <= 0) return item;
                if (newQtd > item.part.quantidade_estoque) {
                    alert('Não há estoque suficiente para adicionar mais.');
                    return item;
                }
                return { ...item, quantidade: newQtd };
            }
            return item;
        }));
    };

    const handleRemoveFromCart = (partId) => {
        setCart(prev => prev.filter(item => item.part.id !== partId));
    };

    const handleCheckout = async () => {
        if (cart.length === 0) return;
        setIsFinalizing(true);
        try {
            const numericDiscount = parseFloat(discount) || 0;
            const numericIncrement = parseFloat(increment) || 0;
            const currentTotal = cart.reduce((acc, item) => acc + (item.quantidade * item.preco_aplicado), 0);
            const totalValue = Math.max(0, currentTotal - numericDiscount + numericIncrement);
            const pgtosStr = paymentMethods.join(', ');

            // 1. Create Comanda
            const { data: comandaData, error: comandaErr } = await supabase
                .from('comandas')
                .insert([{ status: 'finalizada', total_value: totalValue, finished_at: new Date().toISOString(), metodo_pagamento: pgtosStr }])
                .select()
                .single();

            if (comandaErr) throw new Error(comandaErr.message);

            // 2. Create Items
            const itemsToInsert = cart.map(item => ({
                comanda_id: comandaData.id,
                part_id: item.part.id,
                quantidade: item.quantidade,
                preco_aplicado: item.preco_aplicado
            }));

            const { error: itemsErr } = await supabase.from('comanda_items').insert(itemsToInsert);
            if (itemsErr) throw new Error(itemsErr.message);

            // 3. Decrement Stock
            // Supabase JS doesn't have a simple generic decrement without an RPC or complex update.
            // We fetch the current values safely from UI, but for better safety we do individual updates.
            for (const item of cart) {
                const newStock = item.part.quantidade_estoque - item.quantidade;
                await supabase.from('parts').update({ quantidade_estoque: newStock }).eq('id', item.part.id);
            }

            // 4. Save to Notas for receipt snapshot
            const snapshot = {
                items: cart.map(i => ({ nome: i.part.nome, qtd: i.quantidade, preco: i.preco_aplicado, total: i.quantidade * i.preco_aplicado })),
                subtotal: currentTotal,
                desconto: numericDiscount,
                acrescimo: numericIncrement,
                total: totalValue,
                pagamento: pgtosStr,
                data: new Date().toISOString()
            };
            const { data: notaData } = await supabase.from('notas').insert([{ comanda_id: comandaData.id, conteudo_recibo: snapshot }]).select().single();

            setSuccessData({
                comandaId: comandaData.id,
                notaId: notaData?.id,
                subtotal: currentTotal,
                desconto: numericDiscount,
                acrescimo: numericIncrement,
                total: totalValue,
                items: snapshot.items,
                pagamento: pgtosStr,
                data: snapshot.data
            });

            if (onSuccess) onSuccess();

            auditLogger(AUDIT_ACTIONS.DELETE_PART, { note: `Comanda ${comandaData.id} Finalizada` }); // Using general log
        } catch (err) {
            alert('Erro ao finalizar comanda: ' + err.message);
        } finally {
            setIsFinalizing(false);
        }
    };

    const printReceipt = () => {
        const printWindow = window.open('', '_blank');
        const formattedDate = new Date(successData.data).toLocaleString('pt-BR');
        const total = successData.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        let itemsHtml = successData.items.map(item => `
            <tr>
                <td style="padding: 4px 0; text-align: left; font-size: 12px; border-bottom: 1px dashed #ccc;">${item.nome}</td>
                <td style="padding: 4px 0; text-align: center; font-size: 12px; border-bottom: 1px dashed #ccc;">${item.qtd}</td>
                <td style="padding: 4px 0; text-align: right; font-size: 12px; border-bottom: 1px dashed #ccc;">R$ ${item.total.toFixed(2)}</td>
            </tr>
        `).join('');

        const html = `
            <html>
            <head>
                <title>Cupom - StokOS</title>
                <style>
                    body { font-family: 'Courier New', Courier, monospace; width: 300px; margin: 0 auto; color: #000; }
                    .header { text-align: center; margin-bottom: 15px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .header h2 { margin: 0; font-size: 18px; }
                    .header p { margin: 2px 0; font-size: 12px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
                    th { font-size: 12px; border-bottom: 1px dashed #000; padding-bottom: 4px; text-align: left; }
                    .total-box { border-top: 1px dashed #000; padding-top: 10px; text-align: right; font-weight: bold; font-size: 16px; }
                    .footer { text-align: center; margin-top: 20px; font-size: 10px; color: #555; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>AILTON MOTO PEÇAS</h2>
                    <p>Comprovante Não Fiscal</p>
                    <p>Data: ${formattedDate}</p>
                    <p>Doc: ${successData.comandaId.split('-')[0].toUpperCase()}</p>
                    <p>Pgto: ${successData.pagamento || 'N/A'}</p>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Item</th>
                            <th style="text-align: center;">Qtd</th>
                            <th style="text-align: right;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>
                <div class="total-box">
                    ${successData.desconto > 0 || successData.acrescimo > 0 ? `
                        <div style="font-size: 12px; font-weight: normal; margin-bottom: 2px;">Subtotal: ${parseFloat(successData.subtotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                        ${successData.desconto > 0 ? `<div style="font-size: 12px; font-weight: normal; margin-bottom: 2px; color: #555;">Desconto: - ${parseFloat(successData.desconto || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>` : ''}
                        ${successData.acrescimo > 0 ? `<div style="font-size: 12px; font-weight: normal; margin-bottom: 4px; color: #555;">Acréscimo: + ${parseFloat(successData.acrescimo || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>` : ''}
                    ` : ''}
                    Valor Total: ${total}
                </div>
                <div class="footer">
                    Agradecemos a preferência!<br>
                    Gerado via StokOS
                </div>
                <script>
                    window.onload = function() { window.print(); window.close(); }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    const handleCloseFull = () => {
        setCart([]);
        setSearchTerm('');
        setSearchResults([]);
        setSuccessData(null);
        onClose();
    };

    const currentTotal = cart.reduce((acc, item) => acc + (item.quantidade * item.preco_aplicado), 0);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                    <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                        <ShoppingCart className="w-6 h-6 text-blue-600" />
                        Sistema de Comandas (Vendas Rápidas)
                    </h2>
                    <button onClick={handleCloseFull} className="p-2 text-gray-400 hover:bg-gray-200 rounded-lg transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {successData ? (
                    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-emerald-50/30">
                        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center border-4 border-white shadow-sm mb-6 animate-bounce">
                            <CheckCircle className="w-10 h-10 text-emerald-600" />
                        </div>
                        <h2 className="text-3xl font-black text-gray-900 mb-2 tracking-tight">Venda Finalizada!</h2>
                        <p className="text-gray-500 font-medium mb-8">Estoque baixado e nota registrada com sucesso.</p>

                        <div className="flex gap-4">
                            <button onClick={printReceipt} className="px-6 py-3 bg-white border border-gray-200 shadow-sm text-gray-800 font-bold rounded-xl flex items-center gap-2 hover:border-gray-300 hover:shadow-md transition-all">
                                <Printer className="w-5 h-5" />
                                Imprimir Cupom
                            </button>
                            <button onClick={handleCloseFull} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-xl flex items-center gap-2 hover:bg-blue-700 shadow-md shadow-blue-600/20 active:scale-95 transition-all">
                                Nova Venda
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex overflow-hidden">

                        {/* Left Side: Catalog Search */}
                        <div className="w-1/2 md:w-3/5 border-r border-gray-200 flex flex-col bg-slate-50">
                            <div className="p-4 border-b border-gray-200 bg-white">
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Search className="text-gray-400 w-5 h-5" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Buscar por marca, categoria..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium text-gray-900"
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4">
                                {searchTerm.trim().length < 2 ? (
                                    <div className="text-center mt-10 text-gray-400 text-sm font-medium">Digite pelo menos 2 letras para buscar...</div>
                                ) : searchResults.length === 0 ? (
                                    <div className="text-center mt-10 text-gray-400 text-sm font-medium">Nenhum produto encontrado.</div>
                                ) : (
                                    <div className="space-y-3">
                                        {searchResults.map(part => (
                                            <div key={part.id} className="bg-white border border-gray-200 p-4 rounded-xl flex justify-between items-center shadow-sm hover:border-blue-300 transition-colors">
                                                <div>
                                                    <h3 className="font-bold text-gray-900">{part.nome}</h3>
                                                    <p className="text-xs text-gray-500 font-bold tracking-wider uppercase">{part.categoria} • {part.marca || 'GENÉRICA'}</p>
                                                    <p className="text-sm font-bold text-green-600 mt-1">R$ {parseFloat(part.valor || 0).toFixed(2)}</p>
                                                </div>
                                                <div className="flex flex-col items-end gap-2">
                                                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${part.quantidade_estoque > 0 ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`}>
                                                        Estoque: {part.quantidade_estoque}
                                                    </span>
                                                    <button
                                                        onClick={() => handleAddToCart(part)}
                                                        disabled={part.quantidade_estoque <= 0}
                                                        className="px-3 py-1.5 bg-gray-900 text-white font-bold text-xs rounded-lg hover:bg-[#FF3F00] transition-colors disabled:opacity-50 flex items-center gap-1"
                                                    >
                                                        <Plus className="w-3 h-3" /> Add
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Side: Cart Interface */}
                        <div className="w-1/2 md:w-2/5 flex flex-col bg-white">
                            <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex items-center justify-between">
                                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                    <Receipt className="w-5 h-5 text-gray-400" />
                                    Itens da Comanda
                                </h3>
                                <span className="bg-gray-200 text-gray-700 text-xs font-bold px-2 py-1 rounded-full">
                                    {cart.length} ITENS
                                </span>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                {cart.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center px-4 opacity-60">
                                        <ShoppingCart className="w-12 h-12 text-gray-300 mb-3" />
                                        <p className="text-sm text-gray-500 font-medium">Sua comanda está vazia.<br />Busque e adicione produtos ao lado.</p>
                                    </div>
                                ) : (
                                    cart.map(item => (
                                        <div key={item.part.id} className="flex border border-gray-100 shadow-[0_2px_10px_rgb(0,0,0,0.02)] rounded-xl overflow-hidden p-3 bg-white">
                                            <div className="flex-1 pr-3">
                                                <h4 className="font-bold text-gray-900 text-sm leading-tight">{item.part.nome}</h4>
                                                <span className="text-xs text-gray-500 font-bold block mt-1">R$ {(item.preco_aplicado || 0).toFixed(2)} / un</span>
                                            </div>
                                            <div className="flex flex-col justify-between items-end border-l border-gray-100 pl-3 w-28">
                                                <h5 className="font-black text-blue-600 text-sm">R$ {(item.preco_aplicado * item.quantidade).toFixed(2)}</h5>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <button onClick={() => handleUpdateQuantity(item.part.id, -1)} className="w-6 h-6 bg-gray-100 rounded-md flex items-center justify-center hover:bg-gray-200 text-gray-700">
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <span className="font-bold text-sm text-gray-800 w-4 text-center">{item.quantidade}</span>
                                                    <button onClick={() => handleUpdateQuantity(item.part.id, 1)} className="w-6 h-6 bg-gray-100 rounded-md flex items-center justify-center hover:bg-gray-200 text-gray-700">
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>
                                            <button onClick={() => handleRemoveFromCart(item.part.id)} className="ml-2 px-2 text-gray-300 hover:text-red-500 transition-colors">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-6 border-t border-gray-200 bg-gray-50 flex flex-col gap-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                    <div className="lg:col-span-1">
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px] mb-2 block">Forma(s) de Pagamento</span>
                                        <div className="flex flex-wrap gap-2">
                                            {['Dinheiro', 'PIX', 'Crédito', 'Débito', 'Fiado'].map(method => {
                                                const isSelected = paymentMethods.includes(method);
                                                return (
                                                    <button
                                                        key={method}
                                                        onClick={() => togglePaymentMethod(method)}
                                                        className={`py-1.5 px-3 text-xs font-bold rounded-lg border transition-all ${isSelected ? 'bg-blue-600 text-white border-blue-600 shadow-[0_2px_10px_rgb(37,99,235,0.2)]' : 'bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:text-blue-600 hover:shadow-sm'}`}
                                                    >
                                                        {method}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                    <div>
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px] mb-2 block">Desconto (R$)</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={discount}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                if (val < 0) return;
                                                setDiscount(e.target.value);
                                            }}
                                            placeholder="0,00"
                                            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-[#FF3F00] outline-none transition-all font-mono"
                                        />
                                    </div>
                                    <div>
                                        <span className="text-gray-500 font-bold uppercase tracking-widest text-[10px] mb-2 block">Acréscimo (R$)</span>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={increment}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                if (val < 0) return;
                                                setIncrement(e.target.value);
                                            }}
                                            placeholder="0,00"
                                            className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-[#22c55e] outline-none transition-all font-mono"
                                        />
                                    </div>
                                </div>
                                <div className="border-t border-gray-200 pt-4 mt-1">
                                    <div className="flex justify-between items-center mb-1 text-sm text-gray-500 font-medium">
                                        <span>Subtotal</span>
                                        <span>{currentTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    </div>
                                    {(parseFloat(discount) > 0) && (
                                        <div className="flex justify-between items-center mb-1 text-sm text-[#FF3F00] font-bold">
                                            <span>Desconto</span>
                                            <span>- {(parseFloat(discount) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                        </div>
                                    )}
                                    {(parseFloat(increment) > 0) && (
                                        <div className="flex justify-between items-center mb-1 text-sm text-green-600 font-bold">
                                            <span>Acréscimo</span>
                                            <span>+ {(parseFloat(increment) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between items-center mt-2">
                                        <span className="text-gray-800 font-black uppercase tracking-widest text-xs">Total a Pagar</span>
                                        <span className="text-3xl font-black text-gray-900 tracking-tight">
                                            {Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={handleCheckout}
                                    disabled={cart.length === 0 || isFinalizing || paymentMethods.length === 0}
                                    className="w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:active:scale-100 bg-[#FF3F00] hover:bg-[#e63900] text-white shadow-[#FF3F00]/20"
                                >
                                    {isFinalizing ? 'Finalizando...' : 'Finalizar Comanda e Baixar Estoque'}
                                </button>
                            </div>
                        </div>

                    </div>
                )}
            </div>
        </div>
    );
};

export default ComandaModal;
