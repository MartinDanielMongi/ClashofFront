import { t, locale } from './i18n.js';
import React, { useEffect, useState } from 'react';
import { request, useAuth } from './auth.jsx';
import { HelpHeading } from './Help.jsx';
import { selectFormation } from './formation.js';
import './formation.css';

const number = (value) => value == null ? '—' : value.toLocaleString(locale, { maximumFractionDigits: 2 });
const percent = (value) => value == null ? '—' : Math.round(value) + '%';

const warsLabel = n => n + (n === 1 ? t(' guerra') : t(' guerras'));
const attacksLabel = n => n + (n === 1 ? t(' ataque') : t(' ataques'));

function Chevron() {
  return <svg className="formation-chevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m5 9 7 7 7-7" /></svg>;
}

function Stat({ label, children }) {
  return <div className="formation-stat"><span>{label}</span><b>{children}</b></div>;
}

function Meter({ value, total = 100, segmented = false }) {
  return (
    <div className="formation-meter" aria-hidden="true" style={segmented ? { '--step': 100 / total + '%' } : undefined}>
      <span style={{ width: Math.min(100, value / total * 100) + '%' }} />
    </div>
  );
}

function Card({ title, score, icon, tone, children }) {
  return (
    <section className={'formation-card formation-' + tone}>
      <h4>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d={icon} /></svg>
        {title}
        <span>{number(score)}{score != null && <small> / 100</small>}</span>
      </h4>
      {children}
    </section>
  );
}

function Attack({ player: m }) {
  const knownTargets = m.attacks - (m.opponents?.unknown ?? 0);
  return (
    <Card title={t("Ataque")} tone="attack" score={m.performance}
      icon="m3 3 4 1 12 13-2 2L4 7zM15 20l5-5m-2 3 4 4M14 8l4-4 4-1-1 4-5 5M9 14l-4 4m5-1-3 3m-3-5 5 5m-3-2-4 4">
      {m.attacks > 0 ? <>
        <div className="formation-highlight">
          <b>{m.triples} {m.triples === 1 ? t('triple') : t('triples')}</b>
          {t("en")} {attacksLabel(m.attacks)}
        </div>
        <Meter segmented value={m.triples} total={m.attacks} />
        <Stat label={t("Estrellas por ataque")}>{number(m.starsPerAttack)}</Stat>
        <Stat label={t("Destrucción media")}>{percent(m.destruction)}</Stat>
        {m.opponents && <Stat label={m.opponents.unknown ? t('TH superior entre los conocidos') : t('Contra un TH superior')}>
          {knownTargets ? m.opponents.higher + t(' de ') + knownTargets : t('Sin datos')}
        </Stat>}
      </> : <p>{m.opportunities ? t('No usó sus ataques.') : t('Sin ataques registrados.')}</p>}
    </Card>
  );
}

function Defense({ defense: d }) {
  return (
    <Card title={t("Defensa")} tone="defense" score={d?.score}
      icon="M12 2c3 2 6 3 9 3v7c0 5-5 9-9 10-4-1-9-5-9-10V5c3 0 6-1 9-3Z M8 12l3 3 5-6">
      {d?.wars > 0 ? <>
        <div className="formation-highlight">
          <b>{d.held} {t("de")} {warsLabel(d.wars)}</b>
          {t("sin recibir un triple")}
        </div>
        <Meter segmented value={d.held} total={d.wars} />
        <Stat label={t("Triple al primer intento")}>{warsLabel(d.firstTry)}</Stat>
        <Stat label={t("Triple al segundo intento")}>{warsLabel(d.secondTry)}</Stat>
        <Stat label={t("Triple en 3 o más intentos")}>{warsLabel(d.thirdTry + d.fourthOrLater)}</Stat>
      </> : <p>{t("Sin defensas evaluables.")}</p>}
      {d?.untouched > 0 && <Stat label={t("Sin ataques recibidos")}>{warsLabel(d.untouched)}</Stat>}
      {d?.unknown > 0 && <Stat label={t("Sin detalle")}>{warsLabel(d.unknown)}</Stat>}
    </Card>
  );
}

function Village({ player: m }) {
  return (
    <Card title={t("Aldea")} tone="village" score={m.strength}
      icon="M2 21h20M3 21V4h3v3h3V4h6v3h3V4h3v17M3 11h18M10 21v-4a2 2 0 0 1 4 0v4">
      {[[t('Héroes'), m.heroes], [t('Tropas'), m.units], [t('Hechizos'), m.spells]].map(([label, value]) => (
        <div key={label} className="formation-skill">
          {label}<Meter value={value} /><b>{percent(value)}</b>
        </div>
      ))}
      <Stat label={t("Estrellas históricas")}>{number(m.warStars)}</Stat>
    </Card>
  );
}

function Breakdown({ player: m }) {
  const { opponents, defense: d } = m;
  // Mostrar los pesos aplicables sin recalcular el índice devuelto por la API.
  const defenseWeight = d?.adjusted == null ? 0 : 20;
  const attackWeight = m.adjustedPerformance == null ? 0 : (100 - defenseWeight) / 2;
  return (
    <details className="formation-breakdown">
      <summary><Chevron /><span>{t("Ver desglose y cálculo del índice")}</span><span>{t("Ocultar desglose y cálculo del índice")}</span></summary>
      <div className="formation-cards">
        <section>
          <h4>{t("Ataques por nivel rival")}</h4>
          {m.attacks > 0 && opponents ? <>
            <Stat label={t("TH inferior")}>{opponents.lower}</Stat>
            <Stat label={t("Mismo TH")}>{opponents.equal}</Stat>
            <Stat label={t("TH superior")}>{opponents.higher}</Stat>
            {opponents.unknown > 0 && <Stat label={t("TH desconocido")}>{opponents.unknown}</Stat>}
            <Stat label={t("★ por ataque según el TH rival")}>{number(m.weightedStarsPerAttack)}</Stat>
          </> : <p>{t("Sin ataques para comparar.")}</p>}
        </section>
        <section>
          <h4>{t("Primer triple recibido")}</h4>
          {d?.wars > d?.held ? <>
            <Stat label={t("Primer intento")}>{warsLabel(d.firstTry)}</Stat>
            <Stat label={t("Segundo intento")}>{warsLabel(d.secondTry)}</Stat>
            <Stat label={t("Tercer intento")}>{warsLabel(d.thirdTry)}</Stat>
            <Stat label={t("Cuarto intento o posterior")}>{warsLabel(d.fourthOrLater)}</Stat>
            <Stat label={t("Intentos por triple en promedio")}>{number(d.attemptsPerTriple)}</Stat>
          </> : <p>{d?.wars ? t('No recibió triples.') : t('Sin defensas evaluables.')}</p>}
        </section>
        <section>
          <h4>{t("Peso en el índice general")}</h4>
          <Stat label={t("Ataque")}>{attackWeight} %</Stat>
          <Stat label={t("Defensa")}>{defenseWeight} %</Stat>
          <Stat label={t("Fuerza de aldea")}>{100 - attackWeight - defenseWeight} %</Stat>
          {attackWeight > 0 && <>
            <Stat label={t("Ataque antes del ajuste")}>{number(m.performance)}</Stat>
            <Stat label={t("Ataque ajustado")}>{number(m.adjustedPerformance)}</Stat>
            {m.opportunities < 6 && <p>{m.opportunities
              ? t('Con menos de 6 oportunidades se ajusta el ataque a la media del clan.')
              : t('Se usa el ataque medio del clan.')}</p>}
          </>}
          {defenseWeight > 0 && d.wars < 3 && <>
            <Stat label={t("Defensa ajustada")}>{number(d.adjusted)}</Stat>
            <p>{d.wars ? t("Tuvo un peso propio del {} %. El resto se completa con la media del clan.", number(d.weight))
              : t('Se usa la defensa media del clan.')}</p>
          </>}
        </section>
      </div>
    </details>
  );
}

function Roster({ title, players, excluded = false, toggle }) {
  if (!players.length) return null;
  return (
    <section className="formation-group" aria-label={title}>
      <h3>{title} <span>{players.length}</span></h3>
      {players.map((m, i) => (
        <div className="formation-row" key={m.tag}>
          <details>
            <summary className="formation-heading">
              <span className="formation-rank">#{i + 1}</span>
              <span className="formation-player">
                <b>{m.name}</b>
                <span className={'formation-preference ' + (m.warPreference ?? '')}>
                  {m.warPreference === 'in' ? t('Disponible para guerra') :
                    m.warPreference === 'out' ? t('Prefiere no participar') : t('Preferencia desconocida')}
                </span>
                <small>TH {m.townHall} · {m.wars ? warsLabel(m.wars) : t('Sin historial')} · {m.tag}</small>
              </span>
              <span className="formation-metric"><small>{t("★ por guerra")}</small>{number(m.starsPerWar)}</span>
              <span className="formation-metric"><small>{t("Ataques usados")}</small>{m.opportunities ? m.attacks + t(' de ') + m.opportunities : '—'}</span>
              <span className="formation-metric formation-score"><small>{t("Índice general")}</small>{number(m.score)} <small>/ 100</small></span>
              <Chevron />
            </summary>
            <div className="formation-cards">
              <Attack player={m} />
              <Defense defense={m.defense} />
              <Village player={m} />
            </div>
            <Breakdown player={m} />
          </details>
          <button type="button" className="subtle" onClick={() => toggle(m, excluded)}
            aria-label={(excluded ? t('Habilitar a ') : t('Excluir a ')) + m.name}>
            {excluded ? t('Habilitar') : t('Excluir')}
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
        <label>{t("Tamaño de guerra")}
          <select value={team.target} onChange={e => setSize(Number(e.target.value))}>
            {data.sizes.map(n => <option key={n} value={n}>{n} vs. {n}</option>)}
          </select>
        </label>
        <label>{t("Historial")}
          <select value={kind} onChange={e => setKind(e.target.value)}>
            <option value="all">{t("Normales y CWL")}</option>
            <option value="normal">{t("Solo normales")}</option>
            <option value="cwl">{t("Solo CWL")}</option>
          </select>
        </label>
        <button className="subtle" disabled={!Object.keys(overrides).length} onClick={() => setOverrides({})}>
          {t("Restablecer selección")}
        </button>
      </div>
      <div className="formation-summary" aria-live="polite">
        <div><small>{t("Titulares")}</small><strong>{team.starters.length} / {team.target}</strong></div>
        <div><small>{t("Índice del equipo")}</small><strong>{number(team.score)}</strong></div>
        <div><small>{t("★ por ataque")}</small><strong>{number(team.stars)}</strong></div>
        <div><small>{t("Uso de ataques")}</small><strong>{percent(team.usage)}</strong></div>
      </div>
      <p className="formation-source">
        {data.baseline === null
          ? t('Sin historial completo de los miembros actuales. La selección usa solo la fuerza de las aldeas.')
          : t("{} {} · Ofensiva media del clan {} / 100", data.wars, data.wars === 1 ? t('guerra completa') : t('guerras completas'), number(data.baseline))}
      </p>
      {vacancies > 0 && <p role="status" className="formation-out">
        {vacancies === 1 ? t('Falta un titular.') : t("Faltan {} titulares.", vacancies)} {team.target > 5
          ? t('Habilitá jugadores o elegí un tamaño menor.') : t('Habilitá jugadores para completar la formación.')}
      </p>}
      <Roster title={t("Titulares")} players={team.starters} toggle={toggle} />
      <Roster title={t("Suplentes")} players={team.reserves} toggle={toggle} />
      <Roster title={t("Fuera de la selección")} players={team.excluded} toggle={toggle} excluded />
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
        <HelpHeading title={t("Formación de guerra")}>
          <p>{t("Ordenamos al clan por un índice estimado sobre 100. Tocá un nombre para ver sus datos. Excluir a un titular hace subir al mejor suplente. Los cambios solo afectan esta vista.")}</p>
          <p><strong>{t("Defensa · hasta 20 %.")}</strong> {t("En cada guerra sumás 25 puntos por intento que resistís antes del primer triple. Si nunca te hacen triple, sumás además 20 por cada estrella que le faltó al rival en su mejor ataque. El máximo es 100.")}</p>
          <p>{t("Solo cuentan guerras con ataques recibidos y datos completos. La defensa pesa el 20 %. Con menos de tres guerras defendidas, completamos las que faltan con la media del clan. Si todo el clan carece de defensas registradas, omitimos este componente.")}</p>
          <p>{t("El resto del índice se reparte por igual entre aldea y ofensiva.")}</p>
          <p><strong>{t("Aldea.")}</strong> {t("Ayuntamiento (40 puntos), cuatro mejores héroes (30), tropas y mascotas (15), hechizos (5) y estrellas históricas (10). Los perfiles se reutilizan hasta cinco minutos.")}</p>
          <p><strong>{t("Ofensiva.")}</strong> {t("En las últimas 10 guerras completas del filtro cuentan las estrellas ponderadas (60 puntos), la destrucción (20) y el uso de ataques (20). Cada ataque sin usar aporta cero.")}</p>
          <p><strong>{t("TH rival.")}</strong> {t("Comparamos los ayuntamientos en cada ataque. Cada nivel superior suma un 10 % al valor de las estrellas y cada nivel inferior resta un 10 %, con un tope de dos niveles. Si falta un TH, se mantiene el valor original.")}</p>
          <p>{t("Un triple contra un TH inferior por un nivel vale 2,7 para el índice. Contra el mismo TH vale 3 y contra uno superior por un nivel, 3,3. El máximo de 3,6 equivale a 60 puntos. Las estrellas reales se conservan.")}</p>
          <p>{t("Con menos de seis oportunidades se completa la muestra con el promedio del clan. Sin datos del clan solo se usa la aldea. El índice no considera si los héroes están mejorándose.")}</p>
          <p>{t("Quienes marcaron que no quieren ir empiezan fuera de la selección. Podés habilitarlos si confirman que están disponibles.")}</p>
        </HelpHeading>
        <button className="subtle" disabled={!data && !error} onClick={() => refresh(v => v + 1)}>
          {error ? t('Reintentar') : t('Actualizar análisis')}
        </button>
      </div>
      {error ? <p role="alert" className="error">{t(error)}</p> : data
        ? <Team data={data} kind={kind} setKind={setKind} size={size} setSize={setSize}
            overrides={overrides} setOverrides={setOverrides} />
        : <p role="status">{t("Analizando aldeas y ataques del clan…")}</p>}
    </section>
  );
}
