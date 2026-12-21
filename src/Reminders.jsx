import OverviewSection from './OverviewSection.jsx';
import React,{useCallback,useEffect,useState} from 'react';
import {request,useAuth} from './auth.jsx';

function timeLeft(end){const minutes=Math.max(0,Math.ceil((new Date(end).getTime()-Date.now())/60000));return minutes>=60?`${Math.floor(minutes/60)} h ${minutes%60} min`:`${minutes} min`;}
export default function Reminders({clanTag}){
 const {setUser}=useAuth();
 const[result,setResult]=useState(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const[selected,setSelected]=useState(''),[phone,setPhone]=useState(''),[fallback,setFallback]=useState(null);
 const load=useCallback(async signal=>{
  try{const body=await request('reminders',undefined,'GET',{signal});if(!signal?.aborted){setResult(body);setError('');}}
  catch(err){if(!signal?.aborted){if(err.status===401)setUser(null);else setError(err.message);}}
  finally{if(!signal?.aborted)setLoading(false);}
 },[clanTag,setUser]);
 useEffect(()=>{
  const controller=new AbortController();let working=false;
  const refresh=async()=>{if(working)return;working=true;try{await load(controller.signal);}finally{working=false;}};
  void refresh();const timer=setInterval(()=>void refresh(),60000);const visible=()=>{if(document.visibilityState==='visible')void refresh();};document.addEventListener('visibilitychange',visible);
  return()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[load]);
 async function run(action){setBusy(true);setError('');setMessage('');try{await action();await load();}catch(err){setError(err.message);}finally{setBusy(false);}}
 function saveContact(event){event.preventDefault();run(async()=>{await request('reminders/contacts/'+encodeURIComponent(selected),{phone},'PUT');setMessage('Teléfono guardado.');setPhone('');setSelected('');});}
 async function openReminder(id){
  // La ventana se crea en el clic para evitar bloqueos de popups mientras se valida el ataque.
  const tab=window.open('about:blank','_blank');
  if(tab){tab.opener=null;tab.document.title='Preparando recordatorio';tab.document.body.textContent='Verificando los ataques actuales…';}
  setBusy(true);setError('');setMessage('');setFallback(null);
  try{
   const link=await request('reminders/'+id+'/open',{});
   if(tab&&!tab.closed)tab.location.replace(link.href);else setFallback({...link,id});
   setMessage('Mensaje preparado. Confirmá el envío dentro de WhatsApp.');await load();
  }catch(err){if(tab&&!tab.closed)tab.close();await load();setError(err.message);}
  finally{setBusy(false);}
 }
 const pending=result?.settings.enabled?result.reminders.filter(item=>new Date(item.endTime).getTime()>Date.now()):[];
 const unopened=pending.filter(item=>!item.lastOpened).length;
 const status = loading ? 'Consultando…' : error || result?.settings.lastError ? 'Revisar recordatorios'
  : !result?.settings.enabled ? 'Desactivados' : unopened ? `${unopened} por enviar` : 'Sin pendientes';
 return <OverviewSection id="clan-reminders" panel="reminders" title="Recordatorios por WhatsApp" meta={status}
  action={<button disabled={busy} onClick={()=>load()}>Actualizar recordatorios</button>}>
  <p>Al entrar en las últimas 2 horas aparecen los miembros con cero ataques, tanto en guerras normales como en CWL. WhatsApp se abre con el mensaje preparado y vos confirmás el envío.</p>
  {loading&&<p role="status">Cargando recordatorios…</p>}{error&&<p className="error" role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
  {fallback&&<p><a className="whatsapp-link" href={fallback.href} target="_blank" rel="noopener noreferrer" onClick={event=>{if(Date.now()>fallback.expiresAt){event.preventDefault();void openReminder(fallback.id);}}}>Abrir WhatsApp para {fallback.memberName}</a> · Tu navegador no abrió la ventana automáticamente.</p>}
  {result&&<>
   <label className="reminder-toggle"><input type="checkbox" checked={!!result.settings.enabled} disabled={busy} onChange={event=>{const enabled=event.target.checked;run(()=>request('reminders/settings',{enabled},'PUT'));}}/>Preparar recordatorios cuando queden 2 horas</label>
   {!!result.settings.lastError&&<p className="history-warning" role="status">{result.settings.lastError}</p>}
   {result.settings.enabled?<>
    <div className={'reminder-banner '+(unopened?'has-reminders':'')} role="status">{unopened?`${unopened} recordatorio${unopened===1?'':'s'} listo${unopened===1?'':'s'} para abrir en WhatsApp.`:pending.length?'Los enlaces de estos recordatorios ya fueron preparados.':'No hay recordatorios disponibles en este momento.'}</div>
    {!!pending.length&&<div className="table-wrap"><table><caption className="sr-only">Miembros sin ataques en las últimas dos horas</caption><thead><tr><th>MIEMBRO</th><th>GUERRA</th><th>RIVAL</th><th>QUEDAN</th><th>RECORDATORIO</th></tr></thead><tbody>{pending.map(item=><tr key={item.id}><td>{item.memberName}<small className="member-tag">{item.memberTag}</small></td><td>{item.kind==='cwl'?`CWL · R${item.round}`:'Normal'}</td><td>{item.opponentName}</td><td>{timeLeft(item.endTime)}</td><td><button className="whatsapp-button" disabled={busy} onClick={()=>openReminder(item.id)}>{item.lastOpened?'Abrir de nuevo':'Abrir WhatsApp'}</button>{!!item.lastOpened&&<small className="member-tag">Enlace preparado; envío sin confirmar</small>}</td></tr>)}</tbody></table></div>}
    <p>Se revisa cada minuto con el backend encendido. Antes de abrir cada chat se vuelven a consultar los ataques. Los miembros sin teléfono no generan recordatorios.</p>
   </>:<p>La preparación de recordatorios está desactivada.</p>}
   <details className="reminder-contacts" open={!result.contacts.length}><summary>Teléfonos de los miembros ({result.contacts.length})</summary>
    <p>Estos teléfonos solo los puede gestionar el líder verificado. Clash of Clans no proporciona los números de los jugadores.</p>
    <form onSubmit={saveContact} className="reminder-contact-form">
     <label>Miembro<select value={selected} onChange={event=>{const tag=event.target.value;setSelected(tag);setPhone(result.contacts.find(contact=>contact.tag===tag)?.phone??'');}} required><option value="">Seleccionar miembro</option>{result.members.map(member=><option key={member.tag} value={member.tag}>{member.name} · {member.tag}</option>)}</select></label>
     <label>Teléfono de WhatsApp<input type="tel" autoComplete="tel" value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+54 9 11 1234 5678" maxLength={40} required/></label>
     <button disabled={busy}>Guardar teléfono</button>
    </form>
    <p>Usá código de país. También podés ingresar celulares argentinos de 10 dígitos con código de área.</p>
    {!!result.contacts.length&&<div className="table-wrap"><table><thead><tr><th>MIEMBRO</th><th>TELÉFONO</th><th>ACCIONES</th></tr></thead><tbody>{result.contacts.map(contact=>{const member=result.members.find(item=>item.tag===contact.tag);return <tr key={contact.tag}><td>{member?.name??contact.tag}{!member&&<small className="member-tag">Ya no está en el clan</small>}</td><td>+{contact.phone}</td><td><button className="text-button" disabled={busy||!member} onClick={()=>{setSelected(contact.tag);setPhone(contact.phone);}}>Editar</button><button className="text-button" disabled={busy} onClick={()=>run(()=>request('reminders/contacts/'+encodeURIComponent(contact.tag),{},'DELETE'))}>Quitar</button></td></tr>;})}</tbody></table></div>}
   </details>
  </>}
 </OverviewSection>;
}


