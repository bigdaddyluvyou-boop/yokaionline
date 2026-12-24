'use strict';
// Regional quest chains, collectible drops, boss rewards, party UI, and guest profile sync.
const CAMPAIGN_NAMES=[
 ['ผู้พิทักษ์กลีบจันทร์','กลีบซากุระจันทรา'],['ผู้เฝ้าหุบเขา','ตราหินชาด'],
 ['ผู้พิทักษ์ไผ่มรกต','ใบไผ่วิญญาณ'],['นักสำรวจบึงกระจก','เศษแก้วหมอก'],
 ['ผู้เฝ้าสุสานโคม','ไส้ตะเกียงเงา'],['ผู้พิทักษ์ทุ่งหิมะ','เกล็ดหิมะจันทร์'],
 ['นักพรตเพลิง','เถ้าภูตเพลิง'],['ผู้ดูแลสวนหยก','เมล็ดหยก'],
 ['ช่างผลึกคราม','เศษผลึกคราม'],['ผู้พิทักษ์ป่าโลหิต','กลีบโลหิต'],
 ['ผู้สำรวจศาลเงา','ตราราชัน']
];
const CAMPAIGN_TITLES=[
 ['แผนที่กลีบจันทร์','เสียงเรียกจากป่า','เครื่องรางของผู้พิทักษ์','ชำระล้างภูตจันทรา'],
 ['รอยเท้าหุบเขา','ผู้บุกรุกชาด','ตราหินจากแนวหน้า','โค่นอสูรหุบเขา'],
 ['เส้นทางไผ่มรกต','เสียงในพงไผ่','ใบไผ่แห่งคำสาบาน','หยุดราชันไผ่'],
 ['แสงใต้ผิวน้ำ','ผู้หลงทางในหมอก','เศษแก้วสะท้อนจันทร์','ปราบเงาบึงกระจก'],
 ['โคมดวงแรก','ผู้เฝ้าสุสาน','เปลวไฟที่ดับไป','ส่งวิญญาณกลับคืน'],
 ['รอยล้อบนหิมะ','เสียงจากพายุ','เกล็ดน้ำแข็งศักดิ์สิทธิ์','โค่นผู้กลืนแสง'],
 ['ทางผ่านลาวา','เถ้าถ่านที่ยังอุ่น','ร่องรอยเพลิงอสูร','ดับเพลิงราชัน'],
 ['เมล็ดในสวนหยก','ผู้มาเยือนที่หายไป','คืนชีพต้นหยก','ท้าทายผู้พิทักษ์สวน'],
 ['เสียงสะท้อนในถ้ำ','ผลึกที่แตกร้าว','ประกอบแกนผลึก','ปราบผู้เฝ้าถ้ำ'],
 ['กลีบสีชาด','รอยเลือดบนทาง','แก่นพลังโลหิต','หยุดจิ้งจอกโลหิต'],
 ['บันทึกศาลราชัน','เงาที่ไม่ใช่ของเรา','ตราผนึกทั้งสาม','เผชิญราชันโอนิเงา']
];
const CAMPAIGN_COORDS=[[1600,1010],[2050,1280],[1190,1580],[2080,1940],[1190,2100],[2180,1440],[1130,1830],[2200,2140],[1320,1200],[2180,1780],[1600,1030]];
const campaign={active:{},done:{},materials:{}};
try{let c=JSON.parse(localStorage.getItem('moonveil-campaign')||'{}');if(c&&typeof c==='object'){campaign.active=c.active||{};campaign.done=c.done||{};campaign.materials=c.materials||{}}}catch{}
function saveCampaign(){try{localStorage.setItem('moonveil-campaign',JSON.stringify(campaign))}catch{};if(typeof save==='function')save()}
function questId(map,step){return 'r'+map+'-'+step}
function regionQuest(map,step){
 let info=WORLD_MAPS[map],cfg=CAMPAIGN_NAMES[map],title=CAMPAIGN_TITLES[map][step],count=5+Math.min(4,Math.floor(info.level/7));
 if(step===0)return {id:questId(map,step),map,step,title,kind:'scout',goal:1,desc:'เดินทางไปยังจุดสำรวจพิกัด '+CAMPAIGN_COORDS[map].join(', ')+' ใน'+info.name,material:cfg[1]};
 if(step===1)return {id:questId(map,step),map,step,title,kind:'hunt',goal:count,desc:'ปราบ'+info.enemy+' '+count+' ตัวใน'+info.name,material:cfg[1]};
 if(step===2)return {id:questId(map,step),map,step,title,kind:'gather',goal:4+Math.floor(info.level/10),desc:'เก็บ'+cfg[1]+'จากมอนสเตอร์ '+(4+Math.floor(info.level/10))+' ชิ้น',material:cfg[1]};
 return {id:questId(map,step),map,step,title,kind:'boss',goal:1,desc:'เอาชนะบอสผู้พิทักษ์ประจำ'+info.name,material:cfg[1]};
}
function questStep(map){let n=0;while(n<4&&campaign.done[questId(map,n)])n++;return n}
function activeQuest(map=currentMap){let id=campaign.active[map];return id?regionQuest(map,+id.split('-').pop()):null}
function questProgress(q){return Math.max(0,Math.min(q.goal,Number(campaign.materials[q.id])||0))}
function questStatus(q){let n=questProgress(q);return n>=q.goal?'พร้อมรับรางวัล':n+' / '+q.goal}
function campaignIcon(kind){return ({scout:'⌖',hunt:'⚔',gather:'✧',boss:'☠'})[kind]||'✧'}
function campaignReward(q){
 let coins=400+WORLD_MAPS[q.map].level*135,exp=350+WORLD_MAPS[q.map].level*115;
 p.coins+=coins;p.exp+=p.lv>=MAX_LEVEL?0:exp;
 while(p.lv<MAX_LEVEL&&p.exp>=nextExp()){p.exp-=nextExp();p.lv++;p.points+=3;p.hp=maxHp();p.mp=maxMp();toast('เลเวลเพิ่มขึ้น! Lv. '+p.lv)}
 if(p.lv>=MAX_LEVEL)p.exp=0;
 let loot='+'+coins+' เหรียญ · '+exp+' EXP';
 save();toast('รางวัลเควสต์: '+loot);
}
function acceptRegionalQuest(map=currentMap){
 if(map<0||map>=HUB_MAP){toast('รับเควสต์ได้จากเขตเก็บเลเวล');return}
 if(campaign.active[map]){toast('มีเควสต์ของเขตนี้อยู่แล้ว');return}
 let step=questStep(map);if(step>=4){toast('ทำเควสต์เขตนี้ครบแล้ว');return}
 let q=regionQuest(map,step);campaign.active[map]=q.id;campaign.materials[q.id]=0;saveCampaign();renderCampaignHud();
 toast('รับเควสต์: '+q.title);
}
function claimRegionalQuest(map=currentMap){
 let q=activeQuest(map);if(!q||questProgress(q)<q.goal)return;
 campaignReward(q);campaign.done[q.id]=true;delete campaign.active[map];delete campaign.materials[q.id];saveCampaign();renderCampaignHud();openCampaign();
}
function abandonRegionalQuest(map=currentMap){let q=activeQuest(map);if(!q)return;delete campaign.active[map];delete campaign.materials[q.id];saveCampaign();renderCampaignHud();openCampaign()}
function grantMobLoot(m){
 if(typeof gearState==='undefined'||typeof GEAR_CATALOG==='undefined')return;
 let candidates=GEAR_CATALOG.filter(c=>c.level<=Math.max(10,Math.ceil(p.lv/10)*10)&&compatible(c));
 if(m.boss&&candidates.length){let item=candidates[Math.floor(Math.random()*candidates.length)];gearState.items.push({uid:gearUid(),id:item.id,plus:Math.min(5,Math.floor(m.level/8))});save();toast('บอสทิ้ง '+item.name+'!');return}
 if(!m.boss&&Math.random()<.045&&typeof rollRune==='function'){let rune=rollRune(Math.random()<.5?'weapon':'shirt');save();toast('พบหินวิญญาณระดับ '+RUNE_TIERS[rune.tier].name+'!')}
}
function onMobDefeated(m,options={}){
 if(!m||m.mapId<0||m.mapId>=HUB_MAP)return;
 if(options.loot!==false)grantMobLoot(m);
 let q=activeQuest(m.mapId);if(!q)return;
 if(q.kind==='hunt'&&!m.boss){campaign.materials[q.id]=Math.min(q.goal,questProgress(q)+1);renderCampaignHud();saveCampaign()}
 if(q.kind==='gather'&&!m.boss){campaign.materials[q.id]=Math.min(q.goal,questProgress(q)+1);renderCampaignHud();saveCampaign();toast('เก็บ '+q.material+' '+questProgress(q)+' / '+q.goal)}
 if(q.kind==='boss'&&m.boss){campaign.materials[q.id]=1;renderCampaignHud();saveCampaign();toast('บอสพ่ายแพ้! กลับไปรับรางวัลได้')}
}
function detectServerDefeats(previous,next,map,grantLoot=true){
 if(!Array.isArray(previous)||!Array.isArray(next))return;
 let was=new Map(previous.map(m=>[m.id,m]));
 for(let m of next){let old=was.get(m.id);if(old&&old.hp>0&&m.hp<=0){onMobDefeated({...old,...m,mapId:map},{loot:grantLoot});if(m.boss)toast('บอสทิ้งของรางวัล!')}}
}
function receivePartyRewards(rewards){
 if(!Array.isArray(rewards))return;
 for(let r of rewards){
  if(r.mapId!==currentMap)continue;
  p.kills++;p.coins+=Math.max(0,Math.floor(r.coins||0));p.exp+=Math.max(0,Math.floor(r.exp||0));
  while(p.lv<MAX_LEVEL&&p.exp>=nextExp()){p.exp-=nextExp();p.lv++;p.points+=3;p.hp=maxHp();p.mp=maxMp();toast('เลเวลเพิ่มขึ้น! Lv. '+p.lv)}
 }
 if(p.lv>=MAX_LEVEL)p.exp=0;save();if(rewards.length)toast('ปาร์ตี้แบ่งปันค่าประสบการณ์และเหรียญแล้ว');
}
let pendingQuestNpc=false;
let lastPvEHitSeq=0;
function receivePvEHits(hits){
 if(!Array.isArray(hits))return;
 for(let hit of hits){if(!hit||hit.seq<=lastPvEHitSeq)continue;lastPvEHitSeq=hit.seq;p.hp=Math.max(0,p.hp-Math.max(1,Math.floor(hit.damage||1)));burst(p.x,p.y,hit.boss?'#f18ba9':'#d77eaa',hit.boss?14:8);
  if(hit.boss)toast('บอสโจมตี! เสีย HP '+hit.damage);
  if(p.hp<=0){p.hp=maxHp();p.mp=maxMp();p.x=1600;p.y=1600;selected=null;destination=null;route=[];autoFight=false;stopBot();toast('พ่ายแพ้และกลับสู่จุดพักในเขต')}
 }
 updateHud();
}
function getQuestNpc(){return currentMap>=0&&currentMap<HUB_MAP?{x:1600,y:900}:null}
function nearClickedQuestNpc(point){
 let n=getQuestNpc();if(!n)return false;let v=project(n.x,n.y);return Math.abs(v.x-point.x)<30&&point.y>v.y-105&&point.y<v.y+12;
}
function approachQuestNpc(){
 let n=getQuestNpc();if(!n)return;
 if(Math.hypot(n.x-p.x,n.y-p.y)<110){pendingQuestNpc=false;openCampaign();return}
 pendingQuestNpc=true;navigate(n.x,n.y);
}
function updateQuestNpcApproach(){
 if(!pendingQuestNpc)return;
 let n=getQuestNpc();if(!n||modal){pendingQuestNpc=false;return}
 if(Math.hypot(n.x-p.x,n.y-p.y)<105){pendingQuestNpc=false;destination=null;route=[];openCampaign()}
}
function updateScoutQuest(){
 let q=activeQuest();if(!q||q.kind!=='scout'||currentMap!==q.map||questProgress(q)>=1)return;
 let xy=CAMPAIGN_COORDS[q.map];if(Math.hypot(p.x-xy[0],p.y-xy[1])<115){campaign.materials[q.id]=1;saveCampaign();renderCampaignHud();toast('พบจุดสำรวจ: '+q.title)}
}
function renderCampaignHud(){
 let box=document.querySelector('.mapstack .quest');if(!box)return;
 if(currentMap<0||currentMap>=HUB_MAP){box.innerHTML='<div class="questlabel">✧ &nbsp; สมุดเควสต์</div><strong>ภารกิจประจำ 11 เขต</strong><div class="questline"><span>เดินทางไปเขตเก็บเลเวลเพื่อรับเควสต์</span><b>Q</b></div><div class="track"><i style="width:0%"></i></div><small>กดเพื่อดูสายเควสต์ทั้งหมด</small>';box.setAttribute('role','button');box.tabIndex=0;box.onclick=openCampaign;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCampaign()}};return}
 let questNpc=props.find(o=>o.kind==='questgiver');if(questNpc)questNpc.label=CAMPAIGN_NAMES[currentMap][0];
 let q=activeQuest(),step=questStep(currentMap),pct=q?100*questProgress(q)/q.goal:0;
 box.innerHTML='<div class="questlabel">✧ &nbsp; เควสต์เขตนี้</div>'+
  (q?'<strong>'+campaignIcon(q.kind)+' '+q.title+'</strong><div class="questline"><span>'+q.desc+'</span><b>'+questStatus(q)+'</b></div><div class="track"><i style="width:'+pct+'%"></i></div><small>กดเพื่อเปิดสมุดเควสต์</small>':
   '<strong>'+(step<4?CAMPAIGN_TITLES[currentMap][step]:'เควสต์เขตนี้ครบแล้ว')+'</strong><div class="questline"><span>'+(step<4?regionQuest(currentMap,step).desc:'กลับมาเยี่ยมผู้ดูแลเขตได้เสมอ')+'</span><b>'+(step<4?'กดรับ':'✓')+'</b></div><div class="track"><i style="width:'+(step*25)+'%"></i></div><small>ผู้ดูแล '+CAMPAIGN_NAMES[currentMap][0]+' · กดเพื่อเปิด</small>');
 box.setAttribute('role','button');box.tabIndex=0;box.onclick=openCampaign;box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openCampaign()}};
}
function openCampaign(){
 let rows=[];
 for(let map=0;map<HUB_MAP;map++){
  let step=questStep(map),q=activeQuest(map),label=WORLD_MAPS[map].name;
  if(q){let ready=questProgress(q)>=q.goal;rows.push('<article class="campaigncard '+(ready?'ready':'')+'"><small>'+label+' · '+CAMPAIGN_NAMES[map][0]+'</small><h3>'+campaignIcon(q.kind)+' '+q.title+'</h3><p>'+q.desc+'</p><div class="campaignprogress">'+questStatus(q)+'</div><button data-campaign-claim="'+map+'" '+(ready?'':'disabled')+'>'+(ready?'รับรางวัล':'กำลังดำเนินการ')+'</button><button class="secondary" data-campaign-abandon="'+map+'">ยกเลิก</button></article>')}
  else if(step<4){let next=regionQuest(map,step);rows.push('<article class="campaigncard"><small>'+label+' · '+CAMPAIGN_NAMES[map][0]+'</small><h3>'+campaignIcon(next.kind)+' '+next.title+'</h3><p>'+next.desc+'</p><div class="campaignprogress">ความคืบหน้าสายเควสต์ '+step+' / 4</div><button data-campaign-accept="'+map+'">'+(map===currentMap?'รับเควสต์':'รับจากสมุดเควสต์')+'</button></article>')}
  else rows.push('<article class="campaigncard done"><small>'+label+'</small><h3>✓ '+CAMPAIGN_NAMES[map][0]+'</h3><p>ทำสายเควสต์ประจำเขตครบแล้ว</p></article>');
 }
 showDialog(panelHeading('✧','สมุดเควสต์','REGIONAL JOURNAL')+'<p>ทุกเขตมีภารกิจ 4 แบบ: สำรวจ, ล่า, รวบรวม และปราบบอส รับและติดตามเควสต์ได้จากสมุดเล่มนี้</p><div class="campaignlist">'+rows.join('')+'</div><button class="secondary" id="closeCampaign">ปิดสมุด</button>');
 $('closeCampaign').onclick=closeDialog;
 $('dialogContent').querySelectorAll('[data-campaign-accept]').forEach(b=>b.onclick=()=>{acceptRegionalQuest(+b.dataset.campaignAccept);openCampaign()});
 $('dialogContent').querySelectorAll('[data-campaign-claim]').forEach(b=>b.onclick=()=>claimRegionalQuest(+b.dataset.campaignClaim));
 $('dialogContent').querySelectorAll('[data-campaign-abandon]').forEach(b=>b.onclick=()=>abandonRegionalQuest(+b.dataset.campaignAbandon));
}
function partyDialog(){
 if(!online){toast('เปิดเกมผ่านเซิร์ฟเวอร์เพื่อใช้ระบบปาร์ตี้');return}
 let party=lastParty||{id:null,code:null,members:[]};
 let members=(party.members||[]).map(a=>'<div class="skillrow"><span class="marketicon">♙</span><div><b>'+escapePartyText(a.name)+'</b><small>Lv. '+(a.lv||1)+' · '+(a.mapName||'กำลังเดินทาง')+'</small></div>'+(a.isLeader?'<small>หัวหน้า</small>':'')+'</div>').join('');
 showDialog(panelHeading('♙','ปาร์ตี้','MOONVEIL PARTY')+
  (party.id?'<p>รหัสเชิญ <b class="partycode">'+party.code+'</b> · ส่งรหัสนี้ให้เพื่อนเข้าร่วม</p><div class="skilllist">'+(members||'<p>ยังไม่มีสมาชิกอื่นในปาร์ตี้</p>')+'</div><button id="partyLeave" class="secondary">ออกจากปาร์ตี้</button>':
   '<p>สร้างปาร์ตี้แล้วแชร์รหัส 6 ตัวให้เพื่อน หรือกรอกรหัสของเพื่อนเพื่อเข้าร่วม (สูงสุด 4 คน)</p><div class="panelactions"><button id="partyCreate" class="primary">สร้างปาร์ตี้</button></div><label>รหัสปาร์ตี้<input class="field" id="partyCodeInput" maxlength="6" autocomplete="off"/></label><button id="partyJoin" class="secondary">เข้าร่วม</button>')+'<button id="partyClose" class="secondary">ปิด</button>');
 $('partyClose').onclick=closeDialog;
 if(party.id)$('partyLeave').onclick=async()=>{let r=await api('/api/party',{token,action:'leave'});lastParty=r.party;partyDialog()};
 else{
  $('partyCreate').onclick=async()=>{try{let r=await api('/api/party',{token,action:'create'});lastParty=r.party;partyDialog()}catch{toast('สร้างปาร์ตี้ไม่สำเร็จ')}};
  $('partyJoin').onclick=async()=>{try{let r=await api('/api/party',{token,action:'join',code:$('partyCodeInput').value.trim().toUpperCase()});lastParty=r.party;partyDialog()}catch{toast('ไม่พบรหัส หรือปาร์ตี้เต็มแล้ว')}};
 }
}
function escapePartyText(s){return String(s||'ผู้เล่น').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let lastParty=null,accountId='';
let startCharacterChoice=null;
try{accountId=localStorage.getItem('moonveil-account-id')||'';if(!accountId){accountId=crypto.randomUUID();localStorage.setItem('moonveil-account-id',accountId)}}catch{}
function localServerProfile(){return {name:p.name,job:p.job,gender:p.gender,lv:p.lv,exp:p.exp,kills:p.kills,coins:p.coins,potions:p.potions,points:p.points,stats,gear:gearState,campaign}}
function applyServerProfile(data){
 if(!data||typeof data!=='object')return;
 let choice=startCharacterChoice;
 for(let key of ['job','lv','exp','kills','coins','potions','points'])if(data[key]!=null)p[key]=data[key];
 p.name=choice?.name||data.name||p.name;
 p.gender=choice?.touchedGender?choice.gender:(data.gender==='m'?'m':'f');
 startCharacterChoice=null;
 for(let key of statKeys)if(Number.isFinite(data.stats?.[key]))stats[key]=Math.max(0,Math.min(99,Math.floor(data.stats[key])));
 if(data.gear?.version===1)gearState=data.gear;
 if(equippedItem('weapon')&&!compatible(catalog(equippedItem('weapon').id)))delete gearState.equipped.weapon;
 if(data.campaign?.active){campaign.active=data.campaign.active;campaign.done=data.campaign.done||{};campaign.materials=data.campaign.materials||{}}
 p.hp=maxHp();p.mp=maxMp();save();saveCampaign();updateSkills();portrait();updateHud();renderCampaignHud();
}
if(typeof save==='function'){
 const baseSave=save;save=function(){baseSave();try{localStorage.setItem('moonveil-campaign',JSON.stringify(campaign))}catch{}}
}
if(typeof damageLocal==='function'){
 const baseDamageLocal=damageLocal;damageLocal=function(m,slot,amount){let alive=m?.hp>0;baseDamageLocal(m,slot,amount);if(alive&&m&&!m.hp)onMobDefeated(m)}
}
const gameMenu=$('gameMenu');if(gameMenu){let partyButton=document.createElement('button');partyButton.id='menuParty';partyButton.innerHTML='<i>♧</i><span>ปาร์ตี้</span><kbd>P</kbd>';gameMenu.appendChild(partyButton);partyButton.onclick=partyDialog}
window.addEventListener('keydown',e=>{if(startScreenOpen)return;if(e.repeat)return;if(e.key.toLowerCase()==='q'){e.preventDefault();openCampaign()}if(e.key.toLowerCase()==='p'){e.preventDefault();partyDialog()}});
setInterval(()=>{if(!startScreenOpen){updateScoutQuest();renderCampaignHud()}},550);
renderCampaignHud();
