export const auditLogger = (action, metadata = {}) => {
    const logEntry = {
        action,
        timestamp: new Date().toISOString(),
        ...metadata,
    };
    console.log(`[AUDIT LOG] ${action}:`, logEntry);
};

export const AUDIT_ACTIONS = {
    MODEL_SELECTED: 'MODEL_SELECTED',
    SEARCH_PERFORMED: 'SEARCH_PERFORMED',
    CATALOG_VIEWED: 'CATALOG_VIEWED',
};
