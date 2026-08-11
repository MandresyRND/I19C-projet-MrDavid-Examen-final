import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { LanguageContext } from '../../context/LanguageContext';
import { ThemeContext } from '../../context/ThemeContext';
import { TrendingUp, Package, AlertTriangle, Users, DollarSign, ShoppingBag } from 'lucide-react';

const COLORS = ['#3b82f6', '#a78bfa', '#22d3ee', '#34d399', '#f472b6', '#fbbf24'];

export default function Dashboard() {
  const { t, lang } = useContext(LanguageContext);
  const { theme } = useContext(ThemeContext);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/stats/dashboard')
      .then((res) => setData(res.data))
      .catch(() => setError(true));
  }, []);

  const chartTooltip = { background: theme === 'dark' ? '#0f1330' : '#ffffff', border: `1px solid ${theme === 'dark' ? '#1a2040' : '#e2e8f0'}`, borderRadius: 12, fontSize: 12 };
  const axisColor = theme === 'dark' ? '#5f6b93' : '#94a3b8';
  const gridColor = theme === 'dark' ? '#1a2040' : '#e2e8f0';

  if (error) return (
    <div role="alert" className="flex items-center gap-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 px-5 py-4 rounded-xl">
      <p className="text-sm">{t('shop.errorConnection')}</p>
    </div>
  );
  if (!data) return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5">
          <div className="skeleton w-5 h-5 rounded mb-3" />
          <div className="skeleton h-7 w-20 rounded mb-2" />
          <div className="skeleton h-3 w-28 rounded" />
        </div>
      ))}
    </div>
  );

  const { ventesDuJour, ruptureStock, caParCategorie, topProduits, ventes7Jours, nb_produits, nb_clients } = data;

  const statCards = [
    { label: t('admin.dashboard.revenueToday'), value: `${Number(ventesDuJour.chiffre_affaires).toFixed(2)} €`, icon: DollarSign, color: 'from-emerald-600 to-emerald-500' },
    { label: t('admin.dashboard.salesToday'), value: ventesDuJour.nb_ventes, icon: ShoppingBag, color: 'from-blue-600 to-blue-500' },
    { label: t('admin.dashboard.activeProducts'), value: nb_produits, icon: Package, color: 'from-purple-600 to-purple-500' },
    { label: t('admin.dashboard.clientAccounts'), value: nb_clients, icon: Users, color: 'from-amber-600 to-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.07 }}
            className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 relative overflow-hidden shadow-sm dark:shadow-lg dark:shadow-black/20 hover:border-purple-200 dark:hover:border-purple-500/30 transition-colors"
          >
            <div className={`absolute -right-4 -top-4 w-20 h-20 rounded-full bg-gradient-to-br ${c.color} opacity-20 blur-xl`} />
            <div className={`inline-flex p-2 rounded-lg bg-gradient-to-br ${c.color} mb-3`}>
              <c.icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-white">{c.value}</p>
            <p className="text-xs text-slate-500 dark:text-navy-500 mt-1">{c.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm dark:shadow-lg dark:shadow-black/20">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-blue-500 dark:text-blue-400" /> {t('admin.dashboard.sales7d')}</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={ventes7Jours}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="jour" stroke={axisColor} fontSize={11} tickFormatter={(d) => new Date(d).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { day: '2-digit', month: '2-digit' })} />
              <YAxis stroke={axisColor} fontSize={11} />
              <Tooltip contentStyle={chartTooltip} />
              <Bar dataKey="chiffre_affaires" fill="#3b82f6" radius={[6, 6, 0, 0]} name="CA (€)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm dark:shadow-lg dark:shadow-black/20">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">{t('admin.dashboard.revenueByCategory')}</h3>
          {caParCategorie.every((c) => Number(c.total_ventes) === 0) ? (
            <p className="text-sm text-slate-400 dark:text-navy-500 py-10 text-center">{t('admin.dashboard.noSalesYet')}</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={caParCategorie} dataKey="total_ventes" nameKey="categorie_nom" cx="50%" cy="50%" outerRadius={80} label>
                  {caParCategorie.map((entry, i) => <Cell key={entry.categorie_id} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={chartTooltip} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm dark:shadow-lg dark:shadow-black/20">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">{t('admin.dashboard.topProducts')}</h3>
          {topProduits.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-navy-500 py-6 text-center">{t('admin.dashboard.noSales')}</p>
          ) : (
            <div className="space-y-3">
              {topProduits.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <span className="text-xs font-black text-slate-400 dark:text-navy-600 w-4">{i + 1}</span>
                  <img src={p.image_url} alt={p.nom} className="w-9 h-9 rounded-lg object-cover bg-slate-50 dark:bg-navy-950" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.nom}</p>
                    <p className="text-xs text-slate-400 dark:text-navy-500">{p.total_vendu} {t('admin.dashboard.unitsSold')}</p>
                  </div>
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{Number(p.ca_genere).toFixed(2)} €</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-sm dark:shadow-lg dark:shadow-black/20">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" /> {t('admin.dashboard.lowStockAlerts')}</h3>
          {ruptureStock.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-navy-500 py-6 text-center">{t('admin.dashboard.allHealthy')} ✅</p>
          ) : (
            <div className="space-y-2">
              {ruptureStock.map((p) => (
                <div key={p.id} className="flex justify-between items-center bg-amber-50 dark:bg-amber-500/5 border border-amber-200 dark:border-amber-500/20 rounded-xl px-3 py-2.5">
                  <span className="text-sm text-slate-900 dark:text-white">{p.nom}</span>
                  <span className="text-xs font-black text-amber-600 dark:text-amber-400">{p.stock} / {t('admin.dashboard.threshold')} {p.seuil_alerte}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
