import React from 'react';
import { Routes, Route } from 'react-router-dom';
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

function App() {
  return (
    <StoreProvider>
      <ModalProvider>
        <SettingsProvider>
          <div className="min-h-screen flex flex-col font-sans transition-colors duration-300 text-gray-900 bg-gray-50">
            <Header />
            <main className="flex-1 flex flex-col">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/catalog" element={<PartsCatalog />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/customers" element={<Customers />} />
                <Route path="/shopping-list" element={<ShoppingList />} />
              </Routes>
            </main>
            <GlobalModal />
          </div>
        </SettingsProvider>
      </ModalProvider>
    </StoreProvider>
  );
}

export default App;
