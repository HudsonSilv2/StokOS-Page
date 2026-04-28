/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useCallback } from 'react';

const ModalContext = createContext(null);

export const ModalProvider = ({ children }) => {
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        type: 'info', // 'info', 'warning', 'error', 'success', 'confirm'
        title: '',
        message: '',
        onConfirm: null,
        onCancel: null,
        confirmText: 'OK',
        cancelText: 'Cancelar'
    });

    const showAlert = useCallback((title, message, type = 'info') => {
        setModalConfig({
            isOpen: true,
            type,
            title,
            message,
            onConfirm: null,
            onCancel: null,
            confirmText: 'Entendi',
            cancelText: ''
        });
    }, []);

    const showConfirm = useCallback((title, message, onConfirm, onCancel = null, options = {}) => {
        setModalConfig({
            isOpen: true,
            type: options.type || 'confirm',
            title,
            message,
            onConfirm,
            onCancel,
            confirmText: options.confirmText || 'Confirmar',
            cancelText: options.cancelText || 'Cancelar'
        });
    }, []);

    const closeModal = useCallback(() => {
        setModalConfig(prev => ({ ...prev, isOpen: false }));
    }, []);

    return (
        <ModalContext.Provider value={{ modalConfig, showAlert, showConfirm, closeModal }}>
            {children}
        </ModalContext.Provider>
    );
};

export const useModal = () => {
    const context = useContext(ModalContext);
    if (!context) {
        throw new Error('useModal must be used within a ModalProvider');
    }
    return context;
};
