import React from 'react';
import { useAuth } from './auth.jsx';
import useDashboard from './useDashboard.js';
import ClanTools from './ClanTools.jsx';
import './account-home.css';

const format = (value) => value?.toLocaleString('es-AR') ?? '—';

export default function AccountHome() {
  const { user } = useAuth();
  const { result, loading, error, setVersion, role } = useDashboard();
  const player = result?.player;
  const clan = result?.data;
  return (
    <section className="account-home" aria-label="Resumen de mi aldea">
      <div className="player-card panel">
        <div className="player-heading">
          <div className="player-badge" aria-label="Nivel de ayuntamiento">
            TH<strong>{player?.townHallLevel ?? '—'}</strong>
          </div>
          <div>
            <div className="eyebrow">MI ALDEA · {user.playerTag}</div>
            <h1>{player?.name || (loading ? 'Cargando aldea…' : 'Mi aldea')}</h1>
            {player && (
              <div className="player-clan">
                {clan
                  ? clan.name + ' · ' + role
                  : result.membershipPending
                    ? 'Clan pendiente de confirmación'
                    : 'Sin clan'}
              </div>
            )}
          </div>
        </div>
        {player && (
          <dl className="player-stats">
            {[
              ['Nivel', player.expLevel],
              ['Trofeos', player.trophies],
              ['Estrellas de guerra', player.warStars],
            ].map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{format(value)}</dd>
              </div>
            ))}
          </dl>
        )}
        <button className="player-settings" onClick={() => document.getElementById('account-title')?.focus()}>
          Ajustes de cuenta
        </button>
        {error && (
          <div className="player-error" role="alert">
            {error} <button onClick={() => setVersion((v) => v + 1)}>Reintentar</button>
          </div>
        )}
      </div>
      <ClanTools tab="village" overview />
    </section>
  );
}
