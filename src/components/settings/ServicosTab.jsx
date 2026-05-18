import React, { useState } from 'react';
import { useSettings } from '../../context/SettingsContext';
import { useModal } from '../../context/ModalContext';
import { formatBRL } from '../../utils';
import { Wrench, Plus, Trash2, Edit2, Check, X } from 'lucide-react';

const ServicosTab = () => {
    const { services, addService, removeService, updateService } = useSettings();
    const { showAlert } = useModal();

    const [newServiceName, setNewServiceName] = useState('');
    const [newServicePrice, setNewServicePrice] = useState('');
    const [editingServiceId, setEditingServiceId] = useState(null);
    const [editName, setEditName] = useState('');
    const [editPrice, setEditPrice] = useState('');

    const handleAddService = async (e) => {
        e.preventDefault();
        if (!newServiceName.trim()) {
            showAlert('Informe o nome do serviço', 'error');
            return;
        }
        const price = parseFloat(newServicePrice.replace(',', '.')) || 0;
        if (price < 0) {
            showAlert('O preço do serviço não pode ser menor que zero', 'error');
            return;
        }
        const { error } = await addService(newServiceName.trim(), price);
        if (error) {
            showAlert('Erro ao cadastrar serviço: ' + error.message, 'error');
        } else {
            setNewServiceName('');
            setNewServicePrice('');
            showAlert('Serviço cadastrado com sucesso!', 'success');
        }
    };

    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-200 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 mb-2 font-black tracking-tight uppercase text-[14px]">Catálogo de Serviços</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">Mão de obra e serviços recorrentes</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
                        <Wrench className="w-6 h-6" />
                    </div>
                </div>

                <form onSubmit={handleAddService} className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <div className="sm:col-span-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Nome do Serviço</label>
                        <input type="text" value={newServiceName} onChange={(e) => setNewServiceName(e.target.value.toUpperCase())} placeholder="Ex: Troca de Óleo..." className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold" />
                    </div>
                    <div className="sm:col-span-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Preço Base (R$)</label>
                        <input type="text" value={newServicePrice} onChange={(e) => setNewServicePrice(e.target.value)} placeholder="0,00" className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-bold" />
                    </div>
                    <div className="flex items-end">
                        <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-6 rounded-xl transition-all shadow-lg shadow-blue-600/20 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95">
                            <Plus className="w-5 h-5" /> Adicionar Serviço
                        </button>
                    </div>
                </form>

                <div className="bg-slate-50 border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                    {services.length === 0 ? (
                        <div className="p-12 text-center text-gray-400 text-[10px] font-black uppercase tracking-widest">Nenhum serviço cadastrado ainda.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-100/50 border-b border-gray-200 text-[10px] uppercase tracking-widest text-gray-400 font-black">
                                        <th className="px-6 py-4">Serviço</th>
                                        <th className="px-6 py-4 text-right">Preço Base</th>
                                        <th className="px-6 py-4 text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {services.map(service => (
                                        <tr key={service.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 text-sm font-bold text-gray-700 uppercase">
                                                {editingServiceId === service.id ? (
                                                    <input type="text" value={editName} onChange={e => setEditName(e.target.value.toUpperCase())} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none uppercase" />
                                                ) : service.name}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-black text-blue-600 text-right">
                                                {editingServiceId === service.id ? (
                                                    <div className="flex items-center justify-end gap-2">
                                                        <span className="text-gray-400">R$</span>
                                                        <input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} className="w-24 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-right" />
                                                    </div>
                                                ) : formatBRL(service.base_price)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {editingServiceId === service.id ? (
                                                        <>
                                                            <button
                                                                onClick={async () => {
                                                                    const price = parseFloat(String(editPrice).replace(',', '.'));
                                                                    if (price < 0) { showAlert('O preço não pode ser menor que zero', 'error'); return; }
                                                                    await updateService(service.id, { name: editName, base_price: price });
                                                                    setEditingServiceId(null);
                                                                    showAlert('Serviço atualizado!', 'success');
                                                                }}
                                                                className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-lg transition-all" title="Salvar Alterações"
                                                            ><Check className="w-4 h-4" /></button>
                                                            <button onClick={() => setEditingServiceId(null)} className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-all" title="Cancelar"><X className="w-4 h-4" /></button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button
                                                                onClick={() => { setEditingServiceId(service.id); setEditName(service.name); setEditPrice(service.base_price); }}
                                                                className="p-2 text-gray-300 hover:text-blue-500 transition-all rounded-lg hover:bg-blue-50" title="Editar Serviço"
                                                            ><Edit2 className="w-4 h-4" /></button>
                                                            <button onClick={() => removeService(service.id)} className="p-2 text-gray-300 hover:text-red-500 transition-all rounded-lg hover:bg-red-50" title="Excluir Serviço"><Trash2 className="w-4 h-4" /></button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ServicosTab;
