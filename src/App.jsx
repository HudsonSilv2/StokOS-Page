import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import PartsCatalog from './pages/PartsCatalog';
import Settings from './pages/Settings';
import Customers from './pages/Customers';
import ShoppingList from './pages/ShoppingList';
import { SettingsProvider } from './context/SettingsContext';
import { StoreProvider } from './context/StoreContext';
import { ModalProvider } from './context/ModalContext';
import GlobalModal from './components/GlobalModal';
import PageTransition from './components/PageTransition';
import { AnimatePresence } from 'framer-motion';

function App() {
  const location = useLocation();

  return (
    <StoreProvider>
      <ModalProvider>
        <SettingsProvider>
          <div className="min-h-screen flex flex-col font-sans transition-colors duration-300 text-gray-900 bg-gray-50">
            <Header />
            <main className="flex-1 flex flex-col">
              <AnimatePresence mode="wait">
                <Routes location={location} key={location.pathname}>
                  <Route path="/" element={<PageTransition><Home /></PageTransition>} />
                  <Route path="/catalog" element={<PageTransition><PartsCatalog /></PageTransition>} />
                  <Route path="/settings" element={<PageTransition><Settings /></PageTransition>} />
                  <Route path="/customers" element={<PageTransition><Customers /></PageTransition>} />
                  <Route path="/shopping-list" element={<PageTransition><ShoppingList /></PageTransition>} />
                </Routes>
              </AnimatePresence>
            </main>
            <GlobalModal />
          </div>
        </SettingsProvider>
      </ModalProvider>
    </StoreProvider>
  );
}

export default App;
