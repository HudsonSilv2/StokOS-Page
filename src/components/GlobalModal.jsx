import React from 'react';
import { useModal } from '../context/ModalContext';
import { AlertTriangle, AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const GlobalModal = () => {
    const { modalConfig, closeModal } = useModal();
    const { isOpen, type, title, message, onConfirm, onCancel, confirmText, cancelText } = modalConfig;

    if (!isOpen) return null;

    const getIcon = () => {
        switch (type) {
            case 'error':
                return <AlertCircle className="w-6 h-6 text-rose-600" />;
            case 'warning':
                return <AlertTriangle className="w-6 h-6 text-amber-600" />;
            case 'success':
                return <CheckCircle2 className="w-6 h-6 text-emerald-600" />;
            case 'confirm':
                return <AlertTriangle className="w-6 h-6 text-amber-600" />;
            default:
                return <Info className="w-6 h-6 text-blue-600" />;
        }
    };

    const getIconBg = () => {
        switch (type) {
            case 'error': return 'bg-rose-100';
            case 'warning': return 'bg-amber-100';
            case 'success': return 'bg-emerald-100';
            case 'confirm': return 'bg-amber-100';
            default: return 'bg-blue-100';
        }
    };

    const handleConfirm = () => {
        if (onConfirm) onConfirm();
        closeModal();
    };

    const handleCancel = () => {
        if (onCancel) onCancel();
        closeModal();
    };

    return (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-scale-in border border-gray-100">
                <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div className={`w-12 h-12 rounded-full ${getIconBg()} flex items-center justify-center`}>
                            {getIcon()}
                        </div>
                        <button 
                            onClick={closeModal}
                            className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    
                    <h3 className="text-xl font-black text-gray-900 mb-2 tracking-tight">
                        {title}
                    </h3>
                    <p className="text-sm text-gray-500 leading-relaxed">
                        {message}
                    </p>
                </div>

                <div className="bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-100">
                    {cancelText && (
                        <button
                            onClick={handleCancel}
                            className="flex-1 py-2.5 bg-white border border-gray-300 rounded-xl font-bold text-gray-700 hover:bg-gray-50 transition-colors active:scale-95"
                        >
                            {cancelText}
                        </button>
                    )}
                    <button
                        onClick={handleConfirm}
                        className={`flex-1 py-2.5 rounded-xl font-bold text-white transition-all active:scale-95 shadow-md ${
                            type === 'error' ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20' :
                            type === 'warning' || type === 'confirm' ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20' :
                            type === 'success' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20' :
                            'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                        }`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GlobalModal;
