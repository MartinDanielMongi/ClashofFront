import React, { useEffect, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { t, locale, formatNumber } from './i18n.js';
import { HelpHeading } from './Help.jsx';

const labels = {
  login_failed: 'Inicio de sesión fallido',
  admin_failed: 'Contraseña de administrador incorrecta',
  mfa_failed: 'Verificación en dos pasos rechazada',
  mfa_enrolled: 'Autenticador configurado',
  admin_login: 'Acceso de administrador',
  access_denied: 'Acceso al panel privado rechazado',
  rate_limit: 'Límite de solicitudes alcanzado',
  origin_rejected: 'Origen de solicitud rechazado',
  link_failed: 'Vinculación de aldea rechazada',
  revoked: 'Se cerraron las otras sesiones',
};

export default function SecurityPanel({ version }) {
  const { setUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    setError('');
    request('admin/security', undefined, 'GET', { signal: ctrl.signal })
      .then(report => { if (!ctrl.signal.aborted) setData(report); })
      .catch(err => {
        if (ctrl.signal.aborted) return;
        setData(null);
        if (err.status === 401) setUser(null);
        else setError(err.message);
      });
    return () => ctrl.abort();
  }, [version, refresh, setUser]);

  async function revoke() {
    setBusy(true);
    try {
      await request('admin/security/revoke', {});
      setRefresh(value => value + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return <section className="usage-box security-panel">
    <div className="usage-row">
      <HelpHeading title={t('Seguridad')}>
        <p>{t('Se agrupan eventos de toda la web en intervalos de 15 minutos. Cinco accesos fallidos o una alerta de administrador ameritan revisión.')}</p>
        <p>{t('Los bloqueos repetidos se cuentan como máximo una vez por minuto. Los registros se conservan 30 días sin guardar IP, correos ni códigos.')}</p>
      </HelpHeading>
      {data && <strong className={data.alerts ? 'security-warning' : 'security-ok'}>
        {data.alerts ? t('{} alertas en 24 h', formatNumber(data.alerts)) : t('Sin alertas en 24 h')}
      </strong>}
    </div>
    {error && <p className="error" role="alert">{t(error)}</p>}
    {!data && !error && <p role="status">{t('Cargando…')}</p>}
    {data && <>
      <div className="security-summary">
        <span className="security-ok">✓ {t('Verificación en dos pasos')}</span>
        <span>{t('Códigos disponibles')} <b>{data.codes}</b></span>
        <span>{t('Mis sesiones activas')} <b>{data.sessions}</b></span>
        {data.sessions > 1 && (confirm ? <>
          <button disabled={busy} onClick={revoke}>{t('Confirmar cierre')}</button>
          <button disabled={busy} onClick={() => setConfirm(false)}>{t('Cancelar')}</button>
        </> : <button onClick={() => setConfirm(true)}>{t('Cerrar otras sesiones')}</button>)}
      </div>
      <details open={data.alerts > 0}>
        <summary>{t('Actividad reciente · 7 días')}</summary>
        <ul>{data.events.map(event => <li key={event.bucket + event.type}>
          <span className={event.alert ? 'security-warning' : ''}>{event.alert && '⚠ '}{t(labels[event.type])}</span>
          <b>×{formatNumber(event.total)}</b>
          <time dateTime={new Date(event.lastAt).toISOString()}>
            {new Date(event.lastAt).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
          </time>
        </li>)}</ul>
        {!data.events.length && <p>{t('Sin datos')}</p>}
      </details>
    </>}
    {error && <button onClick={() => setRefresh(v => v + 1)}>{t('Reintentar')}</button>}
  </section>;
}
