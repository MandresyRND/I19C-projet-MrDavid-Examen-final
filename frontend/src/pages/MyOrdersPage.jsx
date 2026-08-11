import React, { useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../api/client';
import { LanguageContext } from '../context/LanguageContext';
import { Receipt, Package, Printer, Download, X, AlertCircle, ShoppingBag } from 'lucide-react';

export default function MyOrdersPage({ setPage }) {
  const { t, lang } = useContext(LanguageContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/commandes/mine')
      .then((res) => setOrders(res.data))
      .catch(() => setError(t('myOrders.title')))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = (order) => {
    setDetailError('');
    api.get(`/commandes/${order.id}`)
      .then((res) => setSelected(res.data))
      .catch(() => setDetailError(t('myOrders.detailError')));
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
        <Receipt className="w-6 h-6 text-blue-500 dark:text-blue-400" /> {t('myOrders.title')}
      </h2>

      {error && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {detailError && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {detailError}
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl animate-pulse" />)}
        </div>
      )}

      {!loading && orders.length === 0 && (
        <div className="text-center py-16 text-slate-400 dark:text-navy-500">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="mb-5">{t('myOrders.empty')}</p>
          <button onClick={() => setPage('shop')} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl transition">
            {t('myOrders.discover')}
          </button>
        </div>
      )}

      <div className="space-y-3">
        {orders.map((o, i) => (
          <motion.button
            key={o.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(i, 6) * 0.04 }}
            onClick={() => openDetail(o)}
            className="w-full flex items-center justify-between bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 hover:border-slate-300 dark:hover:border-navy-700 rounded-2xl px-5 py-4 text-left transition"
          >
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${o.type_vente === 'POS' ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400'}`}>
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{t('myOrders.order')} #{o.id}</p>
                <p className="text-xs text-slate-400 dark:text-navy-500">{new Date(o.created_at).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US')} — {o.nb_articles} {t('myOrders.items')}</p>
              </div>
            </div>
            <span className="font-black text-emerald-600 dark:text-emerald-400">{Number(o.total_ttc).toFixed(2)} €</span>
          </motion.button>
        ))}
      </div>

      {selected && <OrderDetailModal order={selected} onClose={() => setSelected(null)} t={t} lang={lang} />}
    </div>
  );
}

function OrderDetailModal({ order, onClose, t, lang }) {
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
      setPdfError(t('myOrders.pdfError'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl" id="print-receipt">
        <div className="flex justify-between items-start mb-3 print:hidden">
          <h3 className="font-black text-lg">{t('myOrders.order')} #{order.id}</h3>
          <button onClick={onClose} aria-label={t('myOrders.close')} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-center text-xs text-slate-500 mb-4">{new Date(order.created_at).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')}</p>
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
        <p className="text-center text-xs text-slate-500 mt-2">{t('myOrders.payment')} : {order.mode_paiement}</p>
        {pdfError && (
          <div role="alert" className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-600 text-xs px-3 py-2 rounded-lg mt-3 print:hidden">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {pdfError}
          </div>
        )}
        <div className="flex gap-3 mt-6 print:hidden">
          <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white font-bold py-2.5 rounded-xl">
            <Printer className="w-4 h-4" /> {t('myOrders.print')}
          </button>
          <button onClick={downloadPdf} disabled={downloading} className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white font-bold py-2.5 rounded-xl disabled:opacity-60">
            <Download className="w-4 h-4" /> {downloading ? '...' : t('myOrders.pdf')}
          </button>
          <button onClick={onClose} className="flex-1 bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl">{t('myOrders.close')}</button>
        </div>
      </div>
    </div>
  );
}
