/* Pastas privadas isoladas por casamento e por conta. Não altera wedding_records. */
(() => {
 'use strict';
 const oldRenderInspiration=loadInspiration14, oldNames=folderNames15, oldCreate=createFolder15, oldFolders=folders14, oldGallery=gallery;
 const root='/rest/v1/wedding_private_inspiration_folders';
 const cache=new Map(), busy=new Map(), imported=new Set();
 const ctx=()=>space&&session?.user?.id?{space,user:session.user.id,key:space+':'+session.user.id}:null;
 const current=c=>ctx()?.key===c.key;
 const inPrivate=()=>page==='Inspirações'&&mode14==='private';
 function clean(raw){
  if(typeof raw!=='string')return '';
  const name=raw.trim().replace(/[ \t]+/g,' ');
  return Array.from(name).length>=1&&Array.from(name).length<=80&&!/[\x00-\x1f\x7f]/.test(name)?name:'';
 }
 function legacy(c){
  try{
   const a=JSON.parse(localStorage.getItem('wedding-folders:'+c.key)||'[]');
   if(Array.isArray(a))return [...new Set(a.map(clean).filter(Boolean))].slice(0,100);
  }catch{}
  return [];
 }
 let photoNames=[], photoNamesKey=null;
 const selections=new Map();
 let activeSelection=null;
 gallery=function(id=null){
  if(id!==null)return oldGallery(id);
  const next=(ctx()?.key||'guest')+':'+mode14;
  if(next!==activeSelection){
   if(activeSelection)selections.set(activeSelection,folder14);
   folder14=selections.get(next)||defaults14[0];
   activeSelection=next;
  }
  const original=oldGallery();
  return original.replace('folder14=this.folder.value.trim();if(folder14){createFolder15(folder14)}','createFolder15(this.folder.value)');
 };
 folders14=function(names){
  if(inPrivate()){photoNames=names;photoNamesKey=ctx()?.key}
  return oldFolders(names);
 };
 function updateList(c){
  if(current(c)&&inPrivate())oldFolders(photoNamesKey===c.key?photoNames:[]);
 }
 function status(c,text){
  if(!current(c)||!inPrivate())return;
  let el=document.getElementById('status-pastas-818');
  if(!el){
   el=document.createElement('p');el.id='status-pastas-818';el.setAttribute('role','status');
   document.getElementById('folders14')?.after(el);
  }
  el.textContent=text;
 }
 async function persist(c,names){
  if(!current(c))throw Error('Sessão alterada.');
  await request(root+'?on_conflict=space_id,owner_id,name','POST',names.map(name=>({space_id:c.space,owner_id:c.user,name})),{Prefer:'resolution=ignore-duplicates,return=minimal'});
 }
 async function refresh(c){
  if(busy.has(c.key))return busy.get(c.key);
  const job=(async()=>{
   try {
    if(!imported.has(c.key)){
     const names=legacy(c);
     if(names.length)await persist(c,names);
     if(!current(c))return;
     // Keep original local copy; never lose it if upload fails or the app is downgraded.
     imported.add(c.key);
    }
    const res=await request(root+'?select=name&space_id=eq.'+encodeURIComponent(c.space)+'&owner_id=eq.'+encodeURIComponent(c.user)+'&order=name.asc');
    if(!current(c))return;
    cache.set(c.key,res.map(r=>r.name));
    status(c,'Pastas privadas sincronizadas.');
   }catch(e){
    status(c,'Não consegui sincronizar as pastas privadas. As pastas locais foram preservadas.');
   }
   updateList(c);
  })().finally(()=>busy.delete(c.key));
  busy.set(c.key,job);return job;
 }
 folderNames15=function(){
  if(mode14!=='private')return oldNames();
  const c=ctx();
  return c?[...new Set([...(cache.get(c.key)||[]),...legacy(c)])]:[];
 };
 createFolder15=async function(raw){
  const name=clean(raw);
  if(!name){alert('Use um nome de 1 a 80 caracteres.');return}
  if(mode14!=='private'){folder14=name;return oldCreate(name)}
  const c=ctx();if(!c)return;
  const form=document.querySelector('#folders14')?.parentElement?.querySelector('form');
  const button=form?.querySelector('button');
  if(button?.disabled)return;
  if(button)button.disabled=true;
  try{
   await persist(c,[name]);
   if(!current(c))return;
   cache.set(c.key,[...new Set([...(cache.get(c.key)||[]),name])]);
   if(inPrivate()){folder14=name;render();status(c,'Pasta privada salva e disponível na sua conta.')}
  }catch(e){status(c,'Não foi possível salvar a pasta. Confira a conexão e tente novamente.');}
  finally{if(button?.isConnected)button.disabled=false}
 };
 loadInspiration14=async function(){
  const c=ctx();
  const active=inPrivate()&&c;
  if(active)void refresh(c);
  await oldRenderInspiration();
  if(active&&current(c))updateList(c);
 };
 const refreshWhenVisible=()=>{const c=ctx();if(c&&inPrivate()&&!document.hidden)void refresh(c)};
 window.addEventListener('focus',refreshWhenVisible);
 window.addEventListener('online',refreshWhenVisible);
 document.addEventListener('visibilitychange',refreshWhenVisible);
 setInterval(refreshWhenVisible,15000);
})();
