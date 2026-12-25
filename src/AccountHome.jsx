import { t, locale } from './i18n.js';
import React from 'react';
import { useAuth } from './auth.jsx';
import useDashboard from './useDashboard.js';
import ClanTools from './ClanTools.jsx';
import './account-home.css';

const format = (value) => value?.toLocaleString(locale) ?? '—';

const heroNames = {
  'Barbarian King': 'Rey bárbaro', 'Archer Queen': 'Reina arquera', 'Grand Warden': 'Gran centinela',
  'Royal Champion': 'Luchadora real', 'Minion Prince': 'Príncipe esbirro',
};

function VillageActivity({ player }) {
  const metrics = [
    [t('Ataques ganados'), player.attackWins, 'M3 3l5 1 12 12-4 4L4 8zM14 19l5-5m-1 4 4 4M21 3l-5 1-2 2 4 4 2-2zM3 21l5-5m-3-2 5 5'],
    [t('Defensas ganadas'), player.defenseWins, 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM12 6v11'],
    [t('Tropas donadas'), player.donations, 'M12 17V3m-6 6 6-6 6 6M4 16v5h16v-5'],
    [t('Tropas recibidas'), player.donationsReceived, 'M12 3v14m-6-6 6 6 6-6M4 16v5h16v-5'],
  ];
  return (
    <section className="panel village-activity">
      <h3>{t('Actividad de la aldea')}</h3>
      <dl>
        {metrics.map(([label, value, icon]) => (
          <div key={label}>
            <dt>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
            </dt>
            <dd>{format(value)}</dd>
          </div>
        ))}
      </dl>
      {player.heroes?.length > 0 && (
        <details>
          <summary>{t('Niveles de héroes')}</summary>
          {player.heroes.map(({ name, level, maxLevel }) => (
            <div key={name} className="hero-level">
              <span>{t(heroNames[name] ?? name)}</span>
              {maxLevel > 0 && <progress aria-label={t(heroNames[name] ?? name)} value={level} max={maxLevel} />}
              <strong>{format(level)} / {format(maxLevel)}</strong>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}

export default function AccountHome() {
  const { user } = useAuth();
  const { result, loading, error, setVersion, role } = useDashboard();
  const player = result?.player;
  const clan = result?.data;
  return (
    <section className="account-home" aria-label={t("Resumen de mi aldea")}>
      <div className="player-card panel">
        <div className="player-heading">
          <div className="player-badge" aria-label={t("Nivel de ayuntamiento")}>
            TH<strong>{player?.townHallLevel ?? '—'}</strong>
          </div>
          <div>
            <div className="eyebrow">{t("MI ALDEA ·")} {user.playerTag}</div>
            <h1>{player?.name || (loading ? t('Cargando aldea…') : t('Mi aldea'))}</h1>
            {player && (
              <div className="player-clan">
                {clan
                  ? clan.name + ' · ' + role
                  : result.membershipPending
                    ? t('Clan pendiente de confirmación')
                    : t('Sin clan')}
              </div>
            )}
          </div>
        </div>
        {player && (
          <dl className="player-stats">
            {[
              [t('Nivel'), player.expLevel],
              [t('Trofeos'), player.trophies],
              [t('Récord de trofeos'), player.bestTrophies],
              [t('Estrellas de guerra'), player.warStars],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{format(value)}</dd>
              </div>
            ))}
          </dl>
        )}
        {error && (
          <div className="player-error" role="alert">
            {t(error)} <button onClick={() => setVersion((v) => v + 1)}>{t("Reintentar")}</button>
          </div>
        )}
      </div>
      {player && <VillageActivity player={player} />}
      <ClanTools tab="village" overview />
    </section>
  );
}
