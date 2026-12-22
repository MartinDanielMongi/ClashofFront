import { t } from './i18n.js';
import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './help.css';

export default function Help({ title, children }) {
  const trigger = useRef(null);
  const preview = useRef(null);
  const dialog = useRef(null);
  const timer = useRef(null);
  const [hovered, setHovered] = useState(false);
  const titleId = useId();
  const previewId = useId();
  const content = typeof children === 'string' ? <p>{children}</p> : children;

  function dismiss() {
    clearTimeout(timer.current);
    setHovered(false);
  }

  function leave() {
    clearTimeout(timer.current);
    // Permitir cruzar el espacio entre el botón y la ayuda sin cerrarla.
    timer.current = setTimeout(dismiss, 180);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!hovered) return;
    const box = preview.current;
    const button = trigger.current.getBoundingClientRect();
    const gap = 8;
    const edge = 12;
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    const right = button.right + gap;
    const left = button.left - gap - box.offsetWidth;
    let x = right + box.offsetWidth <= width - edge ? right : left;
    let y = button.top + (button.height - box.offsetHeight) / 2;
    if (x < edge) {
      // Si no entra a los lados, usar el espacio libre arriba o abajo.
      x = Math.max(edge, Math.min(button.left, width - box.offsetWidth - edge));
      const above = button.top - gap - edge;
      const below = height - button.bottom - gap - edge;
      box.style.maxHeight = Math.max(above, below) + 'px';
      y = below >= above ? button.bottom + gap : button.top - gap - box.offsetHeight;
    }
    box.style.left = x + 'px';
    box.style.top = Math.max(edge, Math.min(y, height - box.offsetHeight - edge)) + 'px';

    function onKey(event) {
      if (event.key === 'Escape') dismiss();
    }
    function onScroll(event) {
      if (!box.contains(event.target)) dismiss();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [hovered]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="help-button"
        aria-label={t('Ayuda sobre ') + title}
        aria-describedby={hovered ? previewId : undefined}
        aria-haspopup="dialog"
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setHovered(true), 150);
        }}
        onPointerLeave={leave}
        onClick={() => {
          dismiss();
          dialog.current.showModal();
        }}
      >
        ?
      </button>
      {hovered && createPortal(
        <div
          ref={preview}
          id={previewId}
          role="tooltip"
          className="help-preview help-content"
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={leave}
        >
          <strong>{title}</strong>
          {content}
        </div>,
        trigger.current.closest('dialog') ?? document.body,
      )}
      {createPortal(
        <dialog
          className="help-dialog"
          ref={dialog}
          aria-labelledby={titleId}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
        >
          <div className="help-content">
            <div className="help-heading">
              <h2 id={titleId}>{title}</h2>
              <button type="button" aria-label={t("Cerrar ayuda")} onClick={() => dialog.current.close()}>
                ×
              </button>
            </div>
            {content}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}

export function HelpHeading({ title, level: Heading = 'h2', children }) {
  return (
    <div className="help-heading">
      <Heading>{title}</Heading>
      <Help title={title}>{children}</Help>
    </div>
  );
}
