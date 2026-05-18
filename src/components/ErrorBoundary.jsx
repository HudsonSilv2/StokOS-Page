import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ errorInfo });
        console.error('[StokOS ErrorBoundary]', error, errorInfo);
    }

    handleRetry = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-gray-200 p-8 text-center">
                        {/* Icon */}
                        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                            </svg>
                        </div>

                        {/* Message */}
                        <h2 className="text-xl font-black text-gray-900 mb-2">Algo deu errado</h2>
                        <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                            Ocorreu um erro inesperado. Tente recarregar a página ou clique no botão abaixo.
                        </p>

                        {/* Error detail (collapsible) */}
                        {this.state.error && (
                            <details className="mb-6 text-left">
                                <summary className="text-[10px] font-bold text-gray-400 uppercase tracking-widest cursor-pointer hover:text-gray-600 transition-colors">
                                    Detalhes técnicos
                                </summary>
                                <pre className="mt-2 p-3 bg-gray-50 rounded-xl text-[11px] text-red-600 font-mono overflow-auto max-h-32 border border-gray-100">
                                    {this.state.error.toString()}
                                    {this.state.errorInfo?.componentStack && (
                                        <span className="text-gray-400">{this.state.errorInfo.componentStack}</span>
                                    )}
                                </pre>
                            </details>
                        )}

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={this.handleRetry}
                                className="flex-1 py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                            >
                                Tentar Novamente
                            </button>
                            <button
                                onClick={() => window.location.reload()}
                                className="flex-1 py-3.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all active:scale-95"
                            >
                                Recarregar
                            </button>
                        </div>

                        {/* Footer */}
                        <p className="mt-6 text-[9px] text-gray-300 font-bold uppercase tracking-widest">
                            StokOS ERP • Error Boundary
                        </p>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
