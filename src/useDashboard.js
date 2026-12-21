import { useEffect, useState } from 'react';
import { request, useAuth } from './auth.jsx';

export default function useDashboard() {
  const { user, setUser } = useAuth();
  const [deadlines, setDeadlines] = useState([]);
  const [result, setResult] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setResult(null);
    request('dashboard', undefined, 'GET', { signal: controller.signal })
      .then((body) => {
        if (!controller.signal.aborted) {
          setResult(body);
          setDeadlines(body.deadlines ?? []);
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
  }, [user.id, user.playerTag, version, setUser]);
  const role =
    { leader: 'Líder', coLeader: 'Colíder', admin: 'Veterano', member: 'Miembro' }[result?.role] ?? 'Miembro';
  return { result, loading, error, version, setVersion, role, deadlines, setDeadlines };
}
