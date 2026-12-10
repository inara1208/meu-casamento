const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const { chromium }=require('playwright');
const { PGlite }=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const pg=new PGlite();
let serial=Promise.resolve();
const root=process.env.MC818_DIR;
assert(root&&path.isAbsolute(root),'Defina MC818_DIR apontando à compilação local');
const A='00000000-0000-4000-a000-000000000001',B='00000000-0000-4000-a000-000000000002',C='00000000-0000-4000-a000-000000000003';
const S='10000000-0000-4000-a000-000000000001',T='10000000-0000-4000-a000-000000000002';
const ids={A,B,C}, roleUid=(id,fn)=>{
 const run=serial.then(()=>pg.transaction(async tx=>{
  await tx.exec(id?'set local role authenticated':'set local role anon');
  await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[id||'']);
  return fn(tx);
 }));
 serial=run.catch(()=>{});return run;
};
const insert=(tx,space,user,name)=>tx.query('insert into wedding_private_inspiration_folders (space_id,owner_id,name) values ($1,$2,$3) on conflict (space_id,owner_id,name) do nothing',[space,user,name]);
(async()=>{
 let server,browser;
 try{
  await pg.exec(`
   create role anon; create role authenticated;
   create schema auth;
   grant usage on schema auth to anon,authenticated;
   create table auth.users(id uuid primary key);
   create function auth.uid() returns uuid stable language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   create table public.wedding_spaces(id uuid primary key,owner_id uuid not null,partner_id uuid);
   grant select on public.wedding_spaces to authenticated;
   alter table public.wedding_spaces enable row level security;
   create policy members on public.wedding_spaces for select to authenticated using (owner_id=(select auth.uid()) or partner_id=(select auth.uid()));
  `);
  await pg.query('insert into auth.users values ($1),($2),($3)',[A,B,C]);
  await pg.query('insert into wedding_spaces values ($1,$2,$3),($4,$5,null)',[S,A,B,T,C]);
  const m=fs.readdirSync(path.join(__dirname,'../supabase/migrations')).find(x=>x.endsWith('_wedding_private_inspiration_folders.sql'));
  await pg.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations',m),'utf8'));
  await assert.rejects(roleUid(B,tx=>insert(tx,S,A,'Não deve entrar')),{code:'42501'});
  await assert.rejects(roleUid(A,tx=>insert(tx,T,A,'Não deve entrar')),{code:'42501'});
  await assert.rejects(roleUid(C,tx=>insert(tx,S,C,'Não deve entrar')),{code:'42501'});
  await assert.rejects(roleUid(null,tx=>tx.query('select name from wedding_private_inspiration_folders')),{code:'42501'});
  await assert.rejects(roleUid(A,tx=>insert(tx,S,A,'x'.repeat(81))),{code:'23514'});
  console.log('PASS banco: autoria, vínculo, autenticação e validação do nome');
  server=http.createServer((req,res)=>{
   const u=new URL(req.url,'http://localhost'), f=path.resolve(root,'.'+u.pathname);
   if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
   res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'})[path.extname(f)]||'application/octet-stream');
   fs.createReadStream(f).pipe(res);
  }).listen(0,'127.0.0.1');
  if(!server.listening)await require('node:events').once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+'/index.html';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const errors=[];
  let simulateFailure=false;
  async function login(s,legacy){
   const c=await browser.newContext();
   if(legacy)await c.addInitScript(([key,val])=>localStorage.setItem(key,JSON.stringify(val)),['wedding-folders:'+S+':'+A,['Pasta antiga']]);
   await c.route('**/*',async route=>{
    const r=route.request(), u=new URL(r.url());
    if(u.host===new URL(url).host)return route.continue();
    if(u.hostname!=='mc818-local.invalid'){errors.push('Destino inesperado: '+u.hostname);return route.abort()}
    const method=r.method(), respond=(body,status=200)=>route.fulfill({status,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*','content-type':'application/json'},body:status===204?'':JSON.stringify(body)});
    if(method==='OPTIONS')return respond(null,204);
    if(u.pathname==='/auth/v1/token'){
     const who=r.postDataJSON().email?.split('@')[0];
     if(!ids[who])return respond({message:'Conta fictícia inválida'},400);
     return respond({user:{id:ids[who]},access_token:who,refresh_token:'refresh-'+who,expires_at:9999999999});
    }
    const who=r.headers().authorization?.split(' ')[1], id=ids[who];
    if(!id)return respond({message:'Sem sessão'},401);
    if(u.pathname.endsWith('wedding_spaces'))return respond((await roleUid(id,tx=>tx.query('select * from wedding_spaces'))).rows);
    if(u.pathname.endsWith('wedding_private_inspiration_folders')){
     if(simulateFailure&&method==='POST'){simulateFailure=false;return respond({message:'Falha simulada'},503)}
     if(method==='POST'){
      try{
       await roleUid(id,async tx=>{for(const o of r.postDataJSON())await insert(tx,o.space_id,o.owner_id,o.name)});
       return respond(null,204);
      }catch(e){return respond({message:'Operação não permitida'},403)}
     }
     const result=await roleUid(id,tx=>tx.query('select name from wedding_private_inspiration_folders where space_id=$1 and owner_id=$2 order by name',[u.searchParams.get('space_id').slice(3),u.searchParams.get('owner_id').slice(3)]));
     return respond(result.rows);
    }
    return respond([]);
   });
   const p=await c.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   await p.locator('#authForm [name=email]').fill(s+'@example.invalid');
   await p.locator('#authForm [name=password]').fill('ficticia-123');
   await p.locator('#authForm button').first().click();
   await p.locator('main').waitFor({state:'visible'});
   await p.locator('#nav button').filter({hasText:'Inspirações'}).click();
   await p.getByText('Pastas privadas sincronizadas.',{exact:true}).waitFor({timeout:6000});
   return {p,c};
  }
  const a=await login('A',true), b=await login('B');
  const button=(p,n)=>p.locator('#folders14').getByRole('button',{name:n,exact:true});
  assert.equal(await button(a.p,'Pasta antiga').count(),1);
  const create=async(p,name)=>{
   const field=p.locator('main [name=folder]');await field.fill(name);
   await p.getByRole('button',{name:'Criar pasta',exact:true}).click();
  };
  simulateFailure=true;
  await create(a.p,'Pasta vazia');
  await a.p.getByText('Não foi possível salvar a pasta.',{exact:false}).waitFor();
  assert.equal(await button(a.p,'Pasta vazia').count(),0);
  await create(a.p,'Pasta vazia');
  await button(a.p,'Pasta vazia').waitFor();
  assert.equal(await button(b.p,'Pasta vazia').count(),0);
  await a.p.getByRole('button',{name:'Compartilhadas',exact:false}).click();
  assert.equal(await button(a.p,'Pasta vazia').count(),0);
  assert(!await a.p.getByRole('heading',{name:'Pasta vazia',exact:true}).count());
  await a.c.close();
  const a2=await login('A');
  await button(a2.p,'Pasta vazia').waitFor();
  await button(a2.p,'Pasta antiga').waitFor();
  await create(a2.p,'Pasta vazia');
  await a2.p.waitForFunction(()=>!document.querySelector('#folders14 + p')?.textContent?.includes('Não foi possível'));
  assert.deepEqual((await roleUid(A,tx=>tx.query('select name from wedding_private_inspiration_folders order by name'))).rows,[{name:'Pasta antiga'},{name:'Pasta vazia'}]);
  assert.deepEqual((await roleUid(B,tx=>tx.query('select name from wedding_private_inspiration_folders'))).rows,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS navegador: criação sem foto, erro e nova tentativa, um único registro, persistência em novo perfil, migração local e isolamento do parceiro e da seção compartilhada');
 }finally{if(browser)await browser.close();if(server)server.close();await pg.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
