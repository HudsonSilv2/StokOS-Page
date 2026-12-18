import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings } from 'lucide-react';

const TOUCH_SPIN_MS = 220;

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Botão de configurações com a engrenagem animada.
 *
 * Desktop (mouse): gira no hover, como antes.
 * Celular/tablet (toque): não existe hover, então gira no toque e só depois navega,
 * para a animação aparecer. Tudo em CSS (transform), sem spring do framer-motion
 * nem backdrop-blur, que eram o que travava no celular.
 */
const SettingsButton = ({ className = '', label, labelClassName = '' }) => {
    const navigate = useNavigate();
    const [spinning, setSpinning] = useState(false);
    const pointerType = useRef('mouse');
    const timer = useRef(null);

    useEffect(() => () => clearTimeout(timer.current), []);

    const handleClick = () => {
        const isTouch = pointerType.current !== 'mouse';
        if (!isTouch || prefersReducedMotion()) {
            navigate('/settings');
            return;
        }
        if (spinning) return;
        setSpinning(true);
        timer.current = setTimeout(() => navigate('/settings'), TOUCH_SPIN_MS);
    };

    return (
        <button
            type="button"
            onPointerDown={(e) => { pointerType.current = e.pointerType || 'mouse'; }}
            onClick={handleClick}
            title="Configurações do Sistema"
            aria-label="Configurações do Sistema"
            className={`group flex items-center gap-2 p-2.5 text-gray-500 bg-white border border-gray-100 rounded-2xl shadow-sm transition-[color,border-color,box-shadow,transform] duration-200 hover:text-blue-600 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/10 active:scale-95 [-webkit-tap-highlight-color:transparent] ${spinning ? 'text-blue-600 border-blue-200' : ''} ${className}`}
        >
            <Settings
                className={`w-5 h-5 will-change-transform transition-transform ease-out motion-reduce:transition-none ${spinning ? 'rotate-180 duration-200' : 'duration-300 group-hover:rotate-180 group-hover:scale-110'}`}
            />
            {label && <span className={`text-[10px] font-bold uppercase tracking-widest ${labelClassName}`}>{label}</span>}
        </button>
    );
};

export default SettingsButton;
