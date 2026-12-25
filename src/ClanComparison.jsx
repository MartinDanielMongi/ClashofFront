import { t, locale } from './i18n.js';
import React, { useEffect, useRef, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { simulate, swap } from './lineup.js';
import { HelpHeading } from './Help.jsx';
import './comparison.css';

const number = (value) => value.toLocaleString(locale, { maximumFractionDigits: 1 });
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
          <dt>{t(title)}</dt>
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

function Side({ team, label, editing, toggle }) {
  return (
    <div className="match-side">
      <span>
        {label} · {team.tag}
      </span>
      <h3>{team.name}</h3>
      <strong>
        {number(team.average.score)} <small>/ 100</small>
      </strong>
      <div className="match-meter">
        <div style={{ width: team.average.score + '%' }} />
      </div>
      <small>
        {team.players.length} {t("de")} {team.evaluated} {t("jugadores")}
      </small>
      <small className="match-delta">
        {team.changes ? number(team.delta) + t(' pts vs. automática') : t('Automática')}
      </small>
      {team.reserves.length ? (
        <button type="button" aria-expanded={editing} onClick={toggle}>
          {editing ? t('Cerrar cambios') : t('Cambiar jugador')}
        </button>
      ) : (
        <small className="match-none">{t("Sin suplentes")}</small>
      )}
    </div>
  );
}

function PlayerSelect({ title, players, value, onChange }) {
  return (
    <label>
      {t(title)}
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
    <div role="group" aria-label={t('Cambios en ') + team.name} className="match-exchange">
      <h4>{t("Cambio en")} {team.name}</h4>
      <div>
        <PlayerSelect title={t("Sale")} players={team.players} value={outgoing} onChange={setOutgoing} />
        <PlayerSelect title={t("Entra")} players={team.reserves} value={incoming} onChange={setIncoming} />
        <button type="button" onClick={() => onSwap(swap(team, outgoing, incoming))}>
          {t("Aplicar cambio")}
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

function Prediction({ data, otherClan }) {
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
          {t("Tamaño de guerra")}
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
          {t("Restaurar equipos")}
        </button>
      </div>
      {custom && <p className="match-note">{t("Cambiar el tamaño restablece las alineaciones.")}</p>}
      <div className="match-verdict" role="status" aria-atomic="true">
        <h3>{favorite ? t('Ventaja para ') + winner.name : t('Guerra pareja')}</h3>
        <span>
          {number(margin)} {margin === 1 ? t('punto') : t('puntos')} {t("de diferencia")}
        </span>
      </div>
      <div className="match-teams">
        <Side team={home} label={otherClan ? t('CLAN 1') : t('TU CLAN')} editing={editing === 'home'} toggle={() => toggle('home')} />
        <Side team={away} label={otherClan ? t('CLAN 2') : t('RIVAL')} editing={editing === 'away'} toggle={() => toggle('away')} />
      </div>
      {editing && <Exchange key={editing} team={editing === 'home' ? home : away} onSwap={change} />}
      <HelpHeading title={t("Promedios de los {} elegidos", size)} level="h4">
        <p>{t("El índice estima la fuerza de las aldeas. La estrategia, las defensas y la ejecución de los ataques pueden cambiar el resultado.")}</p>
        <p>{t("Los tamaños disponibles dependen de la cantidad de miembros de ambos clanes.")}</p>
        <p>
          {t("Evaluamos a todos los miembros, incluso si marcaron que no quieren participar. La selección automática toma los")} {size} {t("puntajes más altos de cada clan. Cada cambio recalcula el promedio de los titulares y su diferencia con la selección automática. Con menos de")} {model.closeMargin} {t("punto de diferencia, la guerra se considera pareja.")}
        </p>
        <ul>
          {metrics.map(([key, title]) => (
            <li key={key}>
              {t(title)} {t("· hasta")} {model.weights[key]} {t("puntos")}
            </li>
          ))}
        </ul>
        <p>
          {t("El ayuntamiento suma en proporción a TH")} {model.townHallCap} {t("y las estrellas de guerra acumuladas, hasta")}{' '}
          {number(model.starCap)}{t(". Estas reflejan experiencia y no aciertos recientes.")}
        </p>
        <p>
          {t("Los porcentajes indican nivel actual sobre nivel máximo en la aldea principal. Promediamos los cuatro héroes más avanzados (los puestos vacíos valen cero), todas las unidades informadas por el juego, incluidas las mascotas, y todos los hechizos, cada grupo por separado.")}
        </p>
        <p>{t("Los perfiles se reutilizan hasta 5 minutos. El índice sobre 100 no es una probabilidad de victoria.")}</p>
        <p>{t("Abrí cada puesto para ver sus estadísticas. El orden refleja el puntaje individual, sin asignar objetivos de ataque.")}</p>
      </HelpHeading>
      <Metrics left={home.average} right={away.average} />
      <h4>
        {t("Alineación")} {size} vs. {size}
      </h4>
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
  const [otherTag, setOtherTag] = useState(null);
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);
  if (!ready || result.mode !== 'live') return null;
  const clan = result.data;
  const otherClan = otherTag !== null;
  const hint = !user
    ? t('Iniciá sesión y vinculá tu aldea para comparar clanes.')
    : !user.emailVerified || !user.playerTag
      ? t('Entrá en «Mi aldea» para verificar tu correo y vincular tu aldea.')
      : clan.members < 5
        ? t('Cada clan necesita al menos 5 miembros para comparar.')
        : '';
  const canUseMine = user?.clanTag && user.clanTag !== clan.tag;
  function close() {
    pending.current?.abort();
    setBusy(false);
    setData(null);
    setOtherTag(null);
    setError('');
  }
  async function compare(event) {
    event.preventDefault();
    if (busy) return;
    let path = 'compare/' + encodeURIComponent(clan.tag);
    if (otherClan) {
      const tag = '#' + otherTag.trim().replace(/^#/, '').toUpperCase();
      if (!/^#[0289PYLQGRJCUV]{3,15}$/.test(tag)) return setError('Ingresá un tag de clan válido.');
      if (tag === clan.tag) return setError('Elegí dos clanes diferentes.');
      path += '/' + encodeURIComponent(tag);
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError('');
    try {
      const result = await request(path, undefined, 'GET', {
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
    <section className="panel match" aria-label={t("Comparación de guerra")}>
      <div className="match-head">
        <div>
          <div className="eyebrow">{t("SIMULADOR DE GUERRA")}</div>
          <h3>{data ? `${data.home.name} vs. ${data.away.name}` : `${clan.name} · ${clan.tag}`}</h3>
          {(hint || busy) && <p role="status">{hint || t('Consultando los perfiles de ambos clanes…')}</p>}
        </div>
        {!hint && (data || otherClan || busy ? (
          <button type="button" className="match-secondary" onClick={close}>
            {data ? t('Cerrar comparación') : t('Cancelar')}
          </button>
        ) : (
          <div className="match-actions">
            {canUseMine && <button type="button" onClick={compare}>{t('Comparar con mi clan')}</button>}
            <button type="button" className={canUseMine ? 'match-secondary' : undefined}
              onClick={() => { setError(''); setOtherTag(''); }}>
              {t('Comparar con otro clan')}
            </button>
          </div>
        ))}
      </div>
      {!hint && otherClan && !data && (
        <form className="match-opponent" onSubmit={compare}>
          <label>
            {t('Tag del segundo clan')}
            <input autoFocus autoComplete="off" spellCheck={false} placeholder="#2P8YQ9LG"
              required disabled={busy} value={otherTag} onChange={event => {
                setOtherTag(event.target.value.toUpperCase());
                setError('');
              }} />
          </label>
          <button disabled={busy || !otherTag.trim()}>{busy ? t('Analizando…') : t('Comparar')}</button>
        </form>
      )}
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
      {data && !hint && <Prediction data={data} otherClan={otherClan} />}
    </section>
  );
}
