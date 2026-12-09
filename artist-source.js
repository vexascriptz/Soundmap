'use strict';
const fs=require('node:fs'),path=require('node:path');
const URL='https://raw.githubusercontent.com/smartistguesser/soundmap-artist-guesser/main/data/artists.json';
function validate(rows){
 if(!Array.isArray(rows)||rows.length<100||rows.length>10000)throw Error('Invalid artist dataset size');
 const seen=new Set(),out=[];
 for(const a of rows){
  if(!a||typeof a.name!=='string'||!a.name.trim()||a.name.length>160||!Number.isInteger(a.debut)||a.debut<1800||a.debut>2100||!Number.isInteger(a.popularity)||a.popularity<1||a.popularity>100000||!['members','genre','country','gender'].every(k=>typeof a[k]==='string'&&a[k].length<=100))continue;
  let key=JSON.stringify([a.name.trim().toLowerCase(),a.debut,a.popularity,a.members,a.genre,a.country,a.gender]);if(seen.has(key))continue;seen.add(key);out.push({name:a.name.trim(),debut:a.debut,popularity:a.popularity,members:a.members,genre:a.genre,country:a.country,gender:a.gender});
 }
 if(out.length<rows.length*.95)throw Error('Too many invalid artist rows');return out;
}
function createArtistSource({file=path.join(__dirname,'artists.json'),refreshMs=6*60*60*1000,enabled=true}={}){
 let current=validate(JSON.parse(fs.readFileSync(file,'utf8'))),checkedAt=null,source='Bundled MIT community dataset',etag=null,lastError=null,busy=false;
 async function refresh(){if(!enabled||busy)return;busy=true;try{
  const r=await fetch(URL,{headers:{Accept:'application/json',...(etag?{'If-None-Match':etag}:{})},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(r.status===304){checkedAt=new Date().toISOString();lastError=null;return}
  if(!r.ok)throw Error('Upstream unavailable');
  const parts=[];let bytes=0;for await(const c of r.body){bytes+=c.length;if(bytes>4*1024*1024)throw Error('Artist dataset too large');parts.push(Buffer.from(c))}
  const next=validate(JSON.parse(Buffer.concat(parts).toString('utf8')));
  if(next.length<current.length*.8)throw Error('Unexpected dataset shrink');
  current=next;etag=r.headers.get('etag');checkedAt=new Date().toISOString();source='smartistguesser community dataset';lastError=null;
 }catch(e){lastError='Refresh unsuccessful; using last validated artist dataset'}finally{busy=false}}
 if(enabled){refresh();setInterval(refresh,refreshMs).unref()}
 return {get:()=>current,status:()=>({count:current.length,source,checkedAt,lastError}),refresh};
}
module.exports={validate,createArtistSource};
