import Cwl from './Cwl.jsx';
import { HelpHeading } from './Help.jsx';
import OverviewSection from './OverviewSection.jsx';
import React from 'react';
import War from './War.jsx';

const roles={leader:'Líder',coLeader:'Colíder',admin:'Veterano',member:'Miembro'};
export default function ClanOverview({result,refreshKey=0,onHistoryChange,collapsible=false}){
 const data=result.data,analysis=result.analysis;
 const membersHelp='La lista se ordena por donaciones de la temporada, de mayor a menor. También podés consultar el rol, el ayuntamiento y los trofeos de cada miembro.';
 return <>
  <OverviewSection enabled={collapsible} id="clan-overview" title="Estado actual" initiallyOpen
   help="La tasa de victorias es el porcentaje de guerras ganadas sobre el total de victorias, derrotas y empates del clan. Si faltan resultados o el clan todavía no jugó, aparece «Sin datos».">
  <div className="section-title"><div><small>{result.mode==='demo'?'DATOS DE EJEMPLO':'DATOS DEL JUEGO'}</small><h2>{data.name} <span>{data.tag}</span></h2></div><label>NIVEL {data.clanLevel??'—'}</label></div>
  {data.description && <p className="description">{data.description}</p>}
  <div className="stats">
   {[
    ['♜','Miembros',`${data.members??data.memberList?.length??0} / 50`],
    ['◆','Puntos del clan',data.clanPoints?.toLocaleString('es-AR')],
    ['⚔','Victorias de guerra',data.warWins],
    ['↗','Tasa de victorias',analysis.winRate===null?'Sin datos':analysis.winRate+'%'],
   ].map(([icon,title,value])=><article key={title}><i>{icon}</i><small>{title}</small><strong>{value??'—'}</strong></article>)}
  </div>
  </OverviewSection>
  <War collapsible={collapsible} key={data.tag} tag={data.tag} refreshKey={refreshKey} onHistoryChange={onHistoryChange}/>
  <Cwl collapsible={collapsible} key={"cwl:"+data.tag} tag={data.tag} refreshKey={refreshKey} onHistoryChange={onHistoryChange}/>
  <OverviewSection enabled={collapsible} title="Miembros del clan" help={membersHelp} meta={`${data.memberList?.length??0} jugadores`}>
  <div className="bottom">
   <section className="panel">{!collapsible&&<div className="panel-title"><HelpHeading level="h3" title="Miembros del clan">{membersHelp}</HelpHeading><span>{data.memberList?.length??0} JUGADORES</span></div>}
    {analysis.topDonors.length?<div className="table-wrap"><table><caption className="sr-only">Miembros del clan {data.name}</caption><thead><tr><th>JUGADOR</th><th>ROL</th><th>AYUNT.</th><th>TROFEOS</th><th>DONACIONES</th></tr></thead>
     <tbody>{analysis.topDonors.map((member,index)=><tr key={member.tag}><td><span className="rank">{index+1}</span>{member.name}<small className="member-tag">{member.tag}</small></td><td>{roles[member.role]??'—'}</td><td>{member.townHallLevel??'—'}</td><td>◆ {member.trophies??'—'}</td><td className="gold">{member.donations??0}</td></tr>)}</tbody></table></div>:<p>No hay miembros disponibles.</p>}
   </section>
   <section className="panel insights"><h3>Análisis del clan</h3><p>Ayuntamiento promedio</p><strong>{analysis.averageTownHall}</strong><div className="bar"><div style={{width:Math.min(analysis.averageTownHall/18*100,100)+'%'}}/></div><p><b>{analysis.totalDonations.toLocaleString('es-AR')}</b> tropas donadas entre los miembros listados.</p></section>
  </div>
  </OverviewSection>
 </>;
}


