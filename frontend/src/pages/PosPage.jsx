import React, { useContext, useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { PosCartContext } from '../context/PosCartContext';
import { LanguageContext } from '../context/LanguageContext';
import { queueSale, generateIdempotencyKey } from '../utils/offlineQueue';
import { Scan, Trash2, CreditCard, Minus, Plus, Printer, AlertCircle, Search, WifiOff, PackageX } from 'lucide-react';

export default function PosPage() {
  const { t, te, lang } = useContext(LanguageContext);
  const { posCart, addToPosCart, removeFromPosCart, updatePosQuantity, clearPosCart } = useContext(PosCartContext);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [modePaiement, setModePaiement] = useState('ESPECES');
  const [clientNom, setClientNom] = useState('');
  const [scanError, setScanError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [productsError, setProductsError] = useState('');
  const barcodeRef = useRef(null);

  const loadProducts = () => {
    setLoadingProducts(true);
    setProductsError('');
    api.get('/produits', { params: search ? { search } : {} })
      .then((res) => setProducts(res.data))
      .catch(() => setProductsError(t('shop.errorConnection')))
      .finally(() => setLoadingProducts(false));
  };

  useEffect(() => {
    const timeout = setTimeout(loadProducts, 250);
    return () => clearTimeout(timeout);
  }, [search]);

  const total = posCart.reduce((sum, item) => sum + item.prix * item.quantite, 0);

  const handleScan = (e) => {
    e.preventDefault();
    setScanError('');
    api.get(`/produits/scan/${barcodeInput}`)
      .then((res) => {
        addToPosCart(res.data);
        setBarcodeInput('');
        barcodeRef.current?.focus();
      })
      .catch(() => setScanError(t('pos.barcodeNotFound')));
  };

  const handleCheckout = async () => {
    if (posCart.length === 0) return;
    setProcessing(true);
    setCheckoutError('');

    const payload = {
      type_vente: 'POS',
      client_nom: clientNom || 'Client Passage',
      mode_paiement: modePaiement,
      articles: posCart,
      // Générée une seule fois ici : si la requête échoue et que la vente part en
      // file offline, le même payload (donc la même clé) sera renvoyé tel quel à
      // la synchronisation. Le serveur reconnaîtra alors une éventuelle vente déjà
      // enregistrée (réponse HTTP perdue après écriture DB) au lieu de la dupliquer.
      idempotency_key: generateIdempotencyKey('POS'),
    };

    try {
      const res = await api.post('/commandes', payload);
      setLastReceipt({ id: res.data.commandeId, items: posCart, total, modePaiement, offline: false, date: new Date() });
      clearPosCart();
      setClientNom('');
      loadProducts();
    } catch (err) {
      // Pas de réponse serveur (réseau coupé) -> on enregistre localement pour synchro ultérieure
      if (!err.response) {
        await queueSale(payload);
        setLastReceipt({ id: 'HORS-LIGNE', items: posCart, total, modePaiement, offline: true, date: new Date() });
        clearPosCart();
        setClientNom('');
      } else {
        setCheckoutError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 p-5 rounded-2xl shadow-sm dark:shadow-xl flex flex-col sm:flex-row items-center gap-4">
          <Scan className="w-8 h-8 text-emerald-500 dark:text-emerald-400 shrink-0" />
          <form onSubmit={handleScan} className="flex-1 flex gap-3 w-full">
            <input
              ref={barcodeRef}
              type="text"
              placeholder={t('pos.scanPlaceholder')}
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
            <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl transition">
              {t('pos.scan')}
            </button>
          </form>
        </div>
        {scanError && (
          <div className="flex items-center gap-2 text-rose-500 dark:text-rose-400 text-sm -mt-3">
            <AlertCircle className="w-4 h-4" /> {scanError}
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('pos.search')}
            className="w-full bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {productsError && (
            <div role="alert" className="col-span-full flex items-center justify-between gap-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl">
              <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" /> {productsError}</span>
              <button onClick={loadProducts} className="font-bold underline shrink-0">{t('pos.retry')}</button>
            </div>
          )}
          {loadingProducts && products.length === 0 && (
            [...Array(6)].map((_, i) => (
              <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 p-4 rounded-xl h-28">
                <div className="skeleton h-3 w-14 rounded mb-2" />
                <div className="skeleton h-4 w-3/4 rounded mb-2" />
                <div className="skeleton h-3 w-12 rounded" />
              </div>
            ))
          )}
          {!loadingProducts && products.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-12 text-slate-400 dark:text-navy-500">
              <PackageX className="w-10 h-10 mb-2" />
              <p className="text-sm">{t('shop.noResults')}</p>
            </div>
          )}
          {products.map((p) => (
            <button
              key={p.id}
              onClick={() => addToPosCart(p)}
              disabled={p.stock === 0}
              aria-label={`${t('pos.search')}: ${p.nom} — ${Number(p.prix).toFixed(2)} €`}
              className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 p-4 rounded-xl text-left hover:border-emerald-400 dark:hover:border-emerald-500/50 hover:shadow-lg hover:shadow-emerald-500/5 transition flex flex-col justify-between disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <div>
                <span className="text-xs text-slate-400 dark:text-navy-500 font-mono">#{p.code_barres}</span>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">{p.nom}</h4>
                <span className={`text-[11px] font-semibold ${p.stock === 0 ? 'text-rose-500 dark:text-rose-400' : p.stock <= 5 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-navy-500'}`}>
                  {t('pos.stock')}: {p.stock}
                </span>
              </div>
              <p className="text-emerald-600 dark:text-emerald-400 font-black mt-3">{Number(p.prix).toFixed(2)} €</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 shadow-md dark:shadow-2xl dark:shadow-black/40 flex flex-col justify-between lg:sticky lg:top-24 lg:self-start">
        <div>
          <div className="flex justify-between items-center border-b border-slate-200 dark:border-navy-800 pb-4 mb-4">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{t('pos.ticket')}</h3>
            <button onClick={clearPosCart} aria-label={t('pos.ticket')} className="text-slate-400 dark:text-navy-500 hover:text-rose-500 dark:hover:text-rose-400 transition">
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          <input
            type="text"
            value={clientNom}
            onChange={(e) => setClientNom(e.target.value)}
            placeholder={t('pos.clientName')}
            className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white mb-4 focus:outline-none focus:border-emerald-500"
          />

          <div className="space-y-3 overflow-y-auto max-h-[320px] pr-2">
            {posCart.length === 0 && <p className="text-sm text-slate-400 dark:text-navy-500 text-center py-8">{t('pos.noItems')}</p>}
            {posCart.map((item) => (
              <div key={item.id} className="flex justify-between items-center bg-slate-50 dark:bg-navy-950 p-3 rounded-xl border border-slate-200 dark:border-navy-800/60">
                <div className="min-w-0">
                  <h5 className="font-bold text-sm text-slate-900 dark:text-white truncate">{item.nom}</h5>
                  <div className="flex items-center gap-2 mt-1">
                    <button onClick={() => updatePosQuantity(item.id, item.quantite - 1)} aria-label={`${t('pos.checkout')} -1 ${item.nom}`} className="p-0.5 text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs text-slate-500 dark:text-navy-400">{item.quantite} x {Number(item.prix).toFixed(2)} €</span>
                    <button onClick={() => updatePosQuantity(item.id, item.quantite + 1)} aria-label={`${t('pos.checkout')} +1 ${item.nom}`} className="p-0.5 text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-slate-900 dark:text-white">{(item.quantite * item.prix).toFixed(2)} €</span>
                  <button onClick={() => removeFromPosCart(item.id)} aria-label={`${t('pos.ticket')}: retirer ${item.nom}`} className="text-slate-400 dark:text-navy-600 hover:text-rose-500 dark:hover:text-rose-400">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-navy-800 pt-4 space-y-4 mt-4">
          <select
            value={modePaiement}
            onChange={(e) => setModePaiement(e.target.value)}
            className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="ESPECES">{t('pos.cash')}</option>
            <option value="CARTE">{t('pos.card')}</option>
            <option value="MOBILE_MONEY">{t('pos.mobile')}</option>
          </select>

          {checkoutError && (
            <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs px-3 py-2.5 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" /> {checkoutError}
            </div>
          )}

          <div className="flex justify-between text-xl font-black text-slate-900 dark:text-white">
            <span>{t('pos.total')}</span>
            <span className="text-emerald-600 dark:text-emerald-400">{total.toFixed(2)} €</span>
          </div>
          <button
            onClick={handleCheckout}
            disabled={posCart.length === 0 || processing}
            className={`w-full text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 transition ${
              posCart.length === 0 || processing
                ? 'bg-slate-300 dark:bg-navy-800 opacity-60 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/40 hover:shadow-emerald-600/50 hover:scale-[1.01]'
            }`}
          >
            <CreditCard className="w-5 h-5" /> {processing ? t('pos.processing') : t('pos.checkout')}
          </button>
        </div>
      </div>

      {lastReceipt && <Receipt receipt={lastReceipt} onClose={() => setLastReceipt(null)} t={t} lang={lang} />}
    </div>
  );
}

function Receipt({ receipt, onClose, t, lang }) {
  return (
    <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
      <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl" id="print-receipt">
        {receipt.offline && (
          <div className="flex items-center gap-2 bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-2 rounded-lg mb-4">
            <WifiOff className="w-3.5 h-3.5" /> {t('pos.offlineNotice')}
          </div>
        )}
        <h3 className="text-center font-black text-lg mb-1">SmartPOS & E-Commerce</h3>
        <p className="text-center text-xs text-slate-500 mb-4">
          {t('pos.ticketRef')} {receipt.offline ? t('pos.pending') : `#${receipt.id}`} — {receipt.date.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US')}
        </p>
        <div className="border-t border-dashed border-slate-300 py-3 space-y-1.5">
          {receipt.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.quantite} x {item.nom}</span>
              <span className="font-semibold">{(item.quantite * item.prix).toFixed(2)} €</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-slate-300 pt-3 flex justify-between font-black text-lg">
          <span>Total</span>
          <span>{receipt.total.toFixed(2)} €</span>
        </div>
        <p className="text-center text-xs text-slate-500 mt-2">{t('pos.payment')} : {receipt.modePaiement}</p>

        <div className="flex gap-3 mt-6 print:hidden">
          <button onClick={() => window.print()} className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white font-bold py-2.5 rounded-xl">
            <Printer className="w-4 h-4" /> {t('pos.print')}
          </button>
          <button onClick={onClose} className="flex-1 bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl">
            {t('pos.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
