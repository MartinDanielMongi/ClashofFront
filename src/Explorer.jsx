import { t } from './i18n.js';
import ClanComparison from './ClanComparison.jsx';
import ClanSearch from './ClanSearch.jsx';
import React, { useEffect, useState } from 'react';
import ClanOverview from './ClanOverview.jsx';
import { useAuth } from './auth.jsx';

export default function Explorer({ onSearchStart, onLink }) {
  const { user } = useAuth();
  const [kind, setKind] = useState('clans'),
    [query, setQuery] = useState(null);
  const [result, setResult] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);

  function clearSearch() {
    setQuery(null);
    setResult(null);
    setError('');
    setBusy(false);
  }

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setBusy(true);
    setError('');
    setResult(null);
    fetch(`/api/${query.kind}/${encodeURIComponent(query.tag)}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw Error(body.error);
        return body;
      })
      .then((body) => {
        if (!controller.signal.aborted) setResult(body);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [query]);
  const player = result?.data;
  return (
    <>
      <h1 className="explorer-title">{t("Buscar clan o jugador")}</h1>
      <ClanSearch
        key={kind}
        player={kind === 'players'}
        onFocus={onSearchStart}
        onSelect={tag => setQuery({ kind, tag })}
        onClear={clearSearch}
        busy={busy}
        selected={!!result}
      >
        <select
          aria-label={t("Tipo de búsqueda")}
          value={kind}
          onChange={(event) => {
            setKind(event.target.value);
            clearSearch();
          }}
        >
          <option value="clans">{t("Buscar clan")}</option>
          <option value="players">{t("Buscar jugador")}</option>
        </select>
      </ClanSearch>
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
      {result &&
        (query.kind === 'clans' ? (
          <>
            <ClanComparison key={result.data.tag} result={result} />
            <ClanOverview result={result} />
          </>
        ) : (
          <>
            <div className="section-title">
              <div>
                <small>{result.mode === 'demo' ? t('DATOS DE EJEMPLO') : t('DATOS DEL JUEGO')}</small>
                <h2>
                  {player.name} <span>{player.tag}</span>
                </h2>
              </div>
              <label>{t("NIVEL")} {player.townHallLevel}</label>
            </div>
            <p className="description">{t("Perfil de jugador ·")} {player.clan?.name ?? t('Sin clan')}</p>
            <div className="stats">
              {[
                ['♜', t('Ayuntamiento'), player.townHallLevel],
                ['◆', t('Trofeos'), player.trophies],
                ['★', t('Estrellas de guerra'), player.warStars],
                ['↗', t('Donaciones'), player.donations],
              ].map(([icon, title, value]) => (
                <article key={title}>
                  <i>{icon}</i>
                  <small>{title}</small>
                  <strong>{value ?? '—'}</strong>
                </article>
              ))}
            </div>
            {!user?.playerTag && result.mode === 'live' && player.tag && (
              <section className="panel link-from-search">
                <img src={'/village/th-' + player.townHallLevel + '.webp'} alt="" />
                <div>
                  <h3>{t('¿Esta es tu aldea?')}</h3>
                  <p>{t('Descubrí tu puntuación y desbloqueá insignias con {}.', player.name)}</p>
                </div>
                <button type="button" onClick={() => onLink(player.tag)}>{t('Vincular esta aldea')}</button>
              </section>
            )}
          </>
        ))}
    </>
  );
}
