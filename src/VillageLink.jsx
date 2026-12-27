import React, { useRef } from 'react';
import { getLanguage, t } from './i18n.js';
import { Medal } from './VillageStandings.jsx';
import './village-link.css';

export function LinkPreview({ verified, onStart }) {
  return (
    <section className="link-preview">
      <div className="link-art" aria-hidden="true">
        <img src="/village/th-19.webp" alt="" />
        <img src="/village/archer_queen.webp" alt="" />
      </div>
      <div className="link-copy">
        <h2>{t('¿Qué tan fuerte es tu aldea?')}</h2>
        <p>{t('Vinculá tu aldea para ver tu puntuación y conseguir tu primera insignia.')}</p>
        <button type="button" onClick={onStart}>{verified ? t('Descubrir mi rendimiento') : t('Verificar mi correo')}</button>
      </div>
      <div className="link-locked" aria-label={t('Vista previa')}>
        <div className="link-medal"><Medal id="verified" earned={false} />
          <span>{t('Aldea verificada')}</span>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/>
          </svg>
        </div>
        <dl>
          {[[t('Ofensiva'), '??/100'], [t('Defensa'), '??/100'], [t('Tu puesto en el clan'), '#??'], [t('Insignias'), '??']].map(([name, value]) =>
            <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

// Coordenadas en píxeles de la captura original. Se subraya el dato y se señala la acción.
const profile = { width: 1600, height: 738, labelBox: [366, 218, 112, 26], box: [637, 177, 59, 58] };
const token = { width: 1600, height: 738, labelBox: [727, 218, 167, 38], box: [988, 286, 219, 71] };
const screenshots = {
  es: {
    profile: { ...profile, src: '/guide/profile-es.png' },
    settings: { src: '/guide/settings-es.png', width: 1280, height: 590, labelBox: [900, 36, 90, 30], box: [554, 494, 177, 57] },
    token: { ...token, src: '/guide/token-es.png' },
  },
  en: {
    profile: { ...profile, src: '/guide/profile-en.png' },
    settings: { src: '/guide/settings-en.png', width: 1600, height: 738, labelBox: [1125, 45, 112, 38], box: [693, 618, 220, 71] },
    token: { ...token, src: '/guide/token-en.png' },
  },
};

function cutout([x, y, w, h]) {
  return `M${x} ${y}h${w}v${h}h-${w}Z`;
}

function GuideScreenshot({ shot, title, hint }) {
  const dialog = useRef(null);
  const { src, width, height, box: [x, y, w, h] } = shot;
  const [left, top, length, depth] = shot.labelBox;
  const picture = (
    <span className="guide-image" aria-hidden="true">
      <img src={src} width={width} height={height} alt="" />
      <svg className="guide-overlay" viewBox={`0 0 ${width} ${height}`}>
        <path fill="#08101c80" fillRule="evenodd"
          d={cutout([0, 0, width, height]) + cutout(shot.box) + cutout(shot.labelBox)} />
        <path className="guide-underline" d={`M${left} ${top + depth}h${length}`} />
      </svg>
      <span className={'guide-target' + (w < h * 2 ? ' guide-share' : '')} style={{
        left: 100 * x / width + '%', top: 100 * y / height + '%',
        width: 100 * w / width + '%', height: 100 * h / height + '%',
      }} />
    </span>
  );
  return (
    <>
      <button type="button" className="guide-thumbnail" aria-label={t('Ampliar captura de «{}»', title)}
        aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
        {picture}
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10h8M10 6v8"/>
        </svg>
      </button>
      <dialog className="guide-viewer" ref={dialog} aria-label={title}
        onClick={e => { if (e.target === e.currentTarget) dialog.current.close(); }}>
        <div className="guide-viewer-content">
          <div className="guide-viewer-heading">
            <strong>{title}</strong>
            <button type="button" aria-label={t('Cerrar')} onClick={() => dialog.current.close()}>×</button>
          </div>
          {picture}
          <p>{hint}</p>
        </div>
      </dialog>
    </>
  );
}

function GuideDiagram({ symbol, label, detail, from, to }) {
  return (
    <div className="guide-diagram" aria-hidden="true">
      <div className="guide-example">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={symbol} />
        </svg>
        <div>{label}<div className="guide-detail">{detail}</div></div>
      </div>
      <div className="guide-path">
        {from}
        <svg viewBox="0 0 24 16" width="22" height="16" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M1 8h20m-6-6 6 6-6 6" />
        </svg>
        <span>{to}</span>
      </div>
    </div>
  );
}

export function LinkGuide() {
  const shots = screenshots[getLanguage()];
  const steps = [
    {
      shot: shots?.profile,
      title: t('Copiá tu tag'),
      hint: t('Tocá tu nombre arriba a la izquierda. En Mi perfil, buscá el tag que empieza con # debajo de tu nombre. Tocá el ícono de compartir y elegí Copiar.'),
      label: t('Tu perfil'), detail: '#2P8YQ9LG', from: t('Compartir'), to: t('Copiar'),
      symbol: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM3 22a9 7 0 0 1 18 0',
    },
    {
      shot: shots?.settings,
      title: t('Abrí Más ajustes'),
      hint: t('Entrá en Ajustes y tocá Más ajustes al final de la pantalla.'),
      label: t('Ajustes'), detail: t('Al final del menú'), from: t('Ajustes'), to: t('Más ajustes'),
      symbol: 'M3 5h4m4 0h10M3 12h11m4 0h3M3 19h4m4 0h10M7 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
      shortcut: true,
    },
    {
      shot: shots?.token,
      title: t('Copiá el token'),
      hint: t('En Código API, tocá Mostrar y después Copiar. Pegá ese código en Token del juego. El botón de Exportación de datos copia el JSON de tu aldea.'),
      label: t('Token de API'), detail: '•••• ••••', from: t('Mostrar'), to: t('Copiar'),
      symbol: 'M12 3l9 4v5q0 6-9 10-9-4-9-10V7ZM8 12l3 3 5-6',
    },
  ];
  return (
    <div className="link-guide">
      <ol>
        {steps.map(({ title, hint, shortcut, shot, ...diagram }, i) => (
          <li key={title}>
            <strong><b>{i + 1}</b>{title}</strong>
            {shot ? <GuideScreenshot shot={shot} title={title} hint={hint} /> : <GuideDiagram {...diagram} />}
            <span>{hint}</span>
            {shortcut && <a href="https://link.clashofclans.com/?action=OpenMoreSettings" target="_blank" rel="noreferrer">{t('Abrir en Clash of Clans')} ↗</a>}
          </li>
        ))}
      </ol>
      <p>{t('Usamos el token solo para confirmar con Supercell que la aldea es tuya. No lo guardamos. Nunca ingreses tu contraseña ni el código de Supercell ID.')}</p>
    </div>
  );
}
