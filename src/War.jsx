import OverviewSection from './OverviewSection.jsx';
import React,{useEffect,useState} from 'react';
import WarDetails,{WarState} from './WarDetails.jsx';
export default function War({collapsible=false,tag,refreshKey=0,onHistoryChange}){
 const[result,setResult]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(true),[version,refresh]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');setResult(null);
  fetch(`/api/clans/${encodeURIComponent(tag)}/currentwar`,{signal:controller.signal}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error);return body;}).then(body=>{if(!controller.signal.aborted){setResult(body);if(body.historySaved)onHistoryChange?.();}}).catch(err=>{if(!controller.signal.aborted)setError(err.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[tag,version,refreshKey,onHistoryChange]);
 const status = loading ? 'Consultando…' : error ? 'No disponible' : result && <WarState state={result.data.state}/>;
 return <OverviewSection enabled={collapsible} panel="war" title="⚔ Guerra normal" meta={status}
  help="Acá se muestran las guerras normales. Para ver la liga, abrí CWL. Los promedios incluyen todos los ataques. El marcador del clan cuenta solo el mejor resultado contra cada aldea."
  action={<button disabled={loading} onClick={()=>refresh(value=>value+1)}>Actualizar guerra</button>}>
  {loading&&<p role="status">Consultando guerra…</p>}{error&&<p className="error" role="alert">{error}</p>}
  {result?.historyWarning&&<p className="error" role="alert">{result.historyWarning}</p>}
  {result&&<><p className="eyebrow">{result.mode==='demo'?'DATOS DE EJEMPLO · ':''}<WarState state={result.data.state}/></p>{result.analysis&&<WarDetails collapsible={collapsible} war={result.data} analysis={result.analysis}/>}</>}
 </OverviewSection>;
}

