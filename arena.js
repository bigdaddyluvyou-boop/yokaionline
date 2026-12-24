'use strict';
const ARENA_NPCS=[
 {id:'arenaHeal',label:'ผู้ฟื้นฟู',icon:'✚',job:2,...ARENA_HEALER},
 {id:'arenaLeave',label:'ผู้ฝึกฝน',icon:'◈',job:0,...ARENA_EXIT}
];
let arenaLife=-1,arenaDeadUntil=0,arenaTarget=null,arenaApproach=null,arenaAuto=false,arenaCasting=false,arenaHitSeq=0;
function arenaNpcs(){
 return currentMap===HUB_MAP?CITY_VENDORS:currentMap===ARENA_MAP?ARENA_NPCS:[];
}
function arenaStats(){
 return {lv:p.lv,str:stats.str,int:stats.int,vit:stats.vit,dex:stats.dex,gearAtk:gearAttack(),def:gearDefense()};
}
function openArenaNpc(id){
 if(!['trainer','arenaHeal','arenaLeave'].includes(id))return false;
 stopBot();
 let heal=id==='arenaHeal',enter=id==='trainer',title=heal?'ผู้ฟื้นฟู': 'ผู้ฝึกฝน';
 showDialog(panelHeading(heal?'✚':'◈',title,'MOONVEIL ARENA')+
  '<p>'+(heal?'ฟื้น HP และ MP เต็มทันทีโดยไม่มีค่าใช้จ่าย':enter?'เข้าสู่ลานประลองออนไลน์ ผู้เล่นในห้องเดียวกันสามารถประลองกันได้':'ออกจากลานประลองกลับนครซากุระจันทรา')+'</p>'+
  '<div class="panelactions"><button class="primary" id="arenaNpcAction">'+(heal?'ฟื้นฟูฟรี':enter?'วาร์ปเข้าลาน PVP':'วาร์ปออกจากลาน')+'</button></div>');
 $('arenaNpcAction').onclick=()=>arenaNpcAction(heal?'heal':enter?'enter':'leave');
 return true;
}
async function arenaNpcAction(action){
 if(!online){toast('เปิดเกมผ่านเซิร์ฟเวอร์เพื่อเล่น PVP ออนไลน์');return}
 if(travelBusy||arenaDeadUntil>Date.now())return;
 travelBusy=true;
 try{
  let a=await api('/api/arena',{token,action,x:p.x,y:p.y,...arenaStats()});
  if(action==='enter'||action==='leave'){
   closeDialog();changeMap(a.mapId,a.mobs);
   if(action==='enter'){arenaLife=-1;applyArenaSelf(a.self)}
   else{resetArenaClient();p.hp=maxHp();p.mp=maxMp()}
  }else{applyArenaSelf(a.self);closeDialog();toast('ฟื้น HP และ MP เต็มแล้ว')}
 }catch{toast('กรุณาเข้าใกล้ NPC แล้วลองอีกครั้ง')}finally{travelBusy=false}
}
function resetArenaClient(){
 arenaLife=-1;arenaDeadUntil=0;arenaTarget=null;arenaApproach=null;arenaAuto=false;arenaHitSeq=0;
 $('arenaDeath').classList.add('hidden');
}
function applyArenaSelf(self){
 if(!self)return;
 if(arenaLife!==self.life){
  arenaLife=self.life;p.x=self.x;p.y=self.y;destination=null;route=[];arenaApproach=null;arenaAuto=false;
 }
 p.hp=self.hp;p.mp=self.mp;
 arenaDeadUntil=self.deadRemaining?Date.now()+self.deadRemaining:0;
 if(self.deadRemaining){
  keys.clear();destination=null;route=[];arenaApproach=null;arenaAuto=false;dashRemaining=0;stopBot();
  $('arenaDeath').classList.remove('hidden');
 }else $('arenaDeath').classList.add('hidden');
 if(self.lastHit&&self.lastHit.seq!==arenaHitSeq){
  arenaHitSeq=self.lastHit.seq;burst(p.x,p.y,'#fa98b8',5);
 }
}
function updateArena(){
 updateDash();
 if(currentMap!==ARENA_MAP)return;
 if(arenaDeadUntil){
  $('arenaDeath').textContent='พ่ายแพ้ · เกิดใหม่ใน '+Math.max(1,Math.ceil((arenaDeadUntil-Date.now())/1000))+' วิ';
  return;
 }
 if(arenaTarget&&!others.some(a=>a.id===arenaTarget&&!a.dead)){arenaTarget=null;arenaAuto=false;arenaApproach=null}
 if(arenaApproach){
  let a=others.find(o=>o.id===arenaApproach.id&&!o.dead);
  if(!a){arenaApproach=null;destination=null;route=[];return}
  let slot=arenaApproach.slot,d=Math.hypot(a.x-p.x,a.y-p.y),range=arenaRange(slot);
  if(d<=range){
   arenaApproach=null;destination=null;route=[];castArena(slot);
  }else if(!destination){
   navigate(a.x+(p.x-a.x)/d*range*.75,a.y+(p.y-a.y)/d*range*.75);
  }
 }else if((arenaAuto||keys.has(' '))&&arenaTarget&&!modal&&cools[0]<=clock&&!arenaCasting)castArena(0);
}
function arenaRange(slot){return (p.gender==='m'?[95,320,105,0]:[p.job===0?95:210,170,240,0])[slot]}
function cycleArenaTarget(){
 let list=others.filter(a=>!a.dead&&Math.hypot(a.x-p.x,a.y-p.y)<500).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
 if(!list.length){arenaTarget=null;toast('ไม่มีผู้เล่นใกล้ตัว');return}
 let i=list.findIndex(a=>a.id===arenaTarget);arenaTarget=list[(i+1)%list.length].id;arenaAuto=false;arenaApproach=null;updateTargetHud();
}
function clickedArenaTarget(a){
 if(currentMap!==ARENA_MAP)return false;
 let hit=others.filter(o=>!o.dead).map(o=>({o,v:project(o.x,o.y)}))
  .filter(({v})=>Math.abs(v.x-a.x)<30&&a.y>v.y-80&&a.y<v.y+12)
  .sort((u,v)=>Math.abs(u.v.x-a.x)-Math.abs(v.v.x-a.x))[0]?.o;
 if(!hit)return false;
 arenaTarget=hit.id;arenaAuto=true;updateTargetHud();castArena(0);return true;
}
async function castArena(slot){
 if(!online||modal||travelBusy||arenaDeadUntil||arenaCasting||cools[slot]>clock)return;
 let cost=(p.gender==='m'?[5,12,16,18]:[5,12,22,14])[slot];
 if(p.mp<cost){toast('มานาไม่เพียงพอ');return}
 let a=others.find(o=>o.id===arenaTarget&&!o.dead);
 if(slot!==3&&!a){toast('กด Tab หรือคลิกผู้เล่นเพื่อเลือกเป้าหมาย');return}
 if(slot!==3){
  let d=Math.hypot(a.x-p.x,a.y-p.y),range=arenaRange(slot);
  if(d>range){
   arenaApproach={slot,id:a.id};navigate(a.x+(p.x-a.x)/d*range*.75,a.y+(p.y-a.y)/d*range*.75);return;
  }
 }
 arenaCasting=true;
 try{
  let hit=slot===3?{mult:1}:beginGearHit();
  let result=await api('/api/pvp',{token,slot,targetId:a?.id,gearMult:hit.mult});
  if(!result.ok){return}
  applyArenaSelf(result.self);others=result.players;
  cools[slot]=clock+(p.gender==='m'?[.48,3,3.4,20]:[.65,2.4,5,8])[slot];
  p.animStart=clock;p.animUntil=clock+.45;p.anim=slot===2?'ultimate':slot===1?'magicCast':'magicAttack';
  if(slot===3){if(p.gender==='m')swordBuffUntil=clock+10;return}
  if(!a)return;
  let dx=(a.x-p.x)-(a.y-p.y),dy=(a.x-p.x)+(a.y-p.y);
  spriteDir=Math.abs(dy*ORY)>Math.abs(dx*ORX)*.75?(dy<0?2:0):(dx<0?1:3);
  face=dx>=0?1:-1;
  if(p.gender==='m'){
   if(slot===1)queueSwordWave(p.x,p.y,a.x,a.y);
   if(slot===2)queueSwordThrust(p.x,p.y,a.x,a.y);
  }else{
   femaleFlashStart=clock;
   if(slot===0)launchMagicOrb(p.x,p.y,a.x,a.y,a.id);
   if(slot===1)queueOrbBurst(p.x,p.y,a.x,a.y,a.id);
   if(slot===2)queueMeteor(a.x,a.y,a.id);
  }
  if(!others.some(o=>o.id===a.id&&!o.dead)){arenaAuto=false;arenaTarget=null;toast('ชนะการประลอง')}
 }catch{toast('เชื่อมต่อ PVP ไม่สำเร็จ')}finally{arenaCasting=false}
}
const DASH_COOLDOWN=6,DASH_DURATION=.2,DASH_DISTANCE=145;
let dashReady=0,dashRemaining=0,dashVector={x:0,y:0},dashLabel='';
function dashActive(){return dashRemaining>0}
function startDash(){
 if(modal||travelBusy||arenaDeadUntil||clock<dashReady||dashActive())return;
 let sx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
 let sy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
 if(!sx&&!sy){if(spriteDir===2)sy=-1;else if(spriteDir===0)sy=1;else sx=face||1}
 let dx=(sx/ORX+sy/ORY)/2,dy=(sy/ORY-sx/ORX)/2,n=Math.hypot(dx,dy);
 if(!n)return;
 dashVector={x:dx/n,y:dy/n};dashRemaining=DASH_DURATION;dashReady=clock+DASH_COOLDOWN;
 destination=null;route=[];cancelApproach();stopBot();arenaApproach=null;arenaAuto=false;
}
function updateDash(){
 if(dashRemaining>0){
  let dt=Math.min(.04,Math.max(0,clock-(updateDash.last??clock))),step=Math.min(dt,dashRemaining);
  let dist=DASH_DISTANCE*step/DASH_DURATION,n=Math.ceil(dist/10);
  for(let i=0;i<n;i++)moveTo(p.x+dashVector.x*dist/n,p.y+dashVector.y*dist/n);
  dashRemaining=Math.max(0,dashRemaining-step);
 }
 updateDash.last=clock;
 let left=Math.max(0,Math.ceil(dashReady-clock)),label=left?'แดช · '+left+' วิ':'แดช · Shift';
 if(label!==dashLabel){dashLabel=label;$('dashBtn').textContent=label;$('dashBtn').disabled=left>0}
}
$('dashBtn').onclick=startDash;

function drawDashTrail(c){
 let vx=(dashVector.x-dashVector.y)*ORX,vy=(dashVector.x+dashVector.y)*ORY,n=Math.hypot(vx,vy)||1;
 vx/=n;vy/=n;
 c.save();c.globalAlpha=.65;
 for(let i=0;i<3;i++){
  let x=CX-vx*(18+i*13),y=CY-22-i*2-vy*(18+i*13);
  line(c,[[x,y],[x-vx*(13+i*3),y-vy*(13+i*3)]],i===0?'#e4c5ff':'#83d9ff',2-i*.4);
 }
 c.restore();
}
