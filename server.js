'use strict';
// Local shared-world server. Run with: node server.js
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {HUB_MAP,WORLD_MAPS,mapPortals,mapEntry,makeMapMobs,monsterAttack}=require('./maps.js');
const {ARENA_MAP}=require('./maps.js');
const {arenaProfile,arenaTick,arenaSelf,arenaAction}=require('./arena-server.js');
const PORT=Number(process.env.PORT)||3000;
const rooms=new Map(),sessions=new Map(),accounts=new Map();
const dataDir=process.env.MOONVEIL_DATA_DIR||path.join(__dirname,'data');
const accountsFile=path.join(dataDir,'accounts.json');
let accountsDirty=false;
try{for(let [id,value] of Object.entries(JSON.parse(fs.readFileSync(accountsFile,'utf8'))))if(/^[a-f0-9-]{36}$/i.test(id)&&value&&typeof value==='object')accounts.set(id,value)}catch{}
function flushAccounts(){
 if(!accountsDirty)return;
 try{fs.mkdirSync(dataDir,{recursive:true});let tmp=accountsFile+'.tmp';fs.writeFileSync(tmp,JSON.stringify(Object.fromEntries(accounts)));fs.renameSync(tmp,accountsFile);accountsDirty=false}catch(err){console.error('Could not persist player profiles:',err.message)}
}
function cleanProfile(d){
 let a=d&&typeof d==='object'?d:{};
 let out={name:String(a.name||'จอมยุทธ์').slice(0,16),job:clamp(Number(a.job)||0,0,3),gender:a.gender==='m'?'m':'f',lv:clamp(Math.floor(Number(a.lv)||1),1,30),exp:clamp(Math.floor(Number(a.exp)||0),0,100000000),kills:clamp(Math.floor(Number(a.kills)||0),0,10000000),coins:clamp(Math.floor(Number(a.coins)||0),0,100000000),potions:clamp(Math.floor(Number(a.potions)||0),0,100000),points:clamp(Math.floor(Number(a.points)||0),0,100000),stats:{},gear:null,campaign:null};
 for(let k of ['str','int','vit','dex'])out.stats[k]=clamp(Math.floor(Number(a.stats?.[k])||0),0,99);
 if(a.gear&&a.gear.version===1)out.gear=JSON.parse(JSON.stringify(a.gear));
 if(a.campaign&&typeof a.campaign==='object')out.campaign=JSON.parse(JSON.stringify(a.campaign));
 return out;
}
function saveProfile(p,d){if(p.accountId&&d.profile&&typeof d.profile==='object'){accounts.set(p.accountId,{profile:cleanProfile(d.profile),updated:Date.now()});accountsDirty=true}}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function getRoom(name){
 if(!rooms.has(name))rooms.set(name,{areas:new Map(),players:new Map(),parties:new Map()});
 return rooms.get(name);
}
function getArea(r,id){
 if(!r.areas.has(id))r.areas.set(id,{mobs:makeMapMobs(id)});
 return r.areas.get(id);
}
function tick(r){
 let now=Date.now();arenaTick(r,now);for(let area of r.areas.values())for(let m of area.mobs)if(m.hp===0&&now>=m.respawn)m.hp=m.maxHp;
 for(let [id,p] of r.players)if(now-p.seen>15000){leaveParty(r,id,p);r.players.delete(id);sessions.delete(id)}
}
function snapshot(r,token){
 let mapId=r.players.get(token)?.mapId||0;
 let self=r.players.get(token),party=self?.partyId?r.parties.get(self.partyId):null;
 return {mapId,self:arenaSelf(self,Date.now()),party:party?{id:party.id,code:party.code,members:[...party.members].map(memberToken=>{let q=r.players.get(memberToken);return q?{name:q.name,lv:q.lv||1,mapName:WORLD_MAPS[q.mapId]?.name||'ลานประลอง',isLeader:party.leader===memberToken}:null}).filter(Boolean)}:null,partyRewards:[],mobs:getArea(r,mapId).mobs,players:[...r.players.entries()].filter(([id,p])=>id!==token&&p.mapId===mapId).map(([,p])=>({id:p.id,name:p.name,job:p.job,gender:p.gender,hp:p.mapId===ARENA_MAP?p.hp:undefined,maxHp:p.mapId===ARENA_MAP?p.maxHp:undefined,dead:!!p.deadUntil,buffRemaining:Math.max(0,(p.buffUntil||0)-Date.now()),x:p.x,y:p.y,face:p.face,walk:p.walk,back:p.back,dir:p.dir,action:p.action,shot:Date.now()-p.shotAt<(p.shot?.meteor?2000:1000)?{...p.shot,elapsed:Date.now()-p.shotAt}:null}))};
}
function leaveParty(r,token,p){let party=r.parties.get(p.partyId);if(!party)return;party.members.delete(token);p.partyId=null;if(!party.members.size)r.parties.delete(party.id);else if(party.leader===token)party.leader=party.members.values().next().value}
function sharePartyKill(r,killer,mob){
 let party=r.parties.get(killer.partyId);if(!party)return;
 for(let token of party.members){let member=r.players.get(token);if(!member||member===killer||member.mapId!==killer.mapId)continue;
  let penalty=Math.max(.15,1-Math.max(0,(member.lv||1)-mob.level-3)*.08),exp=Math.round((45+mob.level*8)*penalty);
  (member.pendingPartyRewards||(member.pendingPartyRewards=[])).push({mapId:mob.mapId,exp,coins:100+mob.level*85,mob:{id:mob.id,level:mob.level,boss:!!mob.boss,mapId:mob.mapId}});
 }
}
function partyAction(d,r,p,token){
 if(d.action==='leave'){leaveParty(r,token,p);return true}
 if(d.action==='create'){
  if(p.partyId)leaveParty(r,token,p);
  let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase()}while([...r.parties.values()].some(a=>a.code===code));
  let party={id:crypto.randomUUID(),code,leader:token,members:new Set([token])};r.parties.set(party.id,party);p.partyId=party.id;return true;
 }
 if(d.action==='join'){
  let code=String(d.code||'').toUpperCase(),party=[...r.parties.values()].find(a=>a.code===code);
  if(!party||party.members.size>=4)return false;
  if(p.partyId)leaveParty(r,token,p);party.members.add(token);p.partyId=party.id;return true;
 }
 return false;
}
function respond(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
function profile(p,d){
 if(typeof d.name==='string')p.name=d.name.slice(0,16)||'จอมยุทธ์';
 if(Number.isInteger(d.job))p.job=clamp(d.job,0,3);
 if(Number.isInteger(d.lv))p.lv=clamp(d.lv,1,30);
 if(Number.isFinite(d.def))p.def=clamp(Math.floor(d.def),0,120);
 p.gender=d.gender==='f'?'f':'m';if(p.gender==='f')p.buffUntil=0;
 if(Number.isFinite(d.x))p.x=clamp(d.x,20,3180);
 if(Number.isFinite(d.y))p.y=clamp(d.y,20,3180);
 p.face=d.face===-1?-1:1;p.walk=!!d.walk;p.back=!!d.back;p.dir=Number.isInteger(d.dir)?clamp(d.dir,0,3):0;p.seen=Date.now();
 p.action=['idle','walk','run','magicCast','magicAttack','ultimate'].includes(d.action)?d.action:'idle';
}
function pveTick(r,p){
 if(p.mapId<0||p.mapId>=HUB_MAP)return;
 let now=Date.now();if(now<(p.pveNextHit||0))return;
 let mob=getArea(r,p.mapId).mobs.filter(m=>m.hp>0&&Math.hypot(m.x-p.x,m.y-p.y)<(m.boss?82:53)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 if(!mob)return;
 let raw=monsterAttack(mob.level)*(mob.boss?1.75:1),damage=Math.max(1,Math.round(raw-(p.def||0)));
 p.pveNextHit=now+(mob.boss?1800:2500);p.pveHitSeq=(p.pveHitSeq||0)+1;
 (p.pendingPveHits||(p.pendingPveHits=[])).push({seq:p.pveHitSeq,damage,boss:!!mob.boss});
}
async function api(req,res){
 let body='';for await(let chunk of req){body+=chunk;if(body.length>65536){respond(res,413,{});return}}
 let d;try{d=JSON.parse(body)}catch{respond(res,400,{});return}
 if(req.url==='/api/join'){
  let name=String(d.room||'moon').slice(0,24),r=getRoom(name);tick(r);
  let token=crypto.randomUUID(),accountId=/^[a-f0-9-]{36}$/i.test(String(d.accountId||''))?String(d.accountId):null,stored=accountId?accounts.get(accountId)?.profile:null;
  let p={id:crypto.randomUUID(),accountId,mapId:HUB_MAP,job:0,gender:"f",cool:[0,0,0],shotSeq:0};
  if(stored){p.lv=stored.lv;p.str=stored.stats?.str||0;p.int=stored.stats?.int||0;p.vit=stored.stats?.vit||0;p.dex=stored.stats?.dex||0;p.gearAtk=0;p.def=0;p.mapId=HUB_MAP;p.x=1600;p.y=1600;profile(p,stored);arenaProfile(p,stored)}else profile(p,d);
  r.players.set(token,p);sessions.set(token,r);
  respond(res,200,{token,profile:stored||null,...snapshot(r,token)});return;
 }
 let r=sessions.get(d.token),p=r?.players.get(d.token);
 if(!p){respond(res,410,{});return}
 tick(r);
 if(!r.players.has(d.token)){respond(res,410,{});return}
 if(arenaAction(req.url,d,r,p,(status,body)=>respond(res,status,body),snapshot))return;
 if(req.url==='/api/party'){
  if(!partyAction(d,r,p,d.token)){respond(res,400,{error:'party'});return}
  p.seen=Date.now();respond(res,200,{party:snapshot(r,d.token).party});return;
 }
 if(req.url==='/api/sync'){
  if(d.mapId===p.mapId){
   if(p.mapId===ARENA_MAP){
    if(!p.deadUntil&&d.arenaLife===(p.arenaLife||0)){profile(p,d);arenaProfile(p,d);saveProfile(p,d)}
    else p.seen=Date.now();
  }else{profile(p,d);pveTick(r,p)}
  if(p.mapId!==ARENA_MAP)saveProfile(p,d);
  }
  let view=snapshot(r,d.token);view.partyRewards=p.pendingPartyRewards?.splice(0)||[];view.pveHits=p.pendingPveHits?.splice(0)||[];respond(res,200,view);return
 }
 if(req.url==='/api/return'){
  if(p.mapId===ARENA_MAP){respond(res,400,{});return}
  p.mapId=HUB_MAP;p.x=1600;p.y=1600;p.action='idle';p.walk=false;p.shot=null;p.seen=Date.now();
  respond(res,200,snapshot(r,d.token));return;
 }
 if(req.url==='/api/travel'){
  let gate=mapPortals(p.mapId).find(g=>g.to===d.to);
  if(!gate||!Number.isFinite(d.x)||!Number.isFinite(d.y)||Math.hypot(d.x-gate.x,d.y-gate.y)>90){respond(res,400,{});return}
  let entry=mapEntry(p.mapId,gate.to);
  p.mapId=gate.to;p.x=entry.x;p.y=entry.y;p.shot=null;p.shotAt=0;p.action='idle';p.walk=false;p.seen=Date.now();
  respond(res,200,snapshot(r,d.token));return;
 }
 if(req.url==='/api/cast'){
  if(p.mapId===ARENA_MAP){respond(res,400,{});return}
  let mobs=getArea(r,p.mapId).mobs,slot=d.slot,m=mobs.find(m=>m.id===d.id),now=Date.now();
  let str=clamp(Number.isInteger(d.str)?d.str:0,0,99),intel=clamp(Number.isInteger(d.int)?d.int:0,0,99);
  let gearAtk=clamp(Number.isFinite(d.gearAtk)?Math.floor(d.gearAtk):0,0,58);
  let gearMult=[1,1.1,1.15].includes(d.gearMult)?d.gearMult:1;
  if(p.gender==='m'){
   if(!Number.isInteger(slot)||slot<0||slot>3||now<(p.cool[slot]||0)){respond(res,200,{kills:0,mobs});return}
   if(slot===3){p.cool[3]=now+20000;p.buffUntil=now+10000;respond(res,200,{kills:0,buffRemaining:10000,mobs});return}
   if(Number.isFinite(d.x))p.x=clamp(d.x,20,3180);
   if(Number.isFinite(d.y))p.y=clamp(d.y,20,3180);
   if(!m||!m.hp||Math.hypot(m.x-p.x,m.y-p.y)>[95,320,105][slot]+15){respond(res,200,{kills:0,mobs});return}
   p.cool[slot]=now+[480,3000,3400][slot];p.shotAt=now;
   p.shot={seq:++p.shotSeq,x:p.x,y:p.y,tx:m.x,ty:m.y,targetId:m.id,maleSlot:slot};
   let lv=clamp(Number.isInteger(d.lv)?d.lv:1,1,30),boost=now<(p.buffUntil||0)?1.25:1;
   let damage=Math.round(([19,34,40][slot]+(lv-1)*3+str+gearAtk)*gearMult*boost),kills=0;
   let delay=slot===1?Math.min(480,160+Math.hypot(m.x-p.x,m.y-p.y)/850*1000):100;
   let hits=slot===2?4:1;
   for(let i=0;i<hits;i++){
    await new Promise(resolve=>setTimeout(resolve,Math.round(slot===2?(i===0?80:85):delay)));
    if(!m.hp)break;
    let part=hits===1?damage:Math.floor(damage/4)+(i<damage%4?1:0);
    m.hp=Math.max(0,m.hp-part);if(!m.hp){m.respawn=Date.now()+10000;kills++;sharePartyKill(r,p,m);break}
   }
   respond(res,200,{kills,mobs});return;
  }
  if(!Number.isInteger(slot)||slot<0||slot>2||(p.gender==='m'&&slot>0)||!m||!m.hp||now<p.cool[slot]){respond(res,200,{kills:0,mobs});return}
  if(Number.isFinite(d.x))p.x=clamp(d.x,20,3180);
  if(Number.isFinite(d.y))p.y=clamp(d.y,20,3180);
  let range=[(p.gender==='m'||p.job===0)?95:210,170,240][slot];
  if(Math.hypot(m.x-p.x,m.y-p.y)>range+15){respond(res,200,{kills:0,mobs});return}
  p.cool[slot]=now+(p.gender==='m'&&slot===0?480:[600,2300,4900][slot]);p.seen=now;
  if(slot<=2){p.shotAt=now;p.shot={seq:++p.shotSeq,x:p.x,y:p.y,tx:m.x,ty:m.y,targetId:m.id,burst:slot===1,meteor:slot===2}}
  if(slot===1){
   let dx=m.x-p.x,dy=m.y-p.y,dist=Math.hypot((dx-dy)*.82,(dx+dy)*.42);
   let travel=Math.max(.11,Math.min(.19,.08+dist/2200));
   let total=Math.round((28+(clamp(Number.isInteger(d.lv)?d.lv:1,1,30)-1)*3+intel*2+gearAtk)*gearMult);
   let base=Math.floor(total/3),kills=0;
   for(let i=0;i<3;i++){
    await new Promise(resolve=>setTimeout(resolve,Math.round((i===0?travel:.1)*1000)));
    if(!m.hp)break;
    m.hp=Math.max(0,m.hp-base-(i<total%3?1:0));
    if(!m.hp){m.respawn=Date.now()+10000;kills++;sharePartyKill(r,p,m);break}
   }
   respond(res,200,{kills,mobs});return;
  }
  if(slot===0&&p.gender==='m')await new Promise(resolve=>setTimeout(resolve,100));
  if(slot===0&&p.gender!=='m'){
   let dx=m.x-p.x,dy=m.y-p.y,dist=Math.hypot((dx-dy)*.82,(dx+dy)*.42);
   let travel=Math.max(.11,Math.min(.19,.08+dist/2200));
   await new Promise(resolve=>setTimeout(resolve,Math.round(travel*1000)));
  }
  if(slot===2)await new Promise(resolve=>setTimeout(resolve,1520));
  let targets=slot===0?[m]:mobs.filter(a=>a.hp>0&&Math.hypot(a.x-m.x,a.y-m.y)<145);
  let kills=0,lv=clamp(Number.isInteger(d.lv)?d.lv:1,1,30);
  for(let a of targets){if(!a.hp)continue;a.hp=Math.max(0,a.hp-Math.round(([19,28,42][slot]+(lv-1)*3+(slot===0?str:intel*2)+gearAtk)*gearMult));if(!a.hp){a.respawn=Date.now()+10000;kills++;sharePartyKill(r,p,a)}}
  respond(res,200,{kills,mobs});return;
 }
 respond(res,404,{});
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
http.createServer((req,res)=>{
 if(req.method==='POST'&&req.url.startsWith('/api/')){api(req,res).catch(err=>{console.error(err);if(!res.headersSent)respond(res,500,{})});return}
 let url=new URL(req.url,'http://localhost'),file=url.pathname==='/'?'index.html':url.pathname.slice(1);
 if(req.method!=='GET'||(!['maps.js','biomes.js','systems.js','arena.js','campaign.js'].includes(file)&&!['index.html','style.css','game.js','art.js','world.js','sprite-config.js','custom-atlas.js','sprites/latest-character.png','sprites/latest-character-sharp.png','sprites/latest-character-clean.png','sprites/latest-character-final.png','sprites/walk-cycle.png','sprites/walk-cycle-clean.png','sprites/cast-glow.png','sprites/idle-detail.png','sprites/cast-detail.png','sprites/cast-glow-detail.png','sprites/avatar-m.png','sprites/avatar-f.png','sprites/male-idle.png','sprites/male-walk.png','sprites/male-attack.png'].includes(file)&&!/^sprites\/hero-[0-3]-[mf]\.png$/.test(file))){res.writeHead(404);res.end();return}
 fs.readFile(path.join(__dirname,file),(err,data)=>{if(err){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(data)});
}).listen(PORT,'0.0.0.0',()=>console.log('Moonveil Online: http://localhost:'+PORT+'  (room: ?room=moon)'));
setInterval(()=>{for(let [name,r] of rooms){tick(r);if(!r.players.size)rooms.delete(name)}flushAccounts()},5000).unref();
process.on('SIGTERM',flushAccounts);process.on('SIGINT',()=>{flushAccounts();process.exit(0)});


