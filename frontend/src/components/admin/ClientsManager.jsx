import React, { useContext, useEffect, useState } from 'react';
import api from '../../api/client';
import { LanguageContext } from '../../context/LanguageContext';
import { Users, AlertCircle, Mail, ShoppingBag, TrendingUp } from 'lucide-react';

export default function ClientsManager() {
  const { t, lang } = useContext(LanguageContext);
  const c = (k) => t(`admin.clients.${k}`);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/clients')
      .then((res) => setClients(res.data))
      .catch(() => setError(t('shop.errorConnection')))
      .finally(() => setLoading(false));
  }, []);

  const totalClients = clients.length;
  const totalDepense = clients.reduce((sum, cl) => sum + Number(cl.total_depense), 0);
  const clientsActifs = clients.filter((cl) => cl.nb_commandes > 0).length;

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {loading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5">
              <div className="skeleton w-5 h-5 rounded mb-3" />
              <div className="skeleton h-7 w-20 rounded mb-2" />
              <div className="skeleton h-3 w-28 rounded" />
            </div>
          ))
        ) : (
          <>
            <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 shadow-sm dark:shadow-lg dark:shadow-black/20">
              <Users className="w-5 h-5 text-purple-500 dark:text-purple-400 mb-2" />
              <p className="text-2xl font-black text-slate-900 dark:text-white">{totalClients}</p>
              <p className="text-xs text-slate-500 dark:text-navy-500 mt-1">{c('accounts')}</p>
            </div>
            <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 shadow-sm dark:shadow-lg dark:shadow-black/20">
              <ShoppingBag className="w-5 h-5 text-purple-500 dark:text-purple-400 mb-2" />
              <p className="text-2xl font-black text-slate-900 dark:text-white">{clientsActifs}</p>
              <p className="text-xs text-slate-500 dark:text-navy-500 mt-1">{c('activeClients')}</p>
            </div>
            <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 shadow-sm dark:shadow-lg dark:shadow-black/20">
              <TrendingUp className="w-5 h-5 text-purple-500 dark:text-purple-400 mb-2" />
              <p className="text-2xl font-black text-slate-900 dark:text-white">{totalDepense.toFixed(2)} €</p>
              <p className="text-xs text-slate-500 dark:text-navy-500 mt-1">{c('totalSpent')}</p>
            </div>
          </>
        )}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-400 dark:text-navy-500 text-xs uppercase">
                <th className="text-left px-5 py-3">{c('colClient')}</th>
                <th className="text-left px-5 py-3">{c('colEmail')}</th>
                <th className="text-right px-5 py-3">{c('colOrders')}</th>
                <th className="text-right px-5 py-3">{c('colTotalSpent')}</th>
                <th className="text-right px-5 py-3">{c('colLastOrder')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="text-center py-10 text-slate-400 dark:text-navy-500">{c('loading')}</td></tr>}
              {!loading && clients.length === 0 && <tr><td colSpan={5} className="text-center py-10 text-slate-400 dark:text-navy-500">{c('none')}</td></tr>}
              {clients.map((cl) => (
                <tr key={cl.id} className="border-b border-slate-100 dark:border-navy-800/50 hover:bg-slate-50 dark:hover:bg-navy-950/50">
                  <td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{cl.nom}</td>
                  <td className="px-5 py-3 text-slate-500 dark:text-navy-400 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {cl.email}</td>
                  <td className="px-5 py-3 text-right text-slate-600 dark:text-navy-300">{cl.nb_commandes}</td>
                  <td className="px-5 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{Number(cl.total_depense).toFixed(2)} €</td>
                  <td className="px-5 py-3 text-right text-slate-400 dark:text-navy-500 text-xs">
                    {cl.derniere_commande ? new Date(cl.derniere_commande).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
