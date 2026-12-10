/* Carregar ao final da página, no mesmo contexto do aplicativo. */
'use strict';
const sync17=WeddingSync17;
const path17='/rest/v1/wedding_records';
let base17=null, refreshToken17=null, choices17=null, renderedConflict17=null;
let delay17=0,wake17=0;
const query17=id=>path17+'?space_id=eq.'+encodeURIComponent(id)+'&category=eq.settings&record_id=eq.planner';
const context17=()=>({id:space,user:session?.user?.id});
const same17=c=>ready&&space===c.id&&session?.user?.id===c.user;
const busy17=()=>albumBusy||activeUploads15>0||!!document.querySelector('dialog[open]')||hasDraft16();
const mkId17=()=>crypto.randomUUID();
function cleanCover17(data){
 if(data.sharedAlbumCover&&!(data.moments||[]).some(o=>o.images?.includes(data.sharedAlbumCover)))delete data.sharedAlbumCover;
 return data;
}
function snapshot17(){
 const data=cloneData(state);
 data.moments=(data.moments||[]).filter(x=>x.album==='casal');
 return cleanCover17(data);
}
function normalize17(data){
 const old=state;state=cloneData(data||initial);
 try{
  for(const k of ['tasks','budget','guests','payments','vendors','notes','photos','materials'])if(!Array.isArray(state[k]))state[k]=cloneData(initial[k]||[]);
  state.favors??={model:'',extra:4,unit:0,materials:[],checks:[]};
  migrate();upgrade7();
  const local=snapshot17();
  return sync17.identify(local);
 }finally{state=old}
}
function staleLegacy17(raw,remote,b){
 return sync17.collections.filter(k=>Array.isArray(raw?.[k])&&raw[k].some(x=>x&&typeof x==='object'&&!x._syncId)&&!sync17.equal(remote[k],b[k]));
}
async function renew17(force=false){
 const cur=session;
 if(!cur?.refresh_token||!force&&!(cur.expires_at*1000<Date.now()+45000))return;
 if(!refreshToken17){
  refreshToken17=(async()=>{
   const next=await rawRequest17('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:cur.refresh_token});
   if(session===cur&&next?.user?.id===cur.user?.id&&next.access_token)session=next;
  })().finally(()=>refreshToken17=null);
 }
 await refreshToken17;
}
const rawRequest17=request;
request=async function(path,method='GET',body,extra={}){
 const identity=session?.user?.id;
 const authRequired=!!identity&&!path.startsWith('/auth/v1/token')&&!Object.hasOwn(extra,'Authorization');
 if(authRequired)await renew17();
 if(authRequired&&session?.user?.id!==identity)throw Error('Sua sessão mudou.');
 try{return await rawRequest17(path,method,body,extra)}
 catch(e){
  if(!authRequired||e.status!==401||session?.user?.id!==identity)throw e;
  await renew17(true);
  if(session?.user?.id!==identity)throw Error('Sua sessão mudou.');
  return rawRequest17(path,method,body,extra);
 }
};
async function fetch17(c){return (await request(query17(c.id)+'&select=payload,updated_at'))[0]||null}
function schedule17(ms=0){
 clearTimeout(wake17);wake17=setTimeout(()=>void reconcile17(),ms);
}
loadCloud=async function(){
 const row=await fetch17(context17());
 baseline=row?.updated_at||null;
 state=normalize17(row?.payload);base17=snapshot17();
 render();ready=true;gate.hidden=true;app.hidden=false;bottom.hidden=false;
 markSync16('Dados recebidos do servidor.');
};
save=function(){
 cleanCover17(state);updateFavorBudget();sync17.identify(state,mkId17);render();queueSync();
};
queueSync=function(){
 if(!ready)return;
 revision++;pending=true;choices17=null;
 clearConflict17();
 setSyncStatus(navigator.onLine?'Salvando alterações…':'Sem internet. Alterações aguardando envio nesta aba.');
 schedule17();
};
refreshCloud=async function(){
 if(!ready)return;
 delay17=0;
 if(busy17()){setSyncStatus('Conclua o formulário para atualizar sem perder o preenchimento.');return}
 await reconcile17(true);
};
const labels17={tasks:'Tarefas',moments:'Nossa Caminhada',budget:'Orçamento',favors:'Lembrancinhas',guests:'Convidados',payments:'Pagamentos',photos:'Inspirações',vendors:'Fornecedores',notes:'Anotações',preps:'Preparativos',name:'Nome',caption:'Legenda',note:'Observações',images:'Imagens',done:'Concluída',presence:'Presença',date:'Data',amount:'Valor',plan:'Previsto',real:'Contratado'};
function desc17(v){
 if(typeof v==='symbol')return 'Excluído ou ausente';
 if(typeof v==='string')return v.startsWith('data:')?'Imagem':v.slice(0,100)||'Em branco';
 if(typeof v==='number')return String(v);
 if(typeof v==='boolean')return v?'Sim':'Não';
 if(Array.isArray(v))return v.length+' item(ns)';
 return desc17(v?.name||v?.caption||'Registro');
}
function clearConflict17(){
 if(renderedConflict17){renderedConflict17.remove();renderedConflict17=null}
}
function showConflict17(conflicts,stamp,rev){
 if(renderedConflict17?.dataset.stamp===String(stamp)&&renderedConflict17.dataset.rev===String(rev))return;
 clearConflict17();
 const box=document.createElement('article');box.setAttribute('aria-label','Resolver alterações simultâneas');
 box.dataset.stamp=String(stamp);box.dataset.rev=String(rev);
 const title=document.createElement('h2');title.textContent='Alterações no mesmo registro';
 const intro=document.createElement('p');intro.textContent='As duas versões foram preservadas. Escolha o valor a manter em cada item.';
 box.append(title,intro);
 const form=document.createElement('form');const selections=new Map();
 for(const conflict of conflicts){
  const label=document.createElement('label');const path=conflict.path;
  label.textContent=[labels17[path[0]]||'Planejamento',path.length>1&&(labels17[path.at(-1)]||'Registro')].filter(Boolean).join(' · ');
  const select=document.createElement('select');select.required=true;
  for(const [v,t] of [['','Escolha uma versão'],['local','Minha alteração: '+desc17(conflict.local)],['remote','No servidor: '+desc17(conflict.remote)]]){
   const option=document.createElement('option');option.value=v;option.textContent=t;select.append(option);
  }
  label.append(select);form.append(label);selections.set(conflict.id,select);
 }
 const submit=document.createElement('button');submit.textContent='Aplicar escolhas';form.append(submit);
 form.onsubmit=e=>{e.preventDefault();choices17={stamp,rev,byId:new Map([...selections].map(([k,el])=>[k,el.value]))};clearConflict17();schedule17()};
 box.append(form);banner16.after(box);renderedConflict17=box;
}
async function reconcile17(manual=false){
 if(!ready||writing||polling||!base17||(!manual&&document.hidden))return;
 if(!navigator.onLine){setSyncStatus(pending?'Sem internet. Alterações aguardando envio nesta aba.':'Sem internet. Os dados exibidos podem estar desatualizados.');return}
 if(busy17()&&!choices17)return;
 const ctx=context17();polling=true;
 try{
  for(let attempt=0;attempt<3;attempt++){
   const row=await fetch17(ctx);
   if(!same17(ctx)||busy17())return;
   const stamp=row?.updated_at||null, remote=normalize17(row?.payload);
   if(!row&&baseline)throw Error('Registro do servidor indisponível. Nenhum dado foi sobrescrito.');
   const local=snapshot17(),rev=revision;
   const selected=choices17?.stamp===stamp&&choices17.rev===rev?choices17.byId:null;
   const result=sync17.merge(base17,local,remote,selected,staleLegacy17(row?.payload,remote,base17));
   if(result.conflicts.length){
    pending=true;
    showConflict17(result.conflicts,stamp,rev);
    setSyncStatus('Há alterações simultâneas para resolver.');
    return;
   }
   // Guard against unrelated deletions; compare-and-swap version on every write.
   cleanCover17(result.value);
   const needsWrite=!sync17.equal(result.value,remote);
   let nextStamp=stamp;
   if(needsWrite){
    writing=true;
    const updated_at=new Date(Math.max(Date.now(),Date.parse(stamp||'1970-01-01')+1)).toISOString();
    try {
     const payload=result.value;
     const rows=stamp
      ? await request(query17(ctx.id)+'&updated_at=eq.'+encodeURIComponent(stamp)+'&select=updated_at','PATCH',{payload,updated_at},{Prefer:'return=representation'})
      : await request(path17+'?on_conflict=space_id,category,record_id&select=updated_at','POST',{space_id:ctx.id,category:'settings',record_id:'planner',payload,updated_at},{Prefer:'resolution=ignore-duplicates,return=representation'});
     if(!rows.length)continue;
     nextStamp=rows[0].updated_at;
    }finally{writing=false}
   }
   if(!same17(ctx))return;
   delay17=0;baseline=nextStamp;choices17=null;clearConflict17();
   // Keep newer local changes and form indexes intact during a network round-trip.
   if(revision!==rev||busy17()){
    base17=local;pending=true;
    schedule17(200);
    return;
   }
   base17=cloneData(result.value);pending=false;
   if(!sync17.equal(result.value,local)){state=cloneData(result.value);render()}
   markSync16(needsWrite?'Alterações salvas na nuvem.':'Dados conferidos com o servidor.');
   return;
  }
  setSyncStatus('O planejamento mudou durante o envio. Tentando novamente…');
  schedule17(1200);
 }catch(e){
  if(!same17(ctx))return;
  const detail=e.status===401?'Sessão expirada. Exporte as alterações pendentes antes de entrar novamente.':null;
  setSyncStatus(detail||(pending?'Alterações aguardando envio nesta aba.':'Ainda não foi possível atualizar do servidor.'));
  delay17=delay17?Math.min(delay17*2,30000):2000;
  if(pending&&!detail)schedule17(delay17);
 }finally{polling=false;writing=false}
}
autoRefresh=function(){if(!delay17||!pending)void reconcile17()};
window.addEventListener('online',()=>{delay17=0;schedule17()});
window.addEventListener('offline',()=>setSyncStatus(pending?'Sem internet. Alterações aguardando envio nesta aba.':'Sem internet. A atualização volta após a reconexão.'));
window.addEventListener('beforeunload',e=>{if(pending||writing){e.preventDefault();e.returnValue=''}});
function exportPending17(){
 if(!ready||!pending)return;
 // Personal manual backup; private albums/credentials never populate the shared snapshot.
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'meu-casamento-v817',base:base17,local:snapshot17()},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='meu-casamento-alteracoes-pendentes.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const profile17=profile8;
profile8=function(){return profile17().replace('Sincronização automática ativa.</p>','Sincronização automática ativa.</p><button class="secondary" onclick="exportPending17()">Exportar alterações pendentes</button>')};
const origLogout17=logoutCloud;
logoutCloud=async function(){
 if(!pending&&!writing)await origLogout17();
 else setSyncStatus('Sincronize ou exporte alterações pendentes antes de sair.');
};
