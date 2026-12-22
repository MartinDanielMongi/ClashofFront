import { t, setRegionalLanguage } from './i18n.js';
import React,{createContext,useCallback,useContext,useEffect,useState} from 'react';

export async function request(path,body,method='POST',{signal}={}){
 const response=await fetch('/api/auth/'+path,{method:body===undefined?'GET':method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal});
 if(path==='me' && !signal?.aborted)setRegionalLanguage(response.headers.get('X-Region-Language'));
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(result.error||t('No se pudo completar la solicitud.')),{status:response.status});
 return result;
}
const AuthContext=createContext(null);
function hasAccountAction(){const params=[new URLSearchParams(location.hash.slice(1)),new URLSearchParams(location.search)];return params.some(p=>p.has('verifyEmail')||p.has('resetPassword'));}
export function AuthProvider({children}){
 const[user,setUser]=useState(null),[ready,setReady]=useState(false),[sessionError,setSessionError]=useState('');
 const[actionPending,setActionPending]=useState(hasAccountAction),[version,setVersion]=useState(0);
 const retrySession=useCallback(()=>setVersion(v=>v+1),[]);
 useEffect(()=>{
  const controller=new AbortController();setReady(false);setSessionError('');
  request('me',undefined,'GET',{signal:controller.signal}).then(result=>{if(!controller.signal.aborted)setUser(result.user);}).catch(error=>{if(error.name!=='AbortError')setSessionError('No se pudo recuperar tu sesión. Intentá nuevamente.');}).finally(()=>{if(!controller.signal.aborted)setReady(true);});
  return()=>controller.abort();
 },[version]);
 return <AuthContext.Provider value={{user,setUser,ready,sessionError,retrySession,actionPending,setActionPending}}>{children}</AuthContext.Provider>;
}
export function useAuth(){return useContext(AuthContext);}
