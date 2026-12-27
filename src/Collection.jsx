import React, { useEffect, useMemo, useState } from 'react';
import { request } from './auth.jsx';
import { t, getLanguage, locale } from './i18n.js';
import { HelpHeading } from './Help.jsx';
import { inventory, filterCollection } from './collection.js';
import './collection.css';

const filters = {
  village: { '': 'Ambas aldeas', home: 'Aldea principal', builder: 'Base del constructor' },
  kind: { '': 'Todos los tipos', decos: 'Decoraciones', obstacles: 'Obstáculos' },
  theme: { '': 'Todas las categorías', christmas: 'Navidad', halloween: 'Halloween', birthday: 'Aniversarios',
    event: 'Eventos especiales', store: 'Tienda y pases', common: 'Comunes' },
};
const states = { '': 'Todas', owned: 'Conseguidas', missing: 'Faltantes' };
const image = (id, remote = false) => (remote ? '/api/collection/images/' : '/collection/') + id + '.webp';

function Badges({ badges }) {
  return (
    <section className="album-badges" aria-label={t('Insignias')}>
      {badges.map(({ id, name, count, target, unit }) => (
        <div key={name} className={count >= target ? 'earned' : ''}>
          <img src={image(id)} alt="" width="58" height="58" />
          <div>
            <strong>{count >= target && '✓ '}{t(name)}</strong>
            <small>{Math.min(count, target)} / {target} {t(unit)}</small>
            <progress aria-label={t(name)} value={Math.min(count, target)} max={target} />
          </div>
        </div>
      ))}
    </section>
  );
}

export default function Collection({ plan, children }) {
  const [additions, setAdditions] = useState([]);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    request('village/catalog', undefined, 'GET', { signal: ctrl.signal })
      .then(data => {
        if (!Array.isArray(data.items)) throw Error();
        if (!ctrl.signal.aborted) setAdditions(data.items);
      })
      .catch(() => { if (!ctrl.signal.aborted) setUnavailable(true); });
    return () => ctrl.abort();
  }, []);
  const { items, badges, owned, total, extra, years } = useMemo(
    () => inventory(plan?.collection, additions), [plan, additions],
  );
  const [filter, setFilter] = useState({});
  const update = (key, value) => setFilter(previous => ({ ...previous, [key]: value }));
  const language = getLanguage();
  const results = filterCollection(items, filter).sort((a, b) =>
    (b.count > 0) - (a.count > 0) || (b.year ?? 0) - (a.year ?? 0) || a[language].localeCompare(b[language], locale));
  return (
    <div className="album">
      <div className="album-heading">
        <div>
          <HelpHeading title={t('Mi colección')}>
            <p>{t('Cada diseño cuenta una vez por aldea. El número de la ficha indica cuántas copias tenés. Las insignias reflejan la última exportación.')}</p>
            <p>{t('Algunas piezas ya no se pueden conseguir. Solo mostramos el año cuando lo conocemos. Tienda y pases incluye las recompensas marcadas como tales en el catálogo.')}</p>
          </HelpHeading>
          {total > 0 && <small>{t('Exportación del')} {new Date(plan.at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })}</small>}
        </div>
        {total > 0 && <div className="album-progress">
          <strong>{owned} / {total}</strong> {t('diseños conseguidos')}
          <progress aria-label={t('Mi colección')} value={owned} max={total} />
        </div>}
      </div>
      {!total && <p>{t('Importá el JSON de tu aldea para ver qué tenés, qué te falta y tus insignias.')}</p>}
      {total > 0 && total < items.length && <p role="status">{t('La exportación es parcial. Las fichas sin datos quedan fuera del progreso y de los faltantes.')}</p>}
      {unavailable && <p role="status">{t('No se pudieron cargar las novedades. Se muestra el catálogo base.')}</p>}
      {children}
      {extra.length > 0 && <details>
        <summary>{t('Fuera del catálogo')} · {extra.length}</summary>
        <p>{t('Estos objetos se guardaron por ID y no cuentan para el progreso.')}</p>
        {extra.map(({ section, id, count }) => <div key={section + id}>
          {t(section.endsWith('2') ? 'Base del constructor' : 'Aldea principal')} · {t(section.startsWith('decos') ? 'Decoraciones' : 'Obstáculos')} · #{id} × {count}
        </div>)}
      </details>}
      <Badges badges={badges} />
      <div className="album-filters">
        <input type="search" placeholder={t('Buscar por nombre o ID')} aria-label={t('Buscar por nombre o ID')}
          value={filter.query ?? ''} onChange={e => update('query', e.target.value)} />
        {Object.entries(filters).map(([key, options]) =>
          <select key={key} aria-label={t(options[''])} value={filter[key] ?? ''} onChange={e => update(key, e.target.value)}>
            {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
          </select>)}
        <select aria-label={t('Año')} value={filter.year ?? ''} onChange={e => update('year', e.target.value)}>
          <option value="">{t('Todos los años')}</option>
          {years.map(year => <option key={year}>{year}</option>)}
        </select>
      </div>
      <div className="album-actions">
        <div className="album-switch">
          {Object.entries(states).map(([value, label]) =>
            <button key={value} disabled={!total && !!value} aria-pressed={(filter.status ?? '') === value}
              onClick={() => update('status', value)}>{t(label)}</button>)}
        </div>
        <small role="status">{t('Resultados')} · {results.length}</small>
        {Object.values(filter).some(Boolean) && <button className="subtle" onClick={() => setFilter({})}>{t('Limpiar filtros')}</button>}
      </div>
      {!results.length && <p>{t('No hay piezas con esos filtros.')}</p>}
      <ul className="album-grid">
        {results.map(item => (
          <li className={item.status} key={item.ids[0]}>
            <small>{t(filters.village[item.village])}</small>
            <img src={image(item.ids[0], item.remote)} loading="lazy" decoding="async" alt="" width="98" height="98" />
            <strong>{item[language]}</strong>
            <small>{t(filters.kind[item.kind])}{item.eventYear ? ' · ' + t('Evento de {}', item.year)
              : item.year && !item[language].includes(item.year) ? ' · ' + item.year : ''}</small>
            <span>{item.count ? t('Conseguida ×{}', item.count) : item.count === 0 ? t('Faltante') : t('Sin datos')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
