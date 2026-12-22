import { t } from './i18n.js';
import ClanTools, { ToolNav } from './ClanTools.jsx';
import History from './History.jsx';
import React, { useCallback, useState } from 'react';
import useDashboard from './useDashboard.js';
import ClanOverview from './ClanOverview.jsx';
import Formation from './Formation.jsx';

export default function ClanDashboard({ openAccount, openSettings }) {
  const { result, loading, error, version, setVersion, role } = useDashboard();
  const [tab, change] = useState('overview');
  const [historyVersion, setHistoryVersion] = useState(0);
  const historyChanged = useCallback(() => setHistoryVersion((value) => value + 1), []);
  const refreshAccess = useCallback(() => {
    change('overview');
    setVersion((value) => value + 1);
  }, [setVersion]);
  const clan = result?.data;
  const player = result?.player;
  const isLeader = result?.isLeader === true;
  const canPlan = result?.role === 'leader' || result?.role === 'coLeader';
  const activeTab = !clan ? 'village' : tab === 'formation' && !canPlan ? 'overview' : tab;
  return (
    <section className="dashboard" aria-label={t("Panel de jugador")}>
      <div className="dashboard-heading">
        <div>
          <div className="eyebrow">{clan ? t('MI CLAN') : t('MI ALDEA')}</div>
          <h1>{clan?.name || player?.name || t('Mi panel')}</h1>
          {player && (
            <p>
              {clan && (
                <>
                  {player.name || player.tag} · <strong className="gold">{role}</strong> ·{' '}
                </>
              )}
              {clan ? clan.tag + ' · ' + (clan.memberList.length === 1 ? t('1 miembro') : clan.memberList.length + t(' miembros')) : player.tag}
            </p>
          )}
        </div>
        <button disabled={loading} onClick={() => setVersion((v) => v + 1)}>
          {t("Actualizar panel")}
        </button>
      </div>
      {loading && (
        <div className="panel" role="status">
          {t("Cargando tu aldea…")}
        </div>
      )}
      {error && (
        <section className="panel">
          <h3>{t("No se pudo abrir el panel")}</h3>
          <p role="alert" className="error">
            {t(error)}
          </p>
          <div className="dashboard-actions">
            <button onClick={() => setVersion((v) => v + 1)}>{t("Reintentar")}</button>
            <button onClick={openAccount}>{t("Ver mi aldea")}</button>
          </div>
        </section>
      )}
      {result && !clan && (
        <>
          <div className="stats">
            {[t('Ayuntamiento'), t('Experiencia'), t('Trofeos'), t('Estrellas de guerra')].map((label, i) => (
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
              ? t('Estamos esperando que el clan confirme tu incorporación. Actualizá el panel en unos minutos.')
              : t('Estás sin clan. Podés gestionar tus mejoras y alertas. Cuando te unas a uno, actualizá el panel para ver sus guerras, bases y premios.')}
          </p>
        </>
      )}
      {clan && <ToolNav tab={activeTab} change={change} canPlan={canPlan} />}
      {clan && canPlan && activeTab === 'formation' && (
        <Formation key={clan.tag} clanTag={clan.tag} onDenied={refreshAccess} />
      )}
      {result && activeTab !== 'overview' && activeTab !== 'formation' && (
        <ClanTools
          key={activeTab + (clan?.tag ?? player.tag)}
          tab={activeTab}
          clan={clan}
          isLeader={isLeader}
        />
      )}
      {clan && activeTab === 'overview' && (
        <>
          <ClanOverview collapsible result={result} refreshKey={version} onHistoryChange={historyChanged}
            reminderAccess={canPlan ? { isLeader } : null}>
            {isLeader && (
              <nav className="dashboard-links" aria-label={t("Administración del clan")}>
                <button className="admin-entry" aria-haspopup="dialog" onClick={openSettings}>
                  {t("Administrar clan")}
                </button>
              </nav>
            )}
          </ClanOverview>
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
