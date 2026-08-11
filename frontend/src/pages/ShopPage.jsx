import React, { useContext, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/client';
import { ShopCartContext } from '../context/ShopCartContext';
import { LanguageContext } from '../context/LanguageContext';
import ShopHero from '../components/common/ShopHero';
import { ShoppingCart, Check, Search, WifiOff, PackageX, SlidersHorizontal } from 'lucide-react';

export default function ShopPage() {
  const { t } = useContext(LanguageContext);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [prixMax, setPrixMax] = useState('');
  const [enStock, setEnStock] = useState(false);
  const [sort, setSort] = useState('recent');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [justAdded, setJustAdded] = useState(null);
  const { addToCart, cart } = useContext(ShopCartContext);

  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      api.get('/produits', { params: { search: search || undefined, prixMax: prixMax || undefined, enStock: enStock || undefined, sort } })
        .then((res) => {
          setProducts(res.data);
          setError('');
        })
        .catch(() => setError(t('shop.errorConnection')))
        .finally(() => setLoading(false));
    }, 300); // debounce recherche

    return () => clearTimeout(timeout);
  }, [search, prixMax, enStock, sort]);

  const handleAdd = (product) => {
    addToCart(product);
    setJustAdded(product.id);
    setTimeout(() => setJustAdded(null), 1200);
  };

  const quantityInCart = (id) => cart.find((c) => c.id === id)?.quantite || 0;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <ShopHero />

      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="text-center sm:text-left">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t('shop.catalogTitle')}</h2>
          <p className="text-slate-500 dark:text-navy-400 mt-1 text-sm">{t('shop.catalogSubtitle')}</p>
        </div>

        <div className="relative w-full sm:w-72 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('shop.search')}
              className="w-full bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`shrink-0 p-2.5 rounded-xl border transition ${showFilters ? 'bg-blue-600 border-blue-500 text-white' : 'bg-white dark:bg-navy-900 border-slate-200 dark:border-navy-800 text-slate-500 dark:text-navy-400'}`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl px-5 py-4 mb-6 text-sm">
          <div className="flex items-center gap-2">
            <label className="text-slate-500 dark:text-navy-400 text-xs font-semibold">{t('shop.priceMax')}</label>
            <input
              type="number"
              min="0"
              value={prixMax}
              onChange={(e) => setPrixMax(e.target.value)}
              placeholder={t('shop.unlimited')}
              className="w-24 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-navy-400 cursor-pointer">
            <input type="checkbox" checked={enStock} onChange={(e) => setEnStock(e.target.checked)} className="accent-blue-600" />
            {t('shop.inStockOnly')}
          </label>
          <div className="flex items-center gap-2">
            <label className="text-slate-500 dark:text-navy-400 text-xs font-semibold">{t('shop.sortBy')}</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500">
              <option value="recent">{t('shop.sortRecent')}</option>
              <option value="prix_asc">{t('shop.sortPriceAsc')}</option>
              <option value="prix_desc">{t('shop.sortPriceDesc')}</option>
              <option value="nom_asc">{t('shop.sortNameAsc')}</option>
            </select>
          </div>
          {(prixMax || enStock || sort !== 'recent') && (
            <button onClick={() => { setPrixMax(''); setEnStock(false); setSort('recent'); }} className="text-xs text-slate-400 dark:text-navy-500 hover:text-slate-900 dark:hover:text-white underline">
              {t('shop.reset')}
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 px-5 py-4 rounded-xl mb-6">
          <WifiOff className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden">
              <div className="skeleton h-48 w-full" />
              <div className="p-5 space-y-3">
                <div className="skeleton h-3 w-16 rounded-full" />
                <div className="skeleton h-5 w-3/4 rounded" />
                <div className="skeleton h-3 w-full rounded" />
                <div className="skeleton h-3 w-2/3 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400 dark:text-navy-500">
          <PackageX className="w-12 h-12 mb-3" />
          <p>{t('shop.noResults')}</p>
        </div>
      )}

      {!loading && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <AnimatePresence>
            {products.map((prod, i) => {
              const inCartQty = quantityInCart(prod.id);
              const isMaxed = inCartQty >= prod.stock;
              return (
                <motion.div
                  key={prod.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.05 }}
                  className="group bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl overflow-hidden hover:border-blue-300 dark:hover:border-navy-700 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 shadow-sm dark:shadow-xl flex flex-col justify-between"
                >
                <div>
                  <div className="h-48 overflow-hidden bg-slate-50 dark:bg-navy-950 relative">
                    <img src={prod.image_url} alt={prod.nom} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    <span className={`absolute top-3 right-3 backdrop-blur-md border text-xs font-bold px-3 py-1 rounded-full ${
                      prod.stock === 0
                        ? 'bg-rose-500/90 border-rose-400 text-white'
                        : prod.stock <= 5
                        ? 'bg-amber-500/90 border-amber-400 text-white'
                        : 'bg-white/90 dark:bg-navy-950/80 border-slate-200 dark:border-navy-800 text-blue-600 dark:text-blue-400'
                    }`}>
                      {t('shop.stock')}: {prod.stock}
                    </span>
                  </div>
                  <div className="p-5">
                    {prod.categorie_nom && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-2.5 py-1 rounded-full mb-2">
                        {prod.categorie_nom}
                      </span>
                    )}
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">{prod.nom}</h3>
                    <p className="text-slate-500 dark:text-navy-400 text-xs line-clamp-2 mb-4">{prod.description}</p>
                  </div>
                </div>
                <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 dark:border-navy-800/50 mt-auto">
                  <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{Number(prod.prix).toFixed(2)} €</span>
                  <button
                    onClick={() => handleAdd(prod)}
                    disabled={isMaxed}
                    aria-label={`${t('shop.addToCart')} — ${prod.nom}`}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg ${
                      isMaxed
                        ? 'bg-slate-100 dark:bg-navy-800 text-slate-400 dark:text-navy-500 cursor-not-allowed'
                        : justAdded === prod.id
                        ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/30'
                    }`}
                  >
                    {justAdded === prod.id ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                    {isMaxed ? t('shop.maxStock') : justAdded === prod.id ? t('shop.added') : t('shop.addToCart')}
                  </button>
                </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
