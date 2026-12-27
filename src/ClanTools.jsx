import { t, locale } from './i18n.js';
import Prizes from './Prizes.jsx';
import { HelpHeading } from './Help.jsx';
import React, { useState, useEffect } from 'react';
import { request, useAuth } from './auth.jsx';
import Village from './Village.jsx';
import './tools.css';

const modes = ['Guerra', 'CWL', 'Trofeos', 'Recursos', 'Otra'];
const halls = Array.from({ length: 20 }, (_, i) => 20 - i);
const date = (n) => new Date(n).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
const number = (n) => n.toLocaleString(locale);
export const sections = [
  ['overview', 'Resumen', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  ['formation', 'Formación', 'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6z M8 12l3 3 5-6'],
  ['rep', 'Reputación', 'M3 20V10h6v10 M9 20V4h6v16 M15 20v-7h6v7 M2 20h20'],
  ['bases', 'Bases', 'M3 5v5l2 2v8h14v-8l2-2V5h-4v3h-3V4h-4v4H7V5z M10 20v-5h4v5'],
  ['prizes', 'Pases de oro', 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z M15 6v2m0 3v2m0 3v2'],
];
export function ToolNav({ tab, change, canPlan }) {
  return (
    <nav className="tool-nav" aria-label={t("Herramientas del clan")}>
      {sections.filter(([id]) => id !== 'formation' || canPlan).map(([id, label, d]) => (
        <button key={id} aria-pressed={tab === id} onClick={() => change(id)}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={d} />
          </svg>
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
export default function ClanTools({ tab, clan, isLeader, overview = false, collection = false }) {
  const { setUser } = useAuth();
  const endpoint = tab === 'village' ? 'village' : 'tools/' + encodeURIComponent(clan.tag);
  const [data, setData] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [version, reload] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setError('');
    setBusy(true);
    request(tab === 'prizes' ? endpoint + '?prizes=1' : endpoint, undefined, 'GET', { signal: ctrl.signal })
      .then((v) => {
        if (!ctrl.signal.aborted) setData(v);
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) {
          if (e.status === 401) setUser(null);
          else setError(e.message);
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [endpoint, version, setUser, tab]);
  async function save(path, body, message, method = 'POST') {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const result = await request(endpoint + path, body, method);
      setData(result);
      setNotice(message);
      return true;
    } catch (e) {
      if (e.status === 401) setUser(null);
      else setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  const props = { data, busy, save, canManage: isLeader && data?.isLeader === true };
  return (
    <section className="tools panel">
      {error && (
        <div role="alert" className="error">
          {t(error)} {!data && <button onClick={() => reload((x) => x + 1)}>{t("Reintentar")}</button>}
        </div>
      )}
      {notice && (
        <div role="status" className="success">
          {t(notice)}
        </div>
      )}
      {!data && !error && <p role="status">{t("Cargando…")}</p>}
      {data && tab === 'rep' && <Reputation members={data.ranking} />}
      {data && tab === 'bases' && <Bases {...props} />}
      {data && tab === 'prizes' && <Prizes {...props} reload={() => reload((x) => x + 1)} />}
      {data && tab === 'village' && <Village {...props} overview={overview} collection={collection} reload={() => reload((x) => x + 1)} />}
    </section>
  );
}
function Reputation({ members }) {
  const [query, search] = useState('');
  return (
    <>
      <div className="eyebrow">{t("CLASIFICACIÓN DEL CLAN")}</div>
      <HelpHeading title={t("Reputación")}>
        <ul>
          <li><strong>{t("1 punto")}</strong> {t("por día seguido en el clan.")}</li>
          <li><strong>{t("1 punto")}</strong> {t("cada 100 donaciones.")}</li>
          <li><strong>{t("2 puntos")}</strong> {t("por ataque y")} <strong>{t("3 extra")}</strong> {t("por triple en guerras normales y CWL con registro final completo.")}</li>
        </ul>
        <p>{t("Los días cuentan desde la primera vez que detectamos al jugador y vuelven a cero si sale del clan.")}</p>
        <p>{t("Sumamos las donaciones iniciales y los aumentos posteriores, incluso si el contador se reinicia. Revisamos los datos cada hora y al actualizar el panel.")}</p>
      </HelpHeading>
      <div className="tool-grid podium">
        {members.slice(0, 3).map((m, i) => (
          <article key={m.tag}>
            <small>
              0{i + 1} · {m.tag}
            </small>
            <h3>{m.name}</h3>
            <b>{number(m.points)} pts</b>
            <div className="meter">
              <div style={{ width: (100 * m.points) / (members[0].points || 1) + '%' }} />
            </div>
          </article>
        ))}
      </div>
      <div className="tool-row">
        <h3>{members.length === 1 ? t('1 miembro') : members.length + t(' miembros')}</h3>
        <input
          type="search"
          aria-label={t("Buscar miembro")}
          placeholder={t("Nombre o tag")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {[t('Puesto'), t('Jugador'), t('Días'), t('Donaciones'), t('Ataques'), t('Triples'), t('Puntos')].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map(
              (m, i) =>
                (m.name + ' ' + m.tag).toLowerCase().includes(query.trim().toLowerCase()) && (
                  <tr key={m.tag}>
                    <td>{i + 1}</td>
                    <td>
                      {m.name}
                      <small className="member-tag">{m.tag}</small>
                    </td>
                    <td title={t('Desde ') + date(m.joined)}>{m.days}</td>
                    <td>{number(m.donated)}</td>
                    <td>{m.attacks}</td>
                    <td>{m.triples}</td>
                    <td className="gold">
                      <b>{number(m.points)}</b>
                    </td>
                  </tr>
                ),
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
function Bases({ data, busy, save, canManage }) {
  const { bases, canAddBase = canManage } = data;
  const [th, setTh] = useState(''),
    [kind, setKind] = useState('');
  const visible = bases.filter((b) => (!th || +th === b.th) && (!kind || kind === b.kind));
  async function add(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    if (await save('/bases', { ...body, th: +body.th }, 'Base guardada.')) {
      form.reset();
      setTh(String(body.th));
      setKind('');
    }
  }
  return (
    <>
      <div className="eyebrow">{t("BIBLIOTECA DEL CLAN")}</div>
      <HelpHeading title={t("Bases por ayuntamiento")}>
        <p>{t("Filtrá los diseños por nivel de ayuntamiento y uso. Abrí el enlace del diseño que quieras probar en el juego.")}</p>
        <p>{t("El líder y los colíderes pueden agregar bases. En el editor de aldeas, compartí el diseño y copiá el enlace para pegarlo acá.")}</p>
      </HelpHeading>
      {canAddBase && (
        <>
          <form onSubmit={add}>
            <label>
              {t("Nombre")}
              <input required name="title" maxLength={70} placeholder={t("Ej. Anti 3 estrellas")} />
            </label>
            <label>
              {t("Ayuntamiento")}
              <select name="th" required defaultValue={th || ''}>
                <option disabled value="">
                  {t("Elegir nivel")}
                </option>
                {halls.map((n) => (
                  <option key={n} value={n}>
                    TH {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Uso")}
              <select name="kind">
                {modes.map((m) => (
                  <option key={m} value={m}>{t(m)}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              {t("Enlace del diseño")}
              <input
                required
                type="url"
                maxLength={1500}
                name="url"
                placeholder="https://link.clashofclans.com/…"
              />
            </label>
            <button disabled={busy}>{t("Guardar base")}</button>
          </form>
        </>
      )}
      <div className="tool-row">
        <h3>{t("Diseños ·")} {visible.length}</h3>
        <select aria-label={t("Filtrar ayuntamiento")} value={th} onChange={(e) => setTh(e.target.value)}>
          <option value="">{t("Todos los niveles")}</option>
          {[...new Set(bases.map((b) => b.th))].map((n) => (
            <option key={n} value={n}>
              TH {n}
            </option>
          ))}
        </select>
        <select aria-label={t("Filtrar uso")} value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">{t("Todos los usos")}</option>
          {modes.map((m) => (
            <option key={m} value={m}>{t(m)}</option>
          ))}
        </select>
      </div>
      {!visible.length && (
        <p className="tool-empty">
          {bases.length
            ? t('No hay bases con esos filtros.')
            : canAddBase
              ? t('Guardá el primer diseño para acceder desde acá.')
              : t('Todavía no hay diseños compartidos.')}
        </p>
      )}
      <div className="tool-grid">
        {visible.map((b) => (
          <article key={b.id}>
            <span className="coverage">
              TH {b.th} · {t(b.kind)}
            </span>
            <h3>{b.title}</h3>
            <small>{date(b.created)}</small>
            <div className="tool-row">
              <a href={b.url} rel="noopener noreferrer" target="_blank">
                {t("Abrir diseño ↗")}
              </a>
              {canManage && (
                <button
                  className="subtle"
                  disabled={busy}
                  onClick={() =>
                    confirm(t('¿Eliminar la base «{}»?', b.title)) &&
                    save('/bases/' + b.id, {}, 'Base eliminada.', 'DELETE')
                  }
                >
                  {t("Eliminar")}
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
