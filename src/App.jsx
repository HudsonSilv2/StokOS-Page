import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import { SettingsProvider } from './context/SettingsContext';
import { StoreProvider } from './context/StoreContext';
import { ModalProvider } from './context/ModalContext';
import GlobalModal from './components/GlobalModal';
import ErrorBoundary from './components/ErrorBoundary';
import PageTransition from './components/PageTransition';
import { AnimatePresence } from 'framer-motion';

// Lazy-loaded routes for code splitting (~40% bundle reduction)
const PartsCatalog = React.lazy(() => import('./pages/PartsCatalog'));
const Settings = React.lazy(() => import('./pages/Settings'));
const Customers = React.lazy(() => import('./pages/Customers'));
const ShoppingList = React.lazy(() => import('./pages/ShoppingList'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
      <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Carregando módulo...</p>
    </div>
  </div>
);

function App() {
  const location = useLocation();

  return (
    <ErrorBoundary>
      <StoreProvider>
        <ModalProvider>
          <SettingsProvider>
            <div className="min-h-screen flex flex-col font-sans transition-colors duration-300 text-gray-900 bg-gray-50">
              <Header />
              <main className="flex-1 flex flex-col">
                <Suspense fallback={<PageLoader />}>
                  <AnimatePresence mode="wait">
                    <Routes location={location} key={location.pathname}>
                      <Route path="/" element={<PageTransition><Home /></PageTransition>} />
                      <Route path="/catalog" element={<PageTransition><PartsCatalog /></PageTransition>} />
                      <Route path="/settings" element={<PageTransition><Settings /></PageTransition>} />
                      <Route path="/customers" element={<PageTransition><Customers /></PageTransition>} />
                      <Route path="/shopping-list" element={<PageTransition><ShoppingList /></PageTransition>} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </AnimatePresence>
                </Suspense>
              </main>
              <GlobalModal />
            </div>
          </SettingsProvider>
        </ModalProvider>
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
