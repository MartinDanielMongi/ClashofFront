import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { t } from './i18n.js';
import './admin-verification.css';

export default function AdminVerification({ challenge, onCode, cancel, busy }) {
  const [recover, setRecover] = useState(false);
  const { setup, step } = challenge;
  const email = step === 'email';
  const recovery = !setup && recover;
  const length = email ? 8 : recovery ? 20 : 6;
  const submit = event => {
    event.preventDefault();
    const input = event.currentTarget.elements.code;
    onCode(input.value.trim());
    input.value = '';
  };
  return <>
    {setup ? <div className="authenticator-setup">
      <p>{t('Escaneá el QR con Google Authenticator o Microsoft Authenticator.')}</p>
      <QRCodeSVG value={setup.uri} marginSize={4} size={184} role="img" aria-label={t('QR del autenticador')} />
      <details>
        <summary>{t('Ingresar la clave manualmente')}</summary>
        <code>{setup.secret}</code>
      </details>
      <h4>{t('Códigos de recuperación')}</h4>
      <p>{t('Guardalos fuera de la web. Si perdés el teléfono, cada código permite configurar otro autenticador una sola vez.')}</p>
      <div className="recovery-codes">{setup.codes.map(code => <code key={code}>{code}</code>)}</div>
    </div> : <p>{email
      ? t('Te enviamos un código de 8 dígitos al correo de administrador. Vence en 10 minutos.')
      : recovery ? t('Usá un código de recuperación para configurar otro autenticador.')
        : t('Ingresá los 6 dígitos de tu aplicación de autenticación.')}</p>}
    <form key={step + recovery} onSubmit={submit}>
      {setup && <label className="codes-saved">
        <input type="checkbox" required />{t('Guardé mis códigos de recuperación')}
      </label>}
      <label>
        {email ? t('Código del correo') : recovery ? t('Código de recuperación') : t('Código del autenticador')}
        <input name="code" type="text" inputMode={recovery ? 'text' : 'numeric'}
          autoComplete="one-time-code" autoCapitalize="none" spellCheck="false"
          minLength={length} maxLength={length} pattern={recovery ? '[0-9a-fA-F]{20}' : '[0-9]{' + length + '}'}
          required autoFocus={!setup} />
      </label>
      <button disabled={busy}>{busy ? t('Procesando…') : setup ? t('Activar e ingresar') : t('Continuar')}</button>
    </form>
    {!setup && !email && <button disabled={busy} onClick={() => setRecover(v => !v)}>
      {recovery ? t('Usar el autenticador') : t('Usar un código de recuperación')}
    </button>}
    <div className="login-switch"><button disabled={busy} onClick={cancel}>{t('Volver a iniciar sesión')}</button></div>
  </>;
}
