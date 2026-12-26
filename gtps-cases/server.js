const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, ADMIN_TOKEN=process.env.ADMIN_TOKEN||'';
const dbPath=path.join(__dirname,'data.json');
const cases=[{id:'starter',name:'Starter Case',price:500,icon:'🌱',rewards:[['Dirt',65,'common'],['Cave Background',25,'rare'],['Diamond Lock',10,'epic']]},{id:'rare',name:'Rare Case',price:2500,icon:'💠',rewards:[['Blue Block',60,'common'],['Diamond Lock',30,'rare'],['Golden Angel Wings',10,'legendary']]},{id:'epic',name:'Epic Case',price:7000,icon:'🔮',rewards:[['Diamond Lock',55,'rare'],['Golden Angel Wings',35,'epic'],['Phoenix Wings',10,'legendary']]},{id:'legend',name:'Legendary Case',price:15000,icon:'👑',rewards:[['Golden Angel Wings',60,'epic'],['Phoenix Wings',30,'legendary'],['Legendary Dragon',10,'legendary']]}];
let db;try{db=JSON.parse(fs.readFileSync(dbPath,'utf8'))}catch{db={users:{},sessions:{},withdrawals:[]}};
function save(){fs.writeFileSync(dbPath+'.tmp',JSON.stringify(db,null,2));fs.renameSync(dbPath+'.tmp',dbPath)}
function json(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function body(req){return new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>10000){reject(Error('Too large'));req.destroy()}});req.on('end',()=>{try{resolve(JSON.parse(b||'{}'))}catch{reject(Error('Invalid JSON'))}})})}
function token(){return crypto.randomBytes(32).toString('hex')}
function user(req){const t=(req.headers.authorization||'').replace(/^Bearer /,'');const id=db.sessions[t];return id?db.users[id]:null}
function publicUser(u){return {name:u.name,balance:u.balance,inventory:u.inventory}}
function reply(res,fn){try{fn()}catch(e){json(res,400,{error:e.message})}}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/api/cases')return json(res,200,cases.map(({id,name,price,icon,rewards})=>({id,name,price,icon,rewards:rewards.map(([name,chance,rarity])=>({name,chance,rarity}))})));
 if(req.method==='GET'&&url.pathname==='/api/me'){let u=user(req);return json(res,u?200:401,u?publicUser(u):{error:'Log in first'})}
 if(req.method==='GET'&&url.pathname==='/api/withdrawals'){let u=user(req);return json(res,u?200:401,u?db.withdrawals.filter(w=>w.user===u.name):{error:'Log in first'})}
 if(req.method==='GET'&&url.pathname==='/api/admin/withdrawals'){if(!ADMIN_TOKEN||req.headers['x-admin-token']!==ADMIN_TOKEN)return json(res,403,{error:'Admin token required'});return json(res,200,db.withdrawals)}
 if(req.method==='POST'){
  let b;try{b=await body(req)}catch(e){return json(res,400,{error:e.message})}
  return reply(res,()=>{
   if(url.pathname==='/api/login'){
    const name=String(b.name||'').trim();if(!/^[a-zA-Z0-9_]{3,20}$/.test(name))throw Error('Use 3–20 letters, digits or underscores');
    const id=name.toLowerCase();if(!db.users[id])db.users[id]={name,balance:50000,inventory:[]};
    const t=token();db.sessions[t]=id;save();return json(res,200,{token,user:publicUser(db.users[id])});
   }
   if(url.pathname==='/api/admin/update'){
    if(!ADMIN_TOKEN||b.adminToken!==ADMIN_TOKEN)return json(res,403,{error:'Admin token required'});
    const w=db.withdrawals.find(x=>x.id===b.id);if(!w)throw Error('Request not found');
    if(w.status!=='pending')throw Error('Request already resolved');
    if(!['completed','rejected'].includes(b.status))throw Error('Invalid status');
    w.status=b.status;if(b.status==='rejected'){const u=db.users[w.user.toLowerCase()];if(u)u.inventory.push({id:w.itemId,name:w.itemName,rarity:w.rarity})}save();return json(res,200,{ok:true});
   }
   const u=user(req);if(!u)return json(res,401,{error:'Log in first'});
   if(url.pathname==='/api/open'){
    const c=cases.find(x=>x.id===b.caseId);if(!c)throw Error('Unknown case');if(u.balance<c.price)throw Error('Not enough demo gems');
    const roll=crypto.randomInt(1,101);let sum=0,won=c.rewards[c.rewards.length-1];for(const r of c.rewards){sum+=r[1];if(roll<=sum){won=r;break}}
    u.balance-=c.price;const item={id:crypto.randomUUID(),name:won[0],rarity:won[2]};u.inventory.push(item);save();return json(res,200,{item,user:publicUser(u)});
   }
   if(url.pathname==='/api/withdraw'){
    const index=u.inventory.findIndex(x=>x.id===b.itemId);if(index<0)throw Error('Item unavailable');
    const [item]=u.inventory.splice(index,1);const w={id:crypto.randomUUID(),user:u.name,itemId:item.id,itemName:item.name,rarity:item.rarity,status:'pending',created:new Date().toISOString()};db.withdrawals.push(w);save();return json(res,200,{withdrawal:w,user:publicUser(u)});
   }
   json(res,404,{error:'Not found'});
  });
 }
 if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
 const file=path.join(__dirname,'public',url.pathname==='/'?'index.html':url.pathname);
 if(!file.startsWith(path.join(__dirname,'public')+path.sep))return json(res,403,{error:'Forbidden'});
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});res.end(data)});
}).listen(PORT,()=>console.log('Demo at http://localhost:'+PORT));
