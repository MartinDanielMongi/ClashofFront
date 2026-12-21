// Vercel genera esta regla al desplegar. Las credenciales viven en Railway.
const target=process.env.BACKEND_URL?.trim();
if(!target)throw new Error('Configurá BACKEND_URL en Vercel con la URL pública HTTPS de Railway.');
const api=new URL(target);
if(api.protocol!=='https:'||api.username||api.password||api.pathname!=='/'||api.search||api.hash){
 throw new Error('BACKEND_URL debe ser un origen HTTPS sin ruta, credenciales ni parámetros.');
}
export const config={
 framework:'vite',
 buildCommand:'npm run build',
 outputDirectory:'dist',
 rewrites:[{source:'/api/:path*',destination:api.origin+'/api/:path*'}]
};
