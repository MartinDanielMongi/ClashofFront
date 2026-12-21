import React, { useEffect, useRef, useState } from 'react';
import { schedule, remaining } from './schedule.js';
import { useAuth } from './auth.jsx';

const stamp = (ms) => new Date(ms).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
function VillageSummary({ plan, builders, lab, now }) {
  const next = builders[0];
  return (
    <>
      <div className="work-summary">
        <div>
          <span>Constructores en uso</span>
          <strong>{builders.length || (plan && !plan.unknown ? '0' : '—')}</strong>
          <small>
            {builders.length ? 'Según tus temporizadores' : plan ? 'Sin obras registradas' : 'Sin datos de obras'}
          </small>
        </div>
        <div>
          <span>Próximo constructor libre</span>
          <strong>{next ? remaining(next.due - now) : '—'}</strong>
          <small>{next ? stamp(next.due) : 'Sin horario registrado'}</small>
        </div>
        <div>
          <span>Laboratorio</span>
          <strong>{lab ? remaining(lab.due - now) : '—'}</strong>
          <small>{lab ? lab.name + ' · ' + stamp(lab.due) : 'Sin investigación registrada'}</small>
        </div>
      </div>
      {plan && (
        <p>
          Exportación del {stamp(plan.at)}. {plan.unknown > 0 && 'Hay registros sin interpretar. '}
          {plan.unnamed > 0 && 'Las obras sin nombre en el catálogo aparecen con su ID y conservan el horario. '}
          {plan.expired > 0 && 'Algunos temporizadores ya habían vencido al importar. '}Los horarios son estimados.
          Si usaste una poción o iniciaste otra mejora, actualizá el JSON.
        </p>
      )}
    </>
  );
}

const delivery = {
  pending: 'Correo pendiente',
  outbox: 'Buzón local',
  sent: 'Correo enviado',
  failed: 'Falló el correo',
  silent: 'Solo en el panel',
};
export default function Village({ data: { plan, emailEnabled, alerts }, busy, save, reload, overview }) {
  const { user } = useAuth();
  const finishedHeading = useRef(null);
  const [raw, setRaw] = useState(''),
    [error, setError] = useState(''),
    [kind, setKind] = useState('Todos'),
    [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const id = setInterval(update, 10000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  async function file(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    e.target.value = '';
    setError('');
    if (f.size > 256 * 1024) {
      setRaw('');
      return setError('El archivo supera los 256 KB.');
    }
    try {
      setRaw(await f.text());
    } catch {
      setError('No se pudo leer el archivo.');
    }
  }
  async function sync(e) {
    e.preventDefault();
    setError('');
    let value;
    try {
      value = JSON.parse(raw);
    } catch {
      return setError('El JSON está incompleto o es inválido. Volvé a copiarlo desde el juego.');
    }
    if (!value?.tag || !Array.isArray(value.buildings))
      return setError('Faltan el tag o los edificios de la exportación.');
    // Solo salen del navegador los campos que necesita el planificador.
    const clean = { tag: value.tag, timestamp: value.timestamp };
    for (const key of ['buildings', 'traps', 'units', 'troops', 'heroes', 'spells', 'siege_machines']) {
      if (value[key] === undefined) continue;
      if (!Array.isArray(value[key])) return setError('Datos inválidos en ' + key + '.');
      clean[key] = value[key].map((r) => ({ data: r?.data, lvl: r?.lvl, cnt: r?.cnt, timer: r?.timer }));
    }
    if (await save('/import', clean, 'Aldea actualizada. Revisá los horarios estimados.')) setRaw('');
  }
  async function manual(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    if (await save('/alerts', { ...body, due: new Date(body.due).getTime() }, 'Alerta programada.')) form.reset();
  }
  const choices = plan?.choices.filter((c) => kind === 'Todos' || c.kind === kind) ?? [];
  const { builders, lab, active, finished } = schedule(alerts, now);
  const timerLine = (a) => (
    <div className="timer-line" key={a.id}>
      <div>
        <small>
          {a.kind} · {a.source === 'manual' ? 'Manual' : 'JSON'}
        </small>
        <b>{a.name}</b>
      </div>
      <div>
        <b className={a.due <= now ? 'available' : 'gold'}>
          {a.due <= now ? 'Finalizada' : remaining(a.due - now)}
        </b>
        <small>
          <time dateTime={new Date(a.due).toISOString()}>{stamp(a.due)}</time>
          {a.due <= now &&
            ' · ' + (a.status === 'pending' && !emailEnabled ? 'Solo en el panel' : delivery[a.status])}
        </small>
      </div>
      <button
        className="subtle"
        disabled={busy}
        onClick={() => save('/alerts/' + a.id, {}, 'Alerta eliminada.', 'DELETE')}
      >
        {a.due <= now ? 'Listo' : 'Cancelar'}
      </button>
    </div>
  );
  return (
    <>
      {!overview && <div className="eyebrow">MI ALDEA · {user.playerTag}</div>}
      <div className="tool-row village-title">
        <h2>{overview ? 'Constructores y laboratorio' : 'Mejoras y alertas'}</h2>
        <button disabled={busy} className="subtle" onClick={reload}>
          Recargar horarios
        </button>
      </div>
      {overview && finished.length > 0 && (
        <div className="reminder-banner has-reminders tool-row">
          <span role="status">
            {finished.length === 1
              ? 'Una mejora ya debería haber terminado.'
              : finished.length + ' mejoras ya deberían haber terminado.'}
          </span>
          <button
            type="button"
            onClick={() => {
              finishedHeading.current.focus({ preventScroll: true });
              finishedHeading.current.scrollIntoView({ block: 'center' });
            }}
          >
            Ver alertas
          </button>
        </div>
      )}
      {overview && (plan || alerts.length > 0) && (
        <VillageSummary plan={plan} builders={builders} lab={lab} now={now} />
      )}
      {plan?.unknown > 0 && !plan.importVersion && (
        <p className="history-warning" role="status">
          El catálogo anterior pudo omitir mejoras. Abrí «Actualizar exportación» y volvé a pegar tu JSON para
          recuperar los horarios que sigan vigentes.
        </p>
      )}
      {overview && !plan && (
        <p>
          El perfil público no incluye los tiempos de mejora. Importá los datos de tu aldea o agregá los horarios
          manualmente para ver cuándo se libera cada constructor.
        </p>
      )}
      {active.length > 0 && (
        <>
          <div className="tool-row">
            <h3>En curso · {active.length}</h3>
          </div>
          {active.map(timerLine)}
        </>
      )}
      {finished.length > 0 && (
        <>
          <div className="tool-row">
            <h3 ref={finishedHeading} tabIndex={-1}>Mejoras finalizadas · {finished.length}</h3>
          </div>
          {finished.map(timerLine)}
        </>
      )}
      {!alerts.length && (!overview || plan) && (
        <p className="tool-empty">Sin avisos programados. Importá tu aldea o agregá un temporizador manual.</p>
      )}
      <details open={!plan && !alerts.length}>
        <summary>{plan ? 'Actualizar exportación' : 'Importar aldea'}</summary>
        <p>
          En el juego, abrí Ajustes → Más ajustes → Exportar datos. Pegá el JSON de tu aldea principal o cargá el
          archivo. La app guarda las recomendaciones y los horarios calculados.
        </p>
        <form onSubmit={sync}>
          <label className="full">
            JSON del jugador
            <textarea
              maxLength={262144}
              placeholder="Pegá el contenido de la exportación"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              required
            />
          </label>
          <label className="wide">
            Archivo JSON
            <input type="file" accept=".json,application/json,text/plain" onChange={file} />
          </label>
          <button disabled={busy || !raw.trim()}>Importar JSON</button>
          {error && (
            <div className="error full" role="alert">
              {error}
            </div>
          )}
          <p className="full">
            Una nueva importación reemplaza los avisos del JSON anterior. Conserva los que cargaste manualmente.
          </p>
        </form>
      </details>
      <details>
        <summary>Agregar alerta manual</summary>
        <form onSubmit={manual}>
          <label>
            Recurso
            <select name="kind">
              <option>Constructor</option>
              <option>Laboratorio</option>
            </select>
          </label>
          <label>
            Mejora
            <input name="name" placeholder="Ej. Reina arquera" maxLength={50} required />
          </label>
          <label>
            Fin en hora local
            <input type="datetime-local" name="due" required />
          </label>
          <button disabled={busy}>Programar</button>
        </form>
      </details>

      <div className="village-email">
        <label className="notify">
          <input
            type="checkbox"
            checked={emailEnabled}
            disabled={busy}
            onChange={(e) =>
              save('/email', { enabled: e.target.checked }, 'Preferencia de correo guardada.', 'PUT')
            }
          />
          Avisarme por correo en {user.email}
        </label>
        <p>
          Los avisos se revisan cada minuto con el servidor encendido. Si usás pociones, ayudantes o libros,
          actualizá el JSON para corregir los horarios.
        </p>
      </div>
      {plan && (
        <details open={!overview}>
          <summary>Próximas mejoras · TH {plan.th}</summary>
          <div className="tool-row">
            <select value={kind} aria-label="Filtrar mejoras" onChange={(e) => setKind(e.target.value)}>
              <option>Todos</option>
              <option>Constructor</option>
              <option>Laboratorio</option>
            </select>
          </div>
          <p>
            Datos del {stamp(plan.at)}. Priorizamos ejército y héroes según los niveles de ayuntamiento,
            laboratorio y salón de héroes. Verificá recursos y requisitos especiales en el juego.
          </p>
          {(plan.unknown > 0 || plan.expired > 0 || plan.th > 18) && (
            <p className="history-warning">
              Registros sin interpretar o ambiguos · {plan.unknown}. Temporizadores vencidos al importar ·{' '}
              {plan.expired}. {plan.th > 18 && 'Las recomendaciones a partir de TH 19 todavía son parciales.'}
            </p>
          )}
          {!choices.length ? (
            <p className="tool-empty">Sin sugerencias para estos datos y filtros.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mejora</th>
                    <th>Recurso</th>
                    <th>Nivel</th>
                    <th>Cantidad</th>
                  </tr>
                </thead>
                <tbody>
                  {choices.map((c, i) => (
                    <tr key={i}>
                      <td>{c.name}</td>
                      <td>{c.kind}</td>
                      <td>
                        {c.lvl} → <b className="gold">{c.next}</b>
                      </td>
                      <td>{c.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </details>
      )}
    </>
  );
}
