'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const norm=x=>String(x??'').trim().toLowerCase();
const fields=['debut','popularity','members','genre','country','gender'];
const regions=new Map(['CA US BB JM MX HT PR','CO BR AR CL UY VE','GB IE SE NO BE ES NL IS FR IT DE DK PL HR CZ RO RU UA','ZA NG GH MA DZ CD TZ','JP TH ID SG PH KR AM KG IL NP PK TR VN','AU NZ'].flatMap((s,i)=>s.split(' ').map(c=>[c,i])));
function category(k,a,b){if(a==null||b==null||a===''||b==='')return 'unknown';if(k==='debut'||k==='popularity'){let d=Number(a)-Number(b);if(!Number.isFinite(d))return 'unknown';if(!d)return 'exact';return (Math.abs(d)<=(k==='debut'?5:50)?'near':'far')+(d<0?'Lower':'Higher')}if(k==='genre'){if(norm(a).replace(/[^a-z0-9]/g,'')===norm(b).replace(/[^a-z0-9]/g,''))return 'exact'}else if(norm(a)===norm(b))return 'exact';if(k==='country'){let x=regions.get(String(a).toUpperCase()),y=regions.get(String(b).toUpperCase());return x===undefined||y===undefined?'unknown':x===y?'near':'far'}return 'far'}
function solve(artists,body){
 let rounds=body?.rounds;if(!Array.isArray(rounds)||rounds.length>6)throw Error('Invalid rounds');
 const valid=new Set(['any','exact','near','far','nearLower','nearHigher','farLower','farHigher']);
 for(let r of rounds){if(!r||typeof r.name!=='string'||!r.name.trim()||r.name.length>160||!r.stats||!r.feedback||!fields.every(k=>valid.has(r.feedback[k])&&(r.feedback[k]==='any'||(['string','number'].includes(typeof r.stats[k])&&String(r.stats[k]).trim().length>0&&String(r.stats[k]).length<=100))))throw Error('Invalid clue')}
 let data=artists.map(a=>({...a}));const key=a=>JSON.stringify([norm(a.name),a.debut,norm(a.genre),norm(a.country)]);
 // Match a specific artist variant, never overwrite every artist sharing a name.
 for(let r of rounds){const variants=data.filter(a=>norm(a.name)===norm(r.name));let a=variants.length===1?variants[0]:variants.find(x=>key(x)===key({name:r.name,...r.stats}));if(a)for(let k of fields){let v=r.stats[k];if((typeof v==='string'||typeof v==='number')&&v!==''&&String(v).length<=100)a[k]=v}}
 const keys=fields.filter(k=>!(k==='popularity'&&body.ignorePop));
 function match(a,r,ks){return ks.every(k=>{let f=r.feedback[k],c=category(k,a[k],r.stats[k]);return f==='any'||c==='unknown'||f===c||(['near','far'].includes(f)&&c.startsWith(f))})}
 function eligible(ks){return data.filter(a=>rounds.every(r=>match(a,r,ks)))}
 const candidates=eligible(keys);
 // Rank all small candidate pools, sample evenly for large pools, and prefer candidates over guesses already played.
 const seen=new Set(rounds.map(r=>key({name:r.name,...r.stats})));
 const pool=candidates.filter(a=>!seen.has(key(a)));
 const sample=pool.length>350?Array.from({length:350},(_,i)=>pool[Math.floor(i*pool.length/350)]):pool;
 let best=null,min=Infinity;
 for(let g of sample){let buckets=new Map();for(let a of candidates){let k=keys.map(k=>category(k,a[k],g[k])).join('|');buckets.set(k,(buckets.get(k)||0)+1)}let score=[...buckets.values()].reduce((sum,n)=>sum+n*n,0);if(score<min){min=score;best=g}}
 if(!best&&candidates.length===1)best=candidates[0];
 const recovery=[];
 if(!candidates.length&&rounds.length){
  for(const k of keys){if(!rounds.some(r=>r.feedback[k]!=='any'))continue;let matches=eligible(keys.filter(x=>x!==k));if(matches.length)recovery.push({field:k,total:matches.length})}
  recovery.sort((a,b)=>a.total-b.total);
 }
 return {total:candidates.length,candidates:candidates.slice(0,100),best,recovery};
}
function str(v,n){if(typeof v!=='string'||!v.trim())throw Error('Missing text field');return v.trim().slice(0,n)}
function price(v){if(v===null||v===undefined||v==='')return null;if(typeof v!=='number'&&typeof v!=='string')throw Error('Invalid price');let n=Number(v);if(!Number.isSafeInteger(n)||n<0||n>1e11)throw Error('Invalid price');return n}
function song(x){if(!x||typeof x!=='object')throw Error('Invalid song');return {artist:str(x.artist,120),song:str(x.song,120),rarity:str(x.rarity||'Other',40),price:price(x.price)}}
function record(key,x){if(key==='wish')return {artist:str(x?.artist,120),song:str(x?.song,120)};let y=song(x);if(key==='prices'){if(y.price===null)throw Error('Price required');y.version=String(x.version??'').slice(0,40);y.date=String(x.date??'').slice(0,40)}return y}
function summary(collection){let total=0,unpriced=0,groups=new Map();for(let s of collection){if(s.price===null)unpriced++;else total+=s.price;let g=groups.get(s.rarity)||{rarity:s.rarity,n:0,v:0};g.n++;g.v+=s.price??0;groups.set(s.rarity,g)}return {total,count:collection.length,unpriced,groups:[...groups.values()]}}
function trade(b){function sum(v){if(typeof v!=='string'||v.length>20000)throw Error('Invalid trade');let a=v.split(/\n/).map(x=>x.trim()).filter(Boolean);if(a.some(x=>!/^\d+$/.test(x)||Number(x)>1e11))throw Error('Use nonnegative whole coin values, one per line.');return a.reduce((s,x)=>s+Number(x),0)}let give=sum(b.give),receive=sum(b.receive);return {give,receive,difference:receive-give}}
function priceKey(p){return JSON.stringify([p.artist,p.song,p.rarity,p.version??''].map(norm))}
function priceGroups(prices){let groups=new Map();for(let p of prices){let key=priceKey(p),g=groups.get(key)||{artist:p.artist,song:p.song,rarity:p.rarity,version:p.version??'',values:[]};g.values.push(p.price);groups.set(key,g)}return [...groups.values()].map(({values,...g})=>{values.sort((a,b)=>a-b);let i=Math.floor(values.length/2);return {...g,median:values.length%2?values[i]:Math.round((values[i-1]+values[i])/2),count:values.length}})}
function fillPrices(d){let groups=new Map(priceGroups(d.prices).map(g=>[priceKey(g),g.median])),changed=0;let records=d.collection.map(s=>{if(s.price!==null||!['common','uncommon','rare'].includes(norm(s.rarity)))return s;let p=groups.get(priceKey(s));if(p===undefined)return s;changed++;return {...s,price:p}});return {records,changed}}
function checklist(d,b){let artist=str(b.artist,120),rarity=String(b.rarity??'').slice(0,40);if(typeof b.titles!=='string'||b.titles.length>100000)throw Error('Invalid track list');let titles=[...new Map(b.titles.split(/\n/).map(x=>x.trim()).filter(Boolean).map(x=>[norm(x),x.slice(0,200)])).values()];if(!titles.length||titles.length>5000)throw Error('Enter up to 5000 track titles');let owned=new Set(d.collection.filter(s=>norm(s.artist)===norm(artist)&&(!rarity||norm(s.rarity)===norm(rarity))).map(s=>norm(s.song)));let missing=titles.filter(x=>!owned.has(norm(x))).map(song=>({artist,song}));return {count:titles.length-missing.length,total:titles.length,missing}}
const keys=['collection','wish','prices'];
function createWorkspace(dir=process.env.QUIETMAP_DATA_DIR||path.join(os.homedir(),'.quietmap-data')){
 fs.mkdirSync(dir,{recursive:true,mode:0o700});const rate=new Map();const limit=20000;let writes=0;
 function session(req,res){let m=(req.headers.cookie||'').match(/(?:^|;\s*)qm_session=([a-f0-9]{64})(?:;|$)/);let id=m?.[1];if(!id||!fs.existsSync(path.join(dir,id+'.json'))){if(!allow('new:'+String(req.socket.remoteAddress),20))throw Object.assign(Error('Too many new sessions'),{status:429});id=crypto.randomBytes(32).toString('hex');save(id,{revision:0,collection:[],wish:[],prices:[]});res.setHeader('Set-Cookie','qm_session='+id+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000'+(req.socket.encrypted||req.headers['x-forwarded-proto']==='https'?'; Secure':''))}return id}
 function allow(key,max=120){let now=Date.now();if(rate.size>10000)for(let [k,v] of rate)if(now-v.t>60000)rate.delete(k);let v=rate.get(key);if(!v||now-v.t>60000){rate.set(key,{t:now,n:1});return true}return ++v.n<=max}
 function read(id){return JSON.parse(fs.readFileSync(path.join(dir,id+'.json'),'utf8'))}
 function save(id,d){let dst=path.join(dir,id+'.json'),tmp=dst+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';fs.writeFileSync(tmp,JSON.stringify(d),{mode:0o600});fs.renameSync(tmp,dst);writes++}
 function update(id,b){let d=read(id);if(b.revision!==d.revision)throw Object.assign(Error('Workspace changed. Reload before saving.'),{status:409});if(!keys.includes(b.key)||!Array.isArray(b.records)||b.records.length>limit)throw Error('Invalid workspace records');d[b.key]=b.records.map(x=>record(b.key,x));d.revision++;save(id,d);return {revision:d.revision,summary:summary(d.collection)}}
 function apply(id,b){let d=read(id);if(b.revision!==d.revision)throw Object.assign(Error('Workspace changed. Reload before saving.'),{status:409});let result=fillPrices(d);d.collection=result.records;d.revision++;save(id,d);return {...result,revision:d.revision,summary:summary(d.collection)}}
 return {session,allow,read,update,apply,dir};
}
async function body(req,max=8*1024*1024){let parts=[],size=0;for await(let c of req){size+=c.length;if(size>max)throw Object.assign(Error('Request too large'),{status:413});parts.push(c)}try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{throw Error('Invalid JSON')}}
function sameOrigin(req){let origin=req.headers.origin;if(!origin)return false;try{return new URL(origin).host===req.headers.host&&['http:','https:'].includes(new URL(origin).protocol)}catch{return false}}
module.exports={solve,category,summary,trade,priceGroups,fillPrices,checklist,createWorkspace,body,sameOrigin};
