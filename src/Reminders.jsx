import { t } from './i18n.js';
import OverviewSection from './OverviewSection.jsx';
import ReminderTemplate from './ReminderTemplate.jsx';
import DiscordReminders from './DiscordReminders.jsx';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {request,useAuth} from './auth.jsx';

function timeLeft(end){
 const minutes=Math.max(0,Math.ceil((Date.parse(end)-Date.now())/60000));
 if(minutes<60)return `${minutes} min`;
 return `${Math.floor(minutes/60)} h${minutes%60?' '+minutes%60+' min':''}`;
}
export default function ReminderButton({loading,kind,round,...props}){
 const dialog=useRef(null);
 const [open,setOpen]=useState(false);
 const context=kind==='normal'?t('Guerra normal'):round?t('CWL · Ronda ')+round:'CWL';
 const title=t('Recordatorios · ')+context;
 return <>
  <button type="button" aria-haspopup="dialog" disabled={loading} onClick={()=>{
   setOpen(true);
   dialog.current.showModal();
  }}>{t("Recordatorios")}</button>
  {createPortal(
   <dialog className="reminder-dialog" ref={dialog} aria-label={title} onClose={()=>setOpen(false)}
    onClick={event=>{if(event.target===event.currentTarget)dialog.current.close();}}>
    {open&&<Reminders {...props} kind={kind} round={round} title={title} close={()=>dialog.current.close()}/>}
   </dialog>,document.body)}
 </>;
}

function Reminders({clanTag,isLeader,kind,round,active,title,close}){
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
   if(body.clan.tag!==clanTag)throw new Error(t('Cambiaste de clan. Actualizá el panel.'));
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
  if(tab){tab.opener=null;tab.document.title=t('Preparando recordatorio');tab.document.body.textContent=t('Verificando los ataques actuales…');}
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
 const pending=result && active ? [...result.reminders,...(result.preview ?? [])]
  .filter(item=>item.kind===kind && (kind!=='cwl'||item.round===round) && Date.parse(item.endTime)>Date.now())
  .map(item=>({...item,remaining:timeLeft(item.endTime),
   progress:item.attacksUsed==null?'':`${item.attacksUsed}/${item.attackLimit}`})) : [];
 const unopened=pending.filter(item=>item.id!=null&&!item.lastOpened).length;
 function previewStatus(item){
  if(!result.contacts.some(contact=>contact.tag===item.memberTag))return t('Sin teléfono');
  if(!result.settings.enabled)return t('Desactivado');
  return t('Pendiente de verificación');
 }
 const emptyMessage=active?t('No hay ataques pendientes registrados.'):kind==='cwl'
  ? t('Elegí una ronda en batalla para ver los ataques pendientes.')
  : t('Los ataques pendientes aparecen cuando hay una guerra normal en batalla.');
 return <OverviewSection enabled={false} panel="reminders" title={title}
  help={<>
   <p>{t("Los contactos, la plantilla y la configuración de cada canal se comparten entre guerra normal y CWL.")}</p>
   <p>{t("Los jugadores aparecen hasta que usan todos sus ataques. En una guerra de dos ataques, 1/2 significa que todavía falta uno. En CWL alcanza con un ataque por ronda.")}</p>
   <p>{t("Discord menciona a las cuentas vinculadas con ataques pendientes. Solo el líder conecta el canal y activa el aviso automático. El líder y los colíderes pueden asociar IDs y enviar avisos manuales.")}</p>
   <p>{t("El líder y los colíderes pueden agregar, editar y quitar teléfonos en cualquier momento. Usá el código de país o, para celulares argentinos, los 10 dígitos con código de área.")}</p>
   <p>{t("Antes de abrir el chat verificamos los ataques. Confirmá el envío en WhatsApp.")}</p>
  </>}
  action={<>
   <button className="text-button" disabled={busy} onClick={()=>load()}>{t("Actualizar")}</button>
   <button className="close-reminders" aria-label={t("Cerrar recordatorios")} onClick={close}>×</button>
  </>}>
  {loading&&<p role="status">{t("Cargando recordatorios…")}</p>}{error&&<p className="error" role="alert">{t(error)}</p>}
  {result?.discord&&<>
   <div className="reminder-channels" role="group" aria-label={t("Canal de recordatorios")}>
    <button aria-pressed={channel==='whatsapp'} onClick={()=>setChannel('whatsapp')}>WhatsApp</button>
    <button aria-pressed={channel==='discord'} onClick={()=>setChannel('discord')}>Discord</button>
   </div>
   <div hidden={channel!=='discord'}>
    <DiscordReminders data={result.discord} clan={result.clan} members={result.members} canManage={canManage}
     refresh={()=>load()} pending={pending} emptyMessage={emptyMessage}/>
   </div>
  </>}
  <div hidden={!!result?.discord&&channel!=='whatsapp'}>
  {message&&<p role="status">{t(message)}</p>}
  {canOpen&&fallback&&pending.some(item=>item.id===fallback.id)&&<p><a className="whatsapp-link" href={fallback.href} target="_blank" rel="noopener noreferrer" onClick={event=>{if(Date.now()>fallback.expiresAt){event.preventDefault();void openReminder(fallback.id);}}}>{t("Abrir WhatsApp para")} {fallback.memberName}</a> {t("· Tu navegador no abrió la ventana automáticamente.")}</p>}
  {result&&<>
   {canManage&&<label className="reminder-toggle"><input type="checkbox" checked={!!result.settings.enabled} disabled={busy} onChange={event=>{const enabled=event.target.checked;run(()=>request('reminders/settings',{enabled},'PUT'));}}/>{t("Habilitar recordatorios durante la guerra")}</label>}
   {result.template&&<ReminderTemplate clan={result.clan} template={result.template} busy={busy}
    sample={pending[0] ?? {kind,round}} onSave={saveTemplate}/>}
   {!!result.settings.lastError&&<p className="history-warning" role="status">{t(result.settings.lastError)}</p>}
   {!result.settings.enabled ? <p>{t("La preparación de recordatorios está desactivada.")}</p>
    : unopened>0 ? <div className="reminder-banner has-reminders" role="status">{unopened} {unopened===1?t('recordatorio listo'):t('recordatorios listos')} {t("para abrir en WhatsApp.")}</div>
    : !pending.length && <p>{emptyMessage}</p>}
    {!!pending.length&&<div className="table-wrap"><table>
     <caption className="sr-only">{t("Miembros con ataques pendientes")}</caption>
     <thead><tr><th>{t("MIEMBRO")}</th><th>{t("RIVAL")}</th><th>{t("QUEDAN")}</th><th>{t("RECORDATORIO")}</th></tr></thead>
     <tbody>{pending.map(item=><tr key={item.id ?? item.warId+':'+item.memberTag}>
      <td>{item.memberName}<small className="member-tag">{item.memberTag}{item.progress && t(" · Ataques {}", item.progress)}</small></td>
      <td>{item.opponentName}</td><td>{item.remaining}</td>
      <td>
       {item.id==null || !result.settings.enabled ? previewStatus(item)
        : canOpen ? <button className="whatsapp-button" disabled={busy} onClick={()=>openReminder(item.id)}>{item.lastOpened?t('Abrir de nuevo'):t('Abrir WhatsApp')}</button>
        : item.lastOpened ? t('Enlace preparado') : t('Pendiente de abrir')}
       {!!item.lastOpened&&<small className="member-tag">{t("Envío sin confirmar")}</small>}
      </td>
     </tr>)}</tbody>
    </table></div>}
   {canManageContacts&&<details className="reminder-contacts" open={!result.contacts.length}><summary>{t("Teléfonos de los miembros (")}{result.contacts.length})</summary>
    <form onSubmit={saveContact} className="reminder-contact-form">
     <label>{t("Miembro")}<select value={selected} onChange={event=>{const tag=event.target.value;setSelected(tag);setPhone(result.contacts.find(contact=>contact.tag===tag)?.phone??'');}} required><option value="">{t("Seleccionar miembro")}</option>{result.members.map(member=><option key={member.tag} value={member.tag}>{member.name} · {member.tag}</option>)}</select></label>
     <label>{t("Teléfono de WhatsApp")}<input type="tel" autoComplete="tel" value={phone} onChange={event=>setPhone(event.target.value)} placeholder="+54 9 11 1234 5678" maxLength={40} required/></label>
     <button disabled={busy}>{t("Guardar teléfono")}</button>
    </form>
    {!!result.contacts.length&&<div className="table-wrap"><table><thead><tr><th>{t("MIEMBRO")}</th><th>{t("TELÉFONO")}</th><th>{t("ACCIONES")}</th></tr></thead><tbody>{result.contacts.map(contact=>{const member=result.members.find(item=>item.tag===contact.tag);return <tr key={contact.tag}><td>{member?.name??contact.tag}{!member&&<small className="member-tag">{t("Ya no está en el clan")}</small>}</td><td>+{contact.phone}</td><td><button className="text-button" disabled={busy||!member} onClick={()=>{setSelected(contact.tag);setPhone(contact.phone);}}>{t("Editar")}</button><button className="text-button" disabled={busy} onClick={()=>run(()=>request('reminders/contacts/'+encodeURIComponent(contact.tag),{},'DELETE'))}>{t("Quitar")}</button></td></tr>;})}</tbody></table></div>}
   </details>}
  </>}
  </div>
 </OverviewSection>;
}


