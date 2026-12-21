import ClanComparison from './ClanComparison.jsx';
import React, { useEffect, useState } from 'react';
import ClanOverview from './ClanOverview.jsx';

export default function Explorer() {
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
      <section className="hero">
        <div className="eyebrow">INTELIGENCIA PARA TU ALDEA</div>
        <h1>
          Grandes clanes.
          <br />
          <em>Mejores decisiones.</em>
        </h1>
        <p>Explorá jugadores, analizá tu clan y prepará tu próxima conquista.</p>
        <div className="crest">
          ⚔<span>XVIII</span>
        </div>
      </section>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (tag.trim()) setQuery({ kind, tag: tag.trim() });
        }}
      >
        <select
          aria-label="Tipo de búsqueda"
          value={kind}
          onChange={(event) => {
            setKind(event.target.value);
            clearSearch();
          }}
        >
          <option value="clans">Buscar clan</option>
          <option value="players">Buscar jugador</option>
        </select>
        <input
          aria-label="Tag del clan o jugador"
          value={tag}
          onChange={(event) => {
            setTag(event.target.value);
            if (!event.target.value.trim()) clearSearch();
          }}
          placeholder="#Tag del juego"
          required
        />
        <button disabled={busy || !tag.trim()}>{busy ? 'Consultando…' : 'Explorar →'}</button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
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
                <small>{result.mode === 'demo' ? 'DATOS DE EJEMPLO' : 'DATOS DEL JUEGO'}</small>
                <h2>
                  {player.name} <span>{player.tag}</span>
                </h2>
              </div>
              <label>NIVEL {player.townHallLevel}</label>
            </div>
            <p className="description">Perfil de jugador · {player.clan?.name ?? 'Sin clan'}</p>
            <div className="stats">
              {[
                ['♜', 'Ayuntamiento', player.townHallLevel],
                ['◆', 'Trofeos', player.trophies],
                ['★', 'Estrellas de guerra', player.warStars],
                ['↗', 'Donaciones', player.donations],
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
