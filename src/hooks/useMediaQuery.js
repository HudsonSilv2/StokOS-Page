import { useCallback, useSyncExternalStore } from 'react';

export const DESKTOP_QUERY = '(min-width: 1024px)';

const hasMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Retorna se a media query bate agora e re-renderiza quando muda.
 * Sem matchMedia (SSR, jsdom), devolve `fallback`.
 */
export function useMediaQuery(query, fallback = true) {
    const subscribe = useCallback((onChange) => {
        if (!hasMatchMedia()) return () => {};
        const mq = window.matchMedia(query);
        mq.addEventListener?.('change', onChange);
        return () => mq.removeEventListener?.('change', onChange);
    }, [query]);

    const getSnapshot = () => (hasMatchMedia() ? window.matchMedia(query).matches : fallback);

    return useSyncExternalStore(subscribe, getSnapshot, () => fallback);
}

/** true a partir de 1024px (breakpoint `lg` do Tailwind). */
export const useIsDesktop = () => useMediaQuery(DESKTOP_QUERY, true);
