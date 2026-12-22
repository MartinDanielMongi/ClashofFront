import { formatNumber, t } from './i18n.js';
import OverviewSection from './OverviewSection.jsx';
import React from 'react';
const states={notInWar:'Sin guerra activa',preparation:'Día de preparación',inWar:'En batalla',warEnded:'Guerra finalizada',unavailable:'Ronda no disponible',scheduled:'Enfrentamiento sin publicar'};
export function WarState({state}){return <span>{t(states[state])??state}</span>;}
export default function WarDetails({war,analysis,collapsible=false}){
 const ended=war.state==='warEnded',preparing=war.state==='preparation';
 return <>
  <div className="war-score"><strong>{war.clan.name}<span>★ {war.clan.stars??0} · {formatNumber(war.clan.destructionPercentage??0,1)}%</span></strong><span>VS</span><strong>{war.opponent?.name}<span>★ {war.opponent?.stars??0} · {formatNumber(war.opponent?.destructionPercentage??0,1)}%</span></strong></div>
  <div className="stats">{[[t('Ataques realizados'),analysis.attacks.length],[t('Estrellas / ataque'),formatNumber(analysis.averageStars)],[t('Destrucción / ataque'),analysis.averageDestruction===null?'—':formatNumber(analysis.averageDestruction)+'%'],[t('Ataques de 3 estrellas'),analysis.triples]].map(([title,value])=><article key={title}><small>{title}</small><strong>{value}</strong></article>)}</div>
  <OverviewSection enabled={collapsible} title={t("Participación y ataques")}
   meta={preparing ? t('En preparación') : `${analysis.unusedAttacks} ${ended?t('sin utilizar'):analysis.unusedAttacks===1?t('pendiente'):t('pendientes')}`}>
  <div className="bottom"><div>
   <h3>{ended?t('Miembros que no atacaron'):preparing?t('Participantes'):t('Todavía no atacaron')} ({analysis.notAttacked.length})</h3>
   <p>{preparing?t('La batalla todavía no comenzó. Los ataques se habilitan al comenzar la ronda.'):analysis.unusedAttacks===1?t(ended?'1 ataque sin utilizar entre los participantes.':'1 ataque disponible entre los participantes.'):t('{} ataques {} entre los participantes.', analysis.unusedAttacks, ended?t('sin utilizar'):t('disponibles'))}</p>
   {analysis.notAttacked.length?<ul className="war-pending">{analysis.notAttacked.map(member=><li key={member.tag}>#{member.mapPosition} {member.name}<span>0 / {analysis.attacksPerMember}</span></li>)}</ul>:<p>{t("Todos los participantes ya realizaron al menos un ataque.")}</p>}
   <h3>{ended?t('Ataques sin utilizar'):preparing?t('Ataques de la próxima batalla'):t('Ataques pendientes')}</h3>
   {analysis.pending.length?<ul className="war-pending">{analysis.pending.map(member=><li key={member.tag}>{member.name}<span>{member.remaining} {t("· usó")} {member.used}/{analysis.attacksPerMember}</span></li>)}</ul>:<p>{t("No quedan ataques por utilizar.")}</p>}
  </div><div><h3>{t("Detalle de ataques")}</h3>
   {!analysis.attacks.length?<p>{t("No hay ataques registrados.")}</p>:<div className="table-wrap"><table><thead><tr><th>{t("ATACANTE → OBJETIVO")}</th><th>{t("ESTRELLAS")}</th><th>{t("DESTRUCCIÓN")}</th></tr></thead><tbody>{analysis.attacks.map(attack=><tr key={attack.order}><td>#{attack.attackerPosition} {attack.attackerName}<br/><small>→ #{attack.defenderPosition??'?'} {attack.defenderName}</small></td><td className="gold">{'★'.repeat(attack.stars)}{'☆'.repeat(3-attack.stars)}</td><td>{attack.destructionPercentage}%</td></tr>)}</tbody></table></div>}
  </div></div>
  </OverviewSection>
 </>;
}

