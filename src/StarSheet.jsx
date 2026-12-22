import { t, locale } from './i18n.js';
import React from 'react';
import { HelpHeading } from './Help.jsx';
import { cell, asCsv } from './starSheet.js';
const day = (value) =>
  new Date(value).toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    timeZone: 'UTC',
  });
function exportSheet(entries, wars, pool) {
  const url = URL.createObjectURL(new Blob([asCsv(entries, wars, pool)], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = t('estrellas-del-clan.csv');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WarPicker({ wars, selected, onChange }) {
  const ids = selected.map((w) => w.id);
  return (
    <details className="war-picker">
      <summary>{t("Elegir guerras por fecha y rival ·")} {ids.length} {t("seleccionadas")}</summary>
      <div className="picker-actions">
        <button
          className="subtle"
          type="button"
          onClick={() => onChange(wars.filter((w) => w.coverage === 'final').map((w) => w.id))}
        >
          {t("Todas con detalle")}
        </button>
        <button className="subtle" type="button" onClick={() => onChange([])}>
          {t("Limpiar selección")}
        </button>
      </div>
      <div className="picker-list">
        {wars.map((w) => (
          <label key={w.id}>
            <input
              type="checkbox"
              checked={ids.includes(w.id)}
              onChange={(e) => onChange(e.target.checked ? [...ids, w.id] : ids.filter((id) => id !== w.id))}
            />
            <span>
              {day(w.end)} · {w.kind === 'cwl' ? 'CWL' : t('Normal')} · {w.opponent}
            </span>
            {w.coverage !== 'final' && <small>{w.coverage === 'summary' ? t('Solo resultado') : t('Parcial')}</small>}
          </label>
        ))}
      </div>
    </details>
  );
}

export default function StarSheet({ entries, wars, pool, board, canChoose, busy, manual, onSelect }) {
  const { ready, complete } = board;
  return (
    <>
      <div className="tool-row">
        <HelpHeading title={entries.length === 1 ? t('Estrellas por jugador · 1 jugador') : t('Estrellas por jugador · {} jugadores', entries.length)} level="h3">
          <p>{t("Sumamos las estrellas de cada ataque, incluso si otro compañero ya atacó la misma base.")}</p>
          <p>{t("La planilla incluye a los miembros actuales y a quienes jugaron aunque hayan salido del clan. Comparamos sus tags con las canteras registradas. Cada tag aparece una sola vez.")}</p>
          <p>{t("Para elegir participantes manualmente, marcá o desmarcá jugadores en la tabla. Solo podés incluir a quienes estuvieron en la alineación de alguna guerra seleccionada.")}</p>
          <p><strong>0</strong> {t("indica que jugó sin sumar estrellas. El guion indica que no participó y")} <strong>?</strong> {t("que faltan datos individuales. Las fechas están en UTC.")}</p>
        </HelpHeading>
        <button
          type="button"
          className="subtle"
          disabled={!wars.length}
          onClick={() => exportSheet(entries, wars, pool)}
        >
          {t("Descargar CSV")}
        </button>
      </div>
      <p>{complete} {t("de")} {wars.length} {t("guerras con detalle")}</p>
      {!ready && (
        <p role="status" className="draw-warning">
          {!wars.length
            ? t('Elegí al menos una guerra finalizada para el recuento.')
            : t('Total parcial. Algunas guerras solo tienen el resultado del clan. Elegí guerras con detalle para habilitar el sorteo.')}
        </p>
      )}
      {canChoose && ready && (
        <div className="prize-selection">
          <p>
            <b>{manual ? t('Selección manual') : t('Selección por puestos')}</b> · {pool.length} {t("en el sorteo")}
          </p>
          <div className="picker-actions">
            <button type="button" className="subtle" disabled={busy || !manual} onClick={() => onSelect(null)}>
              {t("Usar primeros puestos")}
            </button>
            <button
              type="button"
              className="subtle"
              disabled={busy}
              onClick={() => onSelect(entries.filter((m) => m.played).map((m) => m.tag))}
            >
              {t("Incluir a todos los que jugaron")}
            </button>
            <button type="button" className="subtle" disabled={busy} onClick={() => onSelect([])}>
              {t("Quitar todos")}
            </button>
          </div>
        </div>
      )}
      <div className="star-scroll" tabIndex="0" role="region" aria-label={t("Planilla de estrellas")}>
        <table className="star-sheet" style={{ '--war-count': wars.length }}>
          <thead>
            <tr>
              <th scope="col">{t("Jugador")}</th>
              <th scope="col">{ready ? 'Total' : t('Parcial')} ★</th>
              <th scope="col">{t("Jugadas")}</th>
              {wars.map((w) => (
                <th key={w.id} scope="col" title={w.opponent}>
                  {day(w.end)}
                  {w.kind === 'cwl' ? ' · CWL' : ''}
                  <small>{w.opponent}</small>
                </th>
              ))}
              <th className="sheet-space" scope="col" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {entries.map((m, i) => (
              <tr key={m.tag} className={pool.includes(m) ? 'selected' : ''}>
                <th scope="row">
                  <div>
                    {canChoose && ready && (
                      <input
                        type="checkbox"
                        className="pick-player"
                        checked={pool.includes(m)}
                        disabled={busy || !m.played}
                        aria-label={t('Incluir a ') + m.name + ' ' + m.tag}
                        onChange={(event) =>
                          onSelect(
                            event.target.checked
                              ? [...pool.map((p) => p.tag), m.tag]
                              : pool.filter((p) => p.tag !== m.tag).map((p) => p.tag),
                          )
                        }
                      />
                    )}
                    <span>#{entries.findIndex((p) => p.points === m.points) + 1}</span>
                    <div>
                      <b>{m.name}</b>
                      <small>{m.tag}</small>
                      <small className={'player-location ' + m.status}>{m.location}</small>
                    </div>
                  </div>
                </th>
                <td>
                  <strong>{complete ? m.points : '—'}</strong>
                  {pool.includes(m) && <small>{manual ? t('Incluido') : t('Clasifica')}</small>}
                </td>
                <td>{complete ? m.played : '—'}</td>
                {wars.map((w) => {
                  const points = cell(w, m.tag);
                  return (
                    <td key={w.id} className={typeof points === 'number' ? '' : 'no-score'}>
                      {points}
                    </td>
                  );
                })}
                <td className="sheet-space" aria-hidden="true" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
