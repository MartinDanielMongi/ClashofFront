import { t } from './i18n.js';
import { useEffect, useState } from 'react';
import { request, useAuth } from './auth.jsx';

export default function useDashboard({ village = false } = {}) {
  const { user, setUser } = useAuth();
  const [result, setResult] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setResult(null);
    request(village ? 'dashboard?village=1' : 'dashboard', undefined, 'GET', { signal: controller.signal })
      .then((body) => {
        if (!controller.signal.aborted) {
          setResult(body);
          setUser((prev) =>
            prev?.id === user.id && prev.playerTag === user.playerTag
              ? { ...prev, clanTag: body.data?.tag ?? null, isLeader: body.isLeader }
              : prev,
          );
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err.status === 401) setUser(null);
        else setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user.id, user.playerTag, version, setUser, village]);
  const role =
    { leader: t('Líder'), coLeader: t('Colíder'), admin: t('Veterano'), member: t('Miembro') }[result?.role] ?? t('Miembro');
  return { result, loading, error, version, setVersion, role };
}
