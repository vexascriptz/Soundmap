'use strict';
const fs=require('node:fs');
const norm=s=>String(s??'').trim().toLowerCase();
const cap=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
function build(raw){
 if(!raw||raw.publicationAuthorized!==true||!Array.isArray(raw.records))throw Error('Authorized records required');
 if(raw.records.length>500000)throw Error('Snapshot exceeds record limit');
 const records=[],byUser=new Map();
 for(const r of raw.records){if(!r||r.publicShare!==true)continue;let artist=cap(r.artist,160),song=cap(r.song,200),owner=cap(r.owner,80),rarity=cap(r.rarity,40)||'Unknown';if(!artist||!song||!owner)continue;let number=Number.isSafeInteger(r.number)&&r.number>0?r.number:null;let price=Number.isSafeInteger(r.price)&&r.price>=0&&r.price<=1e11?r.price:null;
 let item={artist,song,owner,rarity,number,price,edition:cap(r.edition,80)};records.push(item);let key=norm(owner),a=byUser.get(key)||[];a.push(item);byUser.set(key,a);}
 const complete=new Set(Array.isArray(raw.completeCollections)?raw.completeCollections.filter(x=>typeof x==='string').map(norm):[]);
 return {records,byUser,complete,source:cap(raw.source,120)||'Authorized snapshot',updatedAt:cap(raw.updatedAt,40)||null};
}
function priceKey(r){return JSON.stringify([norm(r.artist),norm(r.song),norm(r.rarity),r.number??null,norm(r.edition)])}
function buildPrices(raw){
 if(!raw||raw.publicationAuthorized!==true||!Array.isArray(raw.observations)||raw.observations.length>500000)throw Error('Invalid authorized price observations');
 const groups=new Map(),seen=new Set();
 for(let r of raw.observations){
  if(!r||!cap(r.id,160)||seen.has(r.id)||!cap(r.artist,160)||!cap(r.song,200)||!cap(r.rarity,40)||!Number.isSafeInteger(r.price)||r.price<0||r.price>1e11)continue;
  const number=Number.isSafeInteger(r.number)&&r.number>0?r.number:null;
  if((norm(r.rarity)==='epic'||norm(r.rarity)==='lyrics')&&number===null)continue;
  seen.add(r.id);const key=priceKey({...r,number});const a=groups.get(key)||[];a.push(r.price);groups.set(key,a);
 }
 const bySong=new Map();
 for(const [k,values] of groups){if(values.length<3)continue;values.sort((a,b)=>a-b);let i=Math.floor(values.length/2);bySong.set(k,{price:values.length%2?values[i]:Math.round((values[i-1]+values[i])/2),count:values.length})}
 return {bySong,source:cap(raw.source,120)||'Authorized completed-trade feed',updatedAt:cap(raw.updatedAt,40)||null};
}
function valuation(data,username,prices){
 let original=data.byUser.get(norm(username));if(!original)return null;let matched=0;let items=original.map(item=>{if(item.price!==null||!prices)return item;let match=prices.bySong.get(priceKey(item));if(!match)return item;matched++;return {...item,price:match.price,priceSamples:match.count}});let groups=new Map(),priced=0,total=0;
 for(const item of items){let g=groups.get(item.rarity)||{rarity:item.rarity,count:0,priced:0,value:0};g.count++;if(item.price!==null){priced++;total+=item.price;g.priced++;g.value+=item.price}groups.set(item.rarity,g);}
 return {username:items[0].owner,count:items.length,priced,estimatedValue:priced?total:null,complete:data.complete.has(norm(username)),matchedPriceCount:matched,priceSource:matched?prices.source:null,priceUpdatedAt:matched?prices.updatedAt:null,groups:[...groups.values()],top:items.filter(x=>x.price!==null).sort((a,b)=>b.price-a.price).slice(0,5).map(({artist,song,rarity,number,price})=>({artist,song,rarity,number,price})),source:data.source,updatedAt:data.updatedAt};
}
function createSource({file,url,token,parser=build}={}){
 let snapshot=null,lastError=null,stamp=null,busy=false;
 async function refresh(){if(busy)return;busy=true;try{let raw;
 if(url){let endpoint=new URL(url);if(endpoint.protocol!=='https:'||endpoint.username||endpoint.password)throw Error('Use an HTTPS authorized feed');let r=await fetch(endpoint,{headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{})},redirect:'error',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Provider returned '+r.status);let parts=[],size=0;for await(let chunk of r.body){size+=chunk.length;if(size>40*1024*1024)throw Error('Feed too large');parts.push(Buffer.from(chunk))}raw=JSON.parse(Buffer.concat(parts).toString('utf8'));}
 else if(file){let s=fs.statSync(file);if(s.mtimeMs===stamp&&snapshot)return;if(s.size>40*1024*1024)throw Error('Snapshot too large');raw=JSON.parse(fs.readFileSync(file,'utf8'));let next=parser(raw);snapshot=next;stamp=s.mtimeMs;lastError=null;return;}
 else return;
 snapshot=parser(raw);lastError=null;
 }catch(e){snapshot=null;stamp=null;lastError='Configured feed unavailable';console.error('Quietmap feed refresh failed');}finally{busy=false}}
 if(file||url){refresh();setInterval(refresh,url?300000:15000).unref()}
 return {get:()=>snapshot,status:()=>({configured:!!(file||url),ready:!!snapshot,error:lastError,updatedAt:snapshot?.updatedAt??null}),refresh};
}
module.exports={build,buildPrices,valuation,createSource};
