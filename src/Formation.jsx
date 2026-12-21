import React, { useEffect, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { HelpHeading } from './Help.jsx';
import { selectFormation } from './formation.js';
import './formation.css';

const number = (value) => value == null ? '—' : value.toLocaleString('es-AR', { maximumFractionDigits: 2 });
const percent = (value) => value == null ? '—' : Math.round(value) + '%';

function Roster({ title, players, excluded = false, toggle }) {
  if (!players.length) return null;
  return (
    <section className="formation-group" aria-label={title}>
      <h3>{title} <span>{players.length}</span></h3>
      {players.map((m, i) => (
        <div className="formation-row" key={m.tag}>
          <details>
            <summary>
              <span className="formation-rank">{i + 1}</span>
              <span className="formation-player">
                <b>{m.name}</b>
                <small>TH {m.townHall} · {m.wars ? m.wars + (m.wars === 1 ? ' guerra' : ' guerras') : 'Sin historial'}</small>
                {m.warPreference === 'out' && <small className="formation-out">Marcó que no quiere ir</small>}
              </span>
              <span className="formation-metric"><small>★ / guerra</small>{number(m.starsPerWar)}</span>
              <span className="formation-metric"><small>Ataques</small>{m.opportunities ? m.attacks + ' / ' + m.opportunities : '—'}</span>
              <span className="formation-score"><small>Índice</small>{number(m.score)}</span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
                <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            </summary>
            <div className="formation-detail">
              <strong>{m.tag}</strong> · {m.warPreference === 'in' ? 'Disponible para guerra' :
                m.warPreference === 'out' ? 'Prefiere no participar' : 'Preferencia desconocida'}
              <dl>
                {[
                  ['Fuerza de aldea', number(m.strength)], ['Héroes', percent(m.heroes)],
                  ['Tropas', percent(m.units)], ['Hechizos', percent(m.spells)],
                  ['★ históricas', number(m.warStars)], ['Rendimiento', number(m.performance)],
                  ['Rend. ajustado', number(m.adjustedPerformance)],
                  ['★ / guerra', number(m.starsPerWar)], ['★ / ataque', number(m.starsPerAttack)],
                  ['★ ponderadas / ataque', number(m.weightedStarsPerAttack)],
                  ['Destrucción / ataque', percent(m.destruction)], ['Triples', m.attacks ? m.triples : '—'],
                  ['Ataques usados', m.opportunities ? m.attacks + ' / ' + m.opportunities : '—'],
                ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
              </dl>
              {m.attacks > 0 && m.opponents && (
                <div className="formation-targets">
                  <strong>Ataques según TH rival</strong>
                  <span>Inferior <b>{m.opponents.lower}</b></span>
                  <span>Igual <b>{m.opponents.equal}</b></span>
                  <span>Superior <b>{m.opponents.higher}</b></span>
                  {m.opponents.unknown > 0 && <span>Sin datos <b>{m.opponents.unknown}</b></span>}
                </div>
              )}
              {m.adjustedPerformance != null && m.opportunities < 6 && (
                <small>{m.wars
                  ? 'Con menos de 6 oportunidades, el índice usa el rendimiento ajustado al promedio del clan.'
                  : 'Sin participaciones en este período. El índice usa el rendimiento medio del clan.'}</small>
              )}
            </div>
          </details>
          <button type="button" className="subtle" onClick={() => toggle(m, excluded)}
            aria-label={(excluded ? 'Habilitar a ' : 'Excluir a ') + m.name}>
            {excluded ? 'Habilitar' : 'Excluir'}
          </button>
        </div>
      ))}
    </section>
  );
}

function Team({ data, kind, setKind, size, setSize, overrides, setOverrides }) {
  const team = selectFormation(data, size, overrides);
  function toggle(m, enabled) {
    const next = { ...overrides };
    if (enabled === (m.warPreference !== 'out')) delete next[m.tag];
    else next[m.tag] = enabled;
    setOverrides(next);
  }
  const vacancies = team.target - team.starters.length;
  return (
    <>
      <div className="formation-controls">
        <label>Tamaño de guerra
          <select value={team.target} onChange={e => setSize(Number(e.target.value))}>
            {data.sizes.map(n => <option key={n} value={n}>{n} vs. {n}</option>)}
          </select>
        </label>
        <label>Historial
          <select value={kind} onChange={e => setKind(e.target.value)}>
            <option value="all">Normales y CWL</option>
            <option value="normal">Solo normales</option>
            <option value="cwl">Solo CWL</option>
          </select>
        </label>
        <button className="subtle" disabled={!Object.keys(overrides).length} onClick={() => setOverrides({})}>
          Restablecer selección
        </button>
      </div>
      <div className="formation-summary" aria-live="polite">
        <div><small>Titulares</small><strong>{team.starters.length} / {team.target}</strong></div>
        <div><small>Índice del equipo</small><strong>{number(team.score)}</strong></div>
        <div><small>★ por ataque</small><strong>{number(team.stars)}</strong></div>
        <div><small>Uso de ataques</small><strong>{percent(team.usage)}</strong></div>
      </div>
      <p className="formation-source">
        {data.baseline === null
          ? 'Sin historial completo de los miembros actuales. La selección usa solo la fuerza de las aldeas.'
          : `${data.wars} ${data.wars === 1 ? 'guerra completa' : 'guerras completas'} · Rendimiento medio del clan ${number(data.baseline)} / 100`}
      </p>
      {vacancies > 0 && <p role="status" className="formation-out">
        {vacancies === 1 ? 'Falta un titular.' : `Faltan ${vacancies} titulares.`} {team.target > 5
          ? 'Habilitá jugadores o elegí un tamaño menor.' : 'Habilitá jugadores para completar la formación.'}
      </p>}
      <Roster title="Titulares" players={team.starters} toggle={toggle} />
      <Roster title="Suplentes" players={team.reserves} toggle={toggle} />
      <Roster title="Fuera de la selección" players={team.excluded} toggle={toggle} excluded />
    </>
  );
}

export default function Formation({ clanTag, onDenied }) {
  const { setUser } = useAuth();
  const [kind, setKind] = useState('all');
  const [size, setSize] = useState(null);
  const [overrides, setOverrides] = useState({});
  const [version, refresh] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setError('');
    setData(null);
    request('formation/' + encodeURIComponent(clanTag) + '?kind=' + kind, undefined, 'GET', { signal })
      .then(result => {
        if (signal.aborted) return;
        setSize(previous => selectFormation(result, previous, {}).target);
        setData(result);
      })
      .catch(err => {
        if (signal.aborted) return;
        if (err.status === 401) setUser(null);
        else if (err.status === 403) onDenied();
        else setError(err.message);
      });
    return () => controller.abort();
  }, [clanTag, kind, version, setUser, onDenied]);
  return (
    <section className="tools panel formation">
      <div className="tool-row">
        <HelpHeading title="Formación de guerra">
          <p>Ordenamos al clan por un índice estimado sobre 100. Tocá un nombre para ver sus datos. Excluir a un titular hace subir al mejor suplente. Los cambios solo afectan esta vista.</p>
          <p><strong>50 % aldea.</strong> Ayuntamiento (40 puntos), cuatro mejores héroes (30), tropas y mascotas (15), hechizos (5) y estrellas históricas (10). Los perfiles se reutilizan hasta cinco minutos.</p>
          <p><strong>50 % rendimiento.</strong> En las últimas 10 guerras completas del filtro cuentan las estrellas ponderadas (60 puntos), la destrucción (20) y el uso de ataques (20). Cada ataque sin usar aporta cero.</p>
          <p><strong>TH rival.</strong> Comparamos los ayuntamientos en cada ataque. Cada nivel superior suma un 10 % al valor de las estrellas y cada nivel inferior resta un 10 %, con un tope de dos niveles. Si falta un TH, se mantiene el valor original.</p>
          <p>Un triple contra un TH inferior por un nivel vale 2,7 para el índice. Contra el mismo TH vale 3 y contra uno superior por un nivel, 3,3. El máximo de 3,6 equivale a 60 puntos. Las estrellas reales se conservan.</p>
          <p>Con menos de seis oportunidades se completa la muestra con el promedio del clan. Sin datos del clan solo se usa la aldea. El índice no considera si los héroes están mejorándose.</p>
          <p>Quienes marcaron que no quieren ir empiezan fuera de la selección. Podés habilitarlos si confirman que están disponibles.</p>
        </HelpHeading>
        <button className="subtle" disabled={!data && !error} onClick={() => refresh(v => v + 1)}>
          {error ? 'Reintentar' : 'Actualizar análisis'}
        </button>
      </div>
      {error ? <p role="alert" className="error">{error}</p> : data
        ? <Team data={data} kind={kind} setKind={setKind} size={size} setSize={setSize}
            overrides={overrides} setOverrides={setOverrides} />
        : <p role="status">Analizando aldeas y ataques del clan…</p>}
    </section>
  );
}
