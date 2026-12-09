'use strict';
const fs=require('node:fs');
const norm=s=>String(s??'').trim().toLowerCase();
const cap=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
function build(raw){
 if(!raw||raw.publicationAuthorized!==true||!Array.isArray(raw.records))throw Error('Authorized records required');
 if(raw.records.length>500000)throw Error('Snapshot exceeds record limit');
 const records=[],byUser=new Map();
 for(const r of raw.records){if(!r||r.publicShare!==true)continue;let artist=cap(r.artist,160),song=cap(r.song,200),owner=cap(r.owner,80),rarity=cap(r.rarity,40)||'Unknown';if(!artist||!song||!owner)continue;let number=Number.isSafeInteger(r.number)&&r.number>0?r.number:null;let price=Number.isSafeInteger(r.price)&&r.price>=0&&r.price<=1e11?r.price:null;
 let item={artist,song,owner,rarity,number,price};records.push(item);let key=norm(owner),a=byUser.get(key)||[];a.push(item);byUser.set(key,a);}
 const complete=new Set(Array.isArray(raw.completeCollections)?raw.completeCollections.filter(x=>typeof x==='string').map(norm):[]);
 return {records,byUser,complete,source:cap(raw.source,120)||'Authorized snapshot',updatedAt:cap(raw.updatedAt,40)||null};
}
function valuation(data,username){
 let items=data.byUser.get(norm(username));if(!items)return null;let groups=new Map(),priced=0,total=0;
 for(const item of items){let g=groups.get(item.rarity)||{rarity:item.rarity,count:0,priced:0,value:0};g.count++;if(item.price!==null){priced++;total+=item.price;g.priced++;g.value+=item.price}groups.set(item.rarity,g);}
 return {username:items[0].owner,count:items.length,priced,estimatedValue:priced?total:null,complete:data.complete.has(norm(username)),groups:[...groups.values()],top:items.filter(x=>x.price!==null).sort((a,b)=>b.price-a.price).slice(0,5).map(({artist,song,rarity,number,price})=>({artist,song,rarity,number,price})),source:data.source,updatedAt:data.updatedAt};
}
function createSource({file,url,token}={}){
 let snapshot=null,lastError=null,stamp=null,busy=false;
 async function refresh(){if(busy)return;busy=true;try{let raw;
 if(url){let endpoint=new URL(url);if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error('Use an HTTPS authorized feed');let r=await fetch(endpoint,{headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{})},redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Provider returned '+r.status);let parts=[],size=0;for await(let chunk of r.body){size+=chunk.length;if(size>40*1024*1024)throw Error('Feed too large');parts.push(Buffer.from(chunk))}raw=JSON.parse(Buffer.concat(parts).toString('utf8'));}
 else if(file){let s=fs.statSync(file);if(s.mtimeMs===stamp&&snapshot)return;if(s.size>40*1024*1024)throw Error('Snapshot too large');raw=JSON.parse(fs.readFileSync(file,'utf8'));let next=build(raw);snapshot=next;stamp=s.mtimeMs;lastError=null;return;}
 else return;
 snapshot=build(raw);lastError=null;
 }catch(e){snapshot=null;stamp=null;lastError='Configured feed unavailable';console.error('Quietmap feed refresh failed');}finally{busy=false}}
 if(file||url){refresh();setInterval(refresh,url?300000:15000).unref()}
 return {get:()=>snapshot,status:()=>({configured:!!(file||url),ready:!!snapshot,error:lastError,updatedAt:snapshot?.updatedAt??null}),refresh};
}
module.exports={build,valuation,createSource};
