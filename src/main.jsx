import React, { useEffect, useState } from 'react';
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
      </span>
    </a>
  );
}

function App() {
  const { user, ready, sessionError, retrySession, actionPending } = useAuth();
  const [loginOpen, setLoginOpen] = useState(actionPending);
  useEffect(() => {
    if (user) setLoginOpen(false);
  }, [user]);
  const needsSetup = user && (!user.emailVerified || !user.playerTag);
  const identity = user ? `${user.id}:${user.emailVerified}:${user.playerTag ?? ''}` : 'guest';
  const initialView = user ? 'account' : 'explore';
  const [navigationState, setNavigationState] = useState({ identity: null, view: 'explore' });
  useEffect(() => setNavigationState({ identity, view: initialView }), [identity, initialView]);
  const selected = navigationState.identity === identity ? navigationState.view : initialView;
  const current = user && (actionPending || (selected === 'clan' && needsSetup)) ? 'account' : selected;
  const setView = (view) => setNavigationState({ identity, view });
  const personal = user?.playerTag && !user.clanTag;
  const items = [
    ...(user
      ? [
          ['account', 'Mi cuenta'],
          ['clan', personal ? '⚑ Mi aldea' : '⚑ Mi clan'],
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
    <div className="layout">
      <aside>
        <Brand />
        <small>MI CENTRO DE MANDO</small>
        {navigation('side-nav')}
        <div className="aside-note">
          TU PRÓXIMA VICTORIA
          <br />
          <strong>
            Empieza con una
            <br />
            buena estrategia.
          </strong>
          <p>
            Conocé a tu clan.
            <br />
            Encontrá su potencial.
          </p>
        </div>
        <footer>
          Proyecto independiente
          <br />
          No afiliado a Supercell
        </footer>
      </aside>
      <main>
        <header>
          <Brand />
          <span className="section-name">
            {current === 'clan'
              ? personal
                ? 'MI ALDEA'
                : 'MI CLAN / VISTA GENERAL'
              : current === 'account'
                ? 'MI CUENTA'
                : 'EXPLORADOR / VISTA GENERAL'}
          </span>
          {user ? (
            <span className="status">● &nbsp; Sesión activa</span>
          ) : (
            <button
              className="login-trigger"
              aria-haspopup="dialog"
              disabled={!ready}
              onClick={() => setLoginOpen(true)}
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
        <div hidden={!!user && current !== 'account'}>
          {ready && user && current === 'account' && !needsSetup && !actionPending && (
            <AccountHome key={identity} />
          )}
          <Account open={loginOpen} onClose={() => setLoginOpen(false)} onReset={() => setLoginOpen(true)} />
        </div>
        {ready && current === 'clan' && user && !needsSetup && !actionPending && (
          <ClanDashboard key={user.id + ':' + user.playerTag} openAccount={() => setView('account')} />
        )}
        {ready && current === 'explore' && <Explorer />}
        <div className="footnote">
          DARK OF CLANS <span>Tu estrategia, un paso adelante.</span>
        </div>
      </main>
    </div>
  );
}
createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <App />
  </AuthProvider>,
);
