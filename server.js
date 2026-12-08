'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const port=Number(process.env.PORT||process.env.SERVER_PORT||3000);
const files={'/':'index.html','/index.html':'index.html','/logo.svg':'logo.svg','/artists.json':'artists.json','/LICENSE-artist-data.txt':'LICENSE-artist-data.txt','/extras.js':'extras.js'};
const json=(req,res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:JSON.stringify(obj))};
const norm=x=>String(x??'').trim().toLowerCase();
const artists=JSON.parse(fs.readFileSync(path.join(__dirname,'artists.json'),'utf8'));
function loadShared(key,epic){
 const filename=process.env[key];if(!filename)return null;
 try{
  if(fs.statSync(filename).size>40*1024*1024)throw Error('Snapshot exceeds 40 MB');
  const data=JSON.parse(fs.readFileSync(filename,'utf8'));
  if(data.publicationAuthorized!==true||!Array.isArray(data.records))throw Error('Missing authorization declaration or records');
  const records=data.records.filter(r=>r&&r.publicShare===true&&['artist','song','owner'].every(k=>typeof r[k]==='string'&&r[k].trim())&&(!epic||(Number.isSafeInteger(Number(r.number))&&Number(r.number)>0))).map(r=>({artist:r.artist.slice(0,160),song:r.song.slice(0,200),owner:r.owner.slice(0,80),rarity:String(r.rarity??(epic?'Epic':'Unknown')).slice(0,30),...(epic?{number:Number(r.number)}:{})}));
  return {source:String(data.source??'Authorized snapshot').slice(0,120),updatedAt:String(data.updatedAt??'').slice(0,40),records};
 }catch(e){console.error(key+': '+e.message);return null}
}
const owners=loadShared('QUIETMAP_OWNER_FILE',false),epics=loadShared('QUIETMAP_EPIC_FILE',true);
const server=http.createServer((req,res)=>{
 let url;try{url=new URL(req.url,'http://localhost')}catch{return json(req,res,400,{error:'Invalid URL'})}
 const pathname=url.pathname;res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return json(req,res,405,{error:'Method not allowed'})}
 if(pathname==='/api/health')return json(req,res,200,{status:'ok',version:'0.3.0',artistCount:artists.length,liveSoundmapData:false,sharedOwners:!!owners,sharedEpics:!!epics});
 if(pathname==='/api/artists'){const q=norm(url.searchParams.get('q')).slice(0,120),genre=norm(url.searchParams.get('genre'));const matches=artists.filter(a=>norm(a.name).includes(q)&&(!genre||norm(a.genre)===genre));return json(req,res,200,{source:'community snapshot',total:matches.length,artists:matches.slice(0,100)})}
 if(pathname==='/api/owners'||pathname==='/api/epics'){
  const epic=pathname.endsWith('epics'),data=epic?epics:owners;
  if(!data)return json(req,res,503,{error:'No authorized shared snapshot is configured. Use local import or the existing external index.'});
  const keys=epic?['artist','song','owner','number']:['artist','song','rarity'];
  const query=Object.fromEntries(keys.map(k=>[k,norm(url.searchParams.get(k)).slice(0,160)]));
  if(!Object.values(query).some(Boolean))return json(req,res,400,{error:'Enter a search term.'});
  const records=data.records.filter(r=>keys.every(k=>!query[k]||(k==='number'?String(r[k])===query[k]:norm(r[k]).includes(query[k]))));
  return json(req,res,200,{source:data.source,updatedAt:data.updatedAt,total:records.length,records:records.slice(0,100)});
 }
 if(pathname.startsWith('/api/'))return json(req,res,404,{error:'Unknown API route.'});
 const name=files[pathname];if(!name)return json(req,res,404,{error:'Not found'});
 const type=name.endsWith('.svg')?'image/svg+xml':name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.json')?'application/json; charset=utf-8':name.endsWith('.txt')?'text/plain; charset=utf-8':'text/html; charset=utf-8';
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
 if(req.method==='HEAD')return res.end();
 fs.createReadStream(path.join(__dirname,name)).on('error',()=>res.destroy()).pipe(res);
});
server.listen(port,'0.0.0.0',()=>console.log('Quietmap listening on '+port));
