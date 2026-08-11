import React, { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { UserPlus, Lock, Mail, User, AlertCircle } from 'lucide-react';

export default function RegisterPage({ onSuccess, setPage }) {
  const { register } = useContext(AuthContext);
  const { t, te } = useContext(LanguageContext);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(nom, email, motDePasse);
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('register.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-8 shadow-xl dark:shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-xl shadow-lg shadow-emerald-500/30">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">{t('register.title')}</h2>
            <p className="text-xs text-slate-500 dark:text-navy-400">{t('register.subtitle')}</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center gap-2 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm px-4 py-3 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('register.fullName')}</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="text" required value={nom} onChange={(e) => setNom(e.target.value)} placeholder={t('register.fullName')}
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('register.email')}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com"
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('register.password')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="password" required minLength={6} value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} placeholder={t('register.minChars')}
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-emerald-600/30">
            <UserPlus className="w-4 h-4" />
            {loading ? t('register.creating') : t('register.submit')}
          </button>
        </form>

        <p className="text-xs text-slate-400 dark:text-navy-500 text-center mt-5">
          {t('register.alreadyAccount')}{' '}
          <button onClick={() => setPage('login')} className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline">{t('register.login')}</button>
        </p>
      </motion.div>
    </div>
  );
}
