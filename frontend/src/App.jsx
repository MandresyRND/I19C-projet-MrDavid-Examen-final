import React, { useContext, useState, useEffect, Suspense, lazy } from 'react';
import Navbar from './components/common/Navbar';
import OfflineBanner from './components/common/OfflineBanner';
import { AuthContext } from './context/AuthContext';
import ShopPage from './pages/ShopPage';
import LoginPage from './pages/LoginPage';

const CartPage = lazy(() => import('./pages/CartPage'));
const PosPage = lazy(() => import('./pages/PosPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const MyOrdersPage = lazy(() => import('./pages/MyOrdersPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-slate-800 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  const { user, loading } = useContext(AuthContext);
  const [page, setPage] = useState('shop');

  // Garde-fou : si l'utilisateur perd l'accès (déconnexion, rôle insuffisant),
  // on le ramène automatiquement sur une page qu'il a le droit de voir.
  useEffect(() => {
    if (page === 'pos' && !(user?.role === 'caissier' || user?.role === 'admin')) {
      setPage(user ? 'shop' : 'login');
    }
    if (page === 'admin' && user?.role !== 'admin') {
      setPage(user ? 'shop' : 'login');
    }
  }, [user, page]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-slate-800 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'cart':
        return <CartPage setPage={setPage} />;
      case 'login':
        return <LoginPage setPage={setPage} onSuccess={() => setPage((prev) => (prev === 'login' ? 'shop' : prev))} />;
      case 'register':
        return <RegisterPage setPage={setPage} onSuccess={() => setPage('shop')} />;
      case 'mes-commandes':
        return user ? <MyOrdersPage setPage={setPage} /> : <LoginPage setPage={setPage} onSuccess={() => setPage('mes-commandes')} />;
      case 'pos':
        return user?.role === 'caissier' || user?.role === 'admin' ? <PosPage /> : <LoginPage setPage={setPage} onSuccess={() => setPage('pos')} />;
      case 'admin':
        return user?.role === 'admin' ? <AdminPage /> : <LoginPage setPage={setPage} onSuccess={() => setPage('admin')} />;
      default:
        return <ShopPage setPage={setPage} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-navy-100 transition-colors duration-300">
      <OfflineBanner />
      <Navbar page={page} setPage={setPage} />
      <main className="pb-12">
        <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
      </main>
    </div>
  );
}
