import React from 'react';
import './overview-section.css';

export default function OverviewSection({
  id,
  title,
  meta,
  enabled = true,
  initiallyOpen = false,
  panel,
  action,
  children,
}) {
  if (!enabled) {
    if (!panel) return children;
    return (
      <section className={'panel ' + panel} aria-label={title}>
        <div className="panel-title">
          <h3>{title}</h3>
          {action}
        </div>
        {children}
      </section>
    );
  }

  return (
    <details id={id} className="overview-section" open={initiallyOpen}>
      <summary>
        <span className="overview-title">{title}</span>
        {meta && <span className="overview-meta">{meta}</span>}
        <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </summary>
      <div className={panel ? 'panel ' + panel : 'overview-body'}>
        {action && <div className="overview-action">{action}</div>}
        {children}
      </div>
    </details>
  );
}
