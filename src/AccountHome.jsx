import { t, formatNumber } from './i18n.js';
import React from 'react';
import { useAuth } from './auth.jsx';
import useDashboard from './useDashboard.js';
import ClanTools from './ClanTools.jsx';
import VillageStandings from './VillageStandings.jsx';
import './account-home.css';
import './village-profile.css';

const heroes = {
  'Barbarian King': ['Rey bárbaro', 'barbarian_king', '#c27736'],
  'Archer Queen': ['Reina arquera', 'archer_queen', '#954ec8'],
  'Minion Prince': ['Príncipe esbirro', 'minion_prince', '#328acf'],
  'Grand Warden': ['Gran centinela', 'grand_warden', '#bd5496'],
  'Royal Champion': ['Luchadora real', 'royal_champion', '#339999'],
  'Dragon Duke': ['Duque dragón', 'dragon_duke', '#cc4c54'],
};

function HeroRoster({ roster }) {
  if (!roster?.length) return null;
  return (
    <section className="hero-roster" aria-label={t('Niveles de héroes')}>
      <h2>{t('Héroes')}</h2>
      <div className="hero-grid">
        {roster.map(({ name, level, maxLevel }) => {
          const [title, image, color] = heroes[name] ?? [name, null, '#59657a'];
          const label = t(title);
          return (
            <div key={name} className="hero-card" style={{ '--hero': color }}>
              <div className="hero-art">
                {image ? <img className={image} src={'/village/' + image + '.webp'} alt="" /> : <b>{label[0]}</b>}
              </div>
              <h3>{label}</h3>
              <div className="hero-value">{t('Nivel')} <strong>{formatNumber(level)}</strong> / {formatNumber(maxLevel)}</div>
              {maxLevel > 0 && <progress aria-label={label} value={level} max={maxLevel} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function VillageActivity({ player }) {
  const metrics = [
    [t('Total de ataques ganados'), player.lifetimeAttackWins, 'M3 3l5 1 12 12-4 4L4 8zM14 19l5-5m-1 4 4 4M21 3l-5 1-2 2 4 4 2-2zM3 21l5-5m-3-2 5 5'],
    [t('Total de defensas ganadas'), player.lifetimeDefenseWins, 'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM12 6v11'],
    [t('Tropas donadas'), player.donations, 'M12 17V3m-6 6 6-6 6 6M4 16v5h16v-5'],
    [t('Tropas recibidas'), player.donationsReceived, 'M12 3v14m-6-6 6 6 6-6M4 16v5h16v-5'],
  ];
  return (
    <dl className="village-activity" aria-label={t('Actividad de la aldea')}>
      {metrics.map(([label, value, icon]) => (
        <div key={label}>
          <dt>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </dt>
          <dd>{formatNumber(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function PlayerBanner({ player, clan, role, membershipPending }) {
  const th = player.townHallLevel;
  const theme = th >= 19 ? 'cosmic' : th >= 17 ? 'crystal_caverns' : th >= 15 ? 'dark_ages' : th >= 12 ? 'epic_jungle' : 'classic';
  const badge = clan?.badgeUrls?.small ?? clan?.badgeUrls?.medium;
  const league = player.league;
  const stats = [
    [t('Récord de trofeos'), player.bestTrophies, 'trophy'],
    [t('Estrellas de guerra'), player.warStars, 'war_star'],
  ];
  return (
    <div className="player-card panel" style={{ '--scenery': 'url(/village/' + theme + '.webp)' }}>
      <div className="player-banner">
        <div className="hall-art">
          {th >= 1 && th <= 19 && <img src={'/village/th-' + th + '.webp'} alt="" />}
          <strong aria-label={t('Ayuntamiento') + ' ' + th}>TH {th ?? '—'}</strong>
        </div>
        <div className="player-heading">
          <div className="village-tag">{player.tag}</div>
          <h1>
            {player.name}
            {player.expLevel != null && <span className="player-xp" aria-label={t('Nivel') + ' ' + player.expLevel}>{player.expLevel}</span>}
          </h1>
          <div className="player-affiliations">
            <span>{badge && <img src={badge} alt="" />}
              {clan ? clan.name + ' · ' + role : membershipPending ? t('Clan pendiente de confirmación') : t('Sin clan')}
            </span>
          </div>
        </div>
        <dl className="player-stats">
          <div className="player-league">
            <dt><img src={league?.icon || '/village/podium.png'} alt="" />{t('Liga actual')}</dt>
            <dd>{league?.name ?? '—'}</dd>
          </div>
          {stats.map(([label, value, icon]) => (
            <div key={icon}>
              <dt><img src={'/village/' + icon + '.png'} alt="" />{label}</dt>
              <dd>{formatNumber(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <VillageActivity player={player} />
    </div>
  );
}

export default function AccountHome() {
  const { user } = useAuth();
  const { result, loading, error, setVersion, role } = useDashboard({ village: true });
  const retry = () => setVersion(v => v + 1);
  return (
    <section className="account-home" aria-label={t('Resumen de mi aldea')}>
      {loading && <div className="panel" role="status">{t('Cargando aldea…')} · {user.playerTag}</div>}
      {error && <div className="panel player-error" role="alert">
        {t(error)} <button onClick={retry}>{t('Reintentar')}</button>
      </div>}
      {result?.player && <>
        <PlayerBanner player={result.player} clan={result.data} role={role} membershipPending={result.membershipPending} />
        <HeroRoster roster={result.player.heroes} />
        {result.data && (result.standings
          ? <VillageStandings key={result.data.tag} data={result.standings} />
          : <div className="panel player-error">{t('No se pudieron cargar tus puestos en el clan.')} <button onClick={retry}>{t('Reintentar')}</button></div>)}
      </>}
      <ClanTools tab="village" overview />
    </section>
  );
}
