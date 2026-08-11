import React, { useContext, useEffect, useState } from 'react';
import api from '../../api/client';
import { LanguageContext } from '../../context/LanguageContext';
import { Truck, Plus, Pencil, Trash2, X, AlertCircle, Phone, Mail } from 'lucide-react';

export default function SuppliersManager() {
  const { t, te } = useContext(LanguageContext);
  const s = (k) => t(`admin.suppliers.${k}`);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/fournisseurs').then((res) => setSuppliers(res.data)).catch(() => setError(t('shop.errorConnection'))).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/fournisseurs/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-5">
        <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2"><Truck className="w-4 h-4 text-purple-500 dark:text-purple-400" /> {s('title')}</h3>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl transition">
          <Plus className="w-4 h-4" /> {s('newSupplier')}
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {loading && (
          [...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5">
              <div className="skeleton h-4 w-2/3 rounded mb-3" />
              <div className="skeleton h-3 w-1/2 rounded mb-2" />
              <div className="skeleton h-3 w-1/3 rounded" />
            </div>
          ))
        )}
        {!loading && suppliers.length === 0 && <p className="text-slate-400 dark:text-navy-500 text-sm">{s('none')}</p>}
        {suppliers.map((sup) => (
          <div key={sup.id} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-5 shadow-sm dark:shadow-none">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-slate-900 dark:text-white">{sup.nom}</h4>
              <div className="flex gap-1">
                <button onClick={() => { setEditing(sup); setShowForm(true); }} aria-label={`${s('edit')} ${sup.nom}`} className="p-1.5 text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => handleDelete(sup.id)} aria-label={`${s('delete')} ${sup.nom}`} className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            {sup.telephone && <p className="text-xs text-slate-500 dark:text-navy-400 flex items-center gap-1.5 mb-1"><Phone className="w-3 h-3" /> {sup.telephone}</p>}
            {sup.email && <p className="text-xs text-slate-500 dark:text-navy-400 flex items-center gap-1.5 mb-1"><Mail className="w-3 h-3" /> {sup.email}</p>}
            {sup.adresse && <p className="text-xs text-slate-400 dark:text-navy-500 mt-2">{sup.adresse}</p>}
            <span className="inline-block mt-3 text-[11px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 px-2.5 py-1 rounded-full">{sup.nb_produits} {s('linkedProducts')}</span>
          </div>
        ))}
      </div>

      {showForm && (
        <SupplierFormModal
          supplier={editing}
          onSaved={() => { setShowForm(false); load(); }}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

function SupplierFormModal({ supplier, onSaved, onClose }) {
  const { t, te } = useContext(LanguageContext);
  const s = (k) => t(`admin.suppliers.${k}`);
  const [form, setForm] = useState({
    nom: supplier?.nom || '', telephone: supplier?.telephone || '', email: supplier?.email || '', adresse: supplier?.adresse || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.nom.trim()) return setError(s('errName'));
    setSaving(true);
    try {
      if (supplier) await api.put(`/fournisseurs/${supplier.id}`, form);
      else await api.post('/fournisseurs', form);
      onSaved();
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
          <h3 className="font-black text-lg text-slate-900 dark:text-white">{supplier ? s('edit') : s('new')} {s('supplier')}</h3>
          <button onClick={onClose} aria-label={s('cancel')} className="text-slate-400 dark:text-navy-500 hover:text-slate-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        {error && (
          <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs px-3 py-2.5 rounded-xl mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className={labelClass}>{s('name')} *</label>
            <input value={form.nom} onChange={(e) => setForm((f) => ({ ...f, nom: e.target.value }))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>{s('phone')}</label>
            <input value={form.telephone} onChange={(e) => setForm((f) => ({ ...f, telephone: e.target.value }))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>{s('email')}</label>
            <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>{s('address')}</label>
            <textarea rows={2} value={form.adresse} onChange={(e) => setForm((f) => ({ ...f, adresse: e.target.value }))} className={inputClass} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-navy-300 font-bold py-2.5 rounded-xl">{s('cancel')}</button>
            <button type="submit" disabled={saving} className="flex-1 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-bold py-2.5 rounded-xl">
              {saving ? s('saving') : s('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
