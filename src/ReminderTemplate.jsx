import React, { useRef, useState } from 'react';
import './reminder-template.css';

export default function ReminderTemplate({ template, clan, sample, onSave, busy }) {
  const input = useRef(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const text = draft ?? template.text;
  const changed = text !== template.text;
  const fields = {
    jugador: sample?.memberName || 'JulianB',
    clan: clan.name || clan.tag,
    rival: sample?.opponentName || 'Clan rival',
    tiempo: sample?.remaining || '4 h 30 min',
    guerra: sample?.kind === 'cwl'
      ? (sample.round ? 'la ronda ' + sample.round + ' de CWL' : 'la ronda de CWL')
      : 'la guerra normal',
  };
  const preview = text.replace(/\{(jugador|clan|rival|tiempo|guerra)\}/g, (_, key) => fields[key]);

  function edit(value) {
    setDraft(value);
    setError('');
    setSaved(false);
  }

  function insert(key) {
    const field = input.current;
    const token = '{' + key + '}';
    const { selectionStart: start, selectionEnd: end } = field;
    const next = text.slice(0, start) + token + text.slice(end);
    if (next.length > template.maxLength) {
      setError('No queda espacio para ese campo.');
      return;
    }
    edit(next);
    field.focus();
    requestAnimationFrame(() => field.setSelectionRange(start + token.length, start + token.length));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave(text);
      setDraft(null);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="reminder-template">
      <summary>
        Mensaje de WhatsApp
        <small>{changed ? 'Sin guardar' : template.text === template.defaultText ? 'Predeterminado' : 'Personalizado'}</small>
      </summary>
      <form onSubmit={save}>
        <div>
          <label htmlFor="reminder-message">Plantilla compartida del clan</label>
          <textarea id="reminder-message" ref={input} rows={5} required disabled={saving}
            maxLength={template.maxLength} value={text} onChange={event => edit(event.target.value)} />
          <div className="template-fields">
            {Object.keys(fields).map(key => (
              <button type="button" key={key} disabled={saving} onClick={() => insert(key)}
                aria-label={'Insertar ' + key}>{'{' + key + '}'}</button>
            ))}
            <small>{text.length} / {template.maxLength}</small>
          </div>
        </div>
        <div>
          <span>Vista previa{!sample && ' de ejemplo'}</span>
          <div className="template-preview">{preview.trim() || 'Escribí un mensaje para ver cómo queda.'}</div>
        </div>
        <div className="template-actions">
          <button type="submit" disabled={busy || saving || !changed || !text.trim()}>
            {saving ? 'Guardando…' : 'Guardar mensaje'}
          </button>
          {changed && <button type="button" className="text-button" disabled={saving} onClick={() => edit(null)}>Cancelar</button>}
          {text !== template.defaultText && <button type="button" className="text-button" disabled={saving}
            onClick={() => edit(template.defaultText)}>Usar predeterminado</button>}
          {saved && <span role="status">Mensaje guardado para el clan.</span>}
          {error && <span role="alert">{error}</span>}
        </div>
      </form>
    </details>
  );
}
