import { AlertCircle, CheckCircle2 } from 'lucide-react';

export const FALLBACK_IMAGE = 'https://qmknlcsxnyeqmfjlnhml.supabase.co/storage/v1/object/public/stokos-images/stokos_icon.png';

/** Mesmas regras de status que o card de desktop sempre usou. */
export function getStockStatus(item, infiniteStockMode) {
    if (infiniteStockMode) {
        return { label: 'INFINITO', tone: 'ok', Icon: CheckCircle2 };
    }
    if (item.quantidade_estoque === 0) {
        return { label: 'ESGOTADO', tone: 'out', Icon: AlertCircle };
    }
    if (item.quantidade_estoque < (item.estoque_minimo || 1)) {
        return { label: 'REPOSIÇÃO', tone: 'low', Icon: AlertCircle };
    }
    return { label: 'SAUDÁVEL', tone: 'ok', Icon: CheckCircle2 };
}

export const STATUS_STYLES = {
    ok: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    low: 'text-amber-700 bg-amber-50 border-amber-100',
    out: 'text-rose-700 bg-rose-50 border-rose-100',
};

export const formatPrice = (valor) => (Number(valor) || 0).toFixed(2).replace('.', ',');

export const supplierName = (item) => item.suppliers?.name || item.fornecedor || '';
