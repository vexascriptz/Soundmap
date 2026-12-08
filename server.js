'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const port=Number(process.env.PORT||process.env.SERVER_PORT||3000);
const files={'/':'index.html','/index.html':'index.html','/logo.svg':'logo.svg','/artists.json':'artists.json','/LICENSE-artist-data.txt':'LICENSE-artist-data.txt'};
const json=(req,res,status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:JSON.stringify(obj))};
const norm=x=>String(x??'').trim().toLowerCase();
const artists=JSON.parse(fs.readFileSync(path.join(__dirname,'artists.json'),'utf8'));
const server=http.createServer((req,res)=>{
  let url;try{url=new URL(req.url,'http://localhost')}catch{return json(req,res,400,{error:'Invalid URL'})}
  const pathname=url.pathname;res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return json(req,res,405,{error:'Method not allowed'})}
  if(pathname==='/api/health')return json(req,res,200,{status:'ok',version:'0.2.0',artistCount:artists.length,liveSoundmapData:false});
  if(pathname==='/api/artists'){
    const q=norm(url.searchParams.get('q')).slice(0,120),genre=norm(url.searchParams.get('genre'));
    const matches=artists.filter(a=>norm(a.name).includes(q)&&(!genre||norm(a.genre)===genre));
    return json(req,res,200,{source:'community snapshot',total:matches.length,artists:matches.slice(0,100)});
  }
  if(pathname.startsWith('/api/'))return json(req,res,503,{error:'Authorized Soundmap data integration is not configured.'});
  const name=files[pathname];if(!name)return json(req,res,404,{error:'Not found'});
  const type=name.endsWith('.svg')?'image/svg+xml':name.endsWith('.json')?'application/json; charset=utf-8':name.endsWith('.txt')?'text/plain; charset=utf-8':'text/html; charset=utf-8';
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(path.join(__dirname,name)).on('error',()=>res.destroy()).pipe(res);
});
server.listen(port,'0.0.0.0',()=>console.log('Quietmap listening on '+port));
