/* Demonstração com dados fictícios, isolada do Supabase real. */
(() => {
 'use strict';
 const dbKey='mc-v817-demonstracao-v1';
 const seed=()=>({record:null,items:[],objects:{}});
 const db=()=>JSON.parse(localStorage.getItem(dbKey)||'null')||seed();
 const response=(value,status=200)=>new Response(status===204?null:JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
 const mutate=fn=>{
  const call=async()=>{const d=db();const result=await fn(d);localStorage.setItem(dbKey,JSON.stringify(d));return result};
  return navigator.locks?navigator.locks.request(dbKey,call):call();
 };
 const auth=uid=>({access_token:'demo-'+uid,refresh_token:'demo-'+uid,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:uid}});
 const inputJSON=opt=>JSON.parse(opt.body||'null');
 const b64=blob=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(blob)});
 const readData=s=>{
  const [h,d]=s.split(',');const buf=Uint8Array.from(atob(d),c=>c.charCodeAt(0));
  return new Response(buf,{headers:{'content-type':h.slice(5,h.indexOf(';'))}});
 };
 window.fetch=async (url,opt={})=>{
  const u=new URL(url,location.href),p=u.pathname,method=opt.method||'GET';
  const account=opt.headers?.Authorization?.match(/^Bearer demo-([AB])$/)?.[1];
  const q=k=>u.searchParams.get(k)?.replace(/^eq\./,'');
  if(p==='/auth/v1/token'){
   const attempt=inputJSON(opt);
   if(u.searchParams.get('grant_type')==='refresh_token'){
    const id=attempt.refresh_token.match(/^demo-([AB])$/)?.[1];return id?response(auth(id)):response({message:'Sessão de teste inválida.'},401);
   }
   const id=({'inara@demo.invalid':'A','wigner@demo.invalid':'B'})[attempt.email];
   return id&&attempt.password==='casamento-teste'?response(auth(id)):response({message:'Use uma das contas de demonstração indicadas nesta página.'},400);
  }
  if(p==='/auth/v1/logout')return response(null,204);
  if(p.startsWith('/auth/'))return response({message:'Cadastro e recuperação por e-mail não estão disponíveis na demonstração.'},403);
  if(!account)return response({message:'Entre em uma conta de teste.'},401);
  if(p==='/rest/v1/wedding_spaces')return response([{id:'casamento-ficticio',owner_id:'A',partner_id:'B'}]);
  if(p.includes('/rpc/'))return response({message:'As duas contas fictícias já estão vinculadas.'},403);
  if(p==='/rest/v1/wedding_records'){
   if(method==='GET'){const r=db().record;return response(r?[r]:[])}
   return mutate(d=>{
    if(method==='PATCH'&&d.record?.updated_at!==q('updated_at')||method==='POST'&&d.record)return response([]);
    d.record=inputJSON(opt);return response([{updated_at:d.record.updated_at}],method==='POST'?201:200);
   });
  }
  if(p==='/rest/v1/wedding_album_items'){
   const mine=d=>d.items.filter(r=>r.owner_id===account&&(!q('id')||r.id===q('id')));
   if(method==='GET')return response(mine(db()));
   return mutate(d=>{
    if(method==='POST'){const item=inputJSON(opt);if(item.owner_id!==account)return response({},403);d.items.push({...item,created_at:new Date().toISOString()});return response(null,204)}
    if(method==='PATCH'){for(const r of mine(d))r.caption=inputJSON(opt).caption;return response(null,204)}
    if(method==='DELETE'){d.items=d.items.filter(r=>!mine(d).includes(r));return response(null,204)}
    return response({},405);
   });
  }
  if(p.startsWith('/storage/v1/object/')){
   const key=decodeURIComponent(p.split('wedding-photos/')[1]||'');
   if(!key.startsWith(account+'/'))return response({},403);
   if(method==='GET'){const blob=db().objects[key];return blob?readData(blob):response({},404)}
   return mutate(async d=>{if(method==='POST')d.objects[key]=await b64(opt.body);else if(method==='DELETE')delete d.objects[key];return response(null,204)});
  }
  return response({message:'Rota indisponível na demonstração.'},404);
 };
})();
