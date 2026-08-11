import React, { useContext } from 'react';
import { motion } from 'framer-motion';
import { LanguageContext } from '../../context/LanguageContext';
import { Sparkles, ShieldCheck, Truck, Zap } from 'lucide-react';

export default function ShopHero() {
  const { t } = useContext(LanguageContext);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-navy-800 bg-white dark:bg-navy-900 mb-8 transition-colors duration-300">
      {/* Dégradés flottants — CSS pur, aucune image externe, 100% hors ligne */}
      <div aria-hidden="true" className="absolute -top-24 -left-24 w-72 h-72 bg-blue-500/20 dark:bg-blue-600/25 rounded-full blur-3xl animate-blob" />
      <div aria-hidden="true" className="absolute -bottom-24 -right-16 w-72 h-72 bg-indigo-400/20 dark:bg-indigo-500/25 rounded-full blur-3xl animate-blob [animation-delay:2.5s]" />
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 w-56 h-56 bg-emerald-400/10 dark:bg-emerald-500/10 rounded-full blur-3xl animate-blob [animation-delay:1.2s]" />
      {/* Léger halo tournant supplémentaire pour un rendu plus vivant */}
      <div aria-hidden="true" className="absolute inset-0 opacity-40 dark:opacity-30" style={{
        background: 'conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(99,102,241,0.08) 90deg, transparent 180deg, rgba(59,130,246,0.08) 270deg, transparent 360deg)',
        animation: 'spin 18s linear infinite',
      }} />

      <div className="relative px-6 py-10 sm:px-12 sm:py-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-blue-600 dark:text-blue-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-4"
        >
          <Sparkles className="w-3.5 h-3.5" /> {t('hero.badge')}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-3"
        >
          {t('hero.title1')} <span className="bg-gradient-to-r from-blue-500 to-indigo-500 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">{t('hero.titleHighlight')}</span>{t('hero.title2')}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.16 }}
          className="text-slate-600 dark:text-navy-400 max-w-xl mx-auto mb-6 text-sm sm:text-base"
        >
          {t('hero.subtitle')}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.24 }}
          className="flex flex-wrap justify-center gap-3 text-xs"
        >
          {[
            { icon: ShieldCheck, label: t('hero.f1') },
            { icon: Zap, label: t('hero.f2') },
            { icon: Truck, label: t('hero.f3') },
          ].map((f) => (
            <span key={f.label} className="flex items-center gap-1.5 bg-slate-50 dark:bg-navy-950/60 border border-slate-200 dark:border-navy-800 text-slate-600 dark:text-navy-300 px-3.5 py-1.5 rounded-full">
              <f.icon className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" /> {f.label}
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
