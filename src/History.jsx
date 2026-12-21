import OverviewSection from './OverviewSection.jsx';
import React,{useCallback,useEffect,useState} from 'react';
import {request,useAuth} from './auth.jsx';
import WarDetails from './WarDetails.jsx';

const coverageLabels={final:'Detalle completo',partial:'Captura parcial',summary:'Solo resultado'};
const outcomes={win:'Victoria',lose:'Derrota',tie:'Empate'};
const kindLabel=kind=>kind==='cwl'?'CWL':'Normal';
const dateLabel=value=>value?new Date(value).toLocaleDateString('es-AR',{timeZone:'UTC'}):'—';
const dateTimeLabel=value=>value?new Date(value).toLocaleString('es-AR'):'Todavía no se sincronizó';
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
  catch(err){if(!signal?.aborted){if(err.status===401)setUser(null);else setSyncMessage('No se pudo sincronizar: '+err.message);}}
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
 const status = syncing ? 'Sincronizando…' : loading ? 'Consultando…' : error ? 'No disponible' : `${totals?.total??0} guerras`;
 return <OverviewSection id="clan-history" panel="history" title="Historial y rendimiento" meta={status}
  help={<>
   <p>El servidor revisa las guerras normales y la CWL cada cinco minutos mientras está activo. Podés filtrar los resultados por tipo y fecha de finalización en UTC.</p>
   <p>Al sincronizar, se recuperan los resultados que Supercell conserva. Algunas guerras anteriores solo tienen el marcador, sin los ataques individuales.</p>
   <p>Los promedios incluyen todos los ataques. El marcador cuenta el mejor resultado contra cada aldea.</p>
  </>}
  action={isLeader&&<button disabled={syncing} onClick={()=>synchronize()}>{syncing?'Sincronizando…':'Sincronizar historial'}</button>}>
  <form className="history-filters" onSubmit={event=>{event.preventDefault();setFilters({...draft});setPage(1);setDetailId(null);setMember(null);}}>
   <label>Tipo<select value={draft.kind} onChange={event=>setDraft({...draft,kind:event.target.value})}><option value="all">Todas las guerras</option><option value="normal">Normales</option><option value="cwl">CWL</option></select></label>
   <label>Finalización desde (UTC)<input type="date" value={draft.from} onChange={event=>setDraft({...draft,from:event.target.value})}/></label>
   <label>Hasta (UTC)<input type="date" min={draft.from||undefined} value={draft.to} onChange={event=>setDraft({...draft,to:event.target.value})}/></label>
   <button>Aplicar filtros</button>
  </form>
  {loading&&<p role="status">Cargando historial…</p>}{error&&<p className="error" role="alert">{error}</p>}{syncMessage&&<p role="status">{syncMessage}</p>}
  {result&&<>
   <p>Última sincronización: {dateTimeLabel(result.tracking?.lastSync)}</p>
   {!!result.tracking?.warnings.length&&<details className="history-warning"><summary>La última captura tuvo datos no disponibles</summary><ul>{result.tracking.warnings.map((warning,index)=><li key={index}>{warning.source}: {warning.message}</li>)}</ul></details>}
   <div className="stats">{[['Guerras guardadas',totals.total],['Victorias / derrotas / empates',`${totals.wins} / ${totals.losses} / ${totals.ties}`],['Finalizadas con ataques completos',totals.detailed],['Solo resultado',totals.summaries]].map(([title,value])=><article key={title}><small>{title}</small><strong>{value}</strong></article>)}</div>
   <OverviewSection title="Guerras guardadas" meta={`${totals.total} guerras`}>
   {!result.wars.length?<p>Todavía no hay guerras guardadas para estos filtros.</p>:<>
    <div className="table-wrap"><table><caption className="sr-only">Resultados del historial</caption><thead><tr><th>FECHA FIN</th><th>TIPO</th><th>RIVAL</th><th>RESULTADO</th><th>ESTRELLAS</th><th>DATOS</th><th>DETALLE</th></tr></thead><tbody>{result.wars.map(war=><tr key={war.id}><td>{dateLabel(war.endTime)}</td><td>{kindLabel(war.kind)}{war.round?` · R${war.round}`:''}</td><td>{war.opponentName}</td><td>{outcomes[war.outcome]??(war.state==='warEnded'?'Sin resultado':'En curso')}</td><td>{war.stars??'—'} / {war.opponentStars??'—'}</td><td><span className={'coverage '+war.coverage}>{coverageLabels[war.coverage]}</span></td><td><button className="text-button" onClick={()=>setDetailId(war.id)}>{war.coverage==='summary'?'Ver resultado':'Ver ataques'}</button></td></tr>)}</tbody></table></div>
    <div className="history-pagination"><button disabled={page===1||loading} onClick={()=>setPage(value=>value-1)}>Anterior</button><span>Página {page} de {result.pagination.pages}</span><button disabled={page>=result.pagination.pages||loading} onClick={()=>setPage(value=>value+1)}>Siguiente</button></div>
   </>}
   </OverviewSection>
   {detailId!==null&&<section className="history-detail" aria-label="Detalle de guerra guardada"><div className="panel-title"><h3>Guerra guardada</h3><button className="text-button" onClick={()=>setDetailId(null)}>Cerrar detalle</button></div>{detailError?<p className="error" role="alert">{detailError}</p>:!detail?<p role="status">Cargando ataques…</p>:<>
    <p>{kindLabel(detail.kind)}{detail.round?` · Ronda ${detail.round}`:''} · {dateLabel(detail.data.endTime)} · {detail.data.clan.name} vs. {detail.data.opponent.name}</p>
    {detail.coverage==='final'&&detail.analysis?<WarDetails war={detail.data} analysis={detail.analysis}/>:<>
     <p className="history-warning">{detail.coverage==='summary'?'Solo se pudo recuperar el resultado. Supercell no ofrece los ataques individuales de esta guerra.':'La captura de ataques es parcial. Se muestran los ataques observados, sin atribuir ausencias ni incluir esta guerra en el rendimiento.'}</p>
     <p>Estrellas: {detail.data.clan.stars??'—'} / {detail.data.opponent.stars??'—'}</p>
     {!!detail.analysis?.attacks.length&&<div className="table-wrap"><table><thead><tr><th>ATACANTE</th><th>OBJETIVO</th><th>ESTRELLAS</th><th>DESTRUCCIÓN</th></tr></thead><tbody>{detail.analysis.attacks.map(attack=><tr key={attack.order}><td>{attack.attackerName}</td><td>{attack.defenderName}</td><td>{attack.stars}</td><td>{attack.destructionPercentage}%</td></tr>)}</tbody></table></div>}
    </>}
   </>}</section>}
   <OverviewSection title="Rendimiento por miembro" meta={`${result.members.length} jugadores`}
    help="Solo cuentan las guerras finalizadas con todos los ataques registrados. Cada jugador se identifica por su tag aunque cambie de nombre. Se suman las estrellas de todos sus ataques, incluso contra una misma aldea.">
   {result.members.length?<>
    <label className="member-search">Buscar miembro<input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Nombre o tag"/></label>
    <div className="table-wrap"><table><caption className="sr-only">Rendimiento acumulado por miembro</caption><thead><tr><th>MIEMBRO</th><th>GUERRAS</th><th>ATAQUES</th><th>USO</th><th>ESTRELLAS</th><th>★ / ATAQUE</th><th>DESTRUCCIÓN / ATAQUE</th><th>SIN USAR</th></tr></thead><tbody>{members.map(item=><tr key={item.tag}><td><button className="text-button" onClick={()=>setMember(item)}>{item.name}</button><small className="member-tag">{item.tag}</small></td><td>{item.wars}</td><td>{item.attacks} / {item.opportunities}</td><td>{item.usage}%</td><td>{item.stars}</td><td className="gold">{item.averageStars??'—'}</td><td>{item.averageDestruction===null?'—':item.averageDestruction+'%'}</td><td>{item.missed}</td></tr>)}</tbody></table></div>
   </>:<p>El rendimiento aparecerá cuando se capture al menos una guerra finalizada con todos sus ataques. Los resúmenes importados no permiten evaluar a los miembros.</p>}
   {member&&<section className="history-detail" aria-label="Evolución del miembro"><div className="panel-title"><h3>Evolución de {member.name}</h3><button className="text-button" onClick={()=>setMember(null)}>Cerrar evolución</button></div>{timelineError?<p className="error" role="alert">{timelineError}</p>:!timeline?<p role="status">Cargando evolución…</p>:<>
    <p>{timeline.wars.length} guerras con detalle completo · Promedio de estrellas por ataque en las últimas 20, de más antigua a más reciente. Dorado: normal. Azul: CWL.</p>
    <div className="performance-chart" role="group" aria-label="Evolución de estrellas por ataque">{timeline.wars.slice(0,20).reverse().map(war=><button key={war.id} className={'performance-bar '+war.kind} onClick={()=>setDetailId(war.id)} aria-label={`${dateLabel(war.endTime)}: ${war.averageStars===null?'sin ataques':war.averageStars.toFixed(2)+' estrellas por ataque'}`} title={`${dateLabel(war.endTime)} · ${kindLabel(war.kind)} · ${war.averageStars===null?'Sin ataques':war.averageStars.toFixed(2)+' ★/ataque'}`}><span style={{height:(war.averageStars===null?0:war.averageStars/3*100)+'%'}}/><small>{dateLabel(war.endTime).slice(0,5)}</small></button>)}</div>
    <div className="table-wrap"><table><thead><tr><th>FECHA</th><th>TIPO</th><th>RIVAL</th><th>ATAQUES</th><th>★ / ATAQUE</th><th>DESTRUCCIÓN</th><th>SIN USAR</th></tr></thead><tbody>{timeline.wars.map(war=><tr key={war.id}><td><button className="text-button" onClick={()=>setDetailId(war.id)}>{dateLabel(war.endTime)}</button></td><td>{kindLabel(war.kind)}</td><td>{war.opponentName}</td><td>{war.attacks}/{war.opportunities}</td><td>{war.averageStars===null?'—':war.averageStars.toFixed(2)}</td><td>{war.averageDestruction===null?'—':war.averageDestruction.toFixed(1)+'%'}</td><td>{war.missed}</td></tr>)}</tbody></table></div>
   </>}</section>}
   </OverviewSection>
  </>}
 </OverviewSection>;
}

