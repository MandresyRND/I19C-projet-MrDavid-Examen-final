/**
 * Convertit une erreur Axios en message affichable, traduit selon la langue active.
 * Priorité : code d'erreur stable renvoyé par l'API (traduit) > message brut du serveur > message générique.
 */
export function getErrorMessage(err, t) {
  const data = err?.response?.data;
  if (data?.code) {
    const translated = t(`errors.${data.code}`);
    // Si la clé n'existe pas, t() renvoie le chemin lui-même ("errors.XXX") — dans ce cas on retombe sur le message brut.
    if (translated && !translated.startsWith('errors.')) return translated;
  }
  return data?.message || t('errors.GENERIC');
}
