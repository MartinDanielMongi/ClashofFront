import React, { useEffect, useRef } from 'react';
import { t } from './i18n.js';
import './signup-invite.css';

const nextInviteKey = 'dark-of-clans.next-signup-invite';
const week = 7 * 24 * 60 * 60 * 1000;

export function useSignupInvite({ ready, blocked, setDialog }) {
  const skipped = useRef(false);
  useEffect(() => {
    // No interrumpir una búsqueda ni invitar después de cerrar sesión u otro diálogo.
    if (blocked) skipped.current = true;
    if (!ready || skipped.current) return;
    const timer = setTimeout(() => {
      if (skipped.current || document.hidden) return;
      try {
        if (Number(localStorage.getItem(nextInviteKey)) > Date.now()) return;
        localStorage.setItem(nextInviteKey, String(Date.now() + week));
      } catch {
        // Sin almacenamiento, la invitación sigue siendo opcional en esta visita.
      }
      setDialog(current => current ?? 'invite');
    }, 2500);
    return () => clearTimeout(timer);
  }, [ready, blocked, setDialog]);
  return () => { skipped.current = true; };
}

export default function SignupInvite({ onDismiss, onChoose }) {
  const benefits = [
    [t('Entrá a tu aldea sin buscar el tag.'), 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z'],
    [t('Programá alertas para tus constructores.'), 'M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 21h4'],
    [t('Seguí los ataques y las guerras de tu clan.'), 'M12 3 4 6v6c0 4 4 8 8 10 4-2 8-6 8-10V6ZM9 12l2 2 4-5'],
  ];
  return (
    <section className="signup-invite">
      <button className="close-login" aria-label={t('Cerrar')} onClick={onDismiss}>×</button>
      <h3 id="account-title" tabIndex={-1}>{t('Creá tu perfil gratis')}</h3>
      <ul>
        {benefits.map(([label, path]) => (
          <li key={path}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={path} />
            </svg>
            {label}
          </li>
        ))}
      </ul>
      <button className="invite-register" onClick={() => onChoose('register')}>{t('Crear cuenta')}</button>
      <button className="invite-skip" onClick={onDismiss}>{t('Seguir explorando')}</button>
      <div className="login-switch">
        {t('¿Ya tenés cuenta?')} <button onClick={() => onChoose('login')}>{t('Iniciar sesión')}</button>
      </div>
    </section>
  );
}
