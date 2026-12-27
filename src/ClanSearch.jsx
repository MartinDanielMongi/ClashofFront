import React, { useEffect, useRef, useState } from 'react';
import { formatNumber, t } from './i18n.js';
import { lookupType, mergeClans } from './clan-search.js';
import './clan-search.css';

function ClanList({ list, onSelect, opponent, disabled, more, hidden }) {
  const [exact, setExact] = useState(false);
  const matches = exact ? list.items.filter(c => c.exact) : list.items;
  return (
    <section className="clan-results" aria-label={t('Resultados de clanes')} hidden={hidden}>
      <div className="clan-results-heading">
        <strong aria-live="polite">{t('Clanes encontrados')} · {matches.length}</strong>
        {list.mode === 'demo' && <small>{t('DATOS DE EJEMPLO')}</small>}
        {list.items.length > 0 && (
          <label><input type="checkbox" checked={exact} onChange={e => setExact(e.target.checked)} />
            {t('Solo nombre exacto')}
          </label>
        )}
      </div>
      {!matches.length && <p role="status">{exact
        ? t('No hay coincidencias exactas entre los clanes cargados.')
        : t('No encontramos clanes con ese nombre.')}</p>}
      <div className="clan-results-list">
        {matches.map(c => (
          <button type="button" className="clan-option" key={c.tag} onClick={() => onSelect(c.tag)}
            disabled={disabled || c.tag === opponent}>
            <span className="clan-emblem" aria-hidden="true">
              {c.badge && <img src={c.badge} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />}
            </span>
            <span className="clan-identity">
              <strong>{c.name}</strong>
              <small>{c.tag}{c.location && ' · ' + c.location}</small>
            </span>
            <span className="clan-level">{t('Nivel')} {c.clanLevel ?? '—'}</span>
            <span className="clan-count">{c.members ?? '—'}/50 <small>{t('miembros')}</small></span>
            <span className="clan-points">{formatNumber(c.clanPoints)} <small>{t('puntos')}</small></span>
            <span className="clan-choice">{c.tag === opponent ? t('CLAN 1') : (opponent ? t('Comparar') : t('Ver clan')) + ' ›'}</span>
          </button>
        ))}
      </div>
      {list.after && <button type="button" className="clan-more" disabled={disabled} onClick={more}>
        {disabled ? t('Consultando…') : t('Cargar más clanes')}
      </button>}
    </section>
  );
}

export default function ClanSearch({ children, player = false, opponent, onFocus, onSelect, onClear, busy, selected }) {
  const [value, setValue] = useState('');
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(null);
  useEffect(() => () => pending.current?.abort(), []);
  const type = player ? 'tag' : lookupType(value);
  const name = value.trim();
  const disabled = busy || loading;

  function clear() {
    pending.current?.abort();
    setLoading(false);
    setList(null);
    setError('');
    onClear();
  }

  async function searchName(after) {
    if (!after) clear();
    if ([...name].length < 3 || [...name].length > 50)
      return setError('Ingresá entre 3 y 50 caracteres para buscar por nombre.');
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ name });
    if (after) params.set('after', after);
    try {
      const response = await fetch('/api/clans?' + params, { signal: controller.signal });
      const body = await response.json();
      if (!response.ok) throw Error(body.error);
      if (!controller.signal.aborted)
        setList({ ...body, items: mergeClans(after ? list.items : [], body.items, name) });
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof TypeError || e instanceof SyntaxError ? 'No se pudo conectar con Clash of Clans.' : e.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (!name || disabled) return;
    if (type === 'name') return searchName();
    clear();
    onSelect(name);
  }

  const label = player ? t('Tag del jugador') : opponent ? t('Nombre o tag del segundo clan') : t('Nombre o tag del clan');
  const input = <input autoFocus={!!opponent} autoComplete="off" spellCheck={false}
    aria-label={label} placeholder={player ? t('#Tag del juego') : t('Nombre del clan o #tag')}
    required value={value} onChange={e => { setValue(e.target.value); clear(); }} />;
  return (
    <>
      {(!opponent || !selected) && (
        <form className={opponent ? 'match-opponent' : undefined} onFocus={onFocus} onSubmit={submit}>
          {children}
          {opponent ? <label>{label}{input}</label> : input}
          <button disabled={disabled || !name}>
            {disabled ? t('Consultando…') : !opponent ? t('Explorar →') : type === 'name' ? t('Buscar clan') : t('Comparar')}
          </button>
        </form>
      )}
      {type === 'either' && !list && !disabled && !selected && (
        <button className="clan-search-link" type="button" onClick={() => searchName()}>
          {t('Buscar «{}» por nombre', name)}
        </button>
      )}
      {error && <p className="error" role="alert">{t(error)}</p>}
      {list && selected && (
        <button type="button" className="clan-search-link" onClick={onClear}>{t('← Volver a los resultados')}</button>
      )}
      {list && <ClanList list={list} hidden={selected} onSelect={onSelect} opponent={opponent}
        disabled={disabled} more={() => searchName(list.after)} />}
    </>
  );
}
