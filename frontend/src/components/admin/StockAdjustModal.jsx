import React, { useContext, useState, useEffect } from 'react';
import api from '../../api/client';
import { LanguageContext } from '../../context/LanguageContext';
import { X, AlertCircle, PackagePlus, PackageMinus } from 'lucide-react';

export default function StockAdjustModal({ product, onSaved, onClose }) {
  const { t, te } = useContext(LanguageContext);
  const s = (k) => t(`admin.stockModal.${k}`);
  const [quantite, setQuantite] = useState('');
  const [motif, setMotif] = useState('');
  const [direction, setDirection] = useState('add'); // add | remove
  const [fournisseurId, setFournisseurId] = useState('');
  const [suppliers, setSuppliers] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/fournisseurs').then((res) => setSuppliers(res.data)).catch(() => setError(t('shop.errorConnection')));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const qty = Number(quantite);
    if (!qty || qty <= 0) return setError(s('errQuantity'));
    if (direction === 'add' && !fournisseurId) return setError(s('errSupplier'));

    setSaving(true);
    try {
      let res;
      if (direction === 'add') {
        // Réception de marchandise -> procédure dédiée sp_reapprovisionner_stock, motif enrichi du fournisseur
        const supplierName = suppliers.find((sp) => sp.id === Number(fournisseurId))?.nom || '';
        res = await api.post(`/produits/${product.id}/restock`, {
          quantite: qty,
          motif: `${motif ? motif + ' — ' : ''}${t('admin.stockModal.supplier')} : ${supplierName}`,
        });
      } else {
        res = await api.post(`/produits/${product.id}/stock`, { delta: -qty, motif: motif || s('reasonRemovePlaceholder') });
      }
      onSaved(res.data);
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500";
  const labelClass = "text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1 block";

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-black text-lg text-slate-900 dark:text-white">{s('title')}</h3>
          <button onClick={onClose} aria-label={s('cancel')} className="text-slate-400 dark:text-navy-500 hover:text-slate-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        <p className="text-sm text-slate-500 dark:text-navy-400 mb-4">{product.nom} — {s('currentStock')} : <span className="font-bold text-slate-900 dark:text-white">{product.stock}</span></p>

        {error && (
          <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs px-3 py-2.5 rounded-xl mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setDirection('add')} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition ${direction === 'add' ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-navy-400'}`}>
              <PackagePlus className="w-4 h-4" /> {s('entry')}
            </button>
            <button type="button" onClick={() => setDirection('remove')} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition ${direction === 'remove' ? 'bg-rose-600 text-white' : 'bg-slate-100 dark:bg-navy-800 text-slate-500 dark:text-navy-400'}`}>
              <PackageMinus className="w-4 h-4" /> {s('withdrawal')}
            </button>
          </div>

          {direction === 'add' && (
            <div>
              <label className={labelClass}>{s('supplier')} *</label>
              {suppliers.length === 0 ? (
                <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl px-3 py-2.5">
                  {s('noSupplierWarning')}
                </p>
              ) : (
                <select value={fournisseurId} onChange={(e) => setFournisseurId(e.target.value)} className={inputClass}>
                  <option value="">{s('selectSupplier')}</option>
                  {suppliers.map((sp) => <option key={sp.id} value={sp.id}>{sp.nom}</option>)}
                </select>
              )}
            </div>
          )}

          <div>
            <label className={labelClass}>{s('quantity')}</label>
            <input type="number" min="1" value={quantite} onChange={(e) => setQuantite(e.target.value)} className={inputClass} />
          </div>

          <div>
            <label className={labelClass}>{s('reason')} {direction === 'add' ? s('reasonOptional') : ''}</label>
            <input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder={direction === 'add' ? s('reasonAddPlaceholder') : s('reasonRemovePlaceholder')} className={inputClass} />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-navy-300 font-bold py-2.5 rounded-xl">{s('cancel')}</button>
            <button type="submit" disabled={saving || (direction === 'add' && suppliers.length === 0)} className="flex-1 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl">
              {saving ? s('saving') : s('confirm')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
