import OverviewSection from './OverviewSection.jsx';
import React from 'react';
const states={notInWar:'Sin guerra activa',preparation:'Día de preparación',inWar:'En batalla',warEnded:'Guerra finalizada',unavailable:'Ronda no disponible',scheduled:'Enfrentamiento sin publicar'};
export function WarState({state}){return <span>{states[state]??state}</span>;}
export default function WarDetails({war,analysis,collapsible=false}){
 const ended=war.state==='warEnded',preparing=war.state==='preparation';
 return <>
  <div className="war-score"><strong>{war.clan.name}<span>★ {war.clan.stars??0} · {(war.clan.destructionPercentage??0).toFixed(1)}%</span></strong><span>VS</span><strong>{war.opponent?.name}<span>★ {war.opponent?.stars??0} · {(war.opponent?.destructionPercentage??0).toFixed(1)}%</span></strong></div>
  <div className="stats">{[['Ataques realizados',analysis.attacks.length],['Estrellas / ataque',analysis.averageStars??'—'],['Destrucción / ataque',analysis.averageDestruction===null?'—':analysis.averageDestruction+'%'],['Ataques de 3 estrellas',analysis.triples]].map(([title,value])=><article key={title}><small>{title}</small><strong>{value}</strong></article>)}</div>
  <p>Las medias incluyen todos los ataques realizados; el marcador cuenta el mejor resultado por aldea.</p>
  <OverviewSection enabled={collapsible} title="Participación y ataques"
   meta={preparing ? 'En preparación' : `${analysis.unusedAttacks} ${ended?'sin utilizar':'pendientes'}`}>
  <div className="bottom"><div>
   <h3>{ended?'Miembros que no atacaron':preparing?'Participantes':'Todavía no atacaron'} ({analysis.notAttacked.length})</h3>
   <p>{preparing?'La batalla todavía no comenzó. Los ataques se habilitan al comenzar la ronda.':`${analysis.unusedAttacks} ataques ${ended?'sin utilizar':'disponibles'} entre los participantes.`}</p>
   {analysis.notAttacked.length?<ul className="war-pending">{analysis.notAttacked.map(member=><li key={member.tag}>#{member.mapPosition} {member.name}<span>0 / {analysis.attacksPerMember}</span></li>)}</ul>:<p>Todos los participantes ya realizaron al menos un ataque.</p>}
   <h3>{ended?'Ataques sin utilizar':preparing?'Ataques de la próxima batalla':'Ataques pendientes'}</h3>
   {analysis.pending.length?<ul className="war-pending">{analysis.pending.map(member=><li key={member.tag}>{member.name}<span>{member.remaining} · usó {member.used}/{analysis.attacksPerMember}</span></li>)}</ul>:<p>No quedan ataques por utilizar.</p>}
  </div><div><h3>Detalle de ataques</h3>
   {!analysis.attacks.length?<p>No hay ataques registrados.</p>:<div className="table-wrap"><table><thead><tr><th>ATACANTE → OBJETIVO</th><th>ESTRELLAS</th><th>DESTRUCCIÓN</th></tr></thead><tbody>{analysis.attacks.map(attack=><tr key={attack.order}><td>#{attack.attackerPosition} {attack.attackerName}<br/><small>→ #{attack.defenderPosition??'?'} {attack.defenderName}</small></td><td className="gold">{'★'.repeat(attack.stars)}{'☆'.repeat(3-attack.stars)}</td><td>{attack.destructionPercentage}%</td></tr>)}</tbody></table></div>}
  </div></div>
  </OverviewSection>
 </>;
}

