import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './assets/index.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { ShopCartProvider } from './context/ShopCartContext.jsx';
import { PosCartProvider } from './context/PosCartContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <ShopCartProvider>
            <PosCartProvider>
              <App />
            </PosCartProvider>
          </ShopCartProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
