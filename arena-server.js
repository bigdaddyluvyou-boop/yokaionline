'use strict';
const {ARENA_MAP,HUB_MAP,ARENA_CITY_TRAINER,ARENA_HEALER,ARENA_EXIT,ARENA_SPAWN}=require('./maps.js');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(n,a,b,f=0)=>Number.isFinite(n)?clamp(Math.floor(n),a,b):f;
function arenaProfile(p,d){
 p.lv=num(d.lv,1,30,p.lv||1);p.str=num(d.str,0,99,p.str||0);p.int=num(d.int,0,99,p.int||0);
 p.vit=num(d.vit,0,99,p.vit||0);p.dex=num(d.dex,0,99,p.dex||0);
 p.gearAtk=num(d.gearAtk,0,58,p.gearAtk||0);p.def=num(d.def,0,120,p.def||0);
 p.maxHp=[130,90,110,105][p.job]+(p.lv-1)*12+p.vit*8;
 p.maxMp=[80,130,110,95][p.job]+(p.lv-1)*6+p.dex*5;
 if(p.hp!=null)p.hp=Math.min(p.hp,p.maxHp);
 if(p.mp!=null)p.mp=Math.min(p.mp,p.maxMp);
}
function arenaTick(r,now){
 for(let p of r.players.values()){
  if(p.mapId!==ARENA_MAP)continue;
  if(p.deadUntil){
   if(now<p.deadUntil)continue;
   p.deadUntil=0;p.hp=p.maxHp;p.mp=p.maxMp;p.x=ARENA_SPAWN.x;p.y=ARENA_SPAWN.y;
   p.arenaLife=(p.arenaLife||0)+1;p.action='idle';p.walk=false;p.shot=null;p.arenaRegen=now;
  }
  let seconds=Math.floor((now-(p.arenaRegen||now))/1000);
  if(seconds>0){p.hp=Math.min(p.maxHp,p.hp+seconds);p.mp=Math.min(p.maxMp,p.mp+seconds*3);p.arenaRegen+=seconds*1000}
 }
}
function arenaSelf(p,now){
 if(!p||p.mapId!==ARENA_MAP)return null;
 return {hp:p.hp,mp:p.mp,maxHp:p.maxHp,maxMp:p.maxMp,life:p.arenaLife||0,deadRemaining:Math.max(0,(p.deadUntil||0)-now),x:p.x,y:p.y,lastHit:p.lastHit||null};
}
function near(p,point){return Math.hypot(p.x-point.x,p.y-point.y)<=110}
function arenaAction(url,d,r,p,respond,snapshot){
 let now=Date.now();
 if(url==='/api/arena'){
  if(d.action==='enter'){
   if(p.mapId!==HUB_MAP||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!near(d,ARENA_CITY_TRAINER)){respond(400,{});return true}
   p.mapId=ARENA_MAP;p.x=ARENA_SPAWN.x;p.y=ARENA_SPAWN.y;
   arenaProfile(p,d);p.hp=p.maxHp;p.mp=p.maxMp;p.deadUntil=0;p.arenaLife=0;p.arenaRegen=now;p.arenaCool=[0,0,0,0];p.shot=null;
  }else if(d.action==='leave'){
   if(p.mapId!==ARENA_MAP||p.deadUntil||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!near(d,ARENA_EXIT)){respond(400,{});return true}
   p.mapId=HUB_MAP;p.x=1600;p.y=1600;p.deadUntil=0;p.shot=null;
  }else if(d.action==='heal'){
   if(p.mapId!==ARENA_MAP||p.deadUntil||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!near(d,ARENA_HEALER)){respond(400,{});return true}
   p.hp=p.maxHp;p.mp=p.maxMp;p.arenaRegen=now;
  }else{respond(400,{});return true}
  p.action='idle';p.walk=false;p.seen=now;respond(200,snapshot(r,d.token));return true;
 }
 if(url!=='/api/pvp')return false;
 if(p.mapId!==ARENA_MAP||p.deadUntil){respond(200,{ok:false});return true}
 let slot=d.slot,male=p.gender==='m',cost=(male?[5,12,16,18]:[5,12,22,14])[slot];
 if(!Number.isInteger(slot)||slot<0||slot>3||now<(p.arenaCool?.[slot]||0)||p.mp<cost){respond(200,{ok:false});return true}
 let target=slot===3?null:[...r.players.values()].find(q=>q.id===d.targetId&&q!==p&&q.mapId===ARENA_MAP&&!q.deadUntil);
 let range=(male?[95,320,105,0]:[p.job===0?95:210,170,240,0])[slot];
 if(slot!==3&&(!target||Math.hypot(target.x-p.x,target.y-p.y)>range+15)){respond(200,{ok:false});return true}
 p.mp-=cost;p.arenaCool[slot]=now+(male?[480,3000,3400,20000]:[650,2400,5000,8000])[slot];
 p.action=slot===2?'ultimate':slot===1?'magicCast':'magicAttack';p.seen=now;
 if(slot===3){
  if(male)p.buffUntil=now+10000;
  else{p.hp=Math.min(p.maxHp,p.hp+35);p.mp=Math.min(p.maxMp,p.mp+(p.job===1?35:8))}
  respond(200,{ok:true,...snapshot(r,d.token)});return true;
 }
 let base=(male?[19,34,40]:[19,28,42])[slot]+(p.lv-1)*3+(slot===0||male?p.str:p.int*2)+p.gearAtk;
 let mult=[1,1.1,1.15].includes(d.gearMult)?d.gearMult:1;
 if(male&&now<(p.buffUntil||0))mult*=1.25;
 let defense=target.def||0;
 let damage=Math.max(1,Math.round(base*mult)-defense);
 target.hp=Math.max(0,target.hp-damage);target.lastHit={seq:(target.lastHit?.seq||0)+1,damage};
 if(!target.hp){target.deadUntil=now+3000;target.action='idle';target.walk=false}
 p.shotAt=now;p.shot={seq:++p.shotSeq,x:p.x,y:p.y,tx:target.x,ty:target.y,targetId:target.id,
  maleSlot:male?slot:undefined,burst:!male&&slot===1,meteor:!male&&slot===2};
 respond(200,{ok:true,damage,...snapshot(r,d.token)});return true;
}
module.exports={arenaProfile,arenaTick,arenaSelf,arenaAction};
