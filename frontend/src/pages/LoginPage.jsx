import React, { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { LogIn, Lock, Mail, AlertCircle, ShieldCheck } from 'lucide-react';

export default function LoginPage({ onSuccess, setPage }) {
  const { login } = useContext(AuthContext);
  const { t, te } = useContext(LanguageContext);
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, motDePasse);
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message ? te(err.response.data.message) : t('login.error'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setMotDePasse(demoPass);
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <img src="/images/login-shield.svg" alt="" className="w-40 h-32 mx-auto mb-4" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="bg-white dark:bg-navy-900 border border-slate-200 dark:border-navy-800 rounded-2xl p-8 shadow-xl dark:shadow-2xl"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-xl shadow-lg shadow-blue-500/30">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white">{t('login.title')}</h2>
            <p className="text-xs text-slate-500 dark:text-navy-400">{t('login.subtitle')}</p>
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
            <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('login.email')}</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@smartpos.com"
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-500 dark:text-navy-400 mb-1.5 block">{t('login.password')}</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 dark:text-navy-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-navy-800 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition shadow-lg shadow-blue-600/30"
          >
            <LogIn className="w-4 h-4" />
            {loading ? t('login.connecting') : t('login.submit')}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-navy-800">
          <p className="text-xs text-slate-400 dark:text-navy-500 mb-2.5">{t('login.demoAccounts')}</p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => fillDemo('admin@smartpos.com', 'admin123')}
              className="text-xs px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20 hover:bg-purple-100 dark:hover:bg-purple-500/20 transition"
            >
              {t('login.admin')}
            </button>
            <button
              onClick={() => fillDemo('caissier@smartpos.com', 'caissier123')}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition"
            >
              {t('login.cashier')}
            </button>
          </div>
        </div>

        {setPage && (
          <p className="text-xs text-slate-400 dark:text-navy-500 text-center mt-5 pt-5 border-t border-slate-200 dark:border-navy-800">
            {t('login.isClient')}{' '}
            <button onClick={() => setPage('register')} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">{t('login.createAccount')}</button>
          </p>
        )}
      </motion.div>
    </div>
  );
}
