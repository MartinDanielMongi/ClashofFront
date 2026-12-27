import React, { useCallback, useEffect, useRef, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { getLanguage, locale, t } from './i18n.js';

const stamp = ms => ms ? new Date(ms).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
const messages = {
  idle: 'Pendiente de la primera sincronización',
  running: 'Buscando novedades…',
  ok: 'Actualizado',
  partial: 'Actualización parcial',
  failed: 'Falló la sincronización',
  interrupted: 'Sincronización interrumpida',
};
const issues = { batch: 'Quedan objetos pendientes', images: 'Imágenes pendientes', internal: 'Error interno' };

export default function CatalogAdmin({ version }) {
  const { setUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef(null);
  const load = useCallback(async function load(manual = false) {
    active.current?.abort();
    const ctrl = new AbortController();
    active.current = ctrl;
    setBusy(true);
    setError(false);
    try {
      const result = await request('admin/collection', manual ? {} : undefined,
        manual ? 'POST' : 'GET', { signal: ctrl.signal });
      if (ctrl.signal.aborted) return;
      setData(result);
      if (result.state === 'running') {
        const timer = setTimeout(() => load(), 4000);
        ctrl.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
      } else setBusy(false);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setBusy(false);
      if (err.status === 401) setUser(null);
      else if (err.status === 403) setUser(user => user && { ...user, isSiteAdmin: false });
      else setError(true);
    }
  }, [setUser]);
  useEffect(() => {
    load();
    return () => active.current?.abort();
  }, [version, load]);

  const state = busy ? 'running' : data?.state;
  return <section className="usage-box catalog-admin">
    <div className="usage-row">
      <div>
        <h2>{t('Catálogo de Mi colección')}</h2>
        <small>{t('Sincronización automática cada 24 horas')}</small>
      </div>
      <button disabled={busy} onClick={() => load(true)}>
        {state === 'running' && !error ? t('Actualizando…') : t('Actualizar catálogo')}
      </button>
    </div>
    {error && <p role="alert">{t('No se pudo consultar el catálogo. Volvé a intentarlo.')}</p>}
    {data && <>
      <dl>
        <div><dt>{t('Última sincronización completa')}</dt><dd>{stamp(data.lastSuccess)}</dd></div>
        <div><dt>{t('Próxima revisión')}</dt><dd>{stamp(data.nextAt)}</dd></div>
        <div><dt>{t('Objetos nuevos en la última revisión')}</dt><dd>{state === 'running' ? '—' : data.added}</dd></div>
      </dl>
      <div role="status" className={'catalog-state ' + state}>
        {t(messages[state])}
        {state !== 'running' && data.issues.length > 0 && ' · ' + data.issues.map(i => t(issues[i] ?? i)).join(', ')}
        {['failed', 'partial', 'interrupted'].includes(state) && ' · ' + stamp(data.lastAttempt)}
      </div>
      {data.recent.length > 0 && <details open>
        <summary>{t('Últimos objetos agregados')}</summary>
        <ul>{data.recent.map(item => <li key={item.ids[0]}>
          <img width="48" height="48" alt="" loading="lazy" src={'/api/collection/images/' + item.ids[0] + '.webp'} />
          <div><strong>{item[getLanguage()]}</strong>
            <small>{t(item.section.startsWith('decos') ? 'Decoraciones' : 'Obstáculos')} · #{item.ids[0]}</small>
            <small>{stamp(item.addedAt)}</small>
          </div>
        </li>)}</ul>
      </details>}
    </>}
  </section>;
}
