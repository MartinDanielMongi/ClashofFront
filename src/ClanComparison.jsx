import React, { useEffect, useRef, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { simulate, swap } from './lineup.js';
import './comparison.css';

const number = (value) => value.toLocaleString('es-AR', { maximumFractionDigits: 1 });
const metrics = [
  ['townHall', 'Ayuntamiento', ''],
  ['heroes', 'Héroes', '%'],
  ['units', 'Unidades', '%'],
  ['spells', 'Hechizos', '%'],
  ['warStars', 'Estrellas de guerra', ''],
];

function Metrics({ left, right }) {
  return (
    <dl className="match-metrics">
      {metrics.map(([key, title, unit]) => (
        <div key={key}>
          <dt>{title}</dt>
          <dd className={left[key] > right[key] ? 'higher' : ''}>
            {number(left[key])}
            {unit}
          </dd>
          <dd className={right[key] > left[key] ? 'higher' : ''}>
            {number(right[key])}
            {unit}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Side({ team, own, editing, toggle }) {
  return (
    <div className="match-side">
      <span>
        {own ? 'TU CLAN' : 'RIVAL'} · {team.tag}
      </span>
      <h3>{team.name}</h3>
      <strong>
        {number(team.average.score)} <small>/ 100</small>
      </strong>
      <div className="match-meter">
        <div style={{ width: team.average.score + '%' }} />
      </div>
      <small>
        {team.players.length} de {team.evaluated} jugadores
      </small>
      <small className="match-delta">
        {team.changes ? number(team.delta) + ' pts vs. automática' : 'Automática'}
      </small>
      {team.reserves.length ? (
        <button type="button" aria-expanded={editing} onClick={toggle}>
          {editing ? 'Cerrar cambios' : 'Cambiar jugador'}
        </button>
      ) : (
        <small className="match-none">Sin suplentes</small>
      )}
    </div>
  );
}

function PlayerSelect({ title, players, value, onChange }) {
  return (
    <label>
      {title}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {players.map((p) => (
          <option key={p.tag} value={p.tag}>
            {p.name} · TH {p.townHall} · {number(p.score)} pts · {p.tag}
          </option>
        ))}
      </select>
    </label>
  );
}

function Exchange({ team, onSwap }) {
  const [outgoing, setOutgoing] = useState(team.players.at(-1).tag);
  const [incoming, setIncoming] = useState(team.reserves[0].tag);
  return (
    <div role="group" aria-label={'Cambios en ' + team.name} className="match-exchange">
      <h4>Cambio en {team.name}</h4>
      <div>
        <PlayerSelect title="Sale" players={team.players} value={outgoing} onChange={setOutgoing} />
        <PlayerSelect title="Entra" players={team.reserves} value={incoming} onChange={setIncoming} />
        <button type="button" onClick={() => onSwap(swap(team, outgoing, incoming))}>
          Aplicar cambio
        </button>
      </div>
    </div>
  );
}

function Row({ left, right, rank }) {
  return (
    <details className="match-row">
      <summary>
        <span>
          <b>{left.name}</b>{' '}
          <small>
            TH {left.townHall} · {number(left.score)} pts
          </small>
        </span>
        <span className="match-rank">#{rank}</span>
        <span>
          <b>{right.name}</b>{' '}
          <small>
            TH {right.townHall} · {number(right.score)} pts
          </small>
        </span>
      </summary>
      <div className="match-tags">
        <span>{left.tag}</span>
        <span>{right.tag}</span>
      </div>
      <Metrics left={left} right={right} />
    </details>
  );
}

function Prediction({ data }) {
  const { model } = data;
  const [size, setSize] = useState(data.size);
  const [selections, setSelections] = useState({});
  const [editing, setEditing] = useState(null);
  const { home, away, margin, favorite } = simulate(data, size, selections);
  const winner = favorite === home.tag ? home : away;
  const custom = home.changes + away.changes > 0;
  function reset() {
    setSelections({});
    setEditing(null);
  }
  function toggle(side) {
    setEditing(editing === side ? null : side);
  }
  function change(tags) {
    setSelections({ ...selections, [editing]: tags });
    setEditing(null);
  }
  return (
    <div className="match-results">
      <div className="match-tools">
        <label>
          Tamaño de guerra
          <select
            value={size}
            onChange={(event) => {
              reset();
              setSize(Number(event.target.value));
            }}
          >
            {data.sizes.map((n) => (
              <option key={n} value={n}>
                {n} vs. {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" disabled={!custom} onClick={reset}>
          Restaurar equipos
        </button>
      </div>
      <p className="match-note">
        {custom
          ? 'Al cambiar el tamaño se vuelven a elegir los mejores de cada clan.'
          : 'Tamaños disponibles según la cantidad de miembros de ambos clanes.'}
      </p>
      <div className="match-verdict" role="status" aria-atomic="true">
        <h3>{favorite ? 'Ventaja para ' + winner.name : 'Guerra pareja'}</h3>
        <span>
          {number(margin)} {margin === 1 ? 'punto' : 'puntos'} de diferencia
        </span>
      </div>
      <div className="match-teams">
        <Side team={home} own editing={editing === 'home'} toggle={() => toggle('home')} />
        <Side team={away} editing={editing === 'away'} toggle={() => toggle('away')} />
      </div>
      {editing && <Exchange key={editing} team={editing === 'home' ? home : away} onSwap={change} />}
      <h4>Promedios de los {size} elegidos</h4>
      <Metrics left={home.average} right={away.average} />
      <p>
        El índice estima la fuerza de las aldeas. La estrategia, las defensas y la ejecución de los ataques pueden
        cambiar el resultado.
      </p>
      <details className="match-method">
        <summary>¿Cómo se calcula la ventaja?</summary>
        <p>
          Evaluamos a todos los miembros, incluso si marcaron que no quieren participar. La selección automática
          toma los {size} puntajes más altos de cada clan. Cada cambio recalcula el promedio de los titulares y su
          diferencia con la selección automática. Con menos de {model.closeMargin} punto de diferencia, la guerra
          se considera pareja.
        </p>
        <ul>
          {metrics.map(([key, title]) => (
            <li key={key}>
              {title} · hasta {model.weights[key]} puntos
            </li>
          ))}
        </ul>
        <p>
          El ayuntamiento suma en proporción a TH {model.townHallCap} y las estrellas de guerra acumuladas, hasta{' '}
          {number(model.starCap)}. Estas reflejan experiencia y no aciertos recientes.
        </p>
        <p>
          Los porcentajes indican nivel actual sobre nivel máximo en la aldea principal. Promediamos los cuatro
          héroes más avanzados (los puestos vacíos valen cero), todas las unidades informadas por el juego,
          incluidas las mascotas, y todos los hechizos, cada grupo por separado.
        </p>
        <p>Los perfiles se reutilizan hasta 5 minutos. El índice sobre 100 no es una probabilidad de victoria.</p>
      </details>
      <h4>
        Alineación {size} vs. {size}
      </h4>
      <p>
        Abrí cada puesto para ver sus estadísticas. El orden refleja el puntaje individual, sin asignar objetivos
        de ataque.
      </p>
      <div className="match-tags">
        <span>{home.name}</span>
        <span>{away.name}</span>
      </div>
      {home.players.map((player, i) => (
        <Row key={player.tag + away.players[i].tag} rank={i + 1} left={player} right={away.players[i]} />
      ))}
    </div>
  );
}

export default function ClanComparison({ result }) {
  const { user, ready } = useAuth();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);
  if (!ready || result.mode !== 'live') return null;
  const clan = result.data;
  const hint = !user
    ? 'Iniciá sesión y vinculá tu aldea para comparar con tu clan.'
    : !user.emailVerified || !user.playerTag
      ? 'Entrá en «Mi aldea» para verificar tu correo y vincular tu aldea.'
      : user.clanTag === clan.tag
        ? 'Este es tu clan. Buscá otro clan para comparar.'
        : clan.members < 5
          ? 'El rival necesita al menos 5 miembros para comparar.'
          : '';
  async function compare() {
    if (data) {
      setData(null);
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await request('compare/' + encodeURIComponent(clan.tag), undefined, 'GET', {
        signal: controller.signal,
      });
      if (!controller.signal.aborted) setData(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <section className="panel match" aria-label="Comparación de guerra">
      <div className="match-head">
        <div>
          <div className="eyebrow">SIMULADOR DE GUERRA</div>
          <h3>Tu clan vs. {clan.name}</h3>
          {!data && (
            <p role="status">
              {hint ||
                (busy
                  ? 'Consultando los perfiles de ambos clanes…'
                  : 'Elegí el tamaño de la guerra y armá las dos alineaciones.')}
            </p>
          )}
        </div>
        {!hint && (
          <button type="button" disabled={busy} aria-expanded={!!data} onClick={compare}>
            {busy ? 'Analizando…' : data ? 'Cerrar comparación' : error ? 'Reintentar' : 'Comparar con mi clan'}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {data && !hint && <Prediction data={data} />}
    </section>
  );
}
