import React, { createContext, useState } from 'react';
import { translations } from '../i18n/translations';
import { translateApiError } from '../i18n/errorMessages';

export const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('smartpos_lang') || 'fr');

  const toggleLang = () => {
    setLang((l) => {
      const next = l === 'fr' ? 'en' : 'fr';
      localStorage.setItem('smartpos_lang', next);
      return next;
    });
  };

  /** t('nav.shop') -> lit translations[lang].nav.shop, avec repli sur le français si la clé manque */
  const t = (path) => {
    const dig = (obj) => path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
    return dig(translations[lang]) ?? dig(translations.fr) ?? path;
  };

  /** te(message) -> traduit un message d'erreur renvoyé par l'API (toujours en FR côté serveur) */
  const te = (message) => translateApiError(message, lang);

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t, te }}>
      {children}
    </LanguageContext.Provider>
  );
}
