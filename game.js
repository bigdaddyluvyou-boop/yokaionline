'use strict';
const $=id=>document.getElementById(id);
const canvas=$('world'), ctx=canvas.getContext('2d');
const W=1200,H=560, WORLD=3200, TILE=64;
const jobs=[
 {name:'นักดาบจันทรา',short:'นักดาบ',color:'#f294ba',hp:130,mp:80,desc:'โจมตีระยะใกล้ · พลังชีวิตสูง',skills:['จันทร์เสี้ยว','ลูกแก้วจันทรา 3 นัด','พายุจันทรา','พรจันทรา']},
 {name:'จอมเวทบุปผา',short:'จอมเวท',color:'#ac88ff',hp:90,mp:130,desc:'เวทวงกว้าง · มานาสูง',skills:['ศรอาคม','ลูกแก้วอาคม 3 นัด','ดาวตกอาคม','ฟื้นมานา']},
 {name:'นักพรตวิญญาณ',short:'นักพรต',color:'#73e0c5',hp:110,mp:110,desc:'สมดุล · ฟื้นฟูพลัง',skills:['ตราวิญญาณ','ลูกแก้ววิญญาณ 3 นัด','คลื่นศักดิ์สิทธิ์','พรฟื้นฟู']},
 {name:'นักล่าดารา',short:'นักล่า',color:'#f3c879',hp:105,mp:95,desc:'โจมตีไกล · คล่องตัว',skills:['ศรดารา','ลูกแก้วดารา 3 นัด','แสงทะลวง','พรดารา']}
];
// Each gender uses its own four-slot skill set across the HUD and skill dialog.
const characterSkillSets={f:jobs.map(job=>job.skills.slice()),m:jobs.map(()=>['ฟันปกติ','คลื่นจันทร์ขาว','แทงจันทร์ต่อเนื่อง','วงดาบจันทรา'])};
function skillNames(job,gender){return characterSkillSets[gender]?.[job]||[]}
function genderReady(gender){return !!characterSkillSets[gender]}
let seed=76319;
function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)];
function ellipse(c,x,y,rx,ry,fill,stroke=null,lw=1){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function poly(c,pts,fill,stroke=null,lw=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function line(c,pts,color,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}
function glow(c,x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function star(c,x,y,r,col){poly(c,[[x,y-r],[x+r*.27,y-r*.25],[x+r,y],[x+r*.27,y+r*.25],[x,y+r],[x-r*.27,y+r*.25],[x-r,y],[x-r*.27,y-r*.25]],col)}
function makeCanvas(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
let currentMap=HUB_MAP;
function spawnMobs(){return makeMapMobs(currentMap)}
const defaultMobs=spawnMobs;
let mobs=defaultMobs(),others=[],online=false,selected=null,destination=null,autoFight=false,keys=new Set(),effects=[],particles=[],last=0,clock=0,walk=false,face=1,toastTimer,modal=false;
let saved={};
try{saved=JSON.parse(localStorage.getItem('moonveil-save')||'{}')}catch{}
const statKeys=['str','int','vit','dex'];
let stats=Object.fromEntries(statKeys.map(k=>[k,Math.max(0,Math.min(99,Math.floor(Number(saved.stats?.[k])||0)))]));
let settings={uiSize:['small','medium','large'].includes(saved.settings?.uiSize)?saved.settings.uiSize:'medium',effects:saved.settings?.effects==='low'?'low':'auto',quest:saved.settings?.quest!==false,botSkills:!!saved.settings?.botSkills,botPotions:!!saved.settings?.botPotions};
let redeemed=Array.isArray(saved.redeemed)?saved.redeemed.filter(v=>typeof v==='string'):[];
let p={name:saved.name||'จอมยุทธ์',job:jobs[saved.job]?saved.job:0,gender:saved.profileVersion===1&&saved.gender==='m'&&genderReady('m')?'m':'f',x:1600,y:1600,lv:Math.max(1,Math.min(MAX_LEVEL,Math.floor(Number(saved.lv)||1))),exp:Math.max(0,Number(saved.exp)||0),kills:saved.kills||0,coins:saved.coins??25,potions:saved.potions??3,points:saved.points??(5+Math.max(0,(saved.lv||1)-1)*3),hp:0,mp:0};
const maxHp=()=>jobs[p.job].hp+(p.lv-1)*12+stats.vit*8, maxMp=()=>jobs[p.job].mp+(p.lv-1)*6+stats.dex*5, nextExp=()=>600+180*(p.lv-1)+12*(p.lv-1)**2;
p.hp=maxHp();p.mp=maxMp();
let cools=[0,0,0,0],token='';
let startScreenOpen=true,startGender=p.gender,startGenderTouched=false;
function save(){try{localStorage.setItem('moonveil-save',JSON.stringify({profileVersion:1,name:p.name,job:p.job,gender:p.gender,lv:p.lv,exp:p.exp,kills:p.kills,coins:p.coins,potions:p.potions,points:p.points,stats,settings,redeemed,gear:gearState}))}catch{}}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300)}
function reward(level=WORLD_MAPS[currentMap].level){
 let penalty=Math.max(.15,1-Math.max(0,p.lv-level-3)*.08);
 let exp=p.lv>=MAX_LEVEL?0:Math.round((45+level*8)*penalty),coins=100+level*85;
 p.kills++;p.coins+=coins;p.exp+=exp;
 while(p.lv<MAX_LEVEL&&p.exp>=nextExp()){
  p.exp-=nextExp();p.lv++;p.points+=3;p.hp=maxHp();p.mp=maxMp();
  toast('เลเวลเพิ่มขึ้น! Lv. '+p.lv);burst(p.x,p.y,'#ffdc91',35);
 }
 if(p.lv>=MAX_LEVEL)p.exp=0;
 toast((exp?'+'+exp+' EXP · ':'')+'+'+coins+' เหรียญ');save();
}
function burst(x,y,col,n=8){
 for(let i=0;i<Math.min(n,8)&&particles.length<40;i++){
  let a=rnd()*Math.PI*2,v=25+rnd()*55;
  particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+rnd()*.2,max:.45,col,r:1+rnd()*2});
 }
}
const MALE_ATTACK_DURATION=.38,MALE_ATTACK_COOLDOWN=.48;
const MALE_SKILLS=[
 {cost:5,cd:.48,duration:.38,range:95},
 {cost:12,cd:3,duration:.48,range:320},
 {cost:16,cd:3.4,duration:.48,range:105},
 {cost:18,cd:20,duration:.35,range:0}
];
let swordBuffUntil=0;
const swordBoost=()=>p.gender==='m'&&clock<swordBuffUntil?1.25:1;
function maleDamage(slot,hit){return Math.round(gearAmount([19,34,40][slot]+(p.lv-1)*3+stats.str,hit)*swordBoost())}
const METEOR_WINDUP=1.1,METEOR_FALL=.42,METEOR_IMPACT=METEOR_WINDUP+METEOR_FALL;
let pendingLocalHits=[],approachCast=null,meteorCastUntil=0,femaleFlashStart=-Infinity;
function damageLocal(m,slot,amount){
 if(!m.hp)return;
 let dmg=amount??([19,28,42][slot]+(p.lv-1)*3+(slot===0?stats.str:stats.int*2));m.hp=Math.max(0,m.hp-dmg);
 if(!m.hp){m.respawn=clock+10;reward(m.level);selected=null}
}
async function api(path,data){
 let r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!r.ok)throw Error('request');return r.json();
}
async function castMale(slot){
 let cfg=MALE_SKILLS[slot];if(!cfg||modal||cools[slot]>clock||p.hp<=0)return;
 if(p.mp<cfg.cost){toast('มานาไม่เพียงพอ');return}
 let m=mobs.find(a=>a.id===selected&&a.hp>0);
 if(!m&&slot!==3)m=mobs.filter(a=>a.hp>0&&Math.hypot(a.x-p.x,a.y-p.y)<450).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 if(slot!==3&&!m){toast('เลือกเป้าหมายก่อน');return}
 if(slot!==3&&Math.hypot(m.x-p.x,m.y-p.y)>cfg.range){
  if(!approachCast||approachCast.slot!==slot||approachCast.id!==m.id){
   selected=m.id;autoFight=false;p.animUntil=clock;approachCast={slot,id:m.id,nextPlan:0};
   toast('กำลังเข้าระยะสกิล');
  }return;
 }
 if(approachCast)cancelApproach();
 cools[slot]=clock+cfg.cd;p.mp-=cfg.cost;p.animStart=clock;p.animUntil=clock+cfg.duration;
 p.anim=slot===3?'idle':slot===2?'magicCast':'magicAttack';
 if(slot===3){
  swordBuffUntil=clock+10;
  if(online)try{await api('/api/cast',{token,slot:3,x:p.x,y:p.y})}catch{swordBuffUntil=0;toast('เปิดบัฟไม่สำเร็จ')}
  return;
 }
 selected=m.id;
 let dx=(m.x-p.x)-(m.y-p.y),dy=(m.x-p.x)+(m.y-p.y);
 spriteDir=Math.abs(dy*ORY)>Math.abs(dx*ORX)*.75?(dy<0?2:0):(dx<0?1:3);
 face=m.x>=p.x?1:-1;
 let hitGear=beginGearHit(),amount=maleDamage(slot,hitGear),travel=.10;
 if(slot===1){travel=queueSwordWave(p.x,p.y,m.x,m.y)}
 if(slot===2)queueSwordThrust(p.x,p.y,m.x,m.y);
 if(online){
  let map=currentMap,mobsBeforeCast=mobs.slice();
  try{let result=await api('/api/cast',{token,id:m.id,slot,lv:p.lv,str:stats.str,gearAtk:hitGear.atk,gearMult:hitGear.mult,x:p.x,y:p.y});
   if(result.kills&&typeof detectServerDefeats==='function')detectServerDefeats(mobsBeforeCast,result.mobs,map);
   for(let i=0;i<(result.kills||0);i++)reward(WORLD_MAPS[map].level);
   if(result.mobs&&map===currentMap)mobs=result.mobs;
  }catch{toast('เชื่อมต่อไม่สำเร็จ')}
 }else if(slot===2){
  for(let i=0;i<4;i++)pendingLocalHits.push({m,slot,amount:Math.floor(amount/4)+(i<amount%4?1:0),at:clock+.08+i*.085});
 }else pendingLocalHits.push({m,slot,amount,at:clock+travel});
}
async function cast(slot){
 if(currentMap===ARENA_MAP)return castArena(slot);
 if(p.gender==='m')return castMale(slot);
 if(modal||cools[slot]>clock||clock<meteorCastUntil)return;
 if(p.hp<=0)return;
 let cost=[5,12,22,14][slot];
 if(p.mp<cost){toast('มานาไม่เพียงพอ');return}
 let m=mobs.find(a=>a.id===selected&&a.hp>0);
 if(!m&&slot!==3)m=mobs.filter(a=>a.hp>0&&Math.hypot(a.x-p.x,a.y-p.y)<450).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
 let range=[(p.gender==='m'||p.job===0)?95:210,170,240,0][slot];
 if(slot!==3&&!m){toast('เลือกเป้าหมายก่อน');return}
 if(slot!==3&&Math.hypot(m.x-p.x,m.y-p.y)>range){
  if(!approachCast||approachCast.slot!==slot||approachCast.id!==m.id){
   selected=m.id;autoFight=false;p.animUntil=clock;approachCast={slot,id:m.id,nextPlan:0};
   toast('กำลังวิ่งเข้าระยะสกิล');
  }
  return;
 }
 if(approachCast)cancelApproach();
 cools[slot]=clock+(p.gender==='m'&&slot===0?MALE_ATTACK_COOLDOWN:[.65,2.4,5,8][slot]);p.mp-=cost;
 if(slot<3)femaleFlashStart=clock;
 p.anim=['magicAttack','magicCast','ultimate','magicCast'][slot];
 p.animStart=clock;p.animUntil=clock+(p.gender==='m'&&slot===0?MALE_ATTACK_DURATION:[.65,.85,METEOR_WINDUP,.85][slot]);
 if(slot===3){p.hp=Math.min(maxHp(),p.hp+35);p.mp=Math.min(maxMp(),p.mp+(p.job===1?35:8));return}
 face=m.x>=p.x?1:-1;selected=m.id;
 let dx=(m.x-p.x)-(m.y-p.y),dy=(m.x-p.x)+(m.y-p.y);
 spriteDir=Math.abs(dy*ORY)>Math.abs(dx*ORX)*.75?(dy<0?2:0):(dx<0?1:3);
 let hitGear=beginGearHit();
 let total=gearAmount([19,28,42][slot]+(p.lv-1)*3+(slot===0?stats.str:stats.int*2),hitGear);
 let travel=slot===0?(p.gender==='f'?launchMagicOrb(p.x,p.y,m.x,m.y,m.id):.10):0;
 if(slot===1)queueOrbBurst(p.x,p.y,m.x,m.y,m.id,!online,p.lv,stats.int*2,hitGear);
 if(slot===2){
  meteorCastUntil=clock+METEOR_WINDUP;destination=null;route=[];autoFight=false;
  queueMeteor(m.x,m.y,m.id);
 }
 if(online){
  let castMap=currentMap,mobsBeforeCast=mobs.slice();
  try{let result=await api('/api/cast',{token,id:m.id,slot,lv:p.lv,str:stats.str,int:stats.int,gearAtk:hitGear.atk,gearMult:hitGear.mult,x:p.x,y:p.y});if(result.kills&&typeof detectServerDefeats==='function')detectServerDefeats(mobsBeforeCast,result.mobs,castMap);for(let i=0;i<(result.kills||0);i++)reward(WORLD_MAPS[castMap].level);if(result.mobs&&currentMap===castMap)mobs=result.mobs}
  catch{toast('เชื่อมต่อไม่สำเร็จ')}
 }else{
  if(slot===0){pendingLocalHits.push({m,slot,amount:total,at:clock+travel});return}
  if(slot===1)return;
  if(slot===2){pendingLocalHits.push({meteor:true,x:m.x,y:m.y,amount:total,at:clock+METEOR_IMPACT});return}
  let targets=slot===0?[m]:mobs.filter(a=>a.hp>0&&Math.hypot(a.x-m.x,a.y-m.y)<(slot===1?85:145));
  for(let a of targets)damageLocal(a,slot,total);
 }
}
let menuOpen=false;
function setGameMenu(open){
 menuOpen=open;
 if(open)$('gameMenu').classList.remove('hidden');else $('gameMenu').classList.add('hidden');
 $('bagBtn').setAttribute('aria-expanded',String(open));
}
function applySettings(){
 $('stage').dataset.uiSize=settings.uiSize;$('overlay').dataset.uiSize=settings.uiSize;
 if(settings.quest)$('stage').classList.remove('hidequest');else $('stage').classList.add('hidequest');
}
function showDialog(html){arenaApproach=null;arenaAuto=false;setGameMenu(false);cancelApproach();modal=true;keys.clear();$('dialogContent').innerHTML=html;$('overlay').classList.remove('hidden')}
function closeDialog(){modal=false;$('overlay').classList.add('hidden')}
function panelHeading(icon,title,subtitle){
 return '<div class="panelheading"><span class="seal">'+icon+'</span><div><small>'+subtitle+'</small><h2>'+title+'</h2></div></div>';
}
const statInfo=[
 ['str','STR · พลังโจมตี','เพิ่มดาเมจโจมตีปกติ 1 ต่อแต้ม'],
 ['int','INT · พลังเวท','เพิ่มดาเมจสกิล 2 ต่อแต้ม'],
 ['vit','VIT · พลังชีวิต','เพิ่ม HP สูงสุด 8 ต่อแต้ม'],
 ['dex','DEX · สมาธิ','เพิ่ม MP สูงสุด 5 ต่อแต้ม']
];
function statsDialog(){renderCharacterSheet()}
function upgradeStat(key){
 if(!statKeys.includes(key)||p.points<1||stats[key]>=99)return false;
 stats[key]++;p.points--;
 if(key==='vit')p.hp=Math.min(maxHp(),p.hp+8);
 if(key==='dex')p.mp=Math.min(maxMp(),p.mp+5);
 save();updateHud();return true;
}
function skillsDialog(){
 let costs=p.gender==='m'?MALE_SKILLS.map(s=>s.cost):[5,12,22,14],
 times=p.gender==='m'?MALE_SKILLS.map(s=>s.cd):[.65,2.4,5,8],
 descs=p.gender==='m'?['โจมตีระยะประชิด','ปล่อยคลื่นแสงขาวไปหาเป้าหมาย','โจมตีเป้าหมายด้านหน้า 4 ครั้ง','เพิ่มพลังโจมตี 25% นาน 10 วินาที']:['ลูกแก้วโจมตีเป้าหมาย','ยิงลูกแก้วต่อเนื่อง 3 นัด','ร่ายอุกาบาตโจมตีพื้นที่','ฟื้นฟู HP และ MP'];
 let rows=skillNames(p.job,p.gender).map((name,i)=>'<div class="skillrow"><span class="skillnum">'+(i+1)+'</span><div><b>'+name+'</b><small>'+descs[i]+' · '+costs[i]+' MP · '+times[i]+' วิ</small></div><button data-cast="'+i+'" '+''+'>ใช้</button></div>').join('');
 showDialog(panelHeading('✦','สกิล','SKILLS')+'<p>เลือกเป้าหมายแล้วใช้สกิล หรือกด 1–4 ระหว่างเล่น</p><div class="skilllist">'+rows+'</div>');
 $('dialogContent').querySelectorAll('[data-cast]').forEach(b=>b.onclick=()=>{let slot=+b.dataset.cast;closeDialog();stopBot();cast(slot)});
}
function settingsDialog(){
 showDialog(panelHeading('⚙','ตั้งค่า','SETTINGS')+
  '<label class="settingrow"><span>ขนาด UI<small>ปรับแถบสถานะ แผนที่ เมนู และหน้าต่าง</small></span><select id="uiSizeSetting"><option value="small">เล็ก</option><option value="medium">กลาง</option><option value="large">ใหญ่</option></select></label>'+
  '<label class="settingrow"><span>เอฟเฟกต์<small>โหมดอัตโนมัติจะลดเอฟเฟกต์เมื่อเฟรมเรตต่ำ</small></span><select id="effectSetting"><option value="auto">อัตโนมัติ</option><option value="low">ประหยัด</option></select></label>'+
  '<label class="settingrow"><span>แสดงภารกิจ<small>แสดงแผงภารกิจใต้แผนที่</small></span><input type="checkbox" id="questSetting"></label>'+
  '<label class="settingrow"><span>บอทใช้สกิล 2–3<small>ใช้สกิลเมื่ออยู่ในระยะและมี MP พอ</small></span><input type="checkbox" id="botSkillSetting"></label>'+
  '<label class="settingrow"><span>บอทใช้ยาฟื้น HP<small>ใช้ยาเมื่อ HP ต่ำกว่า 35%</small></span><input type="checkbox" id="botPotionSetting"></label>');
 $('uiSizeSetting').value=settings.uiSize;
 $('uiSizeSetting').onchange=()=>{settings.uiSize=['small','medium','large'].includes($('uiSizeSetting').value)?$('uiSizeSetting').value:'medium';save();applySettings()};
 $('effectSetting').value=settings.effects;$('questSetting').checked=settings.quest;
 $('effectSetting').onchange=()=>{settings.effects=$('effectSetting').value==='low'?'low':'auto';save();applySettings()};
 $('questSetting').onchange=()=>{settings.quest=$('questSetting').checked;save();applySettings()};
 $('botSkillSetting').checked=settings.botSkills;$('botPotionSetting').checked=settings.botPotions;
 $('botSkillSetting').onchange=()=>{settings.botSkills=$('botSkillSetting').checked;save()};
 $('botPotionSetting').onchange=()=>{settings.botPotions=$('botPotionSetting').checked;save()};
}
const itemCodes={MOONSTART:{potions:3,coins:50},SAKURA:{potions:2,coins:30}};
function codeDialog(){
 showDialog(panelHeading('◇','กรอกไอเทมโค้ด','ITEM CODE')+
  '<p>กรอกรหัสเพื่อรับไอเทม รหัสแต่ละชุดใช้ได้ครั้งเดียวในเครื่องนี้</p>'+
  '<label for="codeInput">รหัสไอเทม</label><input class="field" id="codeInput" maxlength="32" placeholder="เช่น MOONSTART" autocomplete="off">'+
  '<button class="primary" id="redeemCode">รับไอเทม</button><p id="codeResult" role="status"></p>');
 let redeem=()=>{
  let code=$('codeInput').value.trim().toUpperCase(),item=Object.prototype.hasOwnProperty.call(itemCodes,code)?itemCodes[code]:null;
  if(!item){$('codeResult').textContent='ไม่พบรหัสนี้';return}
  if(redeemed.includes(code)){$('codeResult').textContent='ใช้รหัสนี้แล้ว';return}
  p.potions+=item.potions;p.coins+=item.coins;redeemed.push(code);save();
  $('codeResult').textContent='ได้รับยา '+item.potions+' ขวด และ '+item.coins+' เหรียญแล้ว';
 };
 $('redeemCode').onclick=redeem;$('codeInput').onkeydown=e=>{if(e.key==='Enter')redeem()};
}
function characterDialog(){
 let j=p.job,g=p.gender;
 showDialog('<h2>เลือกตัวละคร</h2><p>กำหนดชื่อ เพศ และสายอาชีพของคุณ</p><div class="preview"><canvas id="charPreview" width="90" height="92"></canvas><div><small>CHARACTER</small><b id="previewName"></b></div></div><label>ชื่อตัวละคร</label><input class="field" id="nameInput" maxlength="16"><div class="sectionlabel">อาชีพ</div><div class="choices" id="jobChoices"></div><div class="sectionlabel">เพศ</div><div class="genderrow" id="genderChoices"></div><p class="gender-skill-lock" id="genderSkillNotice"></p><button class="primary" id="confirmChar">บันทึกตัวละคร</button>');
 $('nameInput').value=p.name;
 function draw(){
  let c=$('charPreview').getContext('2d');c.clearRect(0,0,90,92);drawAvatar(c,0,0,90,92,j,g);
  $('previewName').textContent=jobs[j].name;
  $('jobChoices').innerHTML=jobs.map((a,i)=>'<button class="choice '+(i===j?'active':'')+'" data-job="'+i+'"><b>'+a.name+'</b><small>'+a.desc+'</small></button>').join('');
  $('genderChoices').innerHTML=['m','f'].map((v,i)=>'<button class="gender '+(v===g?'active':'')+'" data-g="'+v+'" '+(genderReady(v)?'':'disabled')+'>'+['ชาย','หญิง'][i]+(genderReady(v)?'':' · รอเพิ่มชุดตัวละคร')+'</button>').join('');
  $('genderSkillNotice').textContent='ใช้ชุดสกิล'+(g==='m'?'ชาย':'หญิง')+' ครบทั้ง 4 ช่อง';
  $('jobChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{j=+b.dataset.job;draw()});
  $('genderChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{g=b.dataset.g;draw()});
 }
 draw();$('confirmChar').onclick=()=>{let changedGender=p.gender!==g;stopBot();cancelApproach();pendingLocalHits=[];p.name=$('nameInput').value.trim().slice(0,16)||'จอมยุทธ์';p.job=j;p.gender=g;if(equippedItem('weapon')&&!compatible(catalog(equippedItem('weapon').id)))delete gearState.equipped.weapon;resetRuneBuffs();swordBuffUntil=0;p.hp=maxHp();p.mp=maxMp();if(changedGender)cools=[0,0,0,0];save();updateSkills();portrait();closeDialog();if(online)sync();toast('บันทึกตัวละครแล้ว · ชุดสกิล'+(g==='m'?'ชาย':'หญิง'))};
}
function helpDialog(){showDialog('<h2>วิธีเล่น</h2><p>สำรวจป่าจันทราและปราบภูตเพื่อสะสมประสบการณ์</p><div class="helpgrid"><b>W A S D / ↑↓←→</b><span>เคลื่อนที่</span><b>คลิก</b><span>เดินไปยังจุดที่เลือก หรือเลือกภูตเป็นเป้าหมาย</span><b>Tab</b><span>ล็อกและสลับเป้าหมายใกล้ตัว</span><b>Esc</b><span>ปลดล็อกเป้าหมาย</span><b>1 – 4</b><span>ใช้สกิลตามอาชีพ สกิล 4 ฟื้นฟู</span><b>Space</b><span>กดค้างเพื่อโจมตีเป้าหมาย</span><b>B</b><span>เปิดหรือปิดบอท</span><b>C / K / I</b><span>ตัวละคร / สกิล / กระเป๋า</span></div><p>หากเล่นผ่านเซิร์ฟเวอร์ในเครื่อง ผู้เล่นที่เข้าห้องเดียวกันจะพบกันในโลกเกม</p><button class="primary" id="helpDone">เข้าใจแล้ว</button>');$('helpDone').onclick=closeDialog}
function itemIcon(type){
 let art=type==='potion'
 ?'<path d="M17 7h14v6l-3 3v5c9 4 13 9 12 17-1 8-7 12-16 12S8 45 8 38c0-8 4-13 13-17v-5l-4-3z" fill="#493466" stroke="#d7b5ed" stroke-width="2"/><path d="M11 34q13 6 26-2v7q-2 9-13 9T11 38z" fill="url(#liquid)"/><path d="M16 27q-5 7-3 13" fill="none" stroke="#f5d8ff" stroke-width="3" stroke-linecap="round"/><path d="M17 7h14v6H17z" fill="#d6a66d" stroke="#f6d297" stroke-width="1.5"/>'
 :'<circle cx="24" cy="27" r="19" fill="#9d5d48" stroke="#f9d58c" stroke-width="2"/><circle cx="24" cy="25" r="15" fill="url(#gold)" stroke="#fff0b8" stroke-width="1.5"/><path d="M24 13l4 8 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#a96b45" stroke="#ffe3a0" stroke-width="1.5"/>';
 return '<svg viewBox="0 0 48 54" aria-hidden="true"><defs><linearGradient id="liquid" x2="0" y2="1"><stop stop-color="#8ceaff"/><stop offset=".45" stop-color="#a65de5"/><stop offset="1" stop-color="#632d9c"/></linearGradient><linearGradient id="gold" x2="1" y2="1"><stop stop-color="#fff0af"/><stop offset=".5" stop-color="#e9ad58"/><stop offset="1" stop-color="#b57946"/></linearGradient></defs>'+art+'</svg>';
}
function bagDialog(chosen='potion'){
 let items=[{id:'potion',name:'ยาฟื้นพลัง',count:p.potions,desc:'ฟื้น HP 60 หน่วย ใช้ได้จากกระเป๋า'},{id:'coin',name:'เหรียญจันทรา',count:p.coins,desc:'ใช้ซื้อยาและแลกเปลี่ยนทรัพยากร'}];
 let item=items.find(i=>i.id===chosen)||items[0];
 let slots=Array.from({length:20},(_,n)=>{
  let i=items[n];
  return i&&i.count>0?'<button class="itemslot filled '+(i.id===item.id?'chosen':'')+'" data-item="'+i.id+'" title="'+i.name+'" aria-label="'+i.name+' '+i.count+'">'+itemIcon(i.id)+'<small>'+i.count+'</small></button>'
  :'<div class="itemslot empty" aria-hidden="true"><span>◇</span></div>';
 }).join('');
 showDialog(panelHeading('▣','กระเป๋า','INVENTORY')+'<div class="inventorygrid">'+slots+'</div>'+
 '<div class="itemdetails"><div class="itemportrait">'+itemIcon(item.id)+'</div><div><b>'+item.name+'</b><small>'+item.desc+'</small><span>จำนวน '+item.count+'</span></div></div>'+
 '<div class="panelactions"><button class="secondary" id="usePotion" '+(p.potions>0?'':'disabled')+'>ใช้ยา</button><button class="secondary" id="buyPotion">ซื้อยา · 20 เหรียญ</button></div>');
 $('dialogContent').querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>bagDialog(b.dataset.item));
 $('usePotion').onclick=()=>{if(!p.potions)return;p.potions--;p.hp=Math.min(maxHp(),p.hp+60);save();bagDialog('potion');toast('ฟื้นพลังแล้ว')};
 $('buyPotion').onclick=()=>{if(p.coins<20){toast('เหรียญไม่พอ');return}p.coins-=20;p.potions++;save();bagDialog('potion')};
}

$('helpBtn').onclick=helpDialog;$('closeBtn').onclick=closeDialog;
$('bagBtn').onclick=()=>setGameMenu(!menuOpen);
$('menuStats').onclick=statsDialog;$('menuSkills').onclick=skillsDialog;$('menuBag').onclick=bagDialog;
$('menuSettings').onclick=settingsDialog;$('menuCodes').onclick=codeDialog;
window.addEventListener('pointerdown',e=>{
 if(menuOpen&&!$('gameMenu').contains(e.target)&&!$('bagBtn').contains(e.target))setGameMenu(false);
});
function updateSkills(){
 $('hotbar').innerHTML=skillNames(p.job,p.gender).map((s,i)=>{
  if(p.gender==='m'){
   let icons=[
    '<path d="M11 30L28 8 32 7 30 13 15 33z M8 27l10 8"/>',
    '<path d="M8 8Q37 15 31 35Q27 21 8 8z"/>',
    '<path d="M8 13l23 4 3 3-26-3z M7 22l24 1 4 3-28-1z M9 30l21-2 4 2-24 4z"/>',
    '<path d="M20 6l4 13-4 7-4-7z M8 17l4 10-2 6-5-8z M32 17l3 8-5 8-2-6z"/>'
   ];
   return '<button class="skill" title="'+s+'" aria-label="'+s+'" data-slot="'+i+'"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#293557" stroke="#a9c9ed"/><g fill="#e8f5ff" stroke="#91c5ff" stroke-width="1.2" stroke-linejoin="round">'+icons[i]+'</g></svg><span class="cool"></span><span class="seconds"></span><kbd>'+(i+1)+'</kbd></button>';
  }
  let petals=Array.from({length:6+i*2},(_,k)=>'<ellipse cx="20" cy="8.5" rx="'+(2+i*.35)+'" ry="'+(4+i*.3)+'" transform="rotate('+k*360/(6+i*2)+' 20 20)" fill="url(#pet'+i+')" stroke="#ffe6be" stroke-width=".65"/>').join('');
  return '<button class="skill" title="'+s+'" aria-label="'+s+'" data-slot="'+i+'"><svg viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="pet'+i+'"><stop stop-color="#fff3ce"/><stop offset="1" stop-color="'+jobs[p.job].color+'"/></radialGradient></defs><circle cx="20" cy="20" r="18" fill="none" stroke="'+jobs[p.job].color+'" stroke-width="1" opacity=".7"/>'+petals+'<path d="M20 13 L23 18 L28 20 L23 22 L20 28 L17 22 L12 20 L17 18 Z" fill="#fff2c9"/></svg><span class="cool"></span><span class="seconds"></span><kbd>'+(i+1)+'</kbd></button>';
 }).join('');
 $('hotbar').querySelectorAll('button').forEach(b=>{b.disabled=false;b.onclick=()=>{stopBot();cast(+b.dataset.slot)}});
}
function portrait(){let a=makeCanvas(80,80),c=a.getContext('2d');drawAvatar(c,0,0,80,80,p.job,p.gender);$('portrait').replaceChildren(a)}
applySettings();


function initStartScreen(){
 modal=true;
 $('startName').value=p.name;
 let buttons=$('startForm').querySelectorAll('[data-start-gender]');
 function update(){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.startGender===startGender)));
 }
 buttons.forEach(b=>b.onclick=()=>{startGender=b.dataset.startGender;startGenderTouched=true;update()});
 update();
 $('startForm').addEventListener('submit',e=>{
  e.preventDefault();beginCharacter($('startName').value,startGender);
 });
}
function beginCharacter(name,gender){
 let clean=String(name||'').trim().slice(0,16);
 if(!clean){$('startName').focus?.();return false}
 if(!['m','f'].includes(gender))return false;
 p.name=clean;p.gender=gender;
 startCharacterChoice={name:clean,gender,touchedGender:startGenderTouched};
 if(equippedItem('weapon')&&!compatible(catalog(equippedItem('weapon').id)))delete gearState.equipped.weapon;
 resetRuneBuffs();save();
 startScreenOpen=false;modal=false;$('startScreen').classList.add('hidden');canvas.focus({preventScroll:true});
 updateSkills();portrait();updateHud();join();return true;
}
