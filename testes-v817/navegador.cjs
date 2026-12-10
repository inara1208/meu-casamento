const { chromium }=require('playwright'), assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const png=fs.readFileSync(path.join(root,'v817-pwa/icon-180.png'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const srv=http.createServer((req,res)=>{
  const f=path.join(root,new URL(req.url,'http://localhost').pathname.replace(/^\/meu-casamento/,''));
  if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
  res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
 }).listen(0,'127.0.0.1');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  let row=null;const errors=[];
  const url='http://127.0.0.1:'+srv.address().port+'/meu-casamento/app-v817.html';
  async function device(id,viewport){
   const ctx=await browser.newContext({viewport});const p=await ctx.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   await ctx.route('https://*.supabase.co/**',async route=>{
    const req=route.request(), u=new URL(req.url());
    let body=[],status=200;
    if(req.method()==='OPTIONS'){status=204;}
    else if(u.pathname==='/auth/v1/token')body={access_token:id,refresh_token:'fake-'+id,expires_at:9999999999,user:{id}};
    else if(u.pathname==='/auth/v1/logout'){status=204;}
    else if(u.pathname.endsWith('wedding_spaces'))body=[{id:'espaco-ficticio',owner_id:'A',partner_id:'B'}];
    else if(u.pathname.endsWith('wedding_records')){
     if(req.method()==='GET')body=row?[row]:[];
     else if(req.method()==='POST'&&!row){row=req.postDataJSON();body=[{updated_at:row.updated_at}]}
     else if(req.method()==='PATCH'&&row&&u.searchParams.get('updated_at')==='eq.'+row.updated_at){row=req.postDataJSON();body=[{updated_at:row.updated_at}]}
    }
    await route.fulfill({status,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','access-control-allow-headers':'*','content-type':'application/json'},body:status===204?'':JSON.stringify(body)});
   });
   await p.goto(url);await p.locator('#authForm input[name=email]').fill(id+'@example.invalid');
   await p.locator('#authForm input[name=password]').fill('ficticio-123');
   await p.locator('#authForm button').first().click();await p.locator('main').waitFor({state:'visible'});
   return {p,ctx};
  }
  async function go(p,section){await p.locator('#nav button').filter({hasText:section}).click()}
  async function upload(p,name){
   await p.locator('summary').filter({hasText:'Adicionar novo momento'}).click();
   const f=p.locator('form[onsubmit="momentAdd(event)"]');
   await f.locator('[name=name]').fill(name);await f.locator('[name=date]').fill('2027-01-01');
   await f.locator('[name=images]').setInputFiles({name:'teste.png',mimeType:'image/png',buffer:png});
   await f.getByRole('button',{name:'Adicionar momento'}).click();
   await p.getByRole('heading',{name,exact:true}).waitFor();
  }
  async function sync(p){await p.evaluate(()=>refreshCloud())}
  const {p:a,ctx:ca}=await device('A',{width:390,height:844});
  const {p:b}=await device('B',{width:1000,height:760});
  await go(a,'Nossa História');await go(b,'Nossa História');
  await upload(a,'Foto fictícia 1');
  await b.getByRole('heading',{name:'Foto fictícia 1',exact:true}).waitFor({timeout:12000});
  await b.locator('article').filter({has:b.getByRole('heading',{name:'Foto fictícia 1',exact:true})}).getByRole('button',{name:'Excluir'}).click();
  await b.locator('dialog[open]').getByRole('button',{name:'Confirmar'}).click();
  await a.getByRole('heading',{name:'Foto fictícia 1',exact:true}).waitFor({state:'hidden',timeout:12000});
  await upload(a,'Foto fictícia 2');
  await b.getByRole('heading',{name:'Foto fictícia 2',exact:true}).waitFor({timeout:12000});
  assert.deepEqual(row.payload.moments.map(x=>x.name),['Foto fictícia 2']);
  console.log('OK navegador: A inclui, B vê automaticamente e exclui, A recebe exclusão e inclui nova foto.');
  await ca.setOffline(true);
  await a.evaluate(()=>{state.moments[0].note='Rascunho offline';save()});
  await b.evaluate(()=>{state.moments[0].name='Título editado pela outra conta';save()});
  await b.waitForFunction(()=>!pending,{timeout:5000});
  await ca.setOffline(false);
  await a.waitForFunction(()=>!pending&&state.moments[0].note==='Rascunho offline'&&state.moments[0].name==='Título editado pela outra conta');
  console.log('OK navegador: reconexão integra campos diferentes e mantém ambas as alterações.');
  await ca.setOffline(true);
  await a.evaluate(()=>{state.moments[0].name='Escolha local';save()});
  await b.evaluate(()=>{state.moments[0].name='Escolha remota';save()});
  await b.waitForFunction(()=>!pending);
  await ca.setOffline(false);
  const box=a.getByRole('article',{name:'Resolver alterações simultâneas'});
  await box.waitFor();await box.locator('select').selectOption('local');await box.getByRole('button',{name:'Aplicar escolhas'}).click();
  await a.waitForFunction(()=>!pending);
  assert.equal(row.payload.moments[0].name,'Escolha local');
  console.log('OK navegador: conflito no mesmo campo preserva as versões e respeita escolha.');
  await a.locator('summary').filter({hasText:'Adicionar novo momento'}).click();
  const draft=a.locator('form[onsubmit="momentAdd(event)"] [name=name]');
  await draft.fill('Formulário em andamento');
  await b.evaluate(()=>{state.moments[0].note='Nova edição remota';save()});
  await b.waitForFunction(()=>!pending);
  await a.evaluate(()=>autoRefresh());await sleep(100);
  assert.equal(await draft.inputValue(),'Formulário em andamento');
  console.log('OK navegador: atualização não derruba formulário em edição.');
  const manifest=await a.request.get(new URL('./v817-pwa/manifest.webmanifest',url).href);
  assert(manifest.ok());assert.equal((await manifest.json()).display,'standalone');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
