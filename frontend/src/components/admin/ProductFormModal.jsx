import React, { useContext, useState, useEffect } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import { X, AlertCircle } from 'lucide-react';

export default function ProductFormModal({ product, categories, suppliers, onSave, onClose }) {
  const { t, te } = useContext(LanguageContext);
  const f = (k) => t(`admin.products.form.${k}`);
  const isEdit = Boolean(product);
  const [form, setForm] = useState({
    nom: '', description: '', prix: '', prix_achat: '', stock: '', seuil_alerte: 5,
    code_barres: '', categorie_id: '', fournisseur_id: '', image_url: '/images/products/casque.svg',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setForm({
        nom: product.nom || '',
        description: product.description || '',
        prix: product.prix ?? '',
        prix_achat: product.prix_achat ?? '',
        stock: product.stock ?? '',
        seuil_alerte: product.seuil_alerte ?? 5,
        code_barres: product.code_barres || '',
        categorie_id: product.categorie_id || '',
        fournisseur_id: product.fournisseur_id || '',
        image_url: product.image_url || '/images/products/casque.svg',
      });
    }
  }, [product]);

  const handleChange = (field) => (e) => setForm((s) => ({ ...s, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.nom.trim()) return setError(f('errName'));
    if (form.prix === '' || Number(form.prix) < 0) return setError(f('errPrice'));
    if (!isEdit && (form.stock === '' || Number(form.stock) < 0)) return setError(f('errStock'));

    setSaving(true);
    try {
      await onSave(form, product?.id);
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    } finally {
      setSaving(false);
    }
  };

  const imageOptions = ['/images/products/casque.svg', '/images/products/montre.svg', '/images/products/clavier.svg', '/images/products/sac.svg'];
  const inputClass = "w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500";
  const labelClass = "text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1 block";

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-5">
          <h3 className="font-black text-lg text-slate-900 dark:text-white">{isEdit ? f('editTitle') : f('newTitle')}</h3>
          <button onClick={onClose} aria-label={f('cancel')} className="text-slate-400 dark:text-navy-500 hover:text-slate-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs px-3 py-2.5 rounded-xl mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={labelClass}>{f('name')} *</label>
            <input value={form.nom} onChange={handleChange('nom')} className={inputClass} />
          </div>

          <div>
            <label className={labelClass}>{f('description')}</label>
            <textarea value={form.description} onChange={handleChange('description')} rows={2} className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>{f('salePrice')} *</label>
              <input type="number" step="0.01" min="0" value={form.prix} onChange={handleChange('prix')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>{f('purchasePrice')}</label>
              <input type="number" step="0.01" min="0" value={form.prix_achat} onChange={handleChange('prix_achat')} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {!isEdit && (
              <div>
                <label className={labelClass}>{f('initialStock')} *</label>
                <input type="number" min="0" value={form.stock} onChange={handleChange('stock')} className={inputClass} />
              </div>
            )}
            <div className={isEdit ? 'col-span-2' : ''}>
              <label className={labelClass}>{f('alertThreshold')}</label>
              <input type="number" min="0" value={form.seuil_alerte} onChange={handleChange('seuil_alerte')} className={inputClass} />
            </div>
          </div>

          {isEdit && (
            <p className="text-[11px] text-slate-400 dark:text-navy-500 -mt-1.5">
              💡 {f('stockHint')}
            </p>
          )}

          <div>
            <label className={labelClass}>{f('barcode')}</label>
            <input value={form.code_barres} onChange={handleChange('code_barres')} className={`${inputClass} font-mono`} />
          </div>

          <div>
            <label className={labelClass}>{f('category')}</label>
            <select value={form.categorie_id} onChange={handleChange('categorie_id')} className={inputClass}>
              <option value="">{f('none')}</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </div>

          <div>
            <label className={labelClass}>{f('supplier')}</label>
            <select value={form.fournisseur_id} onChange={handleChange('fournisseur_id')} className={inputClass}>
              <option value="">{f('none')}</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
          </div>

          <div>
            <label className={labelClass}>{f('image')}</label>
            <div className="flex gap-2">
              {imageOptions.map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setForm((s) => ({ ...s, image_url: img }))}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition ${form.image_url === img ? 'border-purple-500' : 'border-slate-200 dark:border-navy-800'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-navy-300 font-bold py-2.5 rounded-xl">{f('cancel')}</button>
            <button type="submit" disabled={saving} className="flex-1 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl">
              {saving ? f('saving') : isEdit ? f('save') : f('create')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
