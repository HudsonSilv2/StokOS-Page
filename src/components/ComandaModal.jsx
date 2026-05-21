import React, { useState, useEffect, useCallback } from 'react';
import { ShoppingCart, X, CheckCircle, Printer, Search, Plus, Minus, Trash2, Receipt, Users, User, Download, FileText, ArrowLeft, Save, Wrench } from 'lucide-react';
import { toPng } from 'html-to-image';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';
import { useSettings } from '../context/SettingsContext';

const ComandaModal = ({ isOpen, onClose, onSuccess, initialComandaId = null }) => {
    const { store, user, setRefreshTrigger } = useStore();
    const { showAlert, showConfirm } = useModal();
    const { services, infiniteStockMode } = useSettings();
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [cart, setCart] = useState([]);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [successData, setSuccessData] = useState(null); // When order is complete
    const [paymentMethods, setPaymentMethods] = useState(['PIX']);
    const [paymentAmounts, setPaymentAmounts] = useState({});
    const [discount, setDiscount] = useState('');
    const [increment, setIncrement] = useState('');
    const [notes, setNotes] = useState(''); // Veículo / Placa
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [customerSearch, setCustomerSearch] = useState('');
    const [showCustomerResults, setShowCustomerResults] = useState(false);
    const [step, setStep] = useState(1);
    const [isDownloading, setIsDownloading] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    // Load existing comanda if initialComandaId is provided
    const loadExistingComanda = useCallback(async (id) => {
        try {
            // 1. Get Comanda
            const { data: comanda, error: cErr } = await supabase
                .from('comandas')
                .select('*, customers(*)')
                .eq('id', id)
                .single();

            if (cErr) throw cErr;

            setNotes(comanda.notes || '');
            if (comanda.customers) {
                setSelectedCustomer(comanda.customers);
                setCustomerSearch(comanda.customers.name);
            }

            // 2. Get Items
            const { data: items, error: iErr } = await supabase
                .from('comanda_items')
                .select('*, parts(*), services(*)')
                .eq('comanda_id', id);

            if (iErr) throw iErr;

            const loadedCart = items.map(item => ({
                part: item.parts,
                service: item.services,
                type: item.service_id ? 'service' : 'part',
                quantidade: item.quantidade,
                preco_aplicado: item.preco_aplicado,
                savedQuantity: item.quantidade // Track what was already decremented
            }));

            setCart(loadedCart);
        } catch (err) {
            showAlert('Erro ao carregar atendimento: ' + err.message, 'error');
        }
    }, [showAlert]);

    // Load existing comanda if initialComandaId is provided
    useEffect(() => {
        if (isOpen && initialComandaId && store) {
            loadExistingComanda(initialComandaId);
        } else if (isOpen && !initialComandaId) {
            // Reset for new comanda
            setCart([]);
            setNotes('');
            setSelectedCustomer(null);
            setCustomerSearch('');
            setDiscount('');
            setIncrement('');
        }
    }, [isOpen, initialComandaId, store, loadExistingComanda]);

    const togglePaymentMethod = (method) => {
        setPaymentMethods(prev => {
            let next;
            if (prev.includes(method)) {
                next = prev.filter(m => m !== method);
            } else {
                next = [...prev, method];
            }
            // Reset amounts when methods change
            if (next.length <= 1) {
                setPaymentAmounts({});
            } else {
                // Keep existing amounts for methods still selected, remove others
                setPaymentAmounts(a => {
                    const cleaned = {};
                    next.forEach(m => { if (a[m] !== undefined) cleaned[m] = a[m]; });
                    return cleaned;
                });
            }
            return next;
        });
    };

    const handlePaymentAmountChange = (method, value) => {
        setPaymentAmounts(prev => ({ ...prev, [method]: value }));
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchTerm.trim().length >= 2 && store) {
                const { data } = await supabase
                    .from('parts')
                    .select('*')
                    .eq('store_id', store.id)
                    .or(`nome.ilike.%${searchTerm}%,marca.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`)
                    .limit(20);
                
                const visibleResults = (data || []).filter(p => p.ativo !== false).slice(0, 10);
                setSearchResults(visibleResults);
            } else {
                setSearchResults([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, store]);

    const fetchCustomers = useCallback(async () => {
        if (!store) return;
        const { data } = await supabase
            .from('customers')
            .select('*')
            .eq('store_id', store.id)
            .order('name', { ascending: true });
        setCustomers(data || []);
    }, [store]);

    useEffect(() => {
        if (isOpen && store) {
            fetchCustomers();
        }
    }, [isOpen, store, fetchCustomers]);

    if (!isOpen) return null;

    const handleAddToCart = (part) => {
        setCart(prev => {
            const existing = prev.find(item => item.type === 'part' && item.part?.id === part.id);
            if (existing) {
                if (!infiniteStockMode && existing.quantidade >= part.quantidade_estoque + (existing.savedQuantity || 0)) {
                    showAlert('Estoque insuficiente!', 'warning');
                    return prev;
                }
                return prev.map(item => (item.type === 'part' && item.part?.id === part.id) ? { ...item, quantidade: item.quantidade + 1 } : item);
            }
            if (!infiniteStockMode && part.quantidade_estoque <= 0) {
                showAlert('Produto sem estoque!', 'error');
                return prev;
            }
            return [...prev, { part, type: 'part', quantidade: 1, preco_aplicado: part.valor, savedQuantity: 0 }];
        });
    };

    const handleAddServiceToCart = (service) => {
        setCart(prev => {
            const existing = prev.find(item => item.type === 'service' && item.service?.id === service.id);
            if (existing) {
                return prev.map(item => (item.type === 'service' && item.service?.id === service.id) ? { ...item, quantidade: item.quantidade + 1 } : item);
            }
            return [...prev, { service, type: 'service', quantidade: 1, preco_aplicado: service.base_price, savedQuantity: 0 }];
        });
    };

    const handleUpdateQuantity = (itemId, delta, type = 'part') => {
        setCart(prev => prev.map(item => {
            const isMatch = type === 'part' ? (item.part?.id === itemId) : (item.service?.id === itemId);
            if (isMatch && item.type === type) {
                const newQtd = item.quantidade + delta;
                if (newQtd <= 0) return item;

                if (type === 'part') {
                    if (!infiniteStockMode && newQtd > item.part.quantidade_estoque + (item.savedQuantity || 0)) {
                        showAlert('Não há estoque suficiente!', 'warning');
                        return item;
                    }
                }

                return { ...item, quantidade: newQtd };
            }
            return item;
        }));
    };

    const handleRemoveFromCart = (itemId, type = 'part') => {
        setCart(prev => prev.filter(item => {
            if (item.type !== type) return true;
            return type === 'part' ? item.part?.id !== itemId : item.service?.id !== itemId;
        }));
    };

    const handleCancelService = async () => {
        if (!initialComandaId || !store) return;

        showConfirm(
            'Confirmar Cancelamento',
            'Deseja realmente cancelar este atendimento? As peças já salvas retornarão ao estoque e este registro será excluído permanentemente.',
            async () => {
                setIsFinalizing(true);
                try {
                    // 1. Return saved stock
                    for (const item of cart) {
                        if (item.type === 'part' && item.savedQuantity > 0) {
                            const { data: currentPart } = await supabase
                                .from('parts')
                                .select('quantidade_estoque')
                                .eq('id', item.part.id)
                                .single();

                            const newStock = (currentPart?.quantidade_estoque || 0) + item.savedQuantity;
                            await supabase.from('parts')
                                .update({ quantidade_estoque: newStock })
                                .eq('id', item.part.id);
                        }
                    }

                    // 2. Update status and clear financial total for cancellation
                    await supabase.from('comandas')
                        .update({
                            status: 'cancelada',
                            total_value: 0,
                            notes: `[CANCELADA] ${notes || ''}`.trim()
                        })
                        .eq('id', initialComandaId);

                    showAlert('Atendimento cancelado e estoque devolvido.', 'success');
                    if (onSuccess) onSuccess();
                    onClose();
                } catch (err) {
                    showAlert('Erro ao cancelar: ' + err.message, 'error');
                } finally {
                    setIsFinalizing(false);
                }
            },
            null,
            { type: 'error', confirmText: 'Confirmar Cancelamento' }
        );
    };

    const createCustomerIfNew = async () => {
        if (selectedCustomer) return selectedCustomer.id;
        if (!customerSearch.trim()) return null;

        const exactMatch = customers.find(c => c.name.toLowerCase() === customerSearch.trim().toLowerCase());
        if (exactMatch) return exactMatch.id;

        const { data, error } = await supabase
            .from('customers')
            .insert([{ name: customerSearch.trim(), store_id: store.id }])
            .select()
            .single();

        if (error) {
            console.error('Erro ao criar cliente:', error);
            return null;
        }
        return data.id;
    };

    const handleCheckout = async (finalStatus = 'finalizada') => {
        if (cart.length === 0 || !store) return;
        setIsFinalizing(true);
        try {
            const numericDiscount = parseFloat(discount) || 0;
            const numericIncrement = parseFloat(increment) || 0;
            const currentTotal = cart.reduce((acc, item) => acc + (item.quantidade * item.preco_aplicado), 0);
            const totalValue = Math.max(0, currentTotal - numericDiscount + numericIncrement);
            const pgtosStr = paymentMethods.join(', ');

            // 0. Atomic Stock Check (Only for parts)
            const partsInCart = cart.filter(i => i.type === 'part');
            if (partsInCart.length > 0) {
                const { data: latestParts, error: stockCheckErr } = await supabase
                    .from('parts')
                    .select('id, nome, quantidade_estoque')
                    .in('id', partsInCart.map(i => i.part.id));

                if (stockCheckErr) throw new Error('Falha ao verificar estoque: ' + stockCheckErr.message);

                for (const item of partsInCart) {
                    const delta = item.quantidade - (item.savedQuantity || 0);
                    if (delta > 0) {
                        const dbPart = latestParts.find(p => p.id === item.part.id);
                        if (!dbPart || dbPart.quantidade_estoque < delta) {
                            showAlert(`Estoque insuficiente para "${dbPart?.nome || 'item'}". Alguém pode ter vendido enquanto você editava.`, 'error');
                            setIsFinalizing(false);
                            return;
                        }
                    }
                }
            }

            // 0.1 Ensure customer exists
            if (!selectedCustomer && !customerSearch.trim()) {
                showAlert('O nome do cliente é obrigatório para identificação.', 'warning');
                setIsFinalizing(false);
                return;
            }
            const customerId = await createCustomerIfNew();

            // 1. Upsert Comanda
            const comandaPayload = {
                status: finalStatus,
                total_value: totalValue,
                finished_at: finalStatus === 'finalizada' ? new Date().toISOString() : (initialComandaId ? undefined : null),
                metodo_pagamento: finalStatus === 'finalizada' ? pgtosStr : 'PENDENTE',
                store_id: store.id,
                customer_id: customerId,
                notes: notes
            };

            if (initialComandaId) comandaPayload.id = initialComandaId;

            const { data: comandaData, error: comandaErr } = await supabase
                .from('comandas')
                .upsert([comandaPayload])
                .select()
                .single();

            if (comandaErr) throw new Error(comandaErr.message);

            // 2. Replace Items (Delete old, insert new)
            if (initialComandaId) {
                await supabase.from('comanda_items').delete().eq('comanda_id', initialComandaId);
            }

            const itemsToInsert = cart.map(item => ({
                comanda_id: comandaData.id,
                part_id: item.type === 'part' ? item.part.id : null,
                service_id: item.type === 'service' ? item.service.id : null,
                quantidade: item.quantidade,
                preco_aplicado: item.preco_aplicado,
                store_id: store.id
            }));

            const { error: itemsErr } = await supabase.from('comanda_items').insert(itemsToInsert);
            if (itemsErr) throw new Error(itemsErr.message);

            // 3. Update Stock based on DELTA (Only for parts)
            for (const item of cart) {
                if (item.type !== 'part') continue;
                const delta = item.quantidade - (item.savedQuantity || 0);
                if (delta !== 0) {
                    const { data: currentPart } = await supabase
                        .from('parts')
                        .select('quantidade_estoque')
                        .eq('id', item.part.id)
                        .single();

                    const newStock = (currentPart?.quantidade_estoque || 0) - delta;
                    await supabase.from('parts')
                        .update({ quantidade_estoque: newStock })
                        .eq('id', item.part.id)
                        .eq('store_id', store.id);
                }
            }

            const finalCustomerName = selectedCustomer ? selectedCustomer.name : (customerSearch.trim() || 'Consumidor');

            // 4. Financial Records - ONLY IF FINALIZED
            if (finalStatus === 'finalizada') {
                // 4.1 Save to Notas for receipt snapshot
                const snapshot = {
                    items: cart.map(i => ({
                        nome: i.type === 'part' ? i.part.nome : i.service.name,
                        qtd: i.quantidade,
                        preco: i.preco_aplicado,
                        total: i.quantidade * i.preco_aplicado
                    })),
                    subtotal: currentTotal,
                    desconto: numericDiscount,
                    acrescimo: numericIncrement,
                    total: totalValue,
                    pagamento: pgtosStr,
                    data: new Date().toISOString(),
                    storeName: store.name,
                    customerName: finalCustomerName
                };
                const { error: notaErr } = await supabase.from('notas').insert([{
                    comanda_id: comandaData.id,
                    conteudo_recibo: snapshot,
                    store_id: store.id,
                    customer_id: customerId
                }]);
                if (notaErr) throw new Error(notaErr.message);

                // 4.2 Save to Cash Flow for each payment method
                if (paymentMethods.length === 1) {
                    const method = paymentMethods[0].toUpperCase();
                    if (!['FIADO', 'PENDENTE'].includes(method)) {
                        await supabase.from('cash_flow').insert([{
                            store_id: store.id,
                            type: 'entrada',
                            amount: totalValue,
                            description: `[${method}] Venda #${comandaData.id.split('-')[0].toUpperCase()} (${finalCustomerName})`
                        }]);
                    }
                } else {
                    for (const method of paymentMethods) {
                        const methodUpper = method.toUpperCase();
                        if (['FIADO', 'PENDENTE'].includes(methodUpper)) continue;
                        const amt = parseFloat(paymentAmounts[method]) || 0;
                        if (amt > 0) {
                            await supabase.from('cash_flow').insert([{
                                store_id: store.id,
                                type: 'entrada',
                                amount: amt,
                                description: `[${methodUpper}] Venda #${comandaData.id.split('-')[0].toUpperCase()} (${finalCustomerName})`
                            }]);
                        }
                    }
                }

                // 4.3 Success Modal Data
                // Re-fetch notaData to get the ID for successData
                const { data: fetchedNotaData } = await supabase
                    .from('notas')
                    .select('id')
                    .eq('comanda_id', comandaData.id)
                    .single();

                setSuccessData({
                    comandaId: comandaData.id,
                    notaId: fetchedNotaData?.id,
                    subtotal: currentTotal,
                    desconto: numericDiscount,
                    acrescimo: numericIncrement,
                    total: totalValue,
                    items: snapshot.items,
                    pagamento: pgtosStr,
                    data: snapshot.data,
                    storeName: store.name,
                    customerName: snapshot.customerName
                });

                // Audit Log for Sale
                auditLogger(AUDIT_ACTIONS.SALE_COMPLETED, {
                    comandaId: comandaData.id,
                    total: totalValue,
                    items: cart.length
                }, user?.id, store.id);

                setStep(3); // Success Screen
            } else {
                // STATUS IS 'ABERTA' (Rascunho)
                showAlert('Atendimento salvo na oficina!', 'success');
                onClose();
            }

            if (setRefreshTrigger) setRefreshTrigger(prev => prev + 1);
            if (onSuccess) onSuccess();

            auditLogger(AUDIT_ACTIONS.DELETE_PART, { note: `Comanda ${comandaData.id} Processada status: ${finalStatus}` });
        } catch (err) {
            showAlert('Erro ao processar: ' + err.message, 'error');
        } finally {
            setIsFinalizing(false);
        }
    };

    const printPhysicalReceipt = () => {
        const printWindow = window.open('', '_blank');
        const formattedDate = new Date(successData.data).toLocaleString('pt-BR');
        const total = successData.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        let itemsHtml = successData.items.map(item => `
            <tr>
                <td style="padding: 4px 0; text-align: left; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">${item.nome}</td>
                <td style="padding: 4px 0; text-align: center; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">${item.qtd}</td>
                <td style="padding: 4px 0; text-align: right; font-size: 11px; border-bottom: 1px dashed #000; font-weight: 900;">R$ ${item.total.toFixed(2)}</td>
            </tr>
        `).join('');

        const html = `
            <html>
            <head>
                <title>Recibo - ${successData.comandaId.split('-')[0]}</title>
                <style>
                    body { font-family: Arial, Helvetica, sans-serif; width: 300px; margin: 10px auto; color: #000; background: #fff; }
                    .header { text-align: center; margin-bottom: 10px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
                    .header h2 { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -0.5px; }
                    .header p { margin: 2px 0; font-size: 11px; font-weight: bold; }
                    
                    .info { margin-bottom: 15px; font-size: 11px; font-weight: bold; line-height: 1.4; }
                    .info-row { display: flex; justify-content: space-between; }
                    
                    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; color: #000; }
                    th { font-size: 11px; border-bottom: 1px dashed #000; padding-bottom: 4px; text-align: left; font-weight: 900; }
                    td { padding: 4px 0; font-size: 11px; border-bottom: 1px dashed #000; font-weight: bold; line-height: 1.2; }
                    
                    .total-box { border-top: 1px dashed #000; padding-top: 8px; text-align: right; font-weight: 900; font-size: 14px; line-height: 1.4; }
                    .sub-row { font-size: 11px; display: flex; justify-content: space-between; }
                    .grand-total { font-size: 16px; font-weight: 900; display: flex; justify-content: space-between; margin-top: 4px; border-top: 1px solid #000; padding-top: 4px; }
                    
                    .footer { text-align: center; margin-top: 25px; font-size: 10px; color: #000; border-top: 1px dashed #000; padding-top: 10px; font-weight: 900; }
                    .footer strong { display: block; margin: 6px 0; font-size: 11px; }
                    .contato { font-size: 13px; font-weight: 900; margin: 4px 0; }
                    .stokos { font-size: 8px; margin-top: 10px; border-top: 1px solid #eee; padding-top: 4px; font-weight: bold; }
                    
                    @media print { margin: 0; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>${store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                    <p>COMPROVANTE NÃO FISCAL</p>
                </div>
                
                <div class="info">
                    <div class="info-row"><span>DATA:</span> <span>${formattedDate}</span></div>
                    <div class="info-row"><span>DOC:</span> <span>${successData.comandaId.split('-')[0].toUpperCase()}</span></div>
                    <div class="info-row"><span>PGTO:</span> <span>${successData.pagamento || 'N/A'}</span></div>
                    <div class="info-row"><span>CLIENTE:</span> <span>${successData.customerName?.toUpperCase() || 'CONSUMIDOR'}</span></div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>ITEM</th>
                            <th style="text-align: center;">QTD</th>
                            <th style="text-align: right;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${itemsHtml}
                    </tbody>
                </table>

                <div class="total-box">
                    ${successData.desconto > 0 || successData.acrescimo > 0 ? `
                        <div class="sub-row"><span>SUBTOTAL:</span> <span>${parseFloat(successData.subtotal || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>
                        ${successData.desconto > 0 ? `<div class="sub-row"><span>DESCONTO:</span> <span>- ${parseFloat(successData.desconto || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>` : ''}
                        ${successData.acrescimo > 0 ? `<div class="sub-row"><span>ACRÉSCIMO:</span> <span>+ ${parseFloat(successData.acrescimo || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>` : ''}
                    ` : ''}
                    <div class="grand-total">
                        <span>TOTAL:</span> <span>${total}</span>
                    </div>
                </div>

                <div class="footer">
                    AGRADECEMOS A PREFERÊNCIA!<br>
                    <strong>CONFERIR PRODUTO NA HORA DA COMPRA</strong>
                    <div class="contato">CONTATO: 84 991509170</div>
                    <div class="stokos">GERADO VIA STOKOS</div>
                </div>
                <script>
                    window.onload = function() { 
                        window.print(); 
                        setTimeout(() => window.close(), 100);
                    }
                </script>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    };

    const downloadReceipt = async () => {
        const element = document.getElementById('digital-receipt');
        if (!element) return;
        setIsDownloading(true);
        try {
            // Pre-capture styling to ensure clean alignment
            const originalWidth = element.style.width;
            element.style.width = '320px';

            const dataUrl = await toPng(element, {
                backgroundColor: '#fff',
                pixelRatio: 3,
                style: {
                    margin: '0',
                    padding: '24px',
                    transform: 'none'
                }
            });

            element.style.width = originalWidth;

            const link = document.createElement('a');
            link.download = `recibo-${successData.comandaId.split('-')[0]}.png`;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error('Erro ao gerar imagem do recibo:', err);
            showAlert('Erro ao baixar recibo.', 'error');
        } finally {
            setIsDownloading(false);
        }
    };
    const handleCloseFull = () => {
        setCart([]);
        setSearchTerm('');
        setSearchResults([]);
        setSuccessData(null);
        setSelectedCustomer(null);
        setCustomerSearch('');
        setStep(1);
        setShowPreview(false);
        onClose();
    };

    const currentTotal = cart.reduce((acc, item) => acc + (item.quantidade * item.preco_aplicado), 0);

    const getPreviewData = () => {
        const subtotal = currentTotal;
        const desc = parseFloat(discount) || 0;
        const acr = parseFloat(increment) || 0;
        const totalValue = Math.max(0, subtotal - desc + acr);

        return {
            comandaId: initialComandaId || 'NOVA-VENDA',
            customerName: selectedCustomer ? selectedCustomer.name : customerSearch,
            data: new Date().toISOString(),
            pagamento: paymentMethods.length > 0 ? paymentMethods.join(', ') : 'Pendente',
            subtotal,
            desconto: desc,
            acrescimo: acr,
            total: totalValue,
            items: cart.map(item => {
                const isPart = item.type === 'part';
                const name = isPart ? (item.part?.nome || 'PEÇA DESCONHECIDA') : (item.service?.name || 'SERVIÇO DESCONHECIDO');
                return {
                    nome: name,
                    qtd: item.quantidade,
                    total: item.quantidade * item.preco_aplicado
                };
            })
        };
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-gray-900/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white sm:rounded-2xl shadow-2xl w-full max-w-4xl h-full sm:h-[85vh] flex flex-col overflow-hidden">

                {/* Header */}
                <div className="px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                    <div className="flex flex-col">
                        <h2 className="text-lg font-black text-gray-900 flex items-center gap-2 uppercase tracking-tight">
                            {successData ? 'Venda Concluída' : step === 1 ? 'Adicionar Itens' : 'Finalizar Pedido'}
                        </h2>
                        {!successData && (
                            <div className="flex gap-1 mt-1">
                                <div className={`h-1 w-8 rounded-full ${step >= 1 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                                <div className={`h-1 w-8 rounded-full ${step >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                            </div>
                        )}
                    </div>
                    <button onClick={handleCloseFull} className="p-2 text-gray-400 hover:bg-gray-200 rounded-lg transition-colors">
                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {successData ? (
                    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-slate-50">
                        {/* Success Message Area */}
                        <div className="flex-1 flex flex-col items-center justify-center p-6 border-b md:border-b-0 md:border-r border-gray-100">
                            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center border-4 border-white shadow-sm mb-4 animate-bounce">
                                <CheckCircle className="w-8 h-8 text-emerald-600" />
                            </div>
                            <h2 className="text-2xl font-black text-gray-900 mb-1 tracking-tight">Sucesso!</h2>
                            <p className="text-gray-500 font-medium mb-6 text-center text-sm">Venda registrada e estoque atualizado.</p>

                            <div className="grid grid-cols-1 gap-3 w-full max-w-xs">
                                <button onClick={downloadReceipt} disabled={isDownloading} className="w-full px-6 py-3 bg-white border border-gray-200 shadow-sm text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95 disabled:opacity-50">
                                    <Download className="w-4 h-4" />
                                    {isDownloading ? 'Gerando...' : 'Baixar Recibo (Foto)'}
                                </button>
                                <button onClick={printPhysicalReceipt} className="w-full px-6 py-3 bg-white border border-gray-200 shadow-sm text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 hover:border-blue-300 hover:text-blue-600 transition-all active:scale-95">
                                    <Printer className="w-4 h-4" />
                                    Imprimir Cupom
                                </button>
                                <button onClick={handleCloseFull} className="w-full px-6 py-3 bg-blue-600 text-white font-black rounded-xl border-2 border-blue-600 flex items-center justify-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-600/20 active:scale-95 transition-all">
                                    Nova Venda
                                </button>
                            </div>
                        </div>

                        {/* Digital Receipt Preview (The "Read" experience) */}
                        <div className="w-full md:w-96 bg-gray-200 p-4 sm:p-6 overflow-y-auto flex flex-col items-center">
                            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2 self-start">
                                <FileText className="w-3 h-3" />
                                Prévia do Recibo
                            </div>

                            <div
                                id="digital-receipt"
                                className="bg-white shadow-xl w-full max-w-[320px] font-sans text-black overflow-hidden"
                                style={{ minHeight: '400px', padding: '24px' }}
                            >
                                <div className="text-center border-b border-dashed border-black pb-4 mb-4">
                                    <h2 className="text-xl font-black leading-none mb-1 text-black tracking-tighter">{store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                                    <p className="text-[10px] font-black text-black">COMPROVANTE NÃO FISCAL</p>
                                    <div className="mt-4 text-[10px] font-bold text-black space-y-0.5 text-left border-t border-dashed border-black pt-4">
                                        <div className="flex justify-between"><span>DATA:</span> <span>{new Date(successData.data).toLocaleString('pt-BR')}</span></div>
                                        <div className="flex justify-between"><span>DOC:</span> <span>{successData.comandaId.split('-')[0].toUpperCase()}</span></div>
                                        <div className="flex justify-between"><span>PGTO:</span> <span>{successData.pagamento || 'N/A'}</span></div>
                                        <div className="flex justify-between font-black"><span>CLIENTE:</span> <span>{successData.customerName?.toUpperCase() || 'CONSUMIDOR'}</span></div>
                                    </div>
                                </div>

                                <table className="w-full text-left text-[11px] mb-4 text-black">
                                    <thead>
                                        <tr className="border-b border-dashed border-black uppercase text-black">
                                            <th className="py-1 font-black text-black">Item</th>
                                            <th className="py-1 text-center font-black text-black">Qtd</th>
                                            <th className="py-1 text-right font-black text-black">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-dashed divide-black">
                                        {successData.items.map((item, idx) => (
                                            <tr key={idx}>
                                                <td className="py-2 text-[10px] leading-tight pr-2">{item.nome}</td>
                                                <td className="py-2 text-center">{item.qtd}</td>
                                                <td className="py-2 text-right">R$ {item.total.toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div className="border-t border-dashed border-black pt-4 text-right text-black">
                                    <div className="space-y-0.5">
                                        {(successData.desconto > 0 || successData.acrescimo > 0) && (
                                            <div className="text-[10px] flex justify-between font-black text-black">
                                                <span>Subtotal:</span>
                                                <span>R$ {successData.subtotal.toFixed(2)}</span>
                                            </div>
                                        )}
                                        {successData.desconto > 0 && (
                                            <div className="text-[10px] flex justify-between font-black text-black">
                                                <span>Desconto:</span>
                                                <span>- R$ {successData.desconto.toFixed(2)}</span>
                                            </div>
                                        )}
                                        {successData.acrescimo > 0 && (
                                            <div className="text-[10px] flex justify-between font-black text-black">
                                                <span>Acréscimo:</span>
                                                <span>+ R$ {successData.acrescimo.toFixed(2)}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-base font-black flex justify-between items-end pt-2 text-black mt-2 border-t border-black/10">
                                        <span className="text-[10px] mb-1">TOTAL:</span>
                                        <span>{successData.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    </div>
                                </div>

                                <div className="mt-8 pt-4 border-t border-dashed border-black text-center text-[10px] text-black uppercase">
                                    <p className="font-bold">Agradecemos a preferência!</p>
                                    <p className="font-black text-black my-2">CONFERIR PRODUTO NA HORA DA COMPRA</p>
                                    <p className="font-black text-xs border border-black py-1 px-4 inline-block">CONTATO: 84 991509170</p>
                                    <p className="mt-4 font-bold text-[8px] opacity-50">Gerado via StokOS</p>
                                </div>
                            </div>
                        </div>
                    </div>
                ) :
                    step === 1 ? (
                        /* STEP 1: ITENS */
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
                    ) : (
                        /* STEP 2: PAGAMENTO */
                        <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 relative">
                            {showPreview && (
                                <div className="absolute inset-0 z-50 bg-gray-900/40 backdrop-blur-sm flex flex-col items-center justify-start p-4 sm:p-8 overflow-y-auto">
                                    <div className="w-full max-w-md bg-white border border-gray-200 shadow-2xl rounded-2xl overflow-hidden animate-in zoom-in-95">
                                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                                            <h3 className="font-black text-gray-900 flex items-center gap-2">
                                                <FileText className="w-4 h-4 text-blue-500" />
                                                Prévia do Recibo
                                            </h3>
                                            <button onClick={() => setShowPreview(false)} className="p-2 bg-white rounded-lg border border-gray-200 text-gray-400 hover:text-gray-900 transition-colors">
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                        {(() => {
                                            const prevData = getPreviewData();
                                            return (
                                                <div className="p-6 bg-white font-sans text-black" style={{ minHeight: '400px' }}>
                                                    <div className="text-center border-b border-dashed border-black pb-4 mb-4">
                                                        <h2 className="text-xl font-black leading-none mb-1 text-black tracking-tighter">{store?.name?.toUpperCase() || 'STOKOS ERP'}</h2>
                                                        <p className="text-[10px] font-black text-black">COMPROVANTE NÃO FISCAL</p>
                                                        <div className="mt-4 text-[10px] font-bold text-black space-y-0.5 text-left border-t border-dashed border-black pt-4">
                                                            <div className="flex justify-between"><span>DATA:</span> <span>{new Date(prevData.data).toLocaleString('pt-BR')}</span></div>
                                                            <div className="flex justify-between"><span>DOC:</span> <span>{prevData.comandaId.split('-')[0].toUpperCase()}</span></div>
                                                            <div className="flex justify-between"><span>PGTO:</span> <span>{prevData.pagamento}</span></div>
                                                            <div className="flex justify-between font-black"><span>CLIENTE:</span> <span>{prevData.customerName?.toUpperCase() || 'CONSUMIDOR'}</span></div>
                                                        </div>
                                                    </div>

                                                    <table className="w-full text-left text-[11px] mb-4 text-black">
                                                        <thead>
                                                            <tr className="border-b border-dashed border-black uppercase text-black">
                                                                <th className="py-1 font-black text-black">Item</th>
                                                                <th className="py-1 text-center font-black text-black">Qtd</th>
                                                                <th className="py-1 text-right font-black text-black">Total</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-dashed divide-black">
                                                            {prevData.items.map((item, idx) => (
                                                                <tr key={idx}>
                                                                    <td className="py-2 text-[10px] leading-tight pr-2">{item.nome}</td>
                                                                    <td className="py-2 text-center">{item.qtd}</td>
                                                                    <td className="py-2 text-right">R$ {item.total.toFixed(2)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>

                                                    <div className="border-t border-dashed border-black pt-4 text-right text-black">
                                                        <div className="space-y-0.5">
                                                            {(prevData.desconto > 0 || prevData.acrescimo > 0) && (
                                                                <div className="text-[10px] flex justify-between font-black text-black">
                                                                    <span>Subtotal:</span>
                                                                    <span>R$ {prevData.subtotal.toFixed(2)}</span>
                                                                </div>
                                                            )}
                                                            {prevData.desconto > 0 && (
                                                                <div className="text-[10px] flex justify-between font-black text-black">
                                                                    <span>Desconto:</span>
                                                                    <span>- R$ {prevData.desconto.toFixed(2)}</span>
                                                                </div>
                                                            )}
                                                            {prevData.acrescimo > 0 && (
                                                                <div className="text-[10px] flex justify-between font-black text-black">
                                                                    <span>Acréscimo:</span>
                                                                    <span>+ R$ {prevData.acrescimo.toFixed(2)}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="text-base font-black flex justify-between items-end pt-2 text-black mt-2 border-t border-black/10">
                                                            <span className="text-[10px] mb-1">TOTAL:</span>
                                                            <span>{prevData.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                        <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-3">
                                            <button onClick={() => setShowPreview(false)} className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 font-black rounded-xl text-xs uppercase tracking-widest hover:bg-gray-50 transition-colors shadow-sm">
                                                Voltar ao Pagamento
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8">

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                                    <div className="space-y-8">
                                        {/* Customer Selection */}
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

                                        {/* Payment Methods */}
                                        <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                                                    <Receipt className="w-5 h-5" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Pagamento</span>
                                                    <h3 className="text-sm font-black text-gray-900">Formas de Recebimento</h3>
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap gap-3">
                                                {['Dinheiro', 'PIX', 'Crédito', 'Débito', 'Fiado'].map(method => {
                                                    const isSelected = paymentMethods.includes(method);
                                                    return (
                                                        <button
                                                            key={method}
                                                            onClick={() => togglePaymentMethod(method)}
                                                            className={`py-3 px-6 text-xs font-black rounded-xl border transition-all active:scale-95 ${isSelected ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20' : 'bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:text-blue-600 shadow-sm'}`}
                                                        >
                                                            {method}
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        </div>

                                        {/* Payment Amount Allocation (when 2+ methods) */}
                                        {paymentMethods.length >= 2 && (() => {
                                            const finalTotal = Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0));
                                            const allocatedSum = paymentMethods.reduce((sum, m) => sum + (parseFloat(paymentAmounts[m]) || 0), 0);
                                            const isBalanced = Math.abs(allocatedSum - finalTotal) < 0.01;

                                            return (
                                                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-6 h-6 bg-amber-400 rounded-full flex items-center justify-center text-white text-xs font-black">$</div>
                                                        <div>
                                                            <span className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Dividir Pagamento</span>
                                                            <p className="text-[10px] text-amber-500 font-bold">Informe o valor pago em cada forma</p>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-3">
                                                        {paymentMethods.map((method) => (
                                                            <div key={method} className="flex items-center gap-3">
                                                                <span className="text-xs font-black text-gray-700 w-20 truncate">{method}</span>
                                                                <div className="relative flex-1">
                                                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">R$</span>
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        step="0.01"
                                                                        value={paymentAmounts[method] || ''}
                                                                        onChange={(e) => handlePaymentAmountChange(method, e.target.value)}
                                                                        placeholder="0,00"
                                                                        className="w-full bg-white border border-amber-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-black text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-400/30 focus:border-amber-400 transition-all font-mono"
                                                                    />
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className={`flex justify-between items-center pt-3 border-t border-amber-200 text-xs font-black ${isBalanced ? 'text-emerald-600' : 'text-rose-500'}`}>
                                                        <span>Alocado: {allocatedSum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                        <span>Total: {finalTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                    </div>
                                                    {!isBalanced && allocatedSum > 0 && (
                                                        <p className="text-[10px] font-bold text-rose-500">⚠ A soma dos valores deve ser igual ao total da venda</p>
                                                    )}
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* Financial Adjustments & Summary */}
                                    <div className="space-y-6">
                                        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-6">
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block ml-1">Desconto</label>
                                                    <div className="relative">
                                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs font-bold">R$</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={discount}
                                                            onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0).toString())}
                                                            className="w-full bg-slate-50 border border-gray-100 rounded-xl pl-8 pr-4 py-2.5 text-sm font-black text-rose-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/10 focus:border-rose-300 transition-all font-mono"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest block ml-1">Acréscimo</label>
                                                    <div className="relative">
                                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 text-xs font-bold">R$</span>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={increment}
                                                            onChange={(e) => setIncrement(Math.max(0, parseFloat(e.target.value) || 0).toString())}
                                                            className="w-full bg-slate-50 border border-gray-100 rounded-xl pl-8 pr-4 py-2.5 text-sm font-black text-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-300 transition-all font-mono"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="pt-6 border-t border-gray-100 space-y-3">
                                                <div className="flex justify-between items-center text-xs font-bold text-gray-400 uppercase tracking-widest">
                                                    <span>Subtotal</span>
                                                    <span>{currentTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                                </div>
                                                {(parseFloat(discount) > 0 || parseFloat(increment) > 0) && (
                                                    <div className="space-y-2">
                                                        {parseFloat(discount) > 0 && <div className="flex justify-between items-center text-xs font-black text-rose-500"><span>Desconto</span><span>- {(parseFloat(discount) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>}
                                                        {parseFloat(increment) > 0 && <div className="flex justify-between items-center text-xs font-black text-emerald-500"><span>Acréscimo</span><span>+ {(parseFloat(increment) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>}
                                                    </div>
                                                )}
                                                <div className="pt-4 border-t border-gray-100 flex justify-between items-end">
                                                    <div>
                                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">Total Final</span>
                                                        <span className="text-4xl font-black text-gray-900 tracking-tighter leading-none">
                                                            {Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                                        </span>
                                                    </div>
                                                    <Receipt className="w-10 h-10 text-gray-100" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bike/Moto Identification */}
                                        <div className="space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">Identificação do Atendimento</span>
                                                    <h3 className="text-sm font-black text-gray-900">Moto / Bike / Placa</h3>
                                                </div>
                                            </div>
                                            <input
                                                type="text"
                                                placeholder="Ex: Honda CB 500 - Placa ABC-1234..."
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                className="w-full px-4 py-3 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm font-bold transition-all"
                                            />
                                        </div>


                                    </div>
                                </div>

                            </div>

                            {/* PREMIUM NEXUS FOOTER - FIXED AT BOTTOM */}
                            <div className="px-8 py-6 bg-white border-t border-gray-200 flex flex-col sm:flex-row items-center gap-6 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] z-10">
                                {/* secondary actions */}
                                <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-start">
                                    <button
                                        onClick={() => setStep(1)}
                                        className="group flex items-center gap-2 px-4 py-2 text-[11px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-900 transition-all"
                                    >
                                        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                                        Voltar
                                    </button>

                                    {initialComandaId && (
                                        <button
                                            onClick={handleCancelService}
                                            disabled={isFinalizing}
                                            className="flex items-center gap-2 px-4 py-2 text-rose-400 hover:text-rose-600 font-black text-[11px] uppercase tracking-widest transition-all disabled:opacity-50"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                            Cancelar
                                        </button>
                                    )}

                                    <button
                                        onClick={() => setShowPreview(true)}
                                        className="flex items-center gap-2 px-4 py-2 text-blue-500 hover:text-blue-700 font-black text-[11px] uppercase tracking-widest transition-all disabled:opacity-50"
                                    >
                                        <FileText className="w-4 h-4" />
                                        Prévia Recibo
                                    </button>
                                </div>

                                {/* primary actions */}
                                <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto sm:ml-auto">
                                    <button
                                        onClick={() => handleCheckout('aberta')}
                                        disabled={isFinalizing || cart.length === 0}
                                        className="group w-full sm:w-auto h-14 px-8 bg-white border-2 border-amber-500 text-amber-600 hover:bg-amber-50 font-black rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-95 disabled:opacity-30 flex items-center justify-center gap-3"
                                    >
                                        <Save className="w-5 h-5 transition-transform group-hover:scale-110" />
                                        {isFinalizing ? 'Processando...' : 'Manter na Oficina'}
                                    </button>

                                    <button
                                        onClick={() => handleCheckout('finalizada')}
                                        disabled={isFinalizing || paymentMethods.length === 0 || (paymentMethods.length >= 2 && Math.abs(paymentMethods.reduce((s, m) => s + (parseFloat(paymentAmounts[m]) || 0), 0) - Math.max(0, currentTotal - (parseFloat(discount) || 0) + (parseFloat(increment) || 0))) > 0.01)}
                                        className="group w-full sm:w-auto h-14 px-10 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase tracking-widest transition-all active:scale-95 shadow-xl shadow-emerald-600/20 disabled:opacity-50 flex items-center justify-center gap-3"
                                    >
                                        <CheckCircle className="w-6 h-6 transition-transform group-hover:rotate-12" />
                                        {isFinalizing ? 'Finalizando...' : 'Concluir Serviço'}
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