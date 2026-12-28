import React, { useEffect, useId, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { t, locale, formatNumber } from './i18n.js';
import { HelpHeading } from './Help.jsx';
import CatalogAdmin from './CatalogAdmin.jsx';
import SecurityPanel from './SecurityPanel.jsx';

const date = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString(locale, {
  day: 'numeric', month: 'short', timeZone: 'UTC',
});
const percent = (n, total) => total ? formatNumber(Math.round(100 * n / total)) + '%' : '—';
const metrics = [
  ['accounts', 'Cuentas activas', '#efbe67', 'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 7m2 4q4 1 4 6'],
  ['opens', 'Aperturas', '#87baff', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  ['clans', 'Clanes activos', '#74d4b3', 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6'],
  ['returning', 'Volvieron', '#c4a3ff', 'M3 10a9 9 0 1 1 1 7M3 4v6h6'],
];

function Totals({ data }) {
  const notes = [
    data.registered === 1 ? t('1 cuenta registrada') : t('{} cuentas registradas en total', formatNumber(data.registered)),
    t('Con y sin sesión'),
    t('Con membresía confirmada'),
    data.returning === 1 ? t('1 cuenta en varios días') : t('{} cuentas en varios días', formatNumber(data.returning)),
  ];
  return <div className="usage-totals">
    {metrics.map(([key, label, color, path], i) => (
      <article key={key} style={{ '--accent': color }}>
        <div><svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>{t(label)}</div>
        <strong>{key === 'returning' ? percent(data.returning, data.accounts) : formatNumber(data[key])}</strong>
        <small>{notes[i]}</small>
      </article>
    ))}
  </div>;
}

function Trend({ data }) {
  const [metric, select] = useState('accounts');
  const [cursor, hover] = useState(null);
  const gradient = useId();
  const rows = data.daily.filter(row => row.date >= (data.since ?? data.end));
  const [, label, color] = metrics.find(([key]) => key === metric);
  const peak = Math.max(2, Math.ceil(Math.max(...rows.map(row => row[metric])) / 2) * 2);
  const x = i => 600 * i / Math.max(1, rows.length - 1);
  const y = i => 150 * (1 - rows[i][metric] / peak);
  const index = Math.max(0, cursor ?? rows.length - 1);
  const points = rows.map((_, i) => [x(i), y(i)].join(',')).join(' ');
  const ticks = new Set([0, 1/3, 2/3, 1].map(f => Math.round(f * (rows.length - 1))));
  const description = date(rows[index].date) + ' · ' + t(label) + ' · ' + formatNumber(rows[index][metric]);
  return <section className="usage-box usage-trend" style={{ '--accent': color }}>
    <div className="usage-row">
      <h2>{t('Actividad diaria')}</h2>
      <select aria-label={t('Métrica diaria')} value={metric} onChange={e => select(e.target.value)}>
        {metrics.slice(0, 3).map(([key, title]) => <option key={key} value={key}>{t(title)}</option>)}
      </select>
    </div>
    {rows.length === 1 ? (
      <div className="usage-first-day">
        <span>{date(data.end)} · {t(label)}</span>
        <strong>{formatNumber(rows[index][metric])}</strong>
        <small>{t('El gráfico estará disponible a partir del segundo día de registro.')}</small>
      </div>
    ) : <>
    <div className="usage-reading">{description}</div>
    <div className="usage-plot">
      <div className="usage-scale">{[peak, peak / 2, 0].map(n => <span key={n}>{formatNumber(n)}</span>)}</div>
      <div className="usage-graph" onPointerMove={e => {
        const rect = e.currentTarget.getBoundingClientRect();
        hover(Math.min(rows.length - 1, Math.round((e.clientX - rect.left) / rect.width * (rows.length - 1))));
      }} onPointerLeave={e => { if (e.pointerType === 'mouse') hover(null); }}>
        <svg aria-hidden="true" viewBox="0 0 600 150" preserveAspectRatio="none">
          <defs><linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".3"/><stop offset="1" stopColor={color} stopOpacity=".02"/>
          </linearGradient></defs>
          <path d="M0 0H600M0 75H600M0 150H600" stroke="#30394b" fill="none" strokeDasharray="4 4"/>
          <polygon points={'0,150 '+points+' 600,150'} fill={'url(#'+gradient+')'}/>
          <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round"/>
          <path d={'M'+x(index)+' 0V150'} stroke={color} opacity=".5"/>
        </svg>
        <i style={{ left: x(index)/6+'%', top: y(index)/1.5+'%' }}/>
        <input aria-label={t('Día del gráfico')} aria-valuetext={description} type="range" min={0}
          max={rows.length - 1} value={index} onChange={e => hover(+e.target.value)}/>
      </div>
    </div>
    <div className="usage-dates">{[...ticks].map(i => <span key={i}>{date(rows[i].date)}</span>)}</div>
    </>}
  </section>;
}

function Countries({ data }) {
  const names = new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' });
  return <section className="usage-box">
    <HelpHeading title={t('Países')}>
      {t('El país aproximado se obtiene de la conexión. Cada cuenta se asigna al último país conocido del período.')}
    </HelpHeading>
    <div className="usage-places">
      <table>
        <thead><tr><th>{t('País')}</th><th>{t('Cuentas')}</th><th>{t('Aperturas')}</th></tr></thead>
        <tbody>{data.countries.map(row => <tr key={row.country}>
          <td><span>{row.country === 'ZZ' ? '—' : row.country}</span>
            {row.country === 'ZZ' ? t('Sin identificar') : names.of(row.country) || row.country}</td>
          <td>{formatNumber(row.accounts)}</td><td>{formatNumber(row.opens)}</td>
        </tr>)}</tbody>
      </table>
      {!data.countries.length && <p>{t('Sin datos')}</p>}
    </div>
  </section>;
}

function Frequency({ data }) {
  const labels = ['1 día', '2 a 3 días', '4 a 6 días', '7 días o más'];
  return <section className="usage-box">
    <HelpHeading title={t('Frecuencia de uso')}>
      {t('Agrupamos las cuentas según los días distintos en los que entraron. El intervalo promedio se calcula solo entre días con actividad de una misma cuenta.')}
    </HelpHeading>
    <div className="usage-frequency">
      <div className="usage-averages">
        <div><strong>{formatNumber(data.averageDays, 1)}</strong><small>{t('Días activos por cuenta')}</small></div>
        <div><strong>{formatNumber(data.averageGap, 1)}</strong><small>{t('Días entre visitas')}</small></div>
      </div>
      <div className="usage-bars">
        {labels.map((label, i) => <div key={label}>
          <span>{t(label)}</span>
          <div><i style={{ width: percent(data.frequency[i], data.accounts || 1) }}/></div>
          <b>{formatNumber(data.frequency[i])}</b><span>{percent(data.frequency[i], data.accounts)}</span>
        </div>)}
      </div>
    </div>
  </section>;
}

export default function SiteUsage() {
  const { setUser } = useAuth();
  const [days, setDays] = useState(30);
  const [version, refresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    function revalidate() {
      if (document.visibilityState === 'visible') refresh(v => v + 1);
      else setData(null);
    }
    document.addEventListener('visibilitychange', revalidate);
    return () => document.removeEventListener('visibilitychange', revalidate);
  }, []);
  useEffect(() => {
    const ctrl = new AbortController();
    setData(null);
    setError('');
    request('admin/usage?days=' + days, undefined, 'GET', { signal: ctrl.signal })
      .then(result => { if (!ctrl.signal.aborted) setData(result); })
      .catch(err => {
        if (ctrl.signal.aborted) return;
        if (err.status === 401) setUser(null);
        else if (err.status === 403) setUser(prev => prev && { ...prev, isSiteAdmin: false });
        else setError(err.message);
      });
    return () => ctrl.abort();
  }, [days, version, setUser]);
  return <section className="site-usage">
    <div className="usage-row usage-top">
      <div>
        <div className="eyebrow">{t('ADMINISTRACIÓN PRIVADA')}</div>
        <HelpHeading level="h1" title={t('Uso de la web')}>
          <p>{t('Tus visitas como administrador quedan fuera de las estadísticas. Este navegador recuerda la exclusión durante 180 días, incluso si cerrás sesión.')}</p>
          <p>{t('Las aperturas incluyen recargas y visitas sin sesión. Cada cuenta se cuenta una sola vez en el período, aunque use varios dispositivos.')}</p>
          <p>{t('Un clan está activo cuando al menos un miembro abre su panel y el juego confirma la membresía. Las búsquedas y las capturas automáticas no cuentan.')}</p>
          <p>{t('La tasa de retorno mide qué porcentaje de las cuentas activas entró en dos o más días del período. Los días se calculan en UTC.')}</p>
        </HelpHeading>
      </div>
      <div className="usage-controls">
        <div role="group" aria-label={t('Período')}>
          {[7, 30, 90].map(n => <button key={n} aria-pressed={n === days} onClick={() => setDays(n)}>{t('{} días', n)}</button>)}
        </div>
        <button className="usage-refresh" aria-label={t('Actualizar')} title={t('Actualizar')}
          disabled={!data && !error} onClick={() => refresh(v => v + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 5v6h-6M3 19v-6h6M4 8a9 9 0 0 1 17 3M3 13a9 9 0 0 0 17 3"/></svg>
        </button>
      </div>
    </div>
    {data && <SecurityPanel version={version} />}
    {error ? <p role="alert" className="error">{t(error)}</p> : !data ? <p role="status">{t('Cargando…')}</p> : <>
      <div className="usage-period">{date(data.start)} – {date(data.end)} · UTC
        {data.since && data.since > data.start && <span>{t('Datos desde el {}', date(data.since))}</span>}
      </div>
      <Totals data={data}/>
      {data.linked != null && <section className="usage-box usage-linked">
        <div>
          <h2>{t('Cuentas con aldea vinculada')}</h2>
          <small>{t('Total actual, independiente del período')}</small>
        </div>
        <strong>{t('{} de {}', formatNumber(data.linked), formatNumber(data.registered))}</strong>
        <progress aria-label={t('Cuentas con aldea vinculada')} value={data.linked} max={data.registered || 1} />
        <b>{percent(data.linked, data.registered)}</b>
      </section>}
      <div className="usage-grid">
        <Trend key={data.days} data={data}/>
        <Countries data={data}/>
      </div>
      <Frequency data={data}/>
    </>}
    <CatalogAdmin version={version} />
  </section>;
}
