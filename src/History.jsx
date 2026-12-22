import { formatNumber, t, locale } from './i18n.js';
import OverviewSection from './OverviewSection.jsx';
import React,{useCallback,useEffect,useState} from 'react';
import {request,useAuth} from './auth.jsx';
import WarDetails from './WarDetails.jsx';

const coverageLabels={final:'Detalle completo',partial:'Captura parcial',summary:'Solo resultado'};
const outcomes={win:'Victoria',lose:'Derrota',tie:'Empate'};
const kindLabel=kind=>kind==='cwl'?'CWL':t('Normal');
const warCount=n=>n===1?t('1 guerra'):t('{} guerras',n);
const dateLabel=value=>value?new Date(value).toLocaleDateString(locale,{timeZone:'UTC'}):'—';
const dateTimeLabel=value=>value?new Date(value).toLocaleString(locale):t('Todavía no se sincronizó');
export default function History({clanTag,refreshKey=0,isLeader}){
 const {setUser}=useAuth();
 const[draft,setDraft]=useState({kind:'all',from:'',to:''}),[filters,setFilters]=useState(draft),[page,setPage]=useState(1);
 const[result,setResult]=useState(null),[loading,setLoading]=useState(true),[syncing,setSyncing]=useState(false),[version,bump]=useState(0);
 const[error,setError]=useState(''),[syncMessage,setSyncMessage]=useState(''),[search,setSearch]=useState('');
 const[detail,setDetail]=useState(null),[detailId,setDetailId]=useState(null),[detailError,setDetailError]=useState('');
 const[member,setMember]=useState(null),[timeline,setTimeline]=useState(null),[timelineError,setTimelineError]=useState('');
 const params=new URLSearchParams({kind:filters.kind,page:String(page)});if(filters.from)params.set('from',filters.from);if(filters.to)params.set('to',filters.to);const query=params.toString();
 const synchronize=useCallback(async signal=>{
  setSyncing(true);setSyncMessage('');
  try{const response=await request('history/sync',{},'POST',{signal});if(!signal?.aborted)setSyncMessage(response.skipped?'Se muestran los últimos datos guardados.':'Sincronización terminada.');}
  catch(err){if(!signal?.aborted){if(err.status===401)setUser(null);else setSyncMessage({error:err.message});}}
  finally{if(!signal?.aborted){setSyncing(false);bump(value=>value+1);}}
 },[clanTag,setUser]);
 useEffect(()=>{if(!isLeader)return;const controller=new AbortController();void synchronize(controller.signal);return()=>controller.abort();},[synchronize,isLeader]);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');
  request('history?'+query,undefined,'GET',{signal:controller.signal}).then(body=>{if(!controller.signal.aborted)setResult(body);}).catch(err=>{if(!controller.signal.aborted){if(err.status===401)setUser(null);else setError(err.message);}}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[clanTag,query,version,refreshKey,setUser]);
 useEffect(()=>{
  setDetail(null);setDetailError('');if(detailId===null)return;
  const controller=new AbortController();request('history/'+detailId,undefined,'GET',{signal:controller.signal}).then(body=>{if(!controller.signal.aborted)setDetail(body);}).catch(err=>{if(!controller.signal.aborted)setDetailError(err.message);});return()=>controller.abort();
 },[detailId,version,refreshKey]);
 useEffect(()=>{
  setTimeline(null);setTimelineError('');if(!member)return;
  const controller=new AbortController();request('history/members/'+encodeURIComponent(member.tag)+'?'+query,undefined,'GET',{signal:controller.signal}).then(body=>{if(!controller.signal.aborted)setTimeline(body);}).catch(err=>{if(!controller.signal.aborted)setTimelineError(err.message);});return()=>controller.abort();
 },[member,query,version,refreshKey]);
 const members=result?.members.filter(item=>(item.name+' '+item.tag).toLocaleLowerCase().includes(search.toLocaleLowerCase()))??[];
 const totals=result?.summary;
 const status = syncing ? t('Sincronizando…') : loading ? t('Consultando…') : error ? t('No disponible') : warCount(totals?.total??0);
 return <OverviewSection id="clan-history" panel="history" title={t("Historial y rendimiento")} meta={status}
  help={<>
   <p>{t("El servidor revisa las guerras normales y la CWL cada cinco minutos mientras está activo. Podés filtrar los resultados por tipo y fecha de finalización en UTC.")}</p>
   <p>{t("Al sincronizar, se recuperan los resultados que Supercell conserva. Algunas guerras anteriores solo tienen el marcador, sin los ataques individuales.")}</p>
   <p>{t("Los promedios incluyen todos los ataques. El marcador cuenta el mejor resultado contra cada aldea.")}</p>
  </>}
  action={isLeader&&<button disabled={syncing} onClick={()=>synchronize()}>{syncing?t('Sincronizando…'):t('Sincronizar historial')}</button>}>
  <form className="history-filters" onSubmit={event=>{event.preventDefault();setFilters({...draft});setPage(1);setDetailId(null);setMember(null);}}>
   <label>{t("Tipo")}<select value={draft.kind} onChange={event=>setDraft({...draft,kind:event.target.value})}><option value="all">{t("Todas las guerras")}</option><option value="normal">{t("Normales")}</option><option value="cwl">CWL</option></select></label>
   <label>{t("Finalización desde (UTC)")}<input type="date" value={draft.from} onChange={event=>setDraft({...draft,from:event.target.value})}/></label>
   <label>{t("Hasta (UTC)")}<input type="date" min={draft.from||undefined} value={draft.to} onChange={event=>setDraft({...draft,to:event.target.value})}/></label>
   <button>{t("Aplicar filtros")}</button>
  </form>
  {loading&&<p role="status">{t("Cargando historial…")}</p>}{error&&<p className="error" role="alert">{t(error)}</p>}{syncMessage&&<p role="status">{syncMessage.error?t('No se pudo sincronizar: ')+t(syncMessage.error):t(syncMessage)}</p>}
  {result&&<>
   <p>{t("Última sincronización:")} {dateTimeLabel(result.tracking?.lastSync)}</p>
   {!!result.tracking?.warnings.length&&<details className="history-warning"><summary>{t("La última captura tuvo datos no disponibles")}</summary><ul>{result.tracking.warnings.map((warning,index)=><li key={index}>{t(warning.source)}: {t(warning.message)}</li>)}</ul></details>}
   <div className="stats">{[[t('Guerras guardadas'),totals.total],[t('Victorias / derrotas / empates'),`${totals.wins} / ${totals.losses} / ${totals.ties}`],[t('Finalizadas con ataques completos'),totals.detailed],[t('Solo resultado'),totals.summaries]].map(([title,value])=><article key={title}><small>{title}</small><strong>{value}</strong></article>)}</div>
   <OverviewSection title={t("Guerras guardadas")} meta={warCount(totals.total)}>
   {!result.wars.length?<p>{t("Todavía no hay guerras guardadas para estos filtros.")}</p>:<>
    <div className="table-wrap"><table><caption className="sr-only">{t("Resultados del historial")}</caption><thead><tr><th>{t("FECHA FIN")}</th><th>{t("TIPO")}</th><th>{t("RIVAL")}</th><th>{t("RESULTADO")}</th><th>{t("ESTRELLAS")}</th><th>{t("DATOS")}</th><th>{t("DETALLE")}</th></tr></thead><tbody>{result.wars.map(war=><tr key={war.id}><td>{dateLabel(war.endTime)}</td><td>{kindLabel(war.kind)}{war.round?` · R${war.round}`:''}</td><td>{war.opponentName}</td><td>{t(outcomes[war.outcome])??(war.state==='warEnded'?t('Sin resultado'):t('En curso'))}</td><td>{war.stars??'—'} / {war.opponentStars??'—'}</td><td><span className={'coverage '+war.coverage}>{t(coverageLabels[war.coverage])}</span></td><td><button className="text-button" onClick={()=>setDetailId(war.id)}>{war.coverage==='summary'?t('Ver resultado'):t('Ver ataques')}</button></td></tr>)}</tbody></table></div>
    <div className="history-pagination"><button disabled={page===1||loading} onClick={()=>setPage(value=>value-1)}>{t("Anterior")}</button><span>{t("Página")} {page} {t("de")} {result.pagination.pages}</span><button disabled={page>=result.pagination.pages||loading} onClick={()=>setPage(value=>value+1)}>{t("Siguiente")}</button></div>
   </>}
   </OverviewSection>
   {detailId!==null&&<section className="history-detail" aria-label={t("Detalle de guerra guardada")}><div className="panel-title"><h3>{t("Guerra guardada")}</h3><button className="text-button" onClick={()=>setDetailId(null)}>{t("Cerrar detalle")}</button></div>{detailError?<p className="error" role="alert">{t(detailError)}</p>:!detail?<p role="status">{t("Cargando ataques…")}</p>:<>
    <p>{kindLabel(detail.kind)}{detail.round?t(" · Ronda {}", detail.round):''} · {dateLabel(detail.data.endTime)} · {detail.data.clan.name} vs. {detail.data.opponent.name}</p>
    {detail.coverage==='final'&&detail.analysis?<WarDetails war={detail.data} analysis={detail.analysis}/>:<>
     <p className="history-warning">{detail.coverage==='summary'?t('Solo se pudo recuperar el resultado. Supercell no ofrece los ataques individuales de esta guerra.'):t('La captura de ataques es parcial. Se muestran los ataques observados, sin atribuir ausencias ni incluir esta guerra en el rendimiento.')}</p>
     <p>{t("Estrellas:")} {detail.data.clan.stars??'—'} / {detail.data.opponent.stars??'—'}</p>
     {!!detail.analysis?.attacks.length&&<div className="table-wrap"><table><thead><tr><th>{t("ATACANTE")}</th><th>{t("OBJETIVO")}</th><th>{t("ESTRELLAS")}</th><th>{t("DESTRUCCIÓN")}</th></tr></thead><tbody>{detail.analysis.attacks.map(attack=><tr key={attack.order}><td>{attack.attackerName}</td><td>{attack.defenderName}</td><td>{attack.stars}</td><td>{attack.destructionPercentage}%</td></tr>)}</tbody></table></div>}
    </>}
   </>}</section>}
   <OverviewSection title={t("Rendimiento por miembro")} meta={result.members.length===1?t('1 jugador'):t('{} jugadores', result.members.length)}
    help={t("Solo cuentan las guerras finalizadas con todos los ataques registrados. Cada jugador se identifica por su tag aunque cambie de nombre. Se suman las estrellas de todos sus ataques, incluso contra una misma aldea.")}>
   {result.members.length?<>
    <label className="member-search">{t("Buscar miembro")}<input value={search} onChange={event=>setSearch(event.target.value)} placeholder={t("Nombre o tag")}/></label>
    <div className="table-wrap"><table><caption className="sr-only">{t("Rendimiento acumulado por miembro")}</caption><thead><tr><th>{t("MIEMBRO")}</th><th>{t("GUERRAS")}</th><th>{t("ATAQUES")}</th><th>{t("USO")}</th><th>{t("ESTRELLAS")}</th><th>{t("★ / ATAQUE")}</th><th>{t("DESTRUCCIÓN / ATAQUE")}</th><th>{t("SIN USAR")}</th></tr></thead><tbody>{members.map(item=><tr key={item.tag}><td><button className="text-button" onClick={()=>setMember(item)}>{item.name}</button><small className="member-tag">{item.tag}</small></td><td>{item.wars}</td><td>{item.attacks} / {item.opportunities}</td><td>{formatNumber(item.usage)}%</td><td>{item.stars}</td><td className="gold">{formatNumber(item.averageStars)}</td><td>{item.averageDestruction===null?'—':formatNumber(item.averageDestruction)+'%'}</td><td>{item.missed}</td></tr>)}</tbody></table></div>
   </>:<p>{t("El rendimiento aparecerá cuando se capture al menos una guerra finalizada con todos sus ataques. Los resúmenes importados no permiten evaluar a los miembros.")}</p>}
   {member&&<section className="history-detail" aria-label={t("Evolución del miembro")}><div className="panel-title"><h3>{t("Evolución de")} {member.name}</h3><button className="text-button" onClick={()=>setMember(null)}>{t("Cerrar evolución")}</button></div>{timelineError?<p className="error" role="alert">{t(timelineError)}</p>:!timeline?<p role="status">{t("Cargando evolución…")}</p>:<>
    <p>{timeline.wars.length} {t("guerras con detalle completo · Promedio de estrellas por ataque en las últimas 20, de más antigua a más reciente. Dorado: normal. Azul: CWL.")}</p>
    <div className="performance-chart" role="group" aria-label={t("Evolución de estrellas por ataque")}>{timeline.wars.slice(0,20).reverse().map(war=><button key={war.id} className={'performance-bar '+war.kind} onClick={()=>setDetailId(war.id)} aria-label={`${dateLabel(war.endTime)}: ${war.averageStars===null?t('sin ataques'):formatNumber(war.averageStars,2)+t(' estrellas por ataque')}`} title={`${dateLabel(war.endTime)} · ${kindLabel(war.kind)} · ${war.averageStars===null?t('Sin ataques'):formatNumber(war.averageStars,2)+t(' ★/ataque')}`}><span style={{height:(war.averageStars===null?0:war.averageStars/3*100)+'%'}}/><small>{dateLabel(war.endTime).slice(0,5)}</small></button>)}</div>
    <div className="table-wrap"><table><thead><tr><th>{t("FECHA")}</th><th>{t("TIPO")}</th><th>{t("RIVAL")}</th><th>{t("ATAQUES")}</th><th>{t("★ / ATAQUE")}</th><th>{t("DESTRUCCIÓN")}</th><th>{t("SIN USAR")}</th></tr></thead><tbody>{timeline.wars.map(war=><tr key={war.id}><td><button className="text-button" onClick={()=>setDetailId(war.id)}>{dateLabel(war.endTime)}</button></td><td>{kindLabel(war.kind)}</td><td>{war.opponentName}</td><td>{war.attacks}/{war.opportunities}</td><td>{war.averageStars===null?'—':formatNumber(war.averageStars,2)}</td><td>{war.averageDestruction===null?'—':formatNumber(war.averageDestruction,1)+'%'}</td><td>{war.missed}</td></tr>)}</tbody></table></div>
   </>}</section>}
   </OverviewSection>
  </>}
 </OverviewSection>;
}

