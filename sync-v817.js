/* V8.17: reconciliação de três versões, sem descarte automático. */
(function(root){
  'use strict';
  const missing = Symbol('ausente');
  const record = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const keys = (...objs) => [...new Set(objs.flatMap(o => Object.keys(o)))];
  function equal(a,b){
    if(a===b) return true;
    if(Array.isArray(a)&&Array.isArray(b)) return a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
    return record(a)&&record(b)&& Object.keys(a).length===Object.keys(b).length &&
      Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  function canonical(v){
    if(Array.isArray(v)) return '['+v.map(canonical).join(',')+']';
    if(record(v)) return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  function fingerprint(s){
    let a=0x811c9dc5,b=0x578c7601;
    for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619); b=Math.imul(b+s.charCodeAt(i),2654435761)}
    return (a>>>0).toString(36)+'-'+(b>>>0).toString(36);
  }
  const collections=['tasks','budget','guests','payments','vendors','notes','photos','materials','preps','moments'];
  function identify(data, fresh){
    for(const list of [...collections,'favorMaterials']){
      const rows=list==='favorMaterials'?data.favors?.materials:data[list];
      if(!Array.isArray(rows)) continue;
      const counts=new Map(), seen=new Set();
      for(const row of rows){
        if(!record(row)) continue;
        // Preserve budget/guest/preparation IDs and use an independent sync identity.
        const natural=typeof row.id==='string'&&row.id?'id:'+row.id:'old:'+fingerprint(canonical(row));
        const ordinal=counts.get(natural)||0;counts.set(natural,ordinal+1);
        let id=typeof row._syncId==='string'&&row._syncId || (fresh&&!row.id?'new:'+fresh():natural+':'+ordinal);
        while(seen.has(id))id+=':dup';
        seen.add(id);row._syncId=id;
      }
    }
    return data;
  }
  function merge(base, local, remote, choice, legacyCollections=[]){
    const conflicts=[];
    function conflict(path,b,l,r){
      const id=JSON.stringify(path);
      if(choice?.has(id)) return choice.get(id)==='local'?l:r;
      conflicts.push({id,path,local:l,remote:r,base:b});return r;
    }
    function walk(b,l,r,path){
      if(equal(l,r))return l;
      if(equal(l,b))return r;
      if(equal(r,b))return l;
      if(path.length===1 && legacyCollections.includes(path[0]))return conflict(path,b,l,r);
      if(record(b)&&record(l)&&record(r)){
        const at=(o,k)=>Object.hasOwn(o,k)?o[k]:missing;
        const entries=keys(r,l,b).map(k=>[k,walk(at(b,k),at(l,k),at(r,k),[...path,k])]).filter(([,v])=>v!==missing);
        return Object.fromEntries(entries);
      }
      if([b,l,r].every(Array.isArray)){
        const all=[...b,...l,...r];
        const key=all.every(v=>record(v)&&typeof v._syncId==='string') ? v=>v._syncId
          : (['checks','inspirationFolders','links'].includes(path.at(-1))&&all.every(v=>typeof v==='string'||typeof v==='number'))?v=>v:null;
        if(key){
          const maps=[b,l,r].map(rows=>new Map(rows.map(v=>[key(v),v])));
          if(maps.some((m,i)=>m.size!==[b,l,r][i].length))return conflict(path,b,l,r);
          const at=(m,k)=>m.has(k)?m.get(k):missing;
          return [...new Set([...maps[2].keys(),...maps[1].keys(),...maps[0].keys()])]
            .map(k=>walk(...maps.map(m=>at(m,k)),[...path,k])).filter(v=>v!==missing);
        }
      }
      return conflict(path,b,l,r);
    }
    return {value:walk(base,local,remote,[]),conflicts};
  }
  const tools={equal,identify,merge,collections,canonical};
  if(typeof module!=='undefined'&&module.exports)module.exports=tools;else root.WeddingSync17=tools;
})(globalThis);
