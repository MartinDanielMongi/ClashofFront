import ClanTools, { ToolNav } from './ClanTools.jsx';
import Reminders from './Reminders.jsx';
import History from './History.jsx';
import React, { useCallback, useEffect, useState } from 'react';
import useDashboard from './useDashboard.js';
import ClanOverview from './ClanOverview.jsx';

function openSection(event) {
  const section = document.getElementById(event.currentTarget.hash.slice(1));
  if (section) section.open = true;
}

function Availability({ deadlines, open }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!deadlines.length) return;
    const id = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(id);
  }, [deadlines]);
  const count = deadlines.filter((d) => d <= now).length;
  return count > 0 ? (
    <div role="status" className="reminder-banner has-reminders tool-row">
      <span>
        {count === 1 ? 'Una mejora ya debería haber terminado.' : count + ' mejoras ya deberían haber terminado.'}
      </span>
      <button onClick={open}>Ver alertas</button>
    </div>
  ) : null;
}
export default function ClanDashboard({ openAccount }) {
  const { result, loading, error, version, setVersion, role, deadlines, setDeadlines } = useDashboard();
  const [tab, change] = useState('overview');
  const updateDeadlines = useCallback((alerts) => setDeadlines(alerts.map((a) => a.due)), [setDeadlines]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const historyChanged = useCallback(() => setHistoryVersion((value) => value + 1), []);
  const clan = result?.data;
  const player = result?.player;
  const isLeader = result?.isLeader === true;
  const activeTab = clan ? tab : 'village';
  return (
    <section className="dashboard" aria-label="Panel de jugador">
      <div className="dashboard-heading">
        <div>
          <div className="eyebrow">{clan ? 'MI CLAN' : 'MI ALDEA'}</div>
          <h1>{clan?.name || player?.name || 'Mi panel'}</h1>
          {player && (
            <p>
              {clan && (
                <>
                  {player.name || player.tag} · <strong className="gold">{role}</strong> ·{' '}
                </>
              )}
              {clan ? clan.tag + ' · ' + clan.memberList.length + ' miembros' : player.tag}
            </p>
          )}
        </div>
        <button disabled={loading} onClick={() => setVersion((v) => v + 1)}>
          Actualizar panel
        </button>
      </div>
      {loading && (
        <div className="panel" role="status">
          Cargando tu aldea…
        </div>
      )}
      {error && (
        <section className="panel">
          <h3>No se pudo abrir el panel</h3>
          <p role="alert" className="error">
            {error}
          </p>
          <div className="dashboard-actions">
            <button onClick={() => setVersion((v) => v + 1)}>Reintentar</button>
            <button onClick={openAccount}>Ver mi cuenta</button>
          </div>
        </section>
      )}
      {result && !clan && (
        <>
          <div className="stats">
            {['Ayuntamiento', 'Experiencia', 'Trofeos', 'Estrellas de guerra'].map((label, i) => (
              <article key={label}>
                <small>{label}</small>
                <strong>
                  {[player.townHallLevel, player.expLevel, player.trophies, player.warStars][i] ?? '—'}
                </strong>
              </article>
            ))}
          </div>
          <p className="reminder-banner">
            {result.membershipPending
              ? 'Estamos esperando que el clan confirme tu incorporación. Actualizá el panel en unos minutos.'
              : 'Estás sin clan. Podés gestionar tus mejoras y alertas. Cuando te unas a uno, actualizá el panel para ver sus guerras, bases y premios.'}
          </p>
        </>
      )}
      {clan && <ToolNav tab={tab} change={change} />}
      {clan && activeTab !== 'village' && <Availability deadlines={deadlines} open={() => change('village')} />}
      {result && activeTab !== 'overview' && (
        <ClanTools
          updateDeadlines={updateDeadlines}
          key={activeTab + (clan?.tag ?? player.tag)}
          tab={activeTab}
          clan={clan}
          isLeader={isLeader}
        />
      )}
      {clan && activeTab === 'overview' && (
        <>
          <nav className="dashboard-links" aria-label="Secciones del clan">
            <a href="#clan-overview" onClick={openSection}>Estado actual</a>
            {isLeader && <a href="#clan-reminders" onClick={openSection}>Recordatorios de WhatsApp</a>}
            <a href="#clan-history" onClick={openSection}>Historial y rendimiento</a>
            {isLeader && (
              <button className="admin-entry" onClick={openAccount}>
                Administrar clan
              </button>
            )}
          </nav>
          {isLeader && <Reminders key={'reminders:' + clan.tag} clanTag={clan.tag} />}
          <ClanOverview collapsible result={result} refreshKey={version} onHistoryChange={historyChanged} />
          <History
            key={clan.tag}
            clanTag={clan.tag}
            isLeader={isLeader}
            refreshKey={version + ':' + historyVersion}
          />
        </>
      )}
    </section>
  );
}
