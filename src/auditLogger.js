import { supabase } from './supabaseClient';

export const auditLogger = async (action, metadata = {}, userId = null, storeId = null) => {
    const logEntry = {
        action,
        created_at: new Date().toISOString(),
        user_id: userId,
        store_id: storeId,
        metadata,
    };

    // Console fallback for dev
    if (import.meta.env.DEV) console.log(`[AUDIT LOG] ${action}:`, logEntry);

    // Persist to DB if we have a store_id
    if (storeId) {
        const { error } = await supabase
            .from('audit_logs')
            .insert(logEntry);

        if (error) console.error('Error persisting audit log:', error);
    }
};

export const AUDIT_ACTIONS = {
    MODEL_SELECTED: 'MODEL_SELECTED',
    SEARCH_PERFORMED: 'SEARCH_PERFORMED',
    CATALOG_VIEWED: 'CATALOG_VIEWED',
    CASH_ADJUSTED: 'CASH_ADJUSTED',
    SALE_COMPLETED: 'SALE_COMPLETED',
    PART_CREATED: 'PART_CREATED',
    PART_UPDATED: 'PART_UPDATED',
    PART_DELETED: 'PART_DELETED',
    CASH_FLOW_ENTRY: 'CASH_FLOW_ENTRY',
    SERVICE_CREATED: 'SERVICE_CREATED',
    SERVICE_UPDATED: 'SERVICE_UPDATED',
    SERVICE_DELETED: 'SERVICE_DELETED',
};
