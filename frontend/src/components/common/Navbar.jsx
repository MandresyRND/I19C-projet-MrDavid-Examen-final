import React, { useContext, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { ShopCartContext } from '../../context/ShopCartContext';
import { ThemeContext } from '../../context/ThemeContext';
import { LanguageContext } from '../../context/LanguageContext';
import { ShoppingBag, Store, ShieldAlert, LogIn, LogOut, User, ShoppingCart, ChevronDown, Receipt, UserPlus, Sun, Moon } from 'lucide-react';

export default function Navbar({ page, setPage }) {
  const { user, logout } = useContext(AuthContext);
  const { itemCount } = useContext(ShopCartContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { lang, toggleLang, t } = useContext(LanguageContext);
  const [menuOpen, setMenuOpen] = useState(false);

  const canSeePos = user && (user.role === 'caissier' || user.role === 'admin');
  const canSeeAdmin = user && user.role === 'admin';
  const isClient = user && user.role === 'client';

  const NavButton = ({ target, icon: Icon, label, activeColor }) => (
    <button
      onClick={() => setPage(target)}
      aria-current={page === target ? 'page' : undefined}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition-all duration-300 ${
        page === target
          ? `${activeColor} text-white shadow-lg scale-105`
          : 'text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800'
      }`}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );

  return (
    <header className="bg-white/95 dark:bg-navy-950/90 border-b border-slate-200 dark:border-navy-800 text-slate-900 dark:text-white sticky top-0 z-50 shadow-sm dark:shadow-2xl dark:shadow-black/40 backdrop-blur-md transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 py-3 flex flex-col sm:flex-row justify-between items-center gap-4">
        <button onClick={() => setPage('shop')} className="flex items-center gap-3 shrink-0" aria-label={t('nav.shop')}>
          <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl shadow-lg shadow-blue-500/30 dark:shadow-blue-500/20">
            <Store className="w-6 h-6 text-white" />
          </div>
          <div className="text-left">
            <h1 className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-slate-900 to-slate-500 dark:from-white dark:to-blue-200 bg-clip-text text-transparent">
              SmartPOS & E-Commerce
            </h1>
            <span className="text-xs text-slate-500 dark:text-navy-400 font-medium">
              {user ? `${t('nav.connectedAs')} ${user.role}` : t('nav.publicShop')}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-navy-900/80 p-1.5 rounded-2xl border border-slate-200 dark:border-navy-800 shadow-inner flex-wrap justify-center">
          <NavButton target="shop" icon={ShoppingBag} label={t('nav.shop')} activeColor="bg-blue-600 shadow-blue-600/40" />

          <button
            onClick={() => setPage('cart')}
            aria-label={`${t('nav.cart')}${itemCount > 0 ? ` (${itemCount})` : ''}`}
            aria-current={page === 'cart' ? 'page' : undefined}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold transition-all duration-300 ${
              page === 'cart'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 scale-105'
                : 'text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-navy-800'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{t('nav.cart')}</span>
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-navy-900">
                {itemCount}
              </span>
            )}
          </button>

          {isClient && <NavButton target="mes-commandes" icon={Receipt} label={t('nav.myOrders')} activeColor="bg-indigo-600 shadow-indigo-600/40" />}
          {canSeePos && <NavButton target="pos" icon={Store} label={t('nav.pos')} activeColor="bg-emerald-600 shadow-emerald-600/40" />}
          {canSeeAdmin && <NavButton target="admin" icon={ShieldAlert} label={t('nav.admin')} activeColor="bg-purple-600 shadow-purple-600/40" />}

          {!user ? (
            <>
              <button
                onClick={() => setPage('register')}
                className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-navy-800 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>{t('nav.register')}</span>
              </button>
              <button
                onClick={() => setPage('login')}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs md:text-sm font-semibold text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-navy-800 transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>{t('nav.login')}</span>
              </button>
            </>
          ) : (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                aria-haspopup="true"
                aria-expanded={menuOpen}
                aria-label={`${t('nav.logout')} — ${user.nom}`}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs md:text-sm font-semibold text-slate-600 dark:text-navy-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-navy-800 transition-all"
              >
                <User className="w-4 h-4" />
                <span className="hidden md:inline">{user.nom}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl shadow-2xl dark:shadow-black/50 overflow-hidden">
                  <button
                    onClick={() => {
                      logout();
                      setPage('shop');
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-rose-500 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-navy-800 transition"
                  >
                    <LogOut className="w-4 h-4" /> {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bascule langue + thème */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleLang}
            aria-label={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="w-11 h-9 rounded-full border border-slate-300 dark:border-navy-700 bg-slate-100 dark:bg-navy-900 text-slate-700 dark:text-navy-200 text-xs font-bold flex items-center justify-center hover:border-blue-500 hover:text-blue-500 dark:hover:text-blue-400 transition-colors"
          >
            {lang.toUpperCase()}
          </button>
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? (lang === 'fr' ? 'Activer le mode clair' : 'Enable light mode') : (lang === 'fr' ? 'Activer le mode sombre' : 'Enable dark mode')}
            title={theme === 'dark' ? (lang === 'fr' ? 'Mode clair' : 'Light mode') : (lang === 'fr' ? 'Mode sombre' : 'Dark mode')}
            className="w-9 h-9 rounded-full border border-slate-300 dark:border-navy-700 bg-slate-100 dark:bg-navy-900 text-slate-700 dark:text-navy-200 flex items-center justify-center hover:border-amber-500 hover:text-amber-500 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
