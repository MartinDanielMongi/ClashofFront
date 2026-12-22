import { formatNumber, t, locale } from './i18n.js';
import Cwl from './Cwl.jsx';
import Help, { HelpHeading } from './Help.jsx';
import OverviewSection from './OverviewSection.jsx';
import React from 'react';
import War from './War.jsx';

const roles={leader:'Líder',coLeader:'Colíder',admin:'Veterano',member:'Miembro'};
function ClanStatus({result, dashboard}){
 const {data,analysis}=result;
 const content = <>
  {dashboard ? (
   <p className="clan-subtitle">
    <b>{t("Nivel")} {data.clanLevel??'—'}</b>{data.description && ` · ${data.description}`}
   </p>
  ) : <>
   <div className="section-title">
    <div><small>{result.mode==='demo'?t('DATOS DE EJEMPLO'):t('DATOS DEL JUEGO')}</small><h2>{data.name} <span>{data.tag}</span></h2></div>
    <label>{t("NIVEL")} {data.clanLevel??'—'}</label>
   </div>
   {data.description && <p className="description">{data.description}</p>}
  </>}
  <div className="stats">
   {[
    ['♜',t('Miembros'),`${data.members??data.memberList?.length??0} / 50`],
    ['◆',t('Puntos del clan'),data.clanPoints?.toLocaleString(locale)],
    ['⚔',t('Victorias de guerra'),data.warWins],
    ['↗',t('Tasa de victorias'),analysis.winRate===null?t('Sin datos'):formatNumber(analysis.winRate)+'%',
     t('La tasa de victorias es el porcentaje de guerras ganadas sobre el total de victorias, derrotas y empates del clan. Si faltan resultados o el clan todavía no jugó, aparece «Sin datos».')],
   ].map(([icon,title,value,help])=>(
    <article key={title}>
     {dashboard && help ? <Help title={title}>{help}</Help> : <i>{icon}</i>}
     <small>{title}</small><strong>{value??'—'}</strong>
    </article>
   ))}
  </div>
 </>;
 return dashboard ? <section id="clan-overview" className="panel clan-status" aria-label={t("Estadísticas del clan")}>{content}</section> : content;
}

export default function ClanOverview({result,refreshKey=0,onHistoryChange,collapsible=false,reminderAccess,children}){
 const data=result.data,analysis=result.analysis;
 const membersHelp=t('La lista se ordena por donaciones de la temporada, de mayor a menor. También podés consultar el rol, el ayuntamiento y los trofeos de cada miembro.');
 return <>
  <ClanStatus result={result} dashboard={collapsible}/>
  {children}
  <War collapsible={collapsible} key={data.tag} tag={data.tag} refreshKey={refreshKey} onHistoryChange={onHistoryChange} reminderAccess={reminderAccess}/>
  <Cwl collapsible={collapsible} key={"cwl:"+data.tag} tag={data.tag} refreshKey={refreshKey} onHistoryChange={onHistoryChange} reminderAccess={reminderAccess}/>
  <OverviewSection enabled={collapsible} title={t("Miembros del clan")} help={membersHelp} meta={data.memberList?.length===1?t('1 jugador'):t('{} jugadores', data.memberList?.length??0)}>
  <div className="bottom clan-members">
   <section className="panel">{!collapsible&&<div className="panel-title"><HelpHeading level="h3" title={t("Miembros del clan")}>{membersHelp}</HelpHeading><span>{data.memberList?.length===1?t('1 JUGADOR'):t('{} jugadores', data.memberList?.length??0).toUpperCase()}</span></div>}
    {analysis.topDonors.length?<div className="table-wrap"><table><caption className="sr-only">{t("Miembros del clan")} {data.name}</caption><thead><tr><th>{t("JUGADOR")}</th><th>{t("ROL")}</th><th>{t("AYUNT.")}</th><th>{t("TROFEOS")}</th><th>{t("DONACIONES")}</th></tr></thead>
     <tbody>{analysis.topDonors.map((member,index)=><tr key={member.tag}><td><span className="rank">{index+1}</span>{member.name}<small className="member-tag">{member.tag}</small></td><td>{t(roles[member.role])??'—'}</td><td>{member.townHallLevel??'—'}</td><td>◆ {formatNumber(member.trophies)}</td><td className="gold">{formatNumber(member.donations??0)}</td></tr>)}</tbody></table></div>:<p>{t("No hay miembros disponibles.")}</p>}
   </section>
   <section className="panel insights" aria-label={t("Análisis del clan")}>
    <div>
     <small>{t("Ayuntamiento promedio")}</small>
     <strong>{formatNumber(analysis.averageTownHall)}</strong>
     <div className="bar"><div style={{width:Math.min(analysis.averageTownHall/18*100,100)+'%'}}/></div>
    </div>
    <div>
     <small>{t("Tropas donadas")}</small>
     <strong>{analysis.totalDonations.toLocaleString(locale)}</strong>
    </div>
   </section>
  </div>
  </OverviewSection>
 </>;
}


