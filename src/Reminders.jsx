import OverviewSection from './OverviewSection.jsx';
import ReminderTemplate from './ReminderTemplate.jsx';
import DiscordReminders from './DiscordReminders.jsx';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {request,useAuth} from './auth.jsx';

function timeLeft(end){
 const minutes=Math.max(0,Math.ceil((Date.parse(end)-Date.now())/60000));
 if(minutes<60)return `${minutes} min`;
 return `${Math.floor(minutes/60)} h${minutes%60?' '+minutes%60+' min':''}`;
}
export default function Reminders({clanTag,isLeader}){
 const {setUser}=useAuth();
 const templateVersion=useRef(0);
 const [channel,setChannel]=useState('whatsapp');
 const[result,setResult]=useState(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const[selected,setSelected]=useState(''),[phone,setPhone]=useState(''),[fallback,setFallback]=useState(null);
 const load=useCallback(async signal=>{
  const version=templateVersion.current;
  try{
   const body=await request('reminders',undefined,'GET',{signal});
   if(signal?.aborted || version!==templateVersion.current)return;
   if(body.clan.tag!==clanTag)throw new Error('Cambiaste de clan. Actualizá el panel.');
   setResult(body);setError('');
   if(!body.settings.enabled || !(body.canOpen ?? body.canManage))setFallback(null);
  }catch(err){
   if(signal?.aborted || version!==templateVersion.current)return;
   setResult(null);setFallback(null);setMessage('');setPhone('');setSelected('');
   if(err.status===401)setUser(null);else setError(err.message);
  }
  finally{if(!signal?.aborted)setLoading(false);}
 },[clanTag,setUser]);
 useEffect(()=>{
  const controller=new AbortController();let working=false;
  const refresh=async()=>{if(working)return;working=true;try{await load(controller.signal);}finally{working=false;}};
  void refresh();const timer=setInterval(()=>void refresh(),60000);const visible=()=>{if(document.visibilityState==='visible')void refresh();};document.addEventListener('visibilitychange',visible);
  return()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[load]);
 async function run(action){setBusy(true);setError('');setMessage('');try{await action();await load();}catch(err){setError(err.message);}finally{setBusy(false);}}
 async function saveTemplate(text){
  setBusy(true);
  try{
   const template=await request('reminders/template',{clanTag,text},'PUT');
   // Una actualización automática iniciada antes del guardado no debe restaurar el texto anterior.
   templateVersion.current++;
   setResult(previous=>previous && {...previous,template});
   setFallback(null);setMessage('');setError('');
  }finally{setBusy(false);}
 }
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
 const canManage=isLeader && (result?.canManage ?? true);
 const canManageContacts=result?.canManageContacts ?? canManage;
 const canOpen=result?.canOpen ?? canManage;
 const pending=result ? [...result.reminders,...(result.preview ?? [])].filter(item=>Date.parse(item.endTime)>Date.now()) : [];
 const unopened=pending.filter(item=>item.id!=null&&!item.lastOpened).length;
 function previewStatus(item){
  if(!result.contacts.some(contact=>contact.tag===item.memberTag))return 'Sin teléfono';
  if(!result.settings.enabled)return 'Desactivado';
  return 'Pendiente de verificación';
 }
 const status = loading ? 'Consultando…' : error || result?.settings.lastError || result?.discord?.alerts.some(a=>a.error) ? 'Revisar recordatorios'
  : pending.length ? `${pending.length} sin atacar` : 'Sin pendientes';
 return <OverviewSection id="clan-reminders" panel="reminders" title="Recordatorios" meta={status}
  help={<>
   <p>Discord publica un mensaje grupal con menciones a las cuentas vinculadas que siguen sin atacar. Solo el líder conecta el canal y activa el aviso automático. El líder y los colíderes pueden asociar IDs y enviar avisos manuales.</p>
   <p>Durante toda la guerra o ronda de CWL, el líder y los colíderes pueden abrir WhatsApp para avisar a quienes todavía no atacaron y tienen teléfono cargado.</p>
   <p>El líder y los colíderes pueden agregar, editar y quitar teléfonos en cualquier momento. Usá el código de país o, para celulares argentinos, los 10 dígitos con código de área.</p>
   <p>Antes de abrir el chat verificamos los ataques. Confirmá el envío en WhatsApp.</p>
  </>}
  action={<button disabled={busy} onClick={()=>load()}>Actualizar recordatorios</button>}>
  {loading&&<p role="status">Cargando recordatorios…</p>}{error&&<p className="error" role="alert">{error}</p>}
  {result?.discord&&<>
   <div className="reminder-channels" role="group" aria-label="Canal de recordatorios">
    <button aria-pressed={channel==='whatsapp'} onClick={()=>setChannel('whatsapp')}>WhatsApp</button>
    <button aria-pressed={channel==='discord'} onClick={()=>setChannel('discord')}>Discord</button>
   </div>
   <div hidden={channel!=='discord'}>
    <DiscordReminders data={result.discord} clan={result.clan} members={result.members} canManage={canManage}
     refresh={()=>load()} pending={pending.map(item=>({...item,remaining:timeLeft(item.endTime)}))}/>
   </div>
  </>}
  <div hidden={!!result?.discord&&channel!=='whatsapp'}>
  {message&&<p role="status">{message}</p>}
  {canOpen&&fallback&&pending.some(item=>item.id===fallback.id)&&<p><a className="whatsapp-link" href={fallback.href} target="_blank" rel="noopener noreferrer" onClick={event=>{if(Date.now()>fallback.expiresAt){event.preventDefault();void openReminder(fallback.id);}}}>Abrir WhatsApp para {fallback.memberName}</a> · Tu navegador no abrió la ventana automáticamente.</p>}
  {result&&<>
   {canManage&&<label className="reminder-toggle"><input type="checkbox" checked={!!result.settings.enabled} disabled={busy} onChange={event=>{const enabled=event.target.checked;run(()=>request('reminders/settings',{enabled},'PUT'));}}/>Habilitar recordatorios durante la guerra</label>}
   {result.template&&<ReminderTemplate clan={result.clan} template={result.template} busy={busy}
    sample={pending.length ? {...pending[0],remaining:timeLeft(pending[0].endTime)} : null} onSave={saveTemplate}/>}
   {!!result.settings.lastError&&<p className="history-warning" role="status">{result.settings.lastError}</p>}
   {!result.settings.enabled ? <p>La preparación de recordatorios está desactivada.</p>
    : unopened>0 ? <div className="reminder-banner has-reminders" role="status">{unopened} {unopened===1?'recordatorio listo':'recordatorios listos'} para abrir en WhatsApp.</div>
    : !pending.length && <p>No hay jugadores sin atacar en las guerras activas registradas.</p>}
    {!!pending.length&&<div className="table-wrap"><table>
     <caption className="sr-only">Miembros sin ataques en guerras activas</caption>
     <thead><tr><th>MIEMBRO</th><th>GUERRA</th><th>RIVAL</th><th>QUEDAN</th><th>RECORDATORIO</th></tr></thead>
     <tbody>{pending.map(item=><tr key={item.id ?? item.warId+':'+item.memberTag}>
      <td>{item.memberName}<small className="member-tag">{item.memberTag}</small></td>
      <td>{item.kind==='cwl'?`CWL · R${item.round}`:'Normal'}</td>
      <td>{item.opponentName}</td><td>{timeLeft(item.endTime)}</td>
      <td>
       {item.id==null || !result.settings.enabled ? previewStatus(item)
        : canOpen ? <button className="whatsapp-button" disabled={busy} onClick={()=>openReminder(item.id)}>{item.lastOpened?'Abrir de nuevo':'Abrir WhatsApp'}</button>
        : item.lastOpened ? 'Enlace preparado' : 'Pendiente de abrir'}
       {!!item.lastOpened&&<small className="member-tag">Envío sin confirmar</small>}
      </td>
     </tr>)}</tbody>
    </table></div>}
   {canManageContacts&&<details className="reminder-contacts" open={!result.contacts.length}><summary>Teléfonos de los miembros ({result.contacts.length})</summary>
    <form onSubmit={saveContact} className="reminder-contact-form">
     <label>Miembro<select value={selected} onChange={event=>{const tag=event.target.value;setSelected(tag);setPhone(result.contacts.find(contact=>contact.tag===tag)?.phone??'');}} required><option value="">Seleccionar miembro</option>{result.members.map(member=><option key={member.tag} value={member.tag}>{member.name} · {member.tag}</option>)}</select></label>
     <label>Teléfono de WhatsApp<input type="tel" autoComplete="tel" value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+54 9 11 1234 5678" maxLength={40} required/></label>
     <button disabled={busy}>Guardar teléfono</button>
    </form>
    {!!result.contacts.length&&<div className="table-wrap"><table><thead><tr><th>MIEMBRO</th><th>TELÉFONO</th><th>ACCIONES</th></tr></thead><tbody>{result.contacts.map(contact=>{const member=result.members.find(item=>item.tag===contact.tag);return <tr key={contact.tag}><td>{member?.name??contact.tag}{!member&&<small className="member-tag">Ya no está en el clan</small>}</td><td>+{contact.phone}</td><td><button className="text-button" disabled={busy||!member} onClick={()=>{setSelected(contact.tag);setPhone(contact.phone);}}>Editar</button><button className="text-button" disabled={busy} onClick={()=>run(()=>request('reminders/contacts/'+encodeURIComponent(contact.tag),{},'DELETE'))}>Quitar</button></td></tr>;})}</tbody></table></div>}
   </details>}
  </>}
  </div>
 </OverviewSection>;
}


