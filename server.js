'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const port=Number(process.env.PORT||process.env.SERVER_PORT||3000);
const files={'/':'index.html','/index.html':'index.html','/logo.svg':'logo.svg'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end();}
  if(pathname==='/api/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?undefined:JSON.stringify({status:'ok',version:'0.1.0',liveSoundmapData:false}));}
  if(pathname.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?undefined:JSON.stringify({error:'Authorized data integration is not configured.'}));}
  const name=files[pathname];
  if(!name){res.writeHead(404);return res.end('Not found');}
  res.writeHead(200,{'Content-Type':name.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8','Cache-Control':'no-cache'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(path.join(__dirname,name)).pipe(res);
});
server.listen(port,'0.0.0.0',()=>console.log('Quietmap listening on '+port));
