import React, { useContext, useEffect, useState } from 'react';
import api from '../../api/client';
import { LanguageContext } from '../../context/LanguageContext';
import { Receipt, Printer, Download, X, AlertCircle, Store, ShoppingBag } from 'lucide-react';

export default function OrdersManager() {
  const { t } = useContext(LanguageContext);
  const o = (k) => t(`admin.orders.${k}`);
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/commandes', { params: filter ? { type_vente: filter } : {} })
      .then((res) => setOrders(res.data))
      .catch(() => setError(t('shop.errorConnection')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filter]);

  const openDetail = (order) => {
    setError('');
    api.get(`/commandes/${order.id}`)
      .then((res) => setSelected(res.data))
      .catch(() => setError(o('detailError')));
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-5">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2"><Receipt className="w-4 h-4 text-purple-500 dark:text-purple-400" /> {o('title')}</h3>
        <div className="flex gap-1.5 bg-white dark:bg-navy-900 p-1.5 rounded-xl border border-slate-200 dark:border-navy-800" role="group" aria-label={o('title')}>
          {[
            { id: '', label: o('all') },
            { id: 'WEB', label: o('web') },
            { id: 'POS', label: o('pos') },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${filter === f.id ? 'bg-purple-600 text-white' : 'text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-lg dark:shadow-black/20">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-400 dark:text-navy-500 text-xs uppercase">
                <th className="text-left px-5 py-3">{o('colRef')}</th>
                <th className="text-left px-5 py-3">{o('colType')}</th>
                <th className="text-left px-5 py-3">{o('colClient')}</th>
                <th className="text-left px-5 py-3">{o('colDate')}</th>
                <th className="text-right px-5 py-3">{o('colTotal')}</th>
                <th className="text-right px-5 py-3">{o('colDetail')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && [...Array(4)].map((_, i) => (
                <tr key={i} className="border-b border-slate-100 dark:border-navy-800/50">
                  {[...Array(6)].map((__, j) => (
                    <td key={j} className="px-5 py-3"><div className="skeleton h-4 w-full rounded" /></td>
                  ))}
                </tr>
              ))}
              {!loading && orders.length === 0 && <tr><td colSpan={6} className="text-center py-10 text-slate-400 dark:text-navy-500">{o('none')}</td></tr>}
              {orders.map((ord) => (
                <tr
                  key={ord.id}
                  className="border-b border-slate-100 dark:border-navy-800/50 hover:bg-slate-50 dark:hover:bg-navy-950/50 cursor-pointer"
                  onClick={() => openDetail(ord)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${o('view')} ${o('colRef')} #${ord.id}`}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(ord); } }}
                >
                  <td className="px-5 py-3 font-mono text-slate-500 dark:text-navy-400">#{ord.id}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${ord.type_vente === 'POS' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'}`}>
                      {ord.type_vente === 'POS' ? <Store className="w-3 h-3" /> : <ShoppingBag className="w-3 h-3" />} {ord.type_vente}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-900 dark:text-white">{ord.client_nom}</td>
                  <td className="px-5 py-3 text-slate-400 dark:text-navy-400 text-xs">{new Date(ord.created_at).toLocaleString()}</td>
                  <td className="px-5 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{Number(ord.total_ttc).toFixed(2)} €</td>
                  <td className="px-5 py-3 text-right">
                    <button className="text-slate-400 dark:text-navy-400 hover:text-purple-600 dark:hover:text-purple-400 text-xs font-semibold">{o('view')} →</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <OrderDetailModal order={selected} onClose={() => setSelected(null)} t={t} />}
    </div>
  );
}

function OrderDetailModal({ order, onClose, t }) {
  const o = (k) => t(`admin.orders.${k}`);
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const downloadPdf = async () => {
    setDownloading(true);
    setPdfError('');
    try {
      const res = await api.get(`/commandes/${order.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `facture-${order.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setPdfError(o('pdfError'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl" id="print-receipt">
        <div className="flex justify-between items-start mb-3 print:hidden">
          <h3 className="font-black text-lg">{o('invoice')} #{order.id}</h3>
          <button onClick={onClose} aria-label={o('close')} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-center text-xs text-slate-500 mb-4">
          {order.type_vente} — {new Date(order.created_at).toLocaleString()}
        </p>
        <p className="text-xs text-slate-600 mb-3">{o('colClient')} : <span className="font-semibold">{order.client_nom}</span>{order.caissier_nom && <> — {o('cashier')} : {order.caissier_nom}</>}</p>
        <div className="border-t border-dashed border-slate-300 py-3 space-y-1.5">
          {order.lignes.map((l) => (
            <div key={l.id} className="flex justify-between text-sm">
              <span>{l.quantite} x {l.produit_nom}</span>
              <span className="font-semibold">{Number(l.sous_total).toFixed(2)} €</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-slate-300 pt-3 flex justify-between font-black text-lg">
          <span>Total</span>
          <span>{Number(order.total_ttc).toFixed(2)} €</span>
        </div>
        <p className="text-center text-xs text-slate-500 mt-2">{o('payment')} : {order.mode_paiement}</p>
        {pdfError && (
          <div role="alert" className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-600 text-xs px-3 py-2 rounded-lg mt-3 print:hidden">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {pdfError}
          </div>
        )}

        <div className="flex gap-3 mt-6 print:hidden">
          <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white font-bold py-2.5 rounded-xl">
            <Printer className="w-4 h-4" /> {o('print')}
          </button>
          <button onClick={downloadPdf} disabled={downloading} className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-2.5 rounded-xl disabled:opacity-60">
            <Download className="w-4 h-4" /> {downloading ? '...' : o('pdf')}
          </button>
          <button onClick={onClose} className="flex-1 bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl">{o('close')}</button>
        </div>
      </div>
    </div>
  );
}
