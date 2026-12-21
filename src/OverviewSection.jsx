import React from 'react';
import Help, { HelpHeading } from './Help.jsx';
import './overview-section.css';

export default function OverviewSection({
  id,
  title,
  help,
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
          {help ? <HelpHeading title={title} level="h3">{help}</HelpHeading> : <h3>{title}</h3>}
          {action}
        </div>
        {children}
      </section>
    );
  }

  const section = (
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
  if (!help) return section;
  return (
    <div className="overview-with-help">
      <Help title={title}>{help}</Help>
      {section}
    </div>
  );
}
