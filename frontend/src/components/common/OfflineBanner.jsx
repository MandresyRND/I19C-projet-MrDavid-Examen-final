import React, { useContext, useEffect, useState } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import api from '../../api/client';
import { syncQueuedSales, getQueuedSales } from '../../utils/offlineQueue';
import { LanguageContext } from '../../context/LanguageContext';

export default function OfflineBanner() {
  const { t } = useContext(LanguageContext);
  const [online, setOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshPendingCount = async () => {
    try {
      const pending = await getQueuedSales();
      setPendingCount(pending.length);
    } catch {
      setPendingCount(0);
    }
  };

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = async () => {
      setOnline(true);
      setSyncing(true);
      await syncQueuedSales(api);
      await refreshPendingCount();
      setSyncing(false);
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (online && pendingCount === 0) return null;

  return (
    <div className={`text-center text-xs font-semibold py-2 px-4 ${online ? 'bg-amber-500/15 text-amber-400' : 'bg-rose-500/15 text-rose-400'}`}>
      {!online ? (
        <span className="flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" /> {t('offline.offlineMsg')}
        </span>
      ) : (
        <span className="flex items-center justify-center gap-2">
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? t('offline.syncing') : `${pendingCount} ${t('offline.pending')}`}
        </span>
      )}
    </div>
  );
}
