const {test}=require('node:test'), a=require('node:assert/strict');
const {identify,merge}=require('../sync-v817.js');
const f=(moment=[], guests=[])=>identify({moments:moment,guests});
const raw={album:'casal',name:'Foto fictícia',images:['data:image/png;base64,FAKE']};
const clone=structuredClone;
test('exclusão em outra conta não reaparece ao incluir novo momento',()=>{
 const b=f([raw]); const r=clone(b);r.moments=[];
 const l=clone(b);l.moments.push({_syncId:'nova',album:'casal',name:'Nova',images:[]});
 const m=merge(b,l,r);a.deepEqual(m.conflicts,[]);a.deepEqual(m.value.moments.map(x=>x.name),['Nova']);
});
test('criações concorrentes de pessoas têm identidades independentes',()=>{
 const b=f();const l=f([], [{id:'l',name:'Teste L'}]),r=f([],[{id:'r',name:'Teste R'}]);
 a.deepEqual(merge(b,l,r).value.guests.map(x=>x.id),['r','l']);
});
test('mesmo registro com campos distintos integra as alterações',()=>{
 const b=f([raw]),l=clone(b),r=clone(b);
 l.moments[0].date='2027-01-01';r.moments[0].name='Outro título';
 const m=merge(b,l,r);a.equal(m.conflicts.length,0);
 a.equal(m.value.moments[0].name,'Outro título');a.equal(m.value.moments[0].date,'2027-01-01');
});
test('mesmo campo conflitante precisa de decisão explícita',()=>{
 const b=f([raw]),l=clone(b),r=clone(b);
 l.moments[0].name='Minha';r.moments[0].name='Servidor';
 const m=merge(b,l,r);a.equal(m.conflicts.length,1);
 const selected=new Map([[m.conflicts[0].id,'local']]);
 a.equal(merge(b,l,r,selected).value.moments[0].name,'Minha');
});
test('edição e exclusão simultâneas não ressuscitam silenciosamente',()=>{
 const b=f([raw]),l=clone(b);
 l.moments[0].name='Minha edição'; const m=merge(b,l,f());
 a.equal(m.conflicts.length,1);a.deepEqual(m.value.moments,[]);
});
test('uma operação repetida após perder resposta é idempotente',()=>{
 const b=f(), l=f([], [{id:'l',name:'Teste'}]);
 const m=merge(b,l,clone(l));a.equal(m.value.guests.length,1);a.equal(m.conflicts.length,0);
});
test('identidade de legado é estável após ordenação do JSONB',()=>{
 const b=identify({moments:[{name:'X',album:'casal'}]}),r=identify({moments:[{album:'casal',name:'X'}]});
 a.equal(b.moments[0]._syncId,r.moments[0]._syncId);
});
test('preserva edições não relacionadas durante mudança feita no cliente antigo',()=>{
 const b=f([raw]),l=clone(b),r=f([{...raw,name:'Cliente antigo'}]);
 l.guests.push({_syncId:'nova',id:'nova',name:'Convidado'});
 const m=merge(b,l,r,null,['moments']);
 a.equal(m.conflicts.length,0);a.equal(m.value.guests.length,1);a.equal(m.value.moments[0].name,'Cliente antigo');
});
test('dois clientes em conflito caso um antigo edite uma coleção sem identidade',()=>{
 const b=f([raw]),l=clone(b),r=f([{...raw,name:'Cliente antigo'}]);
 l.moments[0].name='Cliente novo';const m=merge(b,l,r,null,['moments']);
 a.equal(m.conflicts.length,1);a.deepEqual(m.conflicts[0].path,['moments']);
});
