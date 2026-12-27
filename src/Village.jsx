import { t, locale } from './i18n.js';
import React, { useEffect, useRef, useState } from 'react';
import { schedule, remaining } from './schedule.js';
import { useAuth } from './auth.jsx';
import { HelpHeading } from './Help.jsx';

const Collection = React.lazy(() => import('./Collection.jsx'));
const stamp = (ms) => new Date(ms).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });
function VillageSummary({ plan, builders, lab, now }) {
  const next = builders[0];
  return (
    <>
      <div className="work-summary">
        <div>
          <span>{t("Constructores en uso")}</span>
          <strong>{builders.length || (plan && !plan.unknown ? '0' : '—')}</strong>
          <small>
            {builders.length ? t('Según tus temporizadores') : plan ? t('Sin obras registradas') : t('Sin datos de obras')}
          </small>
        </div>
        <div>
          <span>{t("Próximo constructor libre")}</span>
          <strong>{next ? remaining(next.due - now) : '—'}</strong>
          <small>{next ? stamp(next.due) : t('Sin horario registrado')}</small>
        </div>
        <div>
          <span>{t("Laboratorio")}</span>
          <strong>{lab ? remaining(lab.due - now) : '—'}</strong>
          <small>{lab ? (lab.source === 'manual' ? lab.name : t(lab.name)) + ' · ' + stamp(lab.due) : t('Sin investigación registrada')}</small>
        </div>
      </div>
      {plan && (
        <p>
          {t("Exportación del")} {stamp(plan.at)}. {plan.unknown > 0 && t('Hay registros sin interpretar. ')}
          {plan.unnamed > 0 && t('Las obras sin nombre en el catálogo aparecen con su ID y conservan el horario. ')}
          {plan.expired > 0 && t('Algunos temporizadores ya habían vencido al importar. ')}{t("Los horarios son estimados.")}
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
export default function Village({ data: { plan, emailEnabled, alerts }, busy, save, reload, overview, collection }) {
  const { user } = useAuth();
  const finishedHeading = useRef(null);
  const [raw, setRaw] = useState(''),
    [error, setError] = useState(''),
    [kind, setKind] = useState('Todos'),
    [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (collection) return;
    const update = () => setNow(Date.now());
    update();
    const id = setInterval(update, 10000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [collection]);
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
    // Solo salen del navegador los campos necesarios para las mejoras y la colección.
    const clean = { tag: value.tag, timestamp: value.timestamp };
    for (const key of ['buildings', 'traps', 'units', 'troops', 'heroes', 'spells', 'siege_machines']) {
      if (value[key] === undefined) continue;
      if (!Array.isArray(value[key])) return setError('Datos inválidos en ' + key + '.');
      clean[key] = value[key].map((r) => ({ data: r?.data, lvl: r?.lvl, cnt: r?.cnt, timer: r?.timer }));
    }
    let hasLists = false;
    for (const key of ['decos', 'decos2', 'obstacles', 'obstacles2']) {
      if (value[key] === undefined) continue;
      if (!Array.isArray(value[key])) return setError('Datos inválidos en ' + key + '.');
      clean[key] = value[key].map((r) => ({ data: r?.data, cnt: r?.cnt }));
      hasLists = true;
    }
    const message = hasLists ? 'Aldea y colección actualizadas.' : 'Aldea actualizada. Este JSON no incluye la colección.';
    if (await save('/import', clean, message)) setRaw('');
  }
  async function manual(e) {
    e.preventDefault();
    const form = e.currentTarget,
      body = Object.fromEntries(new FormData(form));
    if (await save('/alerts', { ...body, due: new Date(body.due).getTime() }, 'Alerta programada.')) form.reset();
  }
  const hasInventory = Object.keys(plan?.collection ?? {}).length > 0;
  const importForm = (
    <details open={collection ? !hasInventory : !plan && !alerts.length}>
      <summary>{plan ? t('Actualizar exportación') : t('Importar aldea')}</summary>
      <form onSubmit={sync}>
        <p className="full">{t("En el juego, abrí Ajustes → Más ajustes → Exportación de datos → Copiar. Se actualizan las mejoras y la colección.")}</p>
        <label className="full">
          {t("JSON del jugador")}
          <textarea
            maxLength={262144}
            placeholder={t("Pegá el contenido de la exportación")}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            required
          />
        </label>
        <label className="wide">
          {t("Archivo JSON")}
          <input type="file" accept=".json,application/json,text/plain" onChange={file} />
        </label>
        <button disabled={busy || !raw.trim()}>{t("Importar JSON")}</button>
        {error && (
          <div className="error full" role="alert">
            {t(error)}
          </div>
        )}
        {plan && <p className="full">{t("Se reemplazan los avisos del JSON anterior. Los manuales se conservan.")}</p>}
      </form>
    </details>
  );
  if (collection) return (
    <React.Suspense fallback={<p role="status">{t('Cargando…')}</p>}>
      <Collection key={plan?.at} plan={plan}>{importForm}</Collection>
    </React.Suspense>
  );
  const choices = plan?.choices.filter((c) => kind === 'Todos' || c.kind === kind) ?? [];
  const { builders, lab, active, finished } = schedule(alerts, now);
  const timerLine = (a) => (
    <div className="timer-line" key={a.id}>
      <div>
        <small>
          {t(a.kind)} · {a.source === 'manual' ? 'Manual' : 'JSON'}
        </small>
        <b>{a.source === 'manual' ? a.name : t(a.name)}</b>
      </div>
      <div>
        <b className={a.due <= now ? 'available' : 'gold'}>
          {a.due <= now ? t('Finalizada') : remaining(a.due - now)}
        </b>
        <small>
          <time dateTime={new Date(a.due).toISOString()}>{stamp(a.due)}</time>
          {a.due <= now &&
            ' · ' + (a.status === 'pending' && !emailEnabled ? t('Solo en el panel') : t(delivery[a.status]))}
        </small>
      </div>
      <button
        className="subtle"
        disabled={busy}
        onClick={() => save('/alerts/' + a.id, {}, 'Alerta eliminada.', 'DELETE')}
      >
        {a.due <= now ? t('Listo') : t('Cancelar')}
      </button>
    </div>
  );
  return (
    <>
      {!overview && <div className="eyebrow">{t("MI ALDEA ·")} {user.playerTag}</div>}
      <div className="tool-row village-title">
        <HelpHeading title={overview ? t('Constructores y laboratorio') : t('Mejoras y alertas')}>
          <p>{t("El perfil público no incluye horarios de mejora. Podés agregar alertas manualmente o importar tu aldea principal.")}</p>
          <p><strong>{t("Para importar")}</strong>{t(", abrí Ajustes → Más ajustes → Exportar datos en el juego. Pegá el JSON o cargá el archivo. La web guarda los horarios calculados y las recomendaciones.")}</p>
          <p>{t("El servidor revisa los avisos cada minuto. Si iniciás una mejora o usás pociones, ayudantes o libros, actualizá el JSON para corregir los horarios.")}</p>
          <p>{t("Las sugerencias priorizan ejército y héroes según tu ayuntamiento, laboratorio y salón de héroes. Revisá los recursos y requisitos especiales en el juego.")}</p>
        </HelpHeading>
        <button disabled={busy} className="subtle" onClick={reload}>
          {t("Recargar horarios")}
        </button>
      </div>
      {overview && finished.length > 0 && (
        <div className="reminder-banner has-reminders tool-row">
          <span role="status">
            {finished.length === 1
              ? t('Una mejora ya debería haber terminado.')
              : finished.length + t(' mejoras ya deberían haber terminado.')}
          </span>
          <button
            type="button"
            onClick={() => {
              finishedHeading.current.focus({ preventScroll: true });
              finishedHeading.current.scrollIntoView({ block: 'center' });
            }}
          >
            {t("Ver alertas")}
          </button>
        </div>
      )}
      {overview && (plan || alerts.length > 0) && (
        <VillageSummary plan={plan} builders={builders} lab={lab} now={now} />
      )}
      {plan?.unknown > 0 && !plan.importVersion && (
        <p className="history-warning" role="status">
          {t("El catálogo anterior pudo omitir mejoras. Abrí «Actualizar exportación» y volvé a pegar tu JSON para recuperar los horarios que sigan vigentes.")}
        </p>
      )}
      {active.length > 0 && (
        <>
          <div className="tool-row">
            <h3>{t("En curso ·")} {active.length}</h3>
          </div>
          {active.map(timerLine)}
        </>
      )}
      {finished.length > 0 && (
        <>
          <div className="tool-row">
            <h3 ref={finishedHeading} tabIndex={-1}>{t("Mejoras finalizadas ·")} {finished.length}</h3>
          </div>
          {finished.map(timerLine)}
        </>
      )}
      {!alerts.length && (!overview || plan) && (
        <p className="tool-empty">{t("Sin avisos programados. Importá tu aldea o agregá un temporizador manual.")}</p>
      )}
      {importForm}
      <details>
        <summary>{t("Agregar alerta manual")}</summary>
        <form onSubmit={manual}>
          <label>
            {t("Recurso")}
            <select name="kind">
              <option value="Constructor">{t("Constructor")}</option>
              <option value="Laboratorio">{t("Laboratorio")}</option>
            </select>
          </label>
          <label>
            {t("Mejora")}
            <input name="name" placeholder={t("Ej. Reina arquera")} maxLength={50} required />
          </label>
          <label>
            {t("Fin en hora local")}
            <input type="datetime-local" name="due" required />
          </label>
          <button disabled={busy}>{t("Programar")}</button>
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
          {t("Avisarme por correo en")} {user.email}
        </label>
      </div>
      {plan && (
        <details open={!overview}>
          <summary>{t("Próximas mejoras · TH")} {plan.th}</summary>
          <div className="tool-row">
            <select value={kind} aria-label={t("Filtrar mejoras")} onChange={(e) => setKind(e.target.value)}>
              <option value="Todos">{t("Todos")}</option>
              <option value="Constructor">{t("Constructor")}</option>
              <option value="Laboratorio">{t("Laboratorio")}</option>
            </select>
          </div>
          <p>{t("Datos del")} {stamp(plan.at)}</p>
          {(plan.unknown > 0 || plan.expired > 0 || plan.th > 18) && (
            <p className="history-warning">
              {t("Registros sin interpretar o ambiguos ·")} {plan.unknown}{t(". Temporizadores vencidos al importar ·")}{' '}
              {plan.expired}. {plan.th > 18 && t('Las recomendaciones a partir de TH 19 todavía son parciales.')}
            </p>
          )}
          {!choices.length ? (
            <p className="tool-empty">{t("Sin sugerencias para estos datos y filtros.")}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t("Mejora")}</th>
                    <th>{t("Recurso")}</th>
                    <th>{t("Nivel")}</th>
                    <th>{t("Cantidad")}</th>
                  </tr>
                </thead>
                <tbody>
                  {choices.map((c, i) => (
                    <tr key={i}>
                      <td>{t(c.name)}</td>
                      <td>{t(c.kind)}</td>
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
