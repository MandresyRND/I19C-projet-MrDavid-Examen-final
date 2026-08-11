import React, { useContext, useEffect, useState } from 'react';
import api from '../../api/client';
import { LanguageContext } from '../../context/LanguageContext';
import {
  Plus, Pencil, Trash2, Check, X, AlertCircle, Tag,
  Smartphone, Shirt, Watch, Home, Utensils, BookOpen, Gamepad2, Car, Heart, Coffee, Camera,
} from 'lucide-react';

// Icônes proposées au choix — mappées explicitement (imports nommés, pas de bundle complet)
const ICON_MAP = { Tag, Smartphone, Shirt, Watch, Home, Utensils, BookOpen, Gamepad2, Car, Heart, Coffee, Camera };
const ICON_CHOICES = Object.keys(ICON_MAP);

function CategoryIcon({ name, className }) {
  const IconComponent = ICON_MAP[name] || Tag;
  return <IconComponent className={className} />;
}

export default function CategoriesManager() {
  const { t, te } = useContext(LanguageContext);
  const [categories, setCategories] = useState([]);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('Tag');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingIcon, setEditingIcon] = useState('Tag');
  const [error, setError] = useState('');

  const load = () => api.get('/categories').then((res) => setCategories(res.data)).catch(() => setError(t('shop.errorConnection')));

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await api.post('/categories', { nom: newName, icon: newIcon });
      setNewName('');
      setNewIcon('Tag');
      load();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    }
  };

  const startEdit = (cat) => { setEditingId(cat.id); setEditingName(cat.nom); setEditingIcon(cat.icon || 'Tag'); };

  const saveEdit = async (id) => {
    try {
      await api.put(`/categories/${id}`, { nom: editingName, icon: editingIcon });
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      load();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('common.genericError'));
    }
  };

  const IconPicker = ({ value, onChange }) => (
    <div className="flex flex-wrap gap-1.5">
      {ICON_CHOICES.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name)}
          title={name}
          className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
            value === name ? 'bg-purple-600 border-purple-500 text-white' : 'bg-slate-50 dark:bg-navy-950 border-slate-200 dark:border-navy-800 text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CategoryIcon name={name} className="w-4 h-4" />
        </button>
      ))}
    </div>
  );

  return (
    <div className="max-w-xl">
      {error && (
        <div role="alert" className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl p-4 mb-5 space-y-3 shadow-sm dark:shadow-none">
        <div className="flex gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('admin.categories.placeholder')} className="flex-1 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500" />
          <button type="submit" className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl transition shrink-0">
            <Plus className="w-4 h-4" /> {t('admin.categories.add')}
          </button>
        </div>
        <IconPicker value={newIcon} onChange={setNewIcon} />
      </form>

      <div className="space-y-2">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-xl px-4 py-3 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between">
              {editingId === cat.id ? (
                <input value={editingName} onChange={(e) => setEditingName(e.target.value)} autoFocus className="flex-1 bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-lg px-3 py-1.5 text-sm text-slate-900 dark:text-white mr-2 focus:outline-none focus:border-purple-500" />
              ) : (
                <span className="flex items-center gap-2 text-slate-900 dark:text-white text-sm font-medium">
                  <CategoryIcon name={cat.icon} className="w-4 h-4 text-purple-500 dark:text-purple-400" /> {cat.nom}
                </span>
              )}
              <div className="flex gap-1">
                {editingId === cat.id ? (
                  <>
                    <button onClick={() => saveEdit(cat.id)} aria-label={t('admin.categories.save')} className="p-2 text-emerald-500 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><Check className="w-4 h-4" /></button>
                    <button onClick={() => setEditingId(null)} aria-label={t('admin.products.cancel')} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><X className="w-4 h-4" /></button>
                  </>
                ) : (
                  <>
                    <button onClick={() => startEdit(cat)} aria-label={`${t('admin.products.edit')} ${cat.nom}`} className="p-2 text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(cat.id)} aria-label={`${t('admin.products.delete')} ${cat.nom}`} className="p-2 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-navy-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  </>
                )}
              </div>
            </div>
            {editingId === cat.id && (
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-navy-800">
                <IconPicker value={editingIcon} onChange={setEditingIcon} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
