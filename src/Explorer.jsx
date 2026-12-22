import { t } from './i18n.js';
import ClanComparison from './ClanComparison.jsx';
import React, { useEffect, useState } from 'react';
import ClanOverview from './ClanOverview.jsx';

export default function Explorer({ onSearchStart }) {
  const [kind, setKind] = useState('clans'),
    [tag, setTag] = useState(''),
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
      <form
        onFocus={onSearchStart}
        onSubmit={(event) => {
          event.preventDefault();
          if (tag.trim()) setQuery({ kind, tag: tag.trim() });
        }}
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
        <input
          aria-label={t("Tag del clan o jugador")}
          value={tag}
          onChange={(event) => {
            setTag(event.target.value);
            if (!event.target.value.trim()) clearSearch();
          }}
          placeholder={t("#Tag del juego")}
          required
        />
        <button disabled={busy || !tag.trim()}>{busy ? t('Consultando…') : t('Explorar →')}</button>
      </form>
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
          </>
        ))}
    </>
  );
}
