'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const backend=require('./backend'),catalog=require('./catalog');
const port=Number(process.env.PORT||process.env.SERVER_PORT||3000);
const artistSource=require('./artist-source').createArtistSource({enabled:process.env.QUIETMAP_ARTIST_REFRESH!=='off'});
const main=catalog.createSource({file:process.env.QUIETMAP_CATALOG_FILE||process.env.QUIETMAP_OWNER_FILE,url:process.env.QUIETMAP_CATALOG_URL,token:process.env.QUIETMAP_CATALOG_TOKEN});
const epics=catalog.createSource({file:process.env.QUIETMAP_EPIC_FILE,url:process.env.QUIETMAP_EPIC_URL,token:process.env.QUIETMAP_EPIC_TOKEN});
const prices=catalog.createSource({file:process.env.QUIETMAP_PRICE_FILE,url:process.env.QUIETMAP_PRICE_URL,token:process.env.QUIETMAP_PRICE_TOKEN,parser:catalog.buildPrices});
const files={'/':'index.html','/index.html':'index.html','/logo.svg':'logo.svg','/app.js':'app.js','/app.css':'app.css','/LICENSE-artist-data.txt':'LICENSE-artist-data.txt'};
const norm=x=>String(x??'').trim().toLowerCase();
const json=(req,res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:JSON.stringify(data))};
const rates=new Map();
function limited(req){let key=req.socket.remoteAddress,now=Date.now();if(rates.size>1000)for(let [k,v] of rates)if(now-v.time>60000)rates.delete(k);let r=rates.get(key);if(!r||now-r.time>60000){rates.set(key,{time:now,n:1});return false}return ++r.n>600}
function unavailable(req,res){return json(req,res,503,{error:'The data source is not connected yet. Quietmap cannot retrieve real collections or owners without an authorized feed.'})}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 try{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;
 if(p.startsWith('/api/')&&limited(req))return json(req,res,429,{error:'Too many requests. Try again shortly.'});
 if(p==='/api/solve'){
  if(req.method!=='POST'||!String(req.headers['content-type']||'').startsWith('application/json'))return json(req,res,405,{error:'POST JSON required'});
  return json(req,res,200,backend.solve(artistSource.get(),await backend.body(req,128*1024)));
 }
 if(!['GET','HEAD'].includes(req.method))return json(req,res,405,{error:'Method not allowed'});
 if(p==='/api/health')return json(req,res,200,{status:'ok',version:'0.6.0',artistCount:artistSource.get().length,artistData:artistSource.status(),serverSolver:true,catalog:main.status(),epics:epics.status(),prices:prices.status(),liveSoundmapData:false});
 if(p==='/api/artists'){
  const q=norm(u.searchParams.get('q')).slice(0,120);
  let rows=artistSource.get().filter(a=>norm(a.name).includes(q)).sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q)||Number(norm(b.name).startsWith(q))-Number(norm(a.name).startsWith(q)));
  return json(req,res,200,{artists:rows.slice(0,20),total:rows.length});
 }
 if(p==='/api/valuation'){
  const username=String(u.searchParams.get('username')||'').trim();
  if(!username||username.length>80)return json(req,res,400,{error:'Enter a valid username.'});
  const data=main.get();if(!data)return unavailable(req,res);
  const result=catalog.valuation(data,username,prices.get());if(!result)return json(req,res,404,{error:'No shared collection found for this username.'});
  return json(req,res,200,result);
 }
 if(p==='/api/owners'||p==='/api/epics'){
  const epic=p.endsWith('epics'),data=epic?(epics.get()||main.get()):main.get();
  if(!data)return unavailable(req,res);
  let keys=epic?['artist','song','owner','number']:['artist','song','rarity'];
  let query=Object.fromEntries(keys.map(k=>[k,norm(u.searchParams.get(k)).slice(0,160)]));
  let q=norm(u.searchParams.get('q')).slice(0,160);
  if(!q&&!Object.values(query).some(Boolean))return json(req,res,400,{error:'Enter a search term.'});
  let matches=data.records.filter(r=>(!epic||r.number!==null)&&(!q||[r.artist,r.song,r.owner].some(x=>norm(x).includes(q)))&&keys.every(k=>!query[k]||(k==='number'?String(r.number)===query[k]:norm(r[k]).includes(query[k]))));
  if(epic)matches.sort((a,b)=>a.number-b.number);
  let page=Math.max(1,Math.min(1000,Number(u.searchParams.get('page'))||1));page=Math.floor(page);
  return json(req,res,200,{total:matches.length,page,records:matches.slice((page-1)*50,page*50),source:data.source,updatedAt:data.updatedAt});
 }
 if(p.startsWith('/api/'))return json(req,res,404,{error:'Unknown API route'});
 const name=files[p];if(!name)return json(req,res,404,{error:'Not found'});
 const type=name.endsWith('.svg')?'image/svg+xml':name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':name.endsWith('.txt')?'text/plain; charset=utf-8':'text/html; charset=utf-8';
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
 if(req.method==='HEAD')return res.end();
 fs.createReadStream(path.join(__dirname,name)).on('error',()=>res.destroy()).pipe(res);
 }catch(e){if(!res.headersSent)json(req,res,e.status||400,{error:e.status===413?'Request too large':'Unable to process this request.'});else res.destroy()}
});
server.listen(port,'0.0.0.0',()=>console.log('Quietmap listening on '+port));
