import { t } from './i18n.js';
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
    pendientes: sample?.attacksLeft ?? (sample?.kind === 'cwl' ? 1 : 2),
    guerra: sample?.kind === 'cwl'
      ? (sample.round ? 'la ronda ' + sample.round + ' de CWL' : 'la ronda de CWL')
      : 'la guerra normal',
  };
  const previewText = text.trim() === template.defaultText && sample?.attacksUsed > 0
    ? template.partialText : text;
  const preview = previewText.replace(/\{(jugador|clan|rival|tiempo|guerra|pendientes)\}/g, (_, key) => fields[key]);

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
        {t("Mensaje de WhatsApp")}
        <small>{changed ? t('Sin guardar') : template.text === template.defaultText ? t('Predeterminado') : t('Personalizado')}</small>
      </summary>
      <form onSubmit={save}>
        <div>
          <label htmlFor="reminder-message">{t("Plantilla compartida del clan")}</label>
          <textarea id="reminder-message" ref={input} rows={5} required disabled={saving}
            maxLength={template.maxLength} value={text} onChange={event => edit(event.target.value)} />
          <div className="template-fields">
            {Object.keys(fields).map(key => (
              <button type="button" key={key} disabled={saving} onClick={() => insert(key)}
                aria-label={t('Insertar ') + t(key)}>{'{' + key + '}'}</button>
            ))}
            <small>{text.length} / {template.maxLength}</small>
          </div>
        </div>
        <div>
          <span>{t("Vista previa")}{!sample && t(' de ejemplo')}</span>
          <div className="template-preview">{preview.trim() || t('Escribí un mensaje para ver cómo queda.')}</div>
        </div>
        <div className="template-actions">
          <button type="submit" disabled={busy || saving || !changed || !text.trim()}>
            {saving ? t('Guardando…') : t('Guardar mensaje')}
          </button>
          {changed && <button type="button" className="text-button" disabled={saving} onClick={() => edit(null)}>{t("Cancelar")}</button>}
          {text !== template.defaultText && <button type="button" className="text-button" disabled={saving}
            onClick={() => edit(template.defaultText)}>{t("Usar predeterminado")}</button>}
          {saved && <span role="status">{t("Mensaje guardado para el clan.")}</span>}
          {error && <span role="alert">{t(error)}</span>}
        </div>
      </form>
    </details>
  );
}
