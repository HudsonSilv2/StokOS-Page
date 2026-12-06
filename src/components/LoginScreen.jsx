import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn, Check, AlertTriangle, Mail, Lock, Receipt, Boxes, Wallet } from 'lucide-react';

const FEATURES = [
    { icon: Receipt, title: 'Do balcão ao recibo', text: 'Abra a comanda, adicione peças e mão de obra e finalize com pagamento dividido.' },
    { icon: Boxes, title: 'Estoque sempre certo', text: 'A peça é reservada quando entra na comanda e volta sozinha se o serviço for cancelado.' },
    { icon: Wallet, title: 'Caixa do dia sem planilha', text: 'Cada venda entra no caixa na hora. O fiado fica separado.' },
];

const inputClass = 'w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all font-medium text-gray-900 outline-none placeholder:text-gray-300';

/** Tela de login: painel da marca (desktop) + formulário (senha ou link por e-mail). */
const LoginScreen = ({ login, loginWithMagicLink }) => {
    const [method, setMethod] = useState('password'); // 'password' | 'magic_link'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [magicLinkSent, setMagicLinkSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(false);
        const { error: err } = method === 'password'
            ? await login(email, password)
            : await loginWithMagicLink(email);
        if (err) setError(true);
        else if (method === 'magic_link') setMagicLinkSent(true);
        setIsSubmitting(false);
    };

    const switchMethod = (next) => {
        setMethod(next);
        setError(false);
        setMagicLinkSent(false);
    };

    return (
        <div className="min-h-screen w-full grid lg:grid-cols-[1.1fr_1fr] bg-white">
            {/* Painel da marca (desktop) */}
            <aside className="hidden lg:flex flex-col justify-between bg-slate-900 text-white p-12 xl:p-16 relative overflow-hidden">
                <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-[#FF3F00]/10" aria-hidden="true" />
                <div className="flex items-center gap-3 relative">
                    <img src="/stokos_icon.png" alt="" className="w-10 h-10 rounded-xl bg-white p-1.5" />
                    <span className="text-xl font-black tracking-tight">StokOS</span>
                </div>

                <div className="relative max-w-md">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#FF3F00] mb-4">PDV e estoque para oficinas</p>
                    <h1 className="text-4xl xl:text-5xl font-black leading-[1.05] tracking-tight mb-10">
                        A oficina inteira no celular, do balcão ao caixa.
                    </h1>
                    <ul className="space-y-6">
                        {FEATURES.map((f) => (
                            <li key={f.title} className="flex gap-4">
                                <div className="shrink-0 w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                                    <f.icon className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <p className="font-bold">{f.title}</p>
                                    <p className="text-sm text-slate-400 leading-relaxed">{f.text}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="relative flex items-center gap-3 text-slate-500">
                    <span className="text-[10px] font-bold uppercase tracking-widest">Desenvolvido por</span>
                    <img src="/agile_logo.png" alt="AGILE" className="h-5 object-contain brightness-0 invert opacity-60" />
                </div>
            </aside>

            {/* Formulário */}
            <main className="flex flex-col min-h-screen bg-slate-50 lg:bg-white">
                <div className="flex-1 flex items-center justify-center px-5 py-10 sm:px-10">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className="w-full max-w-md"
                    >
                        {/* Marca (mobile) */}
                        <div className="lg:hidden flex items-center gap-3 mb-10">
                            <img src="/stokos_icon.png" alt="" className="w-10 h-10 rounded-xl bg-white p-1.5 border border-gray-100 shadow-sm" />
                            <div>
                                <p className="text-lg font-black text-gray-900 leading-none">StokOS</p>
                                <p className="text-xs text-gray-500 font-medium mt-1">PDV e estoque para oficinas</p>
                            </div>
                        </div>

                        <div className="mb-8">
                            <h2 className="text-3xl font-black text-gray-900 tracking-tight">Entrar</h2>
                            <p className="text-gray-500 mt-2">Acesse a sua loja com o e-mail cadastrado.</p>
                        </div>

                        <div className="flex p-1 bg-slate-100 rounded-xl mb-8" role="tablist">
                            {[['password', 'Com senha'], ['magic_link', 'Link por e-mail']].map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    role="tab"
                                    aria-selected={method === key}
                                    onClick={() => switchMethod(key)}
                                    className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all ${method === key ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            {magicLinkSent ? (
                                <motion.div
                                    key="sent"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="rounded-2xl border border-gray-200 bg-white p-6 text-center"
                                >
                                    <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mb-4 mx-auto">
                                        <Check className="w-7 h-7 text-blue-600" />
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-900 mb-2">Confira seu e-mail</h3>
                                    <p className="text-sm text-gray-500 mb-6">
                                        Se <strong className="text-gray-800">{email}</strong> tiver acesso ao StokOS, o link de entrada chega em instantes.
                                    </p>
                                    <button onClick={() => setMagicLinkSent(false)} className="text-sm font-bold text-blue-600 hover:text-blue-700">
                                        Usar outro e-mail
                                    </button>
                                </motion.div>
                            ) : (
                                <motion.form
                                    key={method}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.15 }}
                                    onSubmit={handleSubmit}
                                    className="space-y-5"
                                >
                                    <div>
                                        <label htmlFor="login-email" className="block text-xs font-bold text-gray-600 mb-2">E-mail</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                            <input id="login-email" type="email" required autoComplete="email" className={inputClass}
                                                value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@oficina.com" />
                                        </div>
                                    </div>

                                    {method === 'password' && (
                                        <div>
                                            <label htmlFor="login-password" className="block text-xs font-bold text-gray-600 mb-2">Senha</label>
                                            <div className="relative">
                                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                <input id="login-password" type="password" required autoComplete="current-password" className={inputClass}
                                                    value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                                            </div>
                                        </div>
                                    )}

                                    {method === 'magic_link' && (
                                        <p className="text-xs text-gray-500">Enviamos um link de acesso para o seu e-mail. Não é preciso digitar senha.</p>
                                    )}

                                    {error && (
                                        <div role="alert" className="text-red-600 bg-red-50 p-3.5 rounded-xl border border-red-100 text-sm font-semibold flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4 shrink-0" />
                                            {method === 'password' ? 'E-mail ou senha incorretos.' : 'Não foi possível enviar o link. Verifique o e-mail.'}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting
                                            ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            : <LogIn className="w-5 h-5" />}
                                        {isSubmitting ? 'Entrando...' : method === 'password' ? 'Entrar' : 'Enviar link de acesso'}
                                    </button>
                                </motion.form>
                            )}
                        </AnimatePresence>

                        <p className="text-xs text-gray-400 mt-8">
                            Ainda não tem acesso? Fale com o administrador da sua loja.
                        </p>
                    </motion.div>
                </div>

                <div className="lg:hidden flex items-center justify-center gap-3 pb-8 text-gray-400">
                    <span className="text-[10px] font-bold uppercase tracking-widest">Desenvolvido por</span>
                    <img src="/agile_logo.png" alt="AGILE" className="h-5 object-contain grayscale opacity-70" />
                </div>
            </main>
        </div>
    );
};

export default LoginScreen;
