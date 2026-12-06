import React, { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import { printReceipt, downloadReceiptImage } from './comanda/receiptActions';
import { supabase } from '../supabaseClient';
import { auditLogger, AUDIT_ACTIONS } from '../auditLogger';
import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';
import { useSettings } from '../context/SettingsContext';
import ComandaSuccess from './comanda/ComandaSuccess';
import ComandaItemsStep from './comanda/ComandaItemsStep';
import ComandaReceiptPreview from './comanda/ComandaReceiptPreview';
import ComandaCustomerPicker from './comanda/ComandaCustomerPicker';
import ComandaPaymentMethods from './comanda/ComandaPaymentMethods';
import ComandaSummary from './comanda/ComandaSummary';
import ComandaFooter from './comanda/ComandaFooter';
import { salvarComanda, cancelarComanda, buildPayments, buildReceiptItems, isInsufficientStock } from '../services/comandaService';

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
                    // Atomic: returns reserved parts to stock and cancels in one DB transaction
                    const { error } = await cancelarComanda(initialComandaId);
                    if (error) throw new Error(error.message);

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

            // 0. Ensure customer exists
            if (!selectedCustomer && !customerSearch.trim()) {
                showAlert('O nome do cliente é obrigatório para identificação.', 'warning');
                setIsFinalizing(false);
                return;
            }
            const customerId = await createCustomerIfNew();

            const finalCustomerName = selectedCustomer ? selectedCustomer.name : (customerSearch.trim() || 'Consumidor');

            const payments = buildPayments(finalStatus, paymentMethods, paymentAmounts, totalValue);
            const receiptItems = buildReceiptItems(cart);
            const receiptDate = new Date().toISOString();

            // 1. Single atomic call: comanda + items + stock delta + nota + cash flow.
            const { data: result, error: rpcErr } = await salvarComanda({
                comandaId: initialComandaId,
                status: finalStatus,
                customerId,
                notes,
                cart,
                discount: numericDiscount,
                increment: numericIncrement,
                payments,
                receipt: { items: receiptItems, data: receiptDate, storeName: store.name, customerName: finalCustomerName },
                customerName: finalCustomerName
            });

            if (rpcErr) {
                if (isInsufficientStock(rpcErr)) {
                    showAlert(`${rpcErr.message}. Alguém pode ter vendido enquanto você editava.`, 'error');
                    return;
                }
                throw new Error(rpcErr.message);
            }

            const comandaId = result.comanda_id;

            if (finalStatus === 'finalizada') {
                setSuccessData({
                    comandaId,
                    notaId: result.nota_id,
                    subtotal: Number(result.subtotal),
                    desconto: numericDiscount,
                    acrescimo: numericIncrement,
                    total: Number(result.total),
                    items: receiptItems,
                    pagamento: pgtosStr,
                    data: receiptDate,
                    storeName: store.name,
                    customerName: finalCustomerName
                });

                // Audit Log for Sale
                auditLogger(AUDIT_ACTIONS.SALE_COMPLETED, {
                    comandaId,
                    total: Number(result.total),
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
        } catch (err) {
            showAlert('Erro ao processar: ' + err.message, 'error');
        } finally {
            setIsFinalizing(false);
        }
    };

    const printPhysicalReceipt = () => printReceipt(successData, store);

    const downloadReceipt = async () => {
        setIsDownloading(true);
        try {
            await downloadReceiptImage(successData.comandaId);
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
                    <ComandaSuccess successData={successData} store={store} downloadReceipt={downloadReceipt} isDownloading={isDownloading} printPhysicalReceipt={printPhysicalReceipt} handleCloseFull={handleCloseFull} />
                ) :
                    step === 1 ? (
                        /* STEP 1: ITENS */
                        <ComandaItemsStep searchTerm={searchTerm} setSearchTerm={setSearchTerm} services={services} searchResults={searchResults} handleAddToCart={handleAddToCart} handleAddServiceToCart={handleAddServiceToCart} cart={cart} handleRemoveFromCart={handleRemoveFromCart} handleUpdateQuantity={handleUpdateQuantity} currentTotal={currentTotal} setStep={setStep} />
                    ) : (
                        /* STEP 2: PAGAMENTO */
                        <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 relative">
                            <ComandaReceiptPreview showPreview={showPreview} setShowPreview={setShowPreview} getPreviewData={getPreviewData} store={store} />

                            <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8">

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

                                    <div className="space-y-8">
                                        {/* Customer Selection */}
                                        <ComandaCustomerPicker selectedCustomer={selectedCustomer} setSelectedCustomer={setSelectedCustomer} customerSearch={customerSearch} setCustomerSearch={setCustomerSearch} showCustomerResults={showCustomerResults} setShowCustomerResults={setShowCustomerResults} customers={customers} />

                                        {/* Payment Methods */}
                                        <ComandaPaymentMethods paymentMethods={paymentMethods} togglePaymentMethod={togglePaymentMethod} paymentAmounts={paymentAmounts} handlePaymentAmountChange={handlePaymentAmountChange} currentTotal={currentTotal} discount={discount} increment={increment} />
                                    </div>

                                    {/* Financial Adjustments & Summary */}
                                    <ComandaSummary discount={discount} setDiscount={setDiscount} increment={increment} setIncrement={setIncrement} currentTotal={currentTotal} notes={notes} setNotes={setNotes} />
                                </div>

                            </div>

                            {/* PREMIUM NEXUS FOOTER - FIXED AT BOTTOM */}
                            <ComandaFooter setStep={setStep} initialComandaId={initialComandaId} handleCancelService={handleCancelService} isFinalizing={isFinalizing} setShowPreview={setShowPreview} handleCheckout={handleCheckout} cart={cart} paymentMethods={paymentMethods} paymentAmounts={paymentAmounts} currentTotal={currentTotal} discount={discount} increment={increment} />
                        </div>
                    )}
            </div>
        </div>
    );
};

export default ComandaModal;