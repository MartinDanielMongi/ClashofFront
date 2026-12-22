import { t, locale } from './i18n.js';
import React from 'react';
import { useAuth } from './auth.jsx';
import useDashboard from './useDashboard.js';
import ClanTools from './ClanTools.jsx';
import './account-home.css';

const format = (value) => value?.toLocaleString(locale) ?? '—';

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
      <ClanTools tab="village" overview />
    </section>
  );
}
