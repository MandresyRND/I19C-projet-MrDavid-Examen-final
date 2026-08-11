import React, { useContext, useEffect, useState } from 'react';
import api from '../../api/client';
import ProductFormModal from './ProductFormModal';
import StockAdjustModal from './StockAdjustModal';
import { LanguageContext } from '../../context/LanguageContext';
import { Plus, Pencil, Trash2, PackageSearch, AlertCircle, Search } from 'lucide-react';

export default function ProductsManager() {
  const { t, te } = useContext(LanguageContext);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [stockProduct, setStockProduct] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadProducts = () => {
    setLoading(true);
    api.get('/produits', { params: search ? { search } : {} })
      .then((res) => setProducts(res.data))
      .catch(() => setError(t('shop.errorConnection')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => setError(t('shop.errorConnection')));
    api.get('/fournisseurs').then((res) => setSuppliers(res.data)).catch(() => setError(t('shop.errorConnection')));
  }, []);

  useEffect(() => {
    const timeout = setTimeout(loadProducts, 250);
    return () => clearTimeout(timeout);
  }, [search]);

  const handleSave = async (form, id) => {
    const payload = { ...form, categorie_id: form.categorie_id || null, fournisseur_id: form.fournisseur_id || null };
    if (id) {
      await api.put(`/produits/${id}`, payload);
    } else {
      await api.post('/produits', payload);
    }
    setShowForm(false);
    setEditingProduct(null);
    loadProducts();
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/produits/${id}`);
      setConfirmDelete(null);
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
      setConfirmDelete(null);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mb-5">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('admin.products.search')} className="w-full bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500" />
        </div>
        <button onClick={() => { setEditingProduct(null); setShowForm(true); }} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl transition shrink-0">
          <Plus className="w-4 h-4" /> {t('admin.products.newProduct')}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden shadow-sm dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-navy-800 text-slate-400 dark:text-navy-500 text-xs uppercase">
                <th className="text-left px-5 py-3">{t('admin.products.colProduct')}</th>
                <th className="text-left px-5 py-3">{t('admin.products.colCategory')}</th>
                <th className="text-right px-5 py-3">{t('admin.products.colPrice')}</th>
                <th className="text-right px-5 py-3">{t('admin.products.colStock')}</th>
                <th className="text-right px-5 py-3">{t('admin.products.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={5} className="text-center py-10 text-slate-400 dark:text-navy-500">{t('admin.products.loading')}</td></tr>
              )}
              {!loading && products.length === 0 && (
                <tr><td colSpan={5} className="text-center py-10 text-slate-400 dark:text-navy-500">{t('admin.products.none')}</td></tr>
              )}
              {products.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-navy-800/50 hover:bg-slate-50 dark:hover:bg-navy-950/50">
                  <td className="px-5 py-3 flex items-center gap-3">
                    <img src={p.image_url} alt="" className="w-9 h-9 rounded-lg object-cover bg-slate-50 dark:bg-navy-950" />
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{p.nom}</p>
                      <p className="text-xs text-slate-400 dark:text-navy-500 font-mono">{p.code_barres}</p>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-500 dark:text-navy-400">{p.categorie_nom || '—'}</td>
                  <td className="px-5 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{Number(p.prix).toFixed(2)} €</td>
                  <td className="px-5 py-3 text-right">
                    <span className={`font-bold ${p.stock <= p.seuil_alerte ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>{p.stock}</span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1.5">
                      <button onClick={() => setStockProduct(p)} title={t('admin.products.adjustStock')} className="p-2 text-slate-400 dark:text-navy-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg transition">
                        <PackageSearch className="w-4 h-4" />
                      </button>
                      <button onClick={() => { setEditingProduct(p); setShowForm(true); }} title={t('admin.products.edit')} className="p-2 text-slate-400 dark:text-navy-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg transition">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => setConfirmDelete(p)} title={t('admin.products.delete')} className="p-2 text-slate-400 dark:text-navy-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg transition">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <ProductFormModal
          product={editingProduct}
          categories={categories}
          suppliers={suppliers}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditingProduct(null); }}
        />
      )}

      {stockProduct && (
        <StockAdjustModal
          product={stockProduct}
          onSaved={() => { setStockProduct(null); loadProducts(); }}
          onClose={() => setStockProduct(null)}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 dark:text-rose-400 mx-auto mb-3" />
            <h3 className="font-bold text-slate-900 dark:text-white mb-2">{t('admin.products.confirmDeleteTitle')} "{confirmDelete.nom}" ?</h3>
            <p className="text-sm text-slate-500 dark:text-navy-400 mb-5">{t('admin.products.confirmDeleteBody')}</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="flex-1 bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-navy-300 font-bold py-2.5 rounded-xl">{t('admin.products.cancel')}</button>
              <button onClick={() => handleDelete(confirmDelete.id)} className="flex-1 bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 rounded-xl">{t('admin.products.delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
