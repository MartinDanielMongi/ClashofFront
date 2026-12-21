import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from './auth.jsx';
import Account from './Account.jsx';
import AccountHome from './AccountHome.jsx';
import ClanDashboard from './ClanDashboard.jsx';
import Explorer from './Explorer.jsx';
import './style.css';

function Brand() {
  return (
    <a className="brand" href="/">
      <span className="brand-logo">
        <img src="/dark-of-clans.png" alt="" width="1563" height="1563" />
      </span>
      <span className="brand-name">
        Dark <em>of</em> Clans
        <span className="brand-game">Para Clash of Clans</span>
      </span>
    </a>
  );
}

function App() {
  const disclaimer = (
    <a className="disclaimer" href="https://supercell.com/en/fan-content-policy/" target="_blank" rel="noreferrer">
      Proyecto independiente <span>No afiliado a Supercell</span>
    </a>
  );
  const { user, ready, sessionError, retrySession, actionPending } = useAuth();
  const [dialog, setDialog] = useState(actionPending ? 'login' : null);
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
      aria-label="Ajustes de cuenta"
      title="Ajustes de cuenta"
      aria-haspopup="dialog"
      onClick={openSettings}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M10 2h4l.6 2.6 1.6.9 2.6-.8 2 3.5-2 1.9v3.8l2 1.9-2 3.5-2.6-.8-1.6.9L14 22h-4l-.6-2.6-1.6-.9-2.6.8-2-3.5 2-1.9v-3.8l-2-1.9 2-3.5 2.6.8 1.6-.9Z" />
        <circle cx="12" cy="12" r="3.4" />
      </svg>
      <span>Ajustes</span>
    </button>
  );
  const identity = user ? `${user.id}:${user.emailVerified}:${user.playerTag ?? ''}` : 'guest';
  const initialView = user ? 'account' : 'explore';
  const [navigationState, setNavigationState] = useState({ identity: null, view: 'explore' });
  useEffect(() => setNavigationState({ identity, view: initialView }), [identity, initialView]);
  const selected = navigationState.identity === identity ? navigationState.view : initialView;
  const clanNeedsSetup = selected === 'clan' && needsSetup;
  const current = user && (actionPending || clanNeedsSetup) ? 'account' : selected;
  const setupNotice = useRef(null);
  useEffect(() => {
    if (clanNeedsSetup) setupNotice.current?.focus();
  }, [clanNeedsSetup, navigationState]);
  const setView = (view) => setNavigationState({ identity, view });
  const items = [
    ...(user
      ? [
          ['account', 'Mi aldea'],
          ['clan', '⚑ Mi clan'],
        ]
      : []),
    ['explore', '◈ Explorador'],
  ];
  function navigation(className) {
    return (
      <nav
        className={className}
        aria-label={className === 'side-nav' ? 'Navegación principal' : 'Navegación móvil'}
      >
        {items.map(([value, label]) => (
          <button
            key={value}
            className={'nav ' + (current === value ? 'active' : '')}
            aria-current={current === value ? 'page' : undefined}
            onClick={() => setView(value)}
          >
            {label}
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
          {settingsButton}
          {disclaimer}
        </footer>
      </aside>
      <main>
        <header className={user ? 'signed-in' : undefined}>
          <Brand />
          {user ? (
            settingsButton
          ) : (
            <button
              className="login-trigger"
              aria-haspopup="dialog"
              disabled={!ready}
              onClick={() => setDialog('login')}
            >
              Iniciar sesión
            </button>
          )}
        </header>
        {user && navigation('mobile-nav')}
        {sessionError && (
          <section className="panel session-error">
            <p role="alert" className="error">
              {sessionError}
            </p>
            <button onClick={retrySession}>Reintentar sesión</button>
          </section>
        )}
        <div>
          {clanNeedsSetup && (
            <div className="setup-notice" ref={setupNotice} tabIndex={-1}>
              <span role="alert">
                {user.emailVerified
                  ? 'Para entrar a Mi clan, vinculá tu aldea con el tag del jugador y el token del juego.'
                  : 'Para entrar a Mi clan, primero verificá tu correo y después vinculá tu aldea.'}
              </span>
              <button type="button" aria-label="Cerrar aviso" onClick={() => setView('account')}>
                ×
              </button>
            </div>
          )}
          {ready && hasSettings && current === 'account' && (
            <AccountHome key={identity} />
          )}
          <Account
            active={current === 'account'}
            settings={hasSettings}
            open={user ? hasSettings && dialog === 'settings' : dialog === 'login'}
            onClose={() => setDialog(null)}
            onReset={() => setDialog('login')}
          />
        </div>
        {ready && current === 'clan' && user && !needsSetup && !actionPending && (
          <ClanDashboard
            key={user.id + ':' + user.playerTag}
            openAccount={() => setView('account')}
            openSettings={openSettings}
          />
        )}
        {ready && current === 'explore' && <Explorer />}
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
