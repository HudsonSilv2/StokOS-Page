import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Search, Phone, Mail, History, Loader2, User, ChevronRight, X, Trash2, Pencil } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useStore } from '../context/StoreContext';
import { useModal } from '../context/ModalContext';

const Customers = () => {
    const { store } = useStore();
    const navigate = useNavigate();
    const { showAlert, showConfirm } = useModal();
    const [loading, setLoading] = useState(true);
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
    const [editCustomer, setEditCustomer] = useState(null);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [purchaseHistory, setPurchaseHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const fetchCustomers = useCallback(async () => {
        if (!store) return;
        setLoading(true);
        const { data, error } = await supabase
            .from('customers')
            .select('*')
            .eq('store_id', store.id)
            .order('name', { ascending: true });

        if (error) console.error('Erro:', error);
        else setCustomers(data || []);
        setLoading(false);
    }, [store]);

    useEffect(() => {
        if (store) {
            const timer = setTimeout(() => fetchCustomers(), 0);
            return () => clearTimeout(timer);
        }
    }, [store, fetchCustomers]);

    const handleAddCustomer = async (e) => {
        e.preventDefault();
        const { error } = await supabase
            .from('customers')
            .insert({ ...newCustomer, store_id: store.id });

        if (error) {
            showAlert('Erro ao salvar', error.message, 'error');
        } else {
            setIsAdding(false);
            setNewCustomer({ name: '', phone: '', email: '' });
            fetchCustomers();
        }
    };

    const handleEditCustomer = async (e) => {
        e.preventDefault();
        if (!editCustomer) return;

        const { error } = await supabase
            .from('customers')
            .update({
                name: editCustomer.name,
                phone: editCustomer.phone,
                email: editCustomer.email
            })
            .eq('id', editCustomer.id)
            .eq('store_id', store.id);

        if (error) {
            showAlert('Erro ao atualizar', error.message, 'error');
        } else {
            setIsEditing(false);
            setEditCustomer(null);
            fetchCustomers();
            if (selectedCustomer?.id === editCustomer.id) {
                setSelectedCustomer({ ...selectedCustomer, ...editCustomer });
            }
        }
    };

    const handleDeleteCustomer = (id) => {
        showConfirm(
            'Excluir Cliente',
            'Tem certeza que deseja excluir este cliente? Esta ação não pode ser desfeita.',
            async () => {
                const { error } = await supabase
                    .from('customers')
                    .delete()
                    .eq('id', id)
                    .eq('store_id', store.id);

                if (error) {
                    showAlert('Erro ao excluir', error.message, 'error');
                } else {
                    setSelectedCustomer(null);
                    fetchCustomers();
                }
            },
            null,
            { type: 'error', confirmText: 'Excluir' }
        );
    };

    const fetchHistory = async (customer) => {
        setSelectedCustomer(customer);
        setLoadingHistory(true);
        const { data, error } = await supabase
            .from('notas')
            .select('conteudo_recibo, created_at')
            .eq('store_id', store.id)
            .eq('customer_id', customer.id) // We'll need to make sure this is linked in ComandaModal too
            .order('created_at', { ascending: false });

        if (error) console.error(error);
        else setPurchaseHistory(data || []);
        setLoadingHistory(false);
    };

    const filteredCustomers = customers.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone?.includes(searchTerm)
    );

    return (
        <div className="flex-1 bg-slate-50 min-h-screen p-4 md:p-8 animate-fade-in">
            <div className="max-w-5xl mx-auto">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-blue-600 transition-colors mb-6"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar para Dashboard
                </button>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Clientes</h1>
                        <p className="text-gray-500 font-medium">Gerencie o cadastro e histórico de compras dos seus clientes.</p>
                    </div>
                    <button
                        onClick={() => setIsAdding(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                    >
                        <UserPlus className="w-5 h-5" />
                        Novo Cliente
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Customer List */}
                    <div className="lg:col-span-1 flex flex-col gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                placeholder="Buscar por nome ou telefone..."
                                className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none font-medium text-sm"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                            {loading ? (
                                <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 text-blue-600 animate-spin" /></div>
                            ) : filteredCustomers.length === 0 ? (
                                <div className="p-8 text-center text-sm text-gray-400 font-medium">Nenhum cliente encontrado.</div>
                            ) : (
                                <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                                    {filteredCustomers.map(c => (
                                        <button
                                            key={c.id}
                                            onClick={() => fetchHistory(c)}
                                            className={`w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors ${selectedCustomer?.id === c.id ? 'bg-blue-50/50' : ''}`}
                                        >
                                            <div className="text-left">
                                                <p className="font-bold text-gray-900">{c.name}</p>
                                                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                                                    <Phone className="w-3 h-3" /> {c.phone || 'Sem telefone'}
                                                </p>
                                            </div>
                                            <ChevronRight className={`w-4 h-4 text-gray-300 transition-transform ${selectedCustomer?.id === c.id ? 'translate-x-1 text-blue-500' : ''}`} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Details / History */}
                    <div className="lg:col-span-2">
                        {selectedCustomer ? (
                            <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm animate-slide-up">
                                <div className="flex items-start justify-between mb-8">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-200">
                                            <User className="w-8 h-8" />
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-black text-gray-900 leading-tight">{selectedCustomer.name}</h2>
                                            <div className="flex flex-wrap gap-4 mt-1">
                                                <span className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                                                    <Phone className="w-4 h-4" /> {selectedCustomer.phone || 'N/A'}
                                                </span>
                                                <span className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                                                    <Mail className="w-4 h-4" /> {selectedCustomer.email || 'N/A'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => {
                                                setEditCustomer({ ...selectedCustomer });
                                                setIsEditing(true);
                                            }}
                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                                            title="Editar Cliente"
                                        >
                                            <Pencil className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteCustomer(selectedCustomer.id)}
                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                                            title="Excluir Cliente"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-8">
                                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                                        <History className="w-5 h-5 text-gray-400" />
                                        Histórico de Compras
                                    </h3>

                                    {loadingHistory ? (
                                        <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 text-blue-600 animate-spin" /></div>
                                    ) : purchaseHistory.length === 0 ? (
                                        <div className="p-12 text-center bg-slate-50/50 rounded-2xl border border-dashed border-gray-200">
                                            <p className="text-sm text-gray-400 font-medium">Este cliente ainda não possui compras registradas.</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            {purchaseHistory.map((h, i) => {
                                                const data = typeof h.conteudo_recibo === 'string' ? JSON.parse(h.conteudo_recibo) : h.conteudo_recibo;
                                                return (
                                                    <div key={i} className="p-4 bg-white border border-gray-100 rounded-xl flex items-center justify-between hover:border-gray-200 transition-all shadow-sm">
                                                        <div>
                                                            <p className="text-sm font-bold text-gray-900">
                                                                #{new Date(h.created_at).getTime().toString().slice(-6)} - {new Date(h.created_at).toLocaleDateString()}
                                                            </p>
                                                            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[200px] md:max-w-md">
                                                                {data.items?.map(it => `${it.quantidade}x ${it.nome}`).join(', ')}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-lg font-black text-blue-600">
                                                                R$ {data.total?.toFixed(2).replace('.', ',')}
                                                            </p>
                                                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{data.pagamento}</p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="h-full min-h-[400px] bg-white border border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center p-12 text-center opacity-60">
                                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                    <User className="w-10 h-10 text-gray-300" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-400">Selecione um cliente</h3>
                                <p className="text-sm text-gray-400 max-w-xs">Clique em um cliente na lista ao lado para ver detalhes e histórico completo.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Add Modal */}
            {isAdding && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">
                        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                            <h2 className="text-xl font-bold text-gray-900 font-black uppercase tracking-tight">Novo Cliente</h2>
                            <button onClick={() => setIsAdding(false)} className="p-2 text-gray-400 hover:bg-gray-200 rounded-lg transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleAddCustomer} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Nome Completo *</label>
                                <input required className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                    value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Telefone / WhatsApp</label>
                                    <input className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                        value={newCustomer.phone} onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">E-mail</label>
                                    <input type="email" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                        value={newCustomer.email} onChange={e => setNewCustomer({ ...newCustomer, email: e.target.value })} />
                                </div>
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-3 text-sm font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors">Cancelar</button>
                                <button type="submit" className="flex-[2] bg-blue-600 text-white py-3 rounded-xl font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-all">Salvar Cliente</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {isEditing && editCustomer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-scale-in">
                        <div className="px-6 py-4 flex items-center justify-between border-b border-gray-100 bg-gray-50/50">
                            <h2 className="text-xl font-bold text-gray-900 font-black uppercase tracking-tight">Editar Cliente</h2>
                            <button onClick={() => setIsEditing(false)} className="p-2 text-gray-400 hover:bg-gray-200 rounded-lg transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        <form onSubmit={handleEditCustomer} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Nome Completo *</label>
                                <input required className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                    value={editCustomer.name} onChange={e => setEditCustomer({ ...editCustomer, name: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">Telefone / WhatsApp</label>
                                    <input className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                        value={editCustomer.phone} onChange={e => setEditCustomer({ ...editCustomer, phone: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5 ml-1">E-mail</label>
                                    <input type="email" className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:bg-white outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition-all"
                                        value={editCustomer.email} onChange={e => setEditCustomer({ ...editCustomer, email: e.target.value })} />
                                </div>
                            </div>
                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setIsEditing(false)} className="flex-1 py-3 text-sm font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-colors">Cancelar</button>
                                <button type="submit" className="flex-[2] bg-blue-600 text-white py-3 rounded-xl font-black uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-all">Salvar Alterações</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;
