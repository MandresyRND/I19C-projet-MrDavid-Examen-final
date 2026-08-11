import React, { useContext, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import api from '../api/client';
import { ShopCartContext } from '../context/ShopCartContext';
import { LanguageContext } from '../context/LanguageContext';
import { generateIdempotencyKey } from '../utils/offlineQueue';
import { Trash2, Minus, Plus, ShoppingBag, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';

export default function CartPage({ setPage }) {
  const { t, te } = useContext(LanguageContext);
  const { cart, removeFromCart, updateQuantity, clearCart, total } = useContext(ShopCartContext);
  const [clientNom, setClientNom] = useState('');
  const [modePaiement, setModePaiement] = useState('CARTE');
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [lastOrderId, setLastOrderId] = useState(null);
  // Stable tant que la vente n'a pas abouti : un nouveau clic "Valider" après une
  // erreur réseau réutilise la même clé, pour qu'un retry ne crée jamais de doublon.
  const idempotencyKeyRef = useRef(null);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setStatus('loading');
    setErrorMsg('');
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey('WEB');
    }
    try {
      const res = await api.post('/commandes', {
        type_vente: 'WEB',
        client_nom: clientNom || 'Client Web',
        mode_paiement: modePaiement,
        articles: cart,
        idempotency_key: idempotencyKeyRef.current,
      });
      setLastOrderId(res.data.commandeId);
      setStatus('success');
      idempotencyKeyRef.current = null;
      clearCart();
    } catch (err) {
      setErrorMsg(err.response?.data?.message ? te(err.response.data.message) : t('cart.genericError'));
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="max-w-lg mx-auto py-20 px-4 text-center"
      >
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}>
          <CheckCircle2 className="w-16 h-16 text-emerald-500 dark:text-emerald-400 mx-auto mb-4" />
        </motion.div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">{t('cart.success')}</h2>
        <p className="text-slate-500 dark:text-navy-400 mb-1">{t('cart.thanks')}</p>
        {lastOrderId && <p className="text-slate-400 dark:text-navy-500 text-sm mb-6">{t('cart.ref')} : #{lastOrderId}</p>}
        <button
          onClick={() => setPage('shop')}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl transition"
        >
          {t('cart.back')}
        </button>
      </motion.div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <button onClick={() => setPage('shop')} className="flex items-center gap-2 text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white text-sm mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> {t('cart.continueShopping')}
      </button>

      <h2 className="text-3xl font-black text-slate-900 dark:text-white mb-8 flex items-center gap-2">
        <ShoppingBag className="w-7 h-7 text-blue-500 dark:text-blue-400" /> {t('cart.title')}
      </h2>

      {cart.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center py-12"
        >
          <img src="/images/empty-cart.svg" alt="" className="w-56 h-40 mx-auto mb-4 opacity-90" />
          <p className="text-slate-500 dark:text-navy-400 mb-6">{t('cart.empty')}</p>
          <button onClick={() => setPage('shop')} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-3 rounded-xl transition">
            {t('cart.discover')}
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {cart.map((item) => (
              <div key={item.id} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-4 flex items-center gap-4">
                <img src={item.image_url} alt={item.nom} className="w-16 h-16 rounded-xl object-cover bg-slate-50 dark:bg-navy-950" />
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">{item.nom}</h4>
                  <p className="text-emerald-600 dark:text-emerald-400 font-black text-sm">{Number(item.prix).toFixed(2)} €</p>
                </div>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-2 py-1">
                  <button onClick={() => updateQuantity(item.id, item.quantite - 1)} className="p-1 text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white">
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-sm font-bold text-slate-900 dark:text-white w-6 text-center">{item.quantite}</span>
                  <button
                    onClick={() => updateQuantity(item.id, item.quantite + 1)}
                    disabled={item.quantite >= item.stock}
                    className="p-1 text-slate-500 dark:text-navy-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button onClick={() => removeFromCart(item.id)} className="text-slate-400 dark:text-navy-500 hover:text-rose-500 dark:hover:text-rose-400 transition p-2">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-6 h-fit space-y-4">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{t('cart.summary')}</h3>

            <div>
              <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('cart.clientName')}</label>
              <input
                type="text"
                value={clientNom}
                onChange={(e) => setClientNom(e.target.value)}
                placeholder={t('cart.clientName')}
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('cart.paymentMethod')}</label>
              <select
                value={modePaiement}
                onChange={(e) => setModePaiement(e.target.value)}
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              >
                <option value="CARTE">{t('cart.card')}</option>
                <option value="MOBILE_MONEY">{t('cart.mobile')}</option>
                <option value="ESPECES">{t('cart.cash')}</option>
              </select>
            </div>

            {status === 'error' && (
              <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs px-3 py-2.5 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
              </div>
            )}

            <div className="border-t border-slate-200 dark:border-navy-800 pt-4 flex justify-between text-xl font-black text-slate-900 dark:text-white">
              <span>{t('cart.total')}</span>
              <span className="text-emerald-600 dark:text-emerald-400">{total.toFixed(2)} €</span>
            </div>

            <button
              onClick={handleCheckout}
              disabled={status === 'loading'}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-black py-3.5 rounded-xl transition shadow-lg shadow-blue-600/30"
            >
              {status === 'loading' ? t('cart.validating') : t('cart.validate')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
