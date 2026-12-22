import { t } from './i18n.js';
import OverviewSection from './OverviewSection.jsx';
import ReminderButton from './Reminders.jsx';
import React,{useEffect,useState} from 'react';
import WarDetails,{WarState} from './WarDetails.jsx';
const labels={inWar:'En batalla',preparation:'Preparación',warEnded:'Finalizada',scheduled:'Sin publicar',unavailable:'No disponible'};
export default function Cwl({collapsible=false,tag,refreshKey=0,onHistoryChange,reminderAccess}){
 const[result,setResult]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[version,refresh]=useState(0),[selection,select]=useState('current');
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');setResult(null);
  fetch(`/api/clans/${encodeURIComponent(tag)}/cwl`,{signal:controller.signal}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error||t('No se pudo consultar CWL.'));return body;}).then(body=>{if(!controller.signal.aborted){setResult(body);if(body.historySaved)onHistoryChange?.();}}).catch(err=>{if(!controller.signal.aborted)setError(err.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[tag,version,refreshKey,onHistoryChange]);
 const selected=result?.rounds.find(round=>round.number===(selection==='current'?result.currentRound:selection));
 const currentLabel=result?.incomplete?t('Ronda disponible'):result?.selectionKind==='active'?t('Ronda actual'):result?.selectionKind==='preparation'?t('Próxima ronda'):result?.selectionKind==='lastCompleted'?t('Última ronda finalizada'):t('Esperando enfrentamientos');
 const status = loading ? t('Consultando…') : error || result?.incomplete ? t('Datos no disponibles o parciales')
  : result?.currentRound ? `${currentLabel} · ${result.currentRound} / ${result.group.totalRounds}`
  : result?.group ? currentLabel : t('Sin liga activa');
 return <OverviewSection enabled={collapsible} panel="war cwl" title={t("♜ Liga de Guerras de Clanes · CWL")} meta={status}
  help={t("Cada participante tiene un ataque por ronda. Los suplentes quedan fuera de la lista de pendientes. Los promedios incluyen todos los ataques y el marcador cuenta el mejor resultado contra cada aldea.")}
  action={<>
   {reminderAccess&&<ReminderButton clanTag={tag} isLeader={reminderAccess.isLeader} kind="cwl"
    active={selected?.state==='inWar'} round={selected?.number} loading={loading}/>}
   <button disabled={loading} onClick={()=>refresh(value=>value+1)}>{t("Actualizar CWL")}</button>
  </>}>
  {loading&&<p role="status">{t("Consultando el grupo y sus rondas CWL…")}</p>}{error&&<p className="error" role="alert">{t(error)}</p>}
  {result?.historyWarning&&<p className="error" role="alert">{t(result.historyWarning)}</p>}
  {result&&<>
   {result.mode==='demo'&&<p className="eyebrow">{t("DATOS DE EJEMPLO")}</p>}
   {result.group&&<div className="cwl-meta"><span>{t("Temporada")} {result.group.season??'—'}</span><span>{({preparation:t('Liga en preparación'),inWar:t('Liga en curso'),ended:t('Liga finalizada'),notInWar:t('Sin liga activa')})[result.group.state]??result.group.state}</span></div>}
   {result.message&&<p className={result.incomplete?'cwl-warning':''} role="status">{t(result.message)}</p>}
   {result.available&&<>
    <div className="cwl-current"><strong>{currentLabel}{result.currentRound?`: ${result.currentRound} / ${result.group.totalRounds}`:''}</strong>{selection!=='current'&&<button onClick={()=>select('current')}>{t("Volver a selección automática")}</button>}</div>
    <div className="cwl-rounds" role="group" aria-label={t("Rondas CWL")}>{result.rounds.map(round=><button key={round.number} disabled={round.state==='scheduled'} aria-pressed={selected?.number===round.number} onClick={()=>select(round.number)}>{t("Ronda")} {round.number}<small>{t(labels[round.state])??round.state}</small></button>)}</div>
    {selected&&<><p className="eyebrow">{t("RONDA")} {selected.number} · <WarState state={selected.state}/></p>{selected.error&&<p className="error" role="alert">{t(selected.error)}</p>}{selected.data&&selected.analysis&&<WarDetails collapsible={collapsible} war={selected.data} analysis={selected.analysis}/>}</>}
    {selection==='current'&&result.currentRound===null&&result.incomplete&&<p>{t("Elegí una ronda no disponible para ver el motivo, o actualizá para reintentar.")}</p>}
   </>}
  </>}
 </OverviewSection>;
}

