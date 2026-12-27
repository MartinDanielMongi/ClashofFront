import { t, getLanguage, setLanguage, subscribeLanguage } from './i18n.js';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from './auth.jsx';
import Account from './Account.jsx';
import { useSignupInvite } from './SignupInvite.jsx';
import AccountHome from './AccountHome.jsx';
import ClanDashboard from './ClanDashboard.jsx';
import Explorer from './Explorer.jsx';
import './style.css';
import './language.css';
import './site-usage.css';

const SiteUsage = React.lazy(() => import('./SiteUsage.jsx'));

function LanguagePicker({ language }) {
  return (
    <label className="language-picker">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <circle cx="12" cy="12" r="9.5" />
        <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
        <path d="M2.5 12h19" />
      </svg>
      <span aria-hidden="true">{language.toUpperCase()}</span>
      <select aria-label={t('Idioma')} value={language} onChange={event => setLanguage(event.target.value)}>
        <option lang="es" value="es">Español</option>
        <option lang="en" value="en">English</option>
      </select>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="m3 6 5 5 5-5" />
      </svg>
    </label>
  );
}

function Brand() {
  return (
    <a className="brand" href="/">
      <span className="brand-logo">
        <img src="/dark-of-clans.png" alt="" width="1563" height="1563" />
      </span>
      <span className="brand-name">
        Dark <em>of</em> Clans
        <span className="brand-game">{t("Para Clash of Clans")}</span>
      </span>
    </a>
  );
}

function App() {
  const language = useSyncExternalStore(subscribeLanguage, getLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t('Dark of Clans · Aldeas y clanes de Clash of Clans');
  }, [language]);
  const disclaimer = (
    <div className="disclaimer">
      <span>{t('Sitio no oficial, sin respaldo de Supercell.')}</span>
      <a href={language === 'es' ? 'https://supercell.com/en/fan-content-policy/es/' : 'https://supercell.com/en/fan-content-policy/'}
        target="_blank" rel="noreferrer">{t('Política para fans')}</a>
      <div>
        <a href="https://github.com/ClashKingInc/ClashKingAssets/tree/996a639ec887560bead815f76bc3942d1c931930"
          target="_blank" rel="noreferrer">ClashKing Assets</a>
        {' · '}
        <a href="/ClashKing-LICENSE.txt" target="_blank" rel="noreferrer"
          aria-label={t('Licencia de ClashKing Assets')}>GPLv3</a>
      </div>
    </div>
  );
  const { user, ready, sessionError, retrySession, actionPending } = useAuth();
  const [dialog, setDialog] = useState(actionPending ? 'login' : null);
  const [linkTag, setLinkTag] = useState('');
  const accountId = user?.id;
  const linked = !!user?.playerTag;
  // El enlace de verificación de correo puede abrirse en otra pestaña.
  // Solo se recuerda el tag público elegido, asociado a la cuenta.
  useEffect(() => {
    if (!accountId) return;
    const key = 'dark-of-clans.link.' + accountId;
    if (linked) setLinkTag('');
    try {
      if (linked) localStorage.removeItem(key);
      else if (linkTag) localStorage.setItem(key, JSON.stringify({ tag: linkTag, until: Date.now() + 3600000 }));
      else {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved?.until > Date.now() && /^#[0289PYLQGRJCUV]{3,15}$/.test(saved.tag)) setLinkTag(saved.tag);
        else localStorage.removeItem(key);
      }
    } catch { /* La selección también funciona sin almacenamiento local. */ }
  }, [accountId, linked, linkTag]);
  function clearLink() {
    setLinkTag('');
    try { localStorage.removeItem('dark-of-clans.link.' + accountId); } catch {}
  }
  const openLogin = () => setDialog('login');
  useEffect(() => {
    if (ready && ((user && dialog === 'login') || (!user && dialog === 'settings'))) setDialog(null);
  }, [ready, user, dialog]);
  const needsSetup = user && (!user.emailVerified || !user.playerTag);
  const hasSettings = !!user && !needsSetup && !actionPending;
  const openSettings = () => setDialog('settings');
  const settingsButton = hasSettings && (
    <button
      type="button"
      className="settings-trigger"
      aria-label={t("Ajustes de cuenta")}
      title={t("Ajustes de cuenta")}
      aria-haspopup="dialog"
      onClick={openSettings}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M10 2h4l.6 2.6 1.6.9 2.6-.8 2 3.5-2 1.9v3.8l2 1.9-2 3.5-2.6-.8-1.6.9L14 22h-4l-.6-2.6-1.6-.9-2.6.8-2-3.5 2-1.9v-3.8l-2-1.9 2-3.5 2.6.8 1.6-.9Z" />
        <circle cx="12" cy="12" r="3.4" />
      </svg>
      <span>{t("Ajustes")}</span>
    </button>
  );
  const identity = user ? `${user.id}:${user.emailVerified}:${user.playerTag ?? ''}` : 'guest';
  const initialView = user ? 'account' : 'explore';
  const [navigationState, setNavigationState] = useState({ identity: null, view: 'explore' });
  useEffect(() => setNavigationState({ identity, view: initialView }), [identity, initialView]);
  const selected = navigationState.identity === identity ? navigationState.view : initialView;
  const clanNeedsSetup = selected === 'clan' && needsSetup;
  const canViewUsage = user?.isSiteAdmin === true;
  const current = selected === 'usage' && !canViewUsage ? initialView
    : user && (actionPending || clanNeedsSetup) ? 'account' : selected;
  const skipInvite = useSignupInvite({
    ready, blocked: Boolean(user || sessionError || actionPending || dialog || current !== 'explore'), setDialog,
  });
  const setupNotice = useRef(null);
  useEffect(() => {
    if (clanNeedsSetup) setupNotice.current?.focus();
  }, [clanNeedsSetup, navigationState]);
  const setView = (view) => setNavigationState({ identity, view });
  const items = [
    ...(user
      ? [
          ['account', t('Mi aldea')],
          ['clan', t('⚑ Mi clan')],
        ]
      : []),
    ['explore', t('◈ Explorador')],
    ...(canViewUsage ? [['usage', t('Estadísticas')]] : []),
  ];
  function navigation(className) {
    return (
      <nav
        className={className}
        aria-label={className === 'side-nav' ? t('Navegación principal') : t('Navegación móvil')}
      >
        {items.map(([value, label]) => (
          <button
            key={value}
            className={'nav ' + (current === value ? 'active' : '') + (value === 'usage' ? ' usage-nav' : '')}
            title={value === 'usage' ? label : undefined}
            aria-current={current === value ? 'page' : undefined}
            onClick={() => setView(value)}
          >
            {value === 'usage' ? <>
              <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 3v14h14M7 13V9m4 4V4m4 9V7"/>
              </svg>
              <span>{label}</span>
            </> : label}
          </button>
        ))}
      </nav>
    );
  }
  return (
    <div className="layout" data-view={current}>
      <aside>
        <Brand />
        {navigation('side-nav')}
        <footer>
          <LanguagePicker language={language} />
          {settingsButton}
          {disclaimer}
        </footer>
      </aside>
      <main>
        <header className={user ? 'signed-in' : undefined}>
          <Brand />
          <LanguagePicker language={language} />
          {user ? (
            settingsButton
          ) : (
            <button
              className="login-trigger"
              aria-haspopup="dialog"
              disabled={!ready}
              onClick={openLogin}
            >
              {t("Iniciar sesión")}
            </button>
          )}
        </header>
        {user && navigation('mobile-nav')}
        {sessionError && (
          <section className="panel session-error">
            <p role="alert" className="error">
              {t(sessionError)}
            </p>
            <button onClick={retrySession}>{t("Reintentar sesión")}</button>
          </section>
        )}
        <div>
          {clanNeedsSetup && (
            <div className="setup-notice" ref={setupNotice} tabIndex={-1}>
              <span role="alert">
                {user.emailVerified
                  ? t('Para entrar a Mi clan, vinculá tu aldea con el tag del jugador y el token del juego.')
                  : t('Para entrar a Mi clan, primero verificá tu correo y después vinculá tu aldea.')}
              </span>
              <button type="button" aria-label={t("Cerrar aviso")} onClick={() => setView('account')}>
                ×
              </button>
            </div>
          )}
          {ready && hasSettings && current === 'account' && (
            <AccountHome key={identity} />
          )}
          <Account
            linkTag={linkTag}
            clearLink={clearLink}
            active={current === 'account'}
            settings={hasSettings}
            open={user ? hasSettings && dialog === 'settings' : dialog === 'login' || dialog === 'invite'}
            invite={dialog === 'invite'}
            onClose={() => { setDialog(null); if (!user) clearLink(); }}
            onOpenLogin={openLogin}
          />
        </div>
        {ready && current === 'clan' && user && !needsSetup && !actionPending && (
          <ClanDashboard
            key={user.id + ':' + user.playerTag}
            openAccount={() => setView('account')}
            openSettings={openSettings}
          />
        )}
        {ready && current === 'explore' && <Explorer onSearchStart={skipInvite} onLink={tag => {
          setLinkTag(tag);
          if (user) setView('account');
          else openLogin();
        }} />}
        {ready && canViewUsage && current === 'usage' && (
          <React.Suspense fallback={<p role="status">{t('Cargando…')}</p>}>
            <SiteUsage key={user.id} />
          </React.Suspense>
        )}
        {disclaimer}
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
);
