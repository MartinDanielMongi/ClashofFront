import './prizes.css';
import { HelpHeading } from './Help.jsx';
import StarSheet, { WarPicker } from './StarSheet.jsx';
import { starSheet } from './starSheet.js';
import React, { useState } from 'react';

const date = (n) => new Date(n).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
const time = (n) => new Date(n).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short', hour12: false });
const number = (n) => n.toLocaleString('es-AR');
const methods = { stars: 'Estrellas de guerra', donations: 'Donaciones', reputation: 'Reputación' };
const unit = (method) => (method === 'donations' ? 'donaciones' : method === 'reputation' ? 'pts' : '★');

function Period({ period }) {
  if (!period) return null;
  if (period.wars)
    return (
      <details className="draw-period">
        <summary>
          {period.complete} de {period.count} guerras con detalle de ataques
        </summary>
        <ul>
          {period.wars.map((w) => (
            <li key={w.id}>
              {date(w.end)} · {w.kind === 'cwl' ? 'CWL' : 'Normal'} · {w.opponent || 'Rival sin nombre'}
              {w.coverage !== 'final' && ' · Sin detalle completo'}
            </li>
          ))}
        </ul>
      </details>
    );
  return (
    <p>
      Temporada cerrada del {date(period.start)} al {date(period.end)}.
      {period.observedAt &&
        ' Última lectura del clan el ' +
          time(period.observedAt) +
          '. Las donaciones posteriores a esa lectura pueden faltar.'}
    </p>
  );
}

function Participants({ entries, method }) {
  return (
    <ul>
      {entries.map((m) => (
        <li key={m.tag}>
          {m.name} · {m.tag} · {number(m.points)} {unit(method)}
        </li>
      ))}
    </ul>
  );
}

function Award({ draw: d, canManage, busy, save }) {
  const winner = d.participants.find((m) => m.tag === d.winner);
  const method = d.rules?.method ?? 'reputation';
  const title =
    method === 'reputation'
      ? 'Reputación mínima de ' + number(d.minimum) + ' pts'
      : (method === 'donations'
          ? 'Donaciones'
          : 'Estrellas de guerra · ' + d.rules.period.count + ' seleccionadas') +
        (d.rules.manual ? ' · Selección manual' : ' · Top ' + d.rules.top);
  return (
    <article className="prize">
      <small>
        {date(d.created)} · {d.title}
      </small>
      <h3>
        Ganó <b className="gold">{winner.name}</b> · {d.winner}
      </h3>
      <p>
        {title} · {number(winner.points)} {unit(method)}
      </p>
      <div className="tool-row">
        <span className={'coverage ' + (d.delivered ? 'final' : 'partial')}>
          {d.delivered ? 'Entregado el ' + date(d.delivered) : 'Pendiente de entrega'}
        </span>
        {canManage && !d.delivered && (
          <button
            disabled={busy}
            onClick={() =>
              confirm('¿Ya entregaste el pase a ' + winner.name + '?') &&
              save('/draws/' + d.id, {}, 'Entrega registrada.', 'PUT')
            }
          >
            Marcar como entregado
          </button>
        )}
      </div>
      <details>
        <summary>Ver participantes ({d.participants.length})</summary>
        <Period period={d.rules?.period} />
        <Participants entries={d.participants} method={method} />
      </details>
    </article>
  );
}

function Feeders({ feeders, canManage, busy, save }) {
  const current = feeders.map((f) => f.tag).join(', ');
  async function configure(e) {
    e.preventDefault();
    const tags = new FormData(e.currentTarget)
      .get('tags')
      .split(/[,\s]+/)
      .filter(Boolean)
      .map((t) => '#' + t.toUpperCase().replace(/^#/, ''));
    await save('/feeders', { tags }, 'Canteras actualizadas.', 'PUT');
  }
  if (!canManage && !feeders.length) return null;
  return (
    <details className="draw-period">
      <summary>Clanes cantera · {feeders.length}</summary>
      {feeders.map((f) => (
        <p key={f.tag}>
          {f.name || 'No disponible'} · {f.tag}
        </p>
      ))}
      {canManage && (
        <>
          <p>Separá los tags con comas. Si guardás el campo vacío, quitás todas las canteras.</p>
          <form onSubmit={configure} key={current}>
            <label className="wide">
              Tags de las canteras
              <input name="tags" defaultValue={current} placeholder="#TAG, #TAG" autoComplete="off" />
            </label>
            <button disabled={busy}>Guardar canteras</button>
          </form>
        </>
      )}
    </details>
  );
}

export default function Prizes({
  data: { ranking, draws, boards, feeders = [], canDraw: canRun },
  busy,
  save,
  canManage,
  reload,
}) {
  const [picks, setPicks] = useState(null);
  const [mode, setMode] = useState('stars'),
    [count, setCount] = useState('5'),
    [kind, setKind] = useState('all'),
    [chosen, setChosen] = useState(null),
    [top, setTop] = useState('5'),
    [minimum, setMinimum] = useState('0'),
    [label, setLabel] = useState('');
  const reputation = mode === 'reputation';
  const method = mode;
  const candidates = boards.wars.filter((w) => kind === 'all' || kind === w.kind);
  const selected =
    chosen === null
      ? candidates.slice(0, Number.isInteger(+count) && +count > 0 ? +count : 0)
      : candidates.filter((w) => chosen.includes(w.id));
  const board = mode === 'stars' ? starSheet(ranking, selected, feeders) : boards[method];
  const entries = reputation ? ranking : board.entries;
  const allEntries =
    mode === 'donations'
      ? [
          ...entries,
          ...ranking
            .filter((m) => !entries.some((p) => p.tag === m.tag))
            .map((m) => ({ ...m, points: board.recordedTags.includes(m.tag) ? 0 : null })),
        ]
      : entries;
  const manual = canRun && mode === 'stars' && picks !== null;
  const valid = manual
    ? true
    : reputation
      ? minimum !== '' && Number.isSafeInteger(+minimum) && +minimum >= 0
      : Number.isInteger(+top) && +top >= 1 && +top <= 50;
  const ready = reputation || board.ready;
  const cutoff = reputation ? +minimum : Math.max(1, entries[+top - 1]?.points ?? 1);
  const pool =
    ready && valid
      ? entries.filter((m) => (manual ? m.played > 0 && picks.includes(m.tag) : m.points >= cutoff))
      : [];
  const canDraw = pool.length > 0 && !busy;
  async function draw(e) {
    e.preventDefault();
    if (!canDraw || !canRun || !label.trim()) return;
    if (
      !confirm(
        '¿Sortear «' +
          label.trim() +
          '» por ' +
          methods[mode].toLowerCase() +
          ' con ' +
          pool.length +
          (pool.length === 1 ? ' participante' : ' participantes') +
          '? El resultado quedará registrado.',
      )
    )
      return;
    const rule = reputation
      ? { minimum: +minimum }
      : {
          top: +top,
          scores: pool.map((m) => m.points),
          ...(mode === 'stars'
            ? { warIds: selected.map((w) => w.id), manual }
            : { periodKey: JSON.stringify(board.period) }),
        };
    if (
      await save(
        '/draws',
        { method, title: label.trim(), tags: pool.map((m) => m.tag), ...rule },
        'Sorteo registrado. Consultá el resultado abajo.',
      )
    )
      setLabel('');
  }
  return (
    <>
      <div className="eyebrow">RECOMPENSAS DEL CLAN</div>
      <div className="tool-row prize-heading">
        <HelpHeading title="Sorteo de pases de oro">
          <p>Todos los miembros pueden probar los criterios. El líder y los colíderes pueden elegir participantes y sortear. Cada participante tiene una oportunidad.</p>
          <ul>
            <li><strong>Estrellas.</strong> Elegí las guerras y los primeros puestos o marcá jugadores en la planilla.</li>
            <li><strong>Donaciones.</strong> Solo clasifican quienes donaron en la última temporada cerrada. Un guion indica que falta el registro.</li>
            <li><strong>Reputación.</strong> Participan quienes alcanzan el mínimo de puntos.</li>
          </ul>
          <p>La selección por puestos incluye los empates en el último puesto. La web guarda el resultado y los participantes. El pase se entrega en el juego y el líder marca la entrega en la web.</p>
        </HelpHeading>
        <button className="subtle" disabled={busy} onClick={reload}>
          Actualizar lista
        </button>
      </div>
      <div className="prize-methods" role="group" aria-label="Criterio del sorteo">
        {Object.entries(methods).map(([id, name]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => {
              if (id !== mode) setPicks(null);
              setMode(id);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="prize-options">
        {mode === 'stars' && (
          <>
            <label>
              Tipo de guerra
              <select
                value={kind}
                onChange={(e) => {
                  setPicks(null);
                  setKind(e.target.value);
                  setChosen(null);
                }}
              >
                <option value="all">Normales y CWL</option>
                <option value="normal">Normales</option>
                <option value="cwl">CWL</option>
              </select>
            </label>
            <label>
              Últimas guerras
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Personalizado"
                value={chosen === null ? count : ''}
                onChange={(e) => {
                  setChosen(null);
                  setPicks(null);
                  setCount(e.target.value);
                }}
              />
            </label>
          </>
        )}
        {reputation ? (
          <label>
            Reputación mínima
            <input type="number" min="0" step="1" value={minimum} onChange={(e) => setMinimum(e.target.value)} />
          </label>
        ) : (
          <label>
            Primeros puestos
            <input
              type="number"
              min="1"
              max="50"
              step="1"
              value={top}
              onChange={(e) => {
                setPicks(null);
                setTop(e.target.value);
              }}
            />
          </label>
        )}
        <div className="draw-count">
          <strong>{ready && valid ? pool.length : '—'}</strong>{' '}
          {pool.length === 1 ? 'participante' : 'participantes'}
        </div>
      </div>
      {!valid && (
        <p role="alert">{reputation ? 'Ingresá un mínimo entero desde 0.' : 'Elegí entre 1 y 50 puestos.'}</p>
      )}
      {mode === 'stars' ? (
        <>
          <Feeders feeders={feeders} canManage={canManage} busy={busy} save={save} />
          {feeders.some((f) => f.unavailable) && (
            <p className="draw-warning">
              No se pudo consultar alguna cantera. Los jugadores sin confirmar figuran fuera del clan principal.
            </p>
          )}
          <WarPicker
            wars={candidates}
            selected={selected}
            onChange={(ids) => {
              setChosen(ids);
              setPicks(null);
            }}
          />
          <StarSheet
            entries={entries}
            wars={selected}
            pool={pool}
            board={board}
            canChoose={canRun}
            busy={busy}
            manual={manual}
            onSelect={setPicks}
          />
          {chosen === null && +count > candidates.length && (
            <p>Hay {candidates.length} guerras guardadas con este filtro. El recuento usa solo esas guerras.</p>
          )}
          {ready && !pool.length && valid && (
            <p>
              {manual
                ? 'Elegí al menos un jugador para sortear.'
                : 'Nadie sumó estrellas en las guerras seleccionadas.'}
            </p>
          )}
        </>
      ) : (
        <>
          {mode === 'donations' && (
            <>
              <Period period={board.period} />
              {!ready && (
                <p className="draw-warning" role="status">
                  No hay un registro de la temporada anterior. El próximo sorteo por donaciones se habilitará
                  cuando haya una temporada cerrada con datos.
                </p>
              )}
            </>
          )}
          <div className="tool-row">
            <h3>Clasificación · {allEntries.length} miembros</h3>
          </div>
          {ready && !pool.length && valid && <p>Ningún miembro actual cumple los requisitos.</p>}
          <div className="prize-list" aria-label="Clasificación de miembros" role="list">
            {allEntries.map((m) => (
              <div role="listitem" className={pool.includes(m) ? 'in-draw' : ''} key={m.tag}>
                <span>
                  {m.points === null ? '—' : '#' + (allEntries.findIndex((row) => row.points === m.points) + 1)}
                </span>
                <div>
                  <b>{m.name}</b>
                  <small>{m.tag}</small>
                </div>
                <strong>{m.points === null ? '—' : number(m.points) + ' ' + unit(method)}</strong>
                <span>{pool.includes(m) ? 'Clasifica' : '—'}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {canRun ? (
        <form onSubmit={draw}>
          {mode === 'stars' && pool.length > 0 && (
            <details>
              <summary>
                Revisar participantes ({pool.length}) ·{' '}
                {manual ? 'Selección manual' : 'Primeros puestos y empates'}
              </summary>
              <Participants entries={pool} method={method} />
            </details>
          )}
          <label className="wide">
            Nombre del sorteo
            <input
              required
              maxLength={70}
              placeholder="Pase de oro · Abril"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <button disabled={!canDraw || !label.trim()}>Sortear pase de oro</button>
          <p className="full">Entregá el pase en el juego.</p>
        </form>
      ) : (
        <p>Solo el líder y los colíderes pueden sortear.</p>
      )}
      <h3 className="draw-history">Historial de premios</h3>
      {!draws.length && <p className="tool-empty">Todavía no se sortearon pases.</p>}
      {draws.map((d) => (
        <Award key={d.id} draw={d} canManage={canManage} busy={busy} save={save} />
      ))}
    </>
  );
}
