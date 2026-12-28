import { t } from './i18n.js';
import { request, useAuth } from './auth.jsx';
import { LinkPreview, LinkGuide } from './VillageLink.jsx';
import SignupInvite from './SignupInvite.jsx';
import React, { useEffect, useRef, useState } from 'react';

const AdminVerification = React.lazy(() => import('./AdminVerification.jsx'));

function actionToken(name) {
  return (
    new URLSearchParams(location.hash.slice(1)).get(name) || new URLSearchParams(location.search).get(name) || ''
  );
}

// Chrome puede ignorar autocomplete="off" cuando detecta credenciales guardadas.
function clearAutofill(input) {
  if (!input.matches(':is(:autofill, :-webkit-autofill)')) return false;
  input.value = '';
  return true;
}

function formatPlayerTag(event) {
  const input = event.currentTarget;
  if (clearAutofill(input)) return;
  const raw = input.value;
  const tag = raw.trim().toUpperCase();
  const formatted = tag ? '#' + tag.replace(/^#+/, '') : '';
  if (formatted !== raw) {
    const caret = Math.max(1, input.selectionStart + formatted.length - raw.length);
    input.value = formatted;
    input.setSelectionRange(caret, caret);
  }
  input.setCustomValidity('');
}

export default function Account({ open, invite, onClose, onOpenLogin, active, settings, linkTag, clearLink }) {
  const dialog = useRef(null);
  const setup = useRef(null);
  const linkForm = useRef(null);
  const startLink = () => {
    const form = linkForm.current;
    const target = form ? (form.elements.playerTag.value ? form.elements.gameToken : form.elements.playerTag) : setup.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'center' });
  };
  const { user, setUser, ready, setActionPending } = useAuth();
  useEffect(() => {
    if (linkTag && active && user?.emailVerified && !user.playerTag && linkForm.current) startLink();
  }, [linkTag, active, user?.emailVerified, user?.playerTag]);
  const [mode, setMode] = useState('login');
  const [mfa, setMfa] = useState(null);
  const [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const [clan, setClan] = useState(null),
    [note, setNote] = useState('');
  const [verification, setVerification] = useState(() => actionToken('verifyEmail'));
  const [resetToken, setResetToken] = useState(() => actionToken('resetPassword'));
  useEffect(() => {
    const url = new URL(location.href);
    if (actionToken('verifyEmail') || actionToken('resetPassword')) {
      url.searchParams.delete('verifyEmail');
      url.searchParams.delete('resetPassword');
      url.hash = '';
      history.replaceState(null, '', url.pathname + url.search);
    }
  }, []);
  useEffect(
    () => setActionPending(Boolean(resetToken || verification || mode === 'forgot')),
    [resetToken, verification, mode, setActionPending],
  );
  useEffect(() => {
    const node = dialog.current;
    if (!node || !ready || !open) return;
    if (settings) {
      setMessage('');
      setError('');
    }
    node.showModal();
    return () => node.close();
  }, [open, ready, settings]);
  useEffect(() => {
    if (open && ready && !settings) dialog.current?.querySelector(invite ? 'h3' : 'input')?.focus();
  }, [open, ready, settings, invite]);
  function dismiss() {
    if (busy && mfa) return;
    dialog.current?.querySelector('form')?.reset();
    switchMode('login');
    onClose();
  }
  async function run(fn) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function switchMode(next) {
    setMfa(null);
    setMode(next);
    setError('');
    setMessage('');
  }
  async function authenticate(event) {
    event.preventDefault();
    const form = event.currentTarget,
      fields = new FormData(form);
    await run(async () => {
      const result = await request(mode, { email: fields.get('email'), password: fields.get('password') });
      form.reset();
      if (result.mfa) {
        if (dialog.current?.open) setMfa(result.mfa);
        return;
      }
      setUser(result.user);
      setMessage(result.message || 'Sesión iniciada.');
    });
  }
  function verifyFactor(code) {
    run(async () => {
      try {
        const result = await request('mfa', { challenge: mfa.challenge, code });
        if (result.setup) {
          setMfa({ ...mfa, step: 'setup', setup: result.setup });
          return;
        }
        setMfa(null);
        setUser(result.user);
      } catch (e) {
        if (e.status === 410) setMfa(null);
        throw e;
      }
    });
  }
  function forgot(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email');
    run(async () => setMessage((await request('forgot-password', { email })).message));
  }
  function reset(event) {
    event.preventDefault();
    const form = event.currentTarget,
      fields = new FormData(form);
    if (fields.get('password') !== fields.get('confirmation')) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    run(async () => {
      const result = await request('reset-password', { token: resetToken, password: fields.get('password') });
      form.reset();
      setResetToken('');
      setVerification('');
      setUser(null);
      onOpenLogin();
      setClan(null);
      setNote('');
      setMode('login');
      setMessage(result.message);
    });
  }
  const logout = user && !resetToken && (
    <button
      type="button"
      className="logout-button"
      disabled={busy}
      onClick={() =>
        run(async () => {
          await request('logout', {});
          clearLink();
          setUser(null);
          setClan(null);
          setNote('');
        })
      }
    >
      {t("Cerrar sesión")}
    </button>
  );
  const content = (
    <section className="panel account" ref={setup} tabIndex={-1}>
      <div className="panel-title">
        <h3 id="account-title" tabIndex={-1}>
          {resetToken
            ? t('Crear nueva contraseña')
            : mfa ? t('Verificación en dos pasos')
            : user
              ? user.playerTag
                ? t('Ajustes de cuenta')
                : t('Vincular aldea')
              : mode === 'forgot'
                ? t('Recuperar contraseña')
                : mode === 'register'
                  ? t('Crear cuenta')
                  : t('Iniciar sesión')}
        </h3>
        {!user || settings ? (
          <button className="close-login" aria-label={t("Cerrar")} onClick={dismiss}>
            ×
          </button>
        ) : (
          logout
        )}
      </div>
      {!user && linkTag && !resetToken && mode !== 'forgot' &&
        <p className="gold">{t('Vincular aldea')} · {linkTag}</p>}
      {!ready ? (
        <p>{t("Cargando cuenta…")}</p>
      ) : resetToken ? (
        <>
          <p>
            {t("Elegí una contraseña de 12 a 128 caracteres. Al guardarla cerraremos todas tus sesiones anteriores.")}
          </p>
          <form onSubmit={reset}>
            <label>
              {t("Nueva contraseña")}
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
            </label>
            <label>
              {t("Repetir nueva contraseña")}
              <input
                name="confirmation"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
              />
            </label>
            <button disabled={busy}>{busy ? t('Guardando…') : t('Guardar contraseña')}</button>
          </form>
          <button
            disabled={busy}
            onClick={() => {
              setResetToken('');
              switchMode('forgot');
            }}
          >
            {t("Solicitar otro enlace")}
          </button>
        </>
      ) : mfa ? (
        <React.Suspense fallback={<p>{t('Cargando…')}</p>}>
          <AdminVerification challenge={mfa} busy={busy} onCode={verifyFactor} cancel={() => switchMode('login')} />
        </React.Suspense>
      ) : !user || mode === 'forgot' ? (
        <>
          {mode === 'forgot' ? (
            <>
              <p>{t("Ingresá el email de tu cuenta. Te enviaremos un enlace que vence en 20 minutos.")}</p>
              <form onSubmit={forgot}>
                <label>
                  Email
                  <input name="email" type="email" autoComplete="email" maxLength={254} required />
                </label>
                <button disabled={busy}>{busy ? t('Enviando…') : t('Enviar enlace')}</button>
              </form>
              <button disabled={busy} onClick={() => switchMode('login')}>
                {t("Volver a iniciar sesión")}
              </button>
            </>
          ) : (
            <>
              <form onSubmit={authenticate} key={mode}>
                <label>
                  Email
                  <input name="email" type="email" autoComplete="email" maxLength={254} required />
                </label>
                <label>
                  {t("Contraseña")}
                  <input
                    name="password"
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'register' ? 12 : undefined}
                    maxLength={128}
                    required
                  />
                </label>
                <button disabled={busy}>
                  {busy ? t('Procesando…') : mode === 'login' ? t('Ingresar') : t('Crear cuenta')}
                </button>
              </form>
              {mode === 'register' ? (
                <p>
                  {t("Usá una contraseña de al menos 12 caracteres. Te enviaremos un enlace para verificar tu correo.")}
                </p>
              ) : (
                <button disabled={busy} onClick={() => switchMode('forgot')}>
                  {t("Olvidé mi contraseña")}
                </button>
              )}
              <div className="login-switch">
                {mode === 'login' ? t('¿Todavía no tenés cuenta?') : t('¿Ya tenés cuenta?')}{' '}
                <button disabled={busy} onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                  {mode === 'login' ? t('Registrarme') : t('Iniciar sesión')}
                </button>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          {settings ? (
            <dl className="settings-info">
              <dt>{t("Correo verificado")}</dt>
              <dd>{user.email}</dd>
              <dt>{t("Jugador vinculado")}</dt>
              <dd className="gold">{user.playerTag}</dd>
            </dl>
          ) : (
            <p>
              {user.email} · {user.emailVerified ? t('Correo verificado') : t('Correo pendiente de verificación')}
            </p>
          )}
          {user.emailVerified && verification && (
            <button
              disabled={busy}
              onClick={() => {
                setVerification('');
                setMessage('Tu correo ya está verificado.');
              }}
            >
              {t("Continuar al panel")}
            </button>
          )}
          {!user.emailVerified ? (
            <>
              <p>
                {t("Revisá tu correo y abrí el enlace. Si cambiaste de navegador, iniciá sesión con esta cuenta antes de confirmar.")}
              </p>
              {verification && (
                <button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const result = await request('verify-email', { token: verification });
                      setUser(result.user);
                      setVerification('');
                      if (result.loginRequired) {
                        switchMode('login');
                        onOpenLogin();
                        setMessage('Correo verificado. Iniciá sesión para configurar el autenticador.');
                      } else setMessage('Correo verificado.');
                    })
                  }
                >
                  {t("Confirmar mi correo")}
                </button>
              )}
              <button
                disabled={busy}
                onClick={() => run(async () => setMessage((await request('resend-email', {})).message))}
              >
                {t("Reenviar correo")}
              </button>
            </>
          ) : (
            <>
              {!settings && user.playerTag && <p>{t("Jugador vinculado:")} {user.playerTag}</p>}
              {!user.playerTag && <LinkGuide />}
              {!user.playerTag && (
                <form
                  key={user.id + linkTag}
                  ref={linkForm}
                  name="linkVillage"
                  autoComplete="off"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const { playerTag, gameToken } = event.currentTarget.elements;
                    const tagAutofilled = clearAutofill(playerTag);
                    const tokenAutofilled = clearAutofill(gameToken);
                    if (tagAutofilled || tokenAutofilled) {
                      setError('Ingresá el tag y el token del juego sin usar las credenciales guardadas.');
                      return;
                    }
                    run(async () => {
                      try {
                        const result = await request('link-player', {
                          tag: playerTag.value,
                          token: gameToken.value,
                        });
                        clearLink();
                        setUser(result.user);
                        setMessage('Aldea verificada. Ya podés entrar a tu panel.');
                      } finally {
                        gameToken.value = '';
                      }
                    });
                  }}
                >
                  <label>
                    {t("Tag del jugador")}
                    <input
                      name="playerTag"
                      defaultValue={linkTag}
                      placeholder="#2P8YQ9LG"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      required
                      maxLength={16}
                      pattern="#[0289PYLQGRJCUV]{3,15}"
                      onInput={formatPlayerTag}
                      onInvalid={(event) =>
                        event.currentTarget.setCustomValidity(t('Ingresá el tag de tu perfil, por ejemplo #2P8YQ9LG.'))
                      }
                    />
                  </label>
                  <label>
                    {t("Token del juego")}
                    <input
                      name="gameToken"
                      type="password"
                      autoComplete="one-time-code"
                      placeholder={t("Token de API del juego")}
                      onInput={(event) => clearAutofill(event.currentTarget)}
                      required
                      maxLength={128}
                    />
                  </label>
                  <button disabled={busy}>{busy ? t('Procesando…') : t("Verificar y vincular")}</button>
                </form>
              )}
              {user.playerTag && user.isLeader && (
                <>
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        setClan(null);
                        const result = await request('clan');
                        setClan(result.clan);
                        setNote(result.note);
                      })
                    }
                  >
                    {t("Abrir administración")}
                  </button>
                  {clan && clan.tag === user.clanTag && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        run(async () => {
                          await request('clan', { note, clanTag: clan.tag }, 'PUT');
                          setMessage('Nota guardada.');
                        });
                      }}
                    >
                      <h3>
                        {clan.name} · {clan.tag}
                      </h3>
                      <label>
                        {t("Nota interna del clan")}
                        <textarea
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          maxLength={2000}
                        />
                      </label>
                      <button disabled={busy}>{t("Guardar nota")}</button>
                      <p>
                        {t("Se comprueba tu liderazgo con Supercell al abrir y guardar. Esta nota se guarda en la app.")}
                      </p>
                    </form>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {t(error)}
        </p>
      )}
      {message && <p role="status">{t(message)}</p>}
      {settings && <div className="settings-footer">{logout}</div>}
    </section>
  );
  if (user && !settings) return active ? <>
    {!resetToken && !verification && !user.playerTag && mode !== 'forgot' &&
      <LinkPreview verified={user.emailVerified} onStart={startLink} />}
    {content}
  </> : null;
  return (
    <dialog
      className={settings ? 'login-modal settings-modal' : 'login-modal'}
      ref={dialog}
      aria-labelledby="account-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      {open && (invite ? (
        <SignupInvite onDismiss={dismiss} onChoose={next => {
          switchMode(next);
          onOpenLogin();
        }} />
      ) : content)}
    </dialog>
  );
}
