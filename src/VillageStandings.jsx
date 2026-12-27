import React, { useState } from 'react';
import { formatNumber, t } from './i18n.js';
import { HelpHeading } from './Help.jsx';

const ranks = [
  ['donations', 'Donaciones'],
  ['offense', 'Ofensiva'],
  ['defense', 'Defensa'],
  ['stars', 'Estrellas de guerra'],
  ['reputation', 'Reputación'],
];

const awards = {
  verified: ['Aldea verificada', 'Vinculá tu aldea con el token del juego.', '#46bfaa', 'M2 13l4-4 4 4L19 3l4 4-13 14Z'],
  conqueror: ['Conquistador', 'Ganá 5.000 ataques multijugador.', '#ec9151', 'M3 2l5 1 9 10 3-3 2 2-3 4 4 4-3 3-4-4-4 3-2-2 3-3L3 7Z'],
  fortress: ['Fortaleza', 'Ganá 2.000 defensas multijugador.', '#6ab1ed', 'M2 3h4v4h4V3h4v4h4V3h4v8l-2 2v8h-6v-6h-4v6H4v-8l-2-2Z'],
  warHero: ['Héroe de guerra', 'Conseguí 2.000 estrellas de guerra.', '#f2c14b', 'M12 1l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1Z'],
  elite: ['Élite', 'Alcanzá 90 puntos con las cuatro categorías evaluadas.', '#be8af5', 'M1 5l6 5 5-8 5 8 6-5-3 12H4ZM4 19h16v3H4Z'],
  streak: ['Destructor', 'Conseguí 10 triples consecutivos.', '#e47835', 'm12 1 3.2 6.7L23 9l-5.5 5.4 1.3 7.6-6.8-3.6L5.2 22l1.3-7.6L1 9l7.8-1.3Z'],
  resisted: ['Muralla', 'Resistí tres ataques en una guerra antes de recibir un triple.', '#649bea', 'M2 3h4v4h4V3h4v4h4V3h4v7l-2 2v9h-6v-6h-4v6H4v-9l-2-2Z'],
  gifts: ['Generoso', 'Doná 5.000 tropas en una temporada.', '#49b092', 'M2 7h20v5H2ZM4 14h7v8H4Zm9 0h7v8h-7ZM6 2h4l2 4H8Zm12 0h-4l-2 4h4Z'],
  tenure: ['Veterano', 'Permanecé 180 días consecutivos en el clan desde que empezamos a registrarlo.', '#ad77d8', 'M1 5l6 5 5-8 5 8 6-5-3 12H4ZM4 19h16v3H4Z'],
  perfect: ['Impecable', 'Usá todos tus ataques en 10 guerras consecutivas en las que participes.', '#e1ab3d', 'M12 1 2 5v6q0 8 10 12 10-4 10-12V5Zm-1 16-5-5 2-2 3 3 5-6 2 2Z'],
};

export function Medal({ id, earned }) {
  const [, , color, path] = awards[id];
  return (
    <svg className="medal" width="64" height="74" viewBox="0 0 64 74" aria-hidden="true">
      <path fill={color} d="M15 36 6 71l13-7 7 9 6-27 6 27 8-9 12 7-9-35Z"/>
      <path fill="#171828" opacity=".42" d="M15 36 9 61l18-4 5-11 5 11 18 4-6-25Z"/>
      <path fill={earned ? '#b77932' : '#58637a'} stroke="#10141c" strokeWidth="2" d="M32 1 55 12l7 24-16 21H18L2 36l7-24Z"/>
      <path fill={earned ? '#ffe39b' : '#8390a4'} d="M32 2 54 13l6 21-15 18H19L4 34l6-21Z"/>
      <path fill={color} stroke="#342234" strokeWidth="2" d="M32 8 50 17l5 17-12 14H21L9 34l5-17Z"/>
      <path fill="#11132b" opacity=".23" d="M32 9v38h11l11-13-5-16Z"/>
      <path fill="#271623" opacity=".44" transform="translate(17 16) scale(1.25)" d={path}/>
      <path fill="#fff2c9" fillRule="evenodd" transform="translate(17 14) scale(1.25)" d={path}/>
    </svg>
  );
}

function Badges({ badges }) {
  const [selection, setSelection] = useState(null);
  const current = badges.find(b => b.id === selection) ?? badges[0];
  const unlocked = badges.filter(b => b.best >= b.goal).length;
  return (
    <section className="panel awards-panel">
      <div className="profile-section-title">
        <HelpHeading title={t('Logros e insignias')}>
          <p>{t('Las insignias de la aldea te acompañan si cambiás de clan. Élite conserva tu mejor puntuación completa.')}</p>
          <p>{t('Las insignias del clan conservan tu mejor marca en ese clan. Los logros de guerra usan las últimas 10 guerras con detalle completo en cada actualización.')}</p>
        </HelpHeading>
        <strong>{unlocked} / {badges.length}</strong>
      </div>
      <div className="medals">
        {badges.map(({ id, best, goal }) => (
          <button key={id} type="button" aria-pressed={current.id === id}
            className={best >= goal ? 'earned' : 'locked'} onClick={() => setSelection(id)}
            aria-label={t(awards[id][0]) + ' · ' + (best >= goal ? t('Desbloqueada') : t('En progreso'))}>
            <Medal id={id} earned={best >= goal} />
            {t(awards[id][0])}
          </button>
        ))}
      </div>
      <div className="medal-detail" aria-live="polite">
        <div><strong>{t(awards[current.id][0])}</strong>
          <span>{current.best >= current.goal ? t('Desbloqueada') : current.best == null ? t('Sin historial') : formatNumber(current.best) + ' / ' + formatNumber(current.goal)}</span>
        </div>
        <p>{t(awards[current.id][1])}</p>
        {current.best != null && <progress aria-label={t(awards[current.id][0])} value={Math.min(current.best, current.goal)} max={current.goal} />}
      </div>
    </section>
  );
}

function Movement({ change }) {
  if (change == null) return null;
  const label = change > 0 ? t('Subiste {} puestos', change)
    : change < 0 ? t('Bajaste {} puestos', -change) : t('Sin cambios');
  return <span className={'rank-change ' + (change > 0 ? 'up' : change < 0 ? 'down' : '')}
    title={label} aria-label={label}>{change === 0 ? '=' : (change > 0 ? '▲ ' : '▼ ') + Math.abs(change)}</span>;
}

export default function VillageStandings({ data, rewards = [] }) {
  const badges = [...rewards, ...(data?.badges ?? [])];
  return (
    <div className="village-standings">
      {data && <section className="panel rank-panel">
        <HelpHeading title={t('Tu puesto en el clan')}>
          <p>{t('Donaciones de la temporada y reputación de los miembros actuales. Las flechas comparan tu puesto con el de hace 7 días, cuando hay registro.')}</p>
          <p>{t('Ofensiva, defensa y estrellas usan las últimas 10 guerras normales y de liga con detalle. Hay {} disponibles.', data.wars)}</p>
          <p>{t('La ofensiva considera el ayuntamiento rival, la destrucción y los ataques usados. La defensa mide cuántos intentos resististe. Sin datos suficientes se muestra un guion.')}</p>
        </HelpHeading>
        <dl>
          {ranks.map(([key, label]) => {
            const stat = data.ranks[key];
            return (
              <div key={key}>
                <dt>{t(label)}</dt>
                <dd>
                  {stat && <span className="rank-value">{formatNumber(stat.value)}{['offense','defense'].includes(key) && '/100'}</span>}
                  <strong className={stat?.rank <= 3 ? 'gold' : ''}>{stat ? '#' + stat.rank : '—'}</strong>
                  <small>{stat && t('de {}', stat.total)}</small>
                  <Movement change={stat?.change} />
                </dd>
              </div>
            );
          })}
        </dl>
      </section>}
      {badges.length > 0 && <Badges badges={badges} />}
    </div>
  );
}
