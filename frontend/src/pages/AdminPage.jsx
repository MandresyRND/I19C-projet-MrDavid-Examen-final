import React, { useContext, useState } from 'react';
import Dashboard from '../components/admin/Dashboard';
import ProductsManager from '../components/admin/ProductsManager';
import CategoriesManager from '../components/admin/CategoriesManager';
import OrdersManager from '../components/admin/OrdersManager';
import ClientsManager from '../components/admin/ClientsManager';
import SuppliersManager from '../components/admin/SuppliersManager';
import { LanguageContext } from '../context/LanguageContext';
import { LayoutDashboard, Package, Tag, ShieldCheck, Receipt, Users, Truck } from 'lucide-react';

export default function AdminPage() {
  const { t } = useContext(LanguageContext);
  const [tab, setTab] = useState('dashboard');

  const tabs = [
    { id: 'dashboard', label: t('admin.tabs.dashboard'), icon: LayoutDashboard },
    { id: 'produits', label: t('admin.tabs.products'), icon: Package },
    { id: 'categories', label: t('admin.tabs.categories'), icon: Tag },
    { id: 'fournisseurs', label: t('admin.tabs.suppliers'), icon: Truck },
    { id: 'commandes', label: t('admin.tabs.orders'), icon: Receipt },
    { id: 'clients', label: t('admin.tabs.clients'), icon: Users },
  ];

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 bg-gradient-to-tr from-purple-600 to-fuchsia-500 rounded-xl shadow-lg shadow-purple-500/30">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">{t('admin.title')}</h2>
          <p className="text-sm text-slate-500 dark:text-navy-400">{t('admin.subtitle')}</p>
        </div>
      </div>

      <div className="flex gap-1.5 bg-white dark:bg-navy-900 p-1.5 rounded-2xl border border-slate-200 dark:border-navy-800 w-fit mb-6 overflow-x-auto">
        {tabs.map((tabItem) => (
          <button
            key={tabItem.id}
            onClick={() => setTab(tabItem.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
              tab === tabItem.id ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <tabItem.icon className="w-4 h-4" /> {tabItem.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <Dashboard />}
      {tab === 'produits' && <ProductsManager />}
      {tab === 'categories' && <CategoriesManager />}
      {tab === 'fournisseurs' && <SuppliersManager />}
      {tab === 'commandes' && <OrdersManager />}
      {tab === 'clients' && <ClientsManager />}
    </div>
  );
}
