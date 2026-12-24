'use strict';
// City merchants and local character equipment.
const CITY_VENDORS=[
 {id:'general',label:'ร้านเสบียง',icon:'✚',job:1,x:1390,y:1570},
 {id:'smith',label:'ช่างตีเหล็ก',icon:'⚒',job:0,x:1500,y:1810},
 {id:'armor',label:'ร้านเครื่องสวมใส่',icon:'◇',job:2,x:1790,y:1700},
 {id:'rune',label:'ช่างหินวิญญาณ',icon:'◉',job:3,x:1740,y:1430},
 {id:'trainer',label:'ผู้ฝึกฝน',icon:'◈',job:0,...ARENA_CITY_TRAINER}
];
const GEAR_SLOTS={weapon:'อาวุธ',shirt:'เสื้อ',boots:'รองเท้า',hat:'หมวก',gloves:'ถุงมือ'};
const GEAR_CATALOG=[];
for(let kind of ['sword','orb','shirt','boots','hat','gloves']){
 let slot=['sword','orb'].includes(kind)?'weapon':kind;
 let name={sword:'ดาบจันทรา',orb:'ลูกแก้วจันทรา',shirt:'เสื้อจันทรา',boots:'รองเท้าจันทรา',hat:'หมวกจันทรา',gloves:'ถุงมือจันทรา'}[kind];
 for(let i=0;i<3;i++){
  let level=[10,20,30][i],id=kind+'-'+level;
  GEAR_CATALOG.push({id,kind,slot,level,name:name+' Lv.'+level,stat:(slot==='weapon'?[8,16,26]:[3,6,10])[i],
   price:(slot==='weapon'?[180,450,900]:[100,280,600])[i]});
 }
}
const RUNE_TIERS=[
 {name:'ทั่วไป',color:'#54c991',power:3,weight:65},
 {name:'หายาก',color:'#62baff',power:7,weight:28},
 {name:'ตำนาน',color:'#ffd36d',power:12,weight:7}
];
const RUNE_EFFECTS={
 weapon:[{name:'พลังจันทรา',percent:10,seconds:10},{name:'แสงเสี้ยวจันทร์',percent:15,seconds:5}],
 shirt:[{name:'เกราะจันทรา',percent:10,seconds:10},{name:'ม่านจันทรา',percent:15,seconds:5}]
};
const RUNE_ROLL_COST=50000,RUNE_EFFECT_COST=100000;
const potionCatalog={
 small:{name:'ยา HP เล็ก',price:20,heal:60},
 medium:{name:'ยา HP กลาง',price:45,heal:150},
 large:{name:'ยา HP ใหญ่',price:85,heal:300},
 warp:{name:'วาร์ปกลับเมือง',price:35,heal:0},
 reset:{name:'ใบรีสเตตัส',price:25000,heal:0}
};
function freshGear(){return {version:1,next:1,items:[],runes:[],equipped:{},stock:{medium:0,large:0,warp:0,reset:0}}}
let gearState=freshGear();
try{
 let g=saved.gear;
 if(g&&g.version===1){
  gearState.next=Math.max(1,Math.floor(g.next)||1);
  gearState.items=Array.isArray(g.items)?g.items.filter(a=>a&&GEAR_CATALOG.some(c=>c.id===a.id)&&typeof a.uid==='string').map(a=>({...a,plus:Math.max(0,Math.min(10,Math.floor(a.plus)||0))})):[];
  gearState.runes=Array.isArray(g.runes)?g.runes.filter(a=>a&&['weapon','shirt'].includes(a.type)&&Number.isInteger(a.tier)&&a.tier>=0&&a.tier<=2&&typeof a.uid==='string'):[];
  for(let slot of Object.keys(GEAR_SLOTS)){
   let uid=g.equipped?.[slot];
   if(gearState.items.some(a=>a.uid===uid&&catalog(a.id)?.slot===slot))gearState.equipped[slot]=uid;
  }
  for(let key of ['medium','large','warp','reset'])gearState.stock[key]=Math.max(0,Math.floor(g.stock?.[key])||0);
 }
}catch{gearState=freshGear()}
let runeBuffs={weapon:0,shirt:0},runeReady={weapon:0,shirt:0};
function catalog(id){return GEAR_CATALOG.find(a=>a.id===id)}
function gearUid(){return 'g'+gearState.next++}
function equippedItem(slot){return gearState.items.find(a=>a.uid===gearState.equipped[slot])}
function socketRune(item){return item&&gearState.runes.find(r=>r.uid===item.rune&&r.socket===item.uid)}
function itemPower(item){
 let c=item&&catalog(item.id);if(!c)return 0;
 return c.stat+item.plus*(c.slot==='weapon'?2:1)+(socketRune(item)?RUNE_TIERS[socketRune(item).tier].power:0);
}
function gearAttack(){return itemPower(equippedItem('weapon'))}
function gearDefense(){return ['shirt','boots','hat','gloves'].reduce((n,s)=>n+itemPower(equippedItem(s)),0)}
function compatible(c){return c.slot!=='weapon'||c.kind===(p.gender==='m'||p.job===0?'sword':'orb')}
function runeEffect(type){
 let r=socketRune(equippedItem(type));
 return r?.tier===2&&Number.isInteger(r.effect)?RUNE_EFFECTS[type][r.effect]:null;
}
function triggerRune(type){
 let e=runeEffect(type);
 if(e&&clock>=runeReady[type]){
  runeBuffs[type]=clock+e.seconds;runeReady[type]=clock+20;
 }
 return e&&clock<runeBuffs[type]?e.percent:0;
}
function beginGearHit(){return {atk:gearAttack(),mult:1+triggerRune('weapon')/100}}
function gearAmount(base,hit){return Math.round((base+(hit?.atk||0))*(hit?.mult||1))}
function incomingDamage(base){
 let percent=triggerRune('shirt'),def=gearDefense()*(1+percent/100);
 return Math.max(1,Math.round(base-def));
}
function gearBuffLabel(){
 return ['weapon','shirt'].filter(t=>clock<runeBuffs[t]).map(t=>(t==='weapon'?'หินโจมตี':'หินป้องกัน')+' · '+Math.ceil(runeBuffs[t]-clock)+' วิ').join(' · ');
}
function canPay(n){if(p.coins<n){toast('เหรียญไม่พอ');return false}p.coins-=n;return true}
function rollEffect(type){return Math.floor(Math.random()*RUNE_EFFECTS[type].length)}
function rollRune(type){
 let n=Math.random()*100,tier=n<65?0:n<93?1:2;
 let r={uid:gearUid(),type,tier,effect:tier===2?rollEffect(type):null,socket:null};
 gearState.runes.push(r);return r;
}
function resetRuneBuffs(){runeBuffs={weapon:0,shirt:0};runeReady={weapon:0,shirt:0}}
function gearIcon(kind,color='#b8a4df'){
 let shapes={
 sword:'<path d="M15 35L32 7l5-2-1 7-17 26z"/><path d="M10 28l15 11M12 35l-5 9 4 2 7-9" fill="none" stroke="currentColor" stroke-width="4"/>',
 orb:'<circle cx="24" cy="22" r="14"/><path d="M13 35q11 12 22 0l-4 9H17z"/>',
 shirt:'<path d="M16 9l8 5 8-5 12 10-6 11-6-4v18H16V26l-6 4-6-11z"/>',
 boots:'<path d="M12 8h16v24l13 5v8H8l3-15z"/>',
 hat:'<path d="M15 12q9-5 18 0l4 16q10 1 10 6-23 10-46 0 0-5 11-6z"/>',
 gloves:'<path d="M14 43l-5-16q0-5 4-4l5 7V10q3-4 5 0v13-16q3-4 5 0v17-14q4-3 5 2v15-9q4-3 5 2v14l-6 9z"/>',
 scroll:'<path d="M12 9h25q5 0 5 5l-5 27H10q-5 0-5-5l6-23q1-4 6-4z"/><path d="M15 19h17M13 25h17M12 31h14" fill="none" stroke="#ffe6bd" stroke-width="2"/>',
 rune:'<circle cx="24" cy="25" r="18"/><path d="M24 9l5 11 11 5-11 4-5 12-5-12-11-4 11-5z" fill="#fff3c5"/>'
 };
 if(!shapes[kind])return itemIcon(kind==='small'||kind==='medium'||kind==='large'?'potion':'coin');
 return '<svg viewBox="0 0 48 50" aria-hidden="true"><g fill="'+color+'" stroke="#f4ddbc" stroke-width="1.6" stroke-linejoin="round" style="color:'+color+'">'+shapes[kind]+'</g></svg>';
}
function gearDesc(item){
 let c=catalog(item.id),r=socketRune(item);
 return (c.slot==='weapon'?'โจมตี':'ป้องกัน')+' +'+itemPower(item)+' · +'+item.plus+'/10'+(r?' · หิน'+RUNE_TIERS[r.tier].name:'');
}
function runeName(r){return 'หิน'+(r.type==='weapon'?'อาวุธ':'เสื้อ')+' · '+RUNE_TIERS[r.tier].name}
function runeDesc(r){
 let t=RUNE_TIERS[r.tier],e=r.tier===2?RUNE_EFFECTS[r.type][r.effect]:null;
 return (r.type==='weapon'?'โจมตี':'ป้องกัน')+' +'+t.power+(e?' · '+e.name+' +'+e.percent+'% '+e.seconds+' วิ':'');
}
function merchantHeader(id){
 let v=CITY_VENDORS.find(v=>v.id===id);
 return panelHeading(v.icon,v.label,'MOONVEIL MARKET')+'<p>เหรียญคงเหลือ <b>'+p.coins+'</b></p>';
}
function buyGear(id){
 let c=catalog(id);if(!c||p.lv<c.level||!compatible(c)||!canPay(c.price))return;
 gearState.items.push({uid:gearUid(),id,plus:0,rune:null});save();toast('ซื้อ '+c.name+' แล้ว');openVendor(c.slot==='weapon'?'smith':'armor');
}
function buySupply(key){
 let c=potionCatalog[key];if(!c||!canPay(c.price))return;
 if(key==='small')p.potions++;else gearState.stock[key]++;
 save();toast('ซื้อ '+c.name+' แล้ว');openVendor('general');
}
function shopGear(id){
 let list=GEAR_CATALOG.filter(c=>id==='smith'?c.slot==='weapon':c.slot!=='weapon');
 return '<div class="marketgrid">'+list.map(c=>{
  let locked=p.lv<c.level||!compatible(c);
  return '<div class="marketcard"><div class="marketicon">'+gearIcon(c.kind)+'</div><b>'+c.name+'</b><small>'+(c.slot==='weapon'?'โจมตี':'ป้องกัน')+' +'+c.stat+'</small><button data-buygear="'+c.id+'" '+(locked?'disabled':'')+'>'+(locked?(p.lv<c.level?'ต้อง Lv.'+c.level:'ต่างสายอาชีพ'):c.price+' เหรียญ')+'</button></div>';
 }).join('')+'</div>';
}
function openVendor(id,tab='shop',selected=null){
 if(openArenaNpc(id))return;
 let v=CITY_VENDORS.find(a=>a.id===id);if(!v)return;
 let body='';
 if(id==='general'&&tab==='shop'){saleSelection.clear();saleConfirming=false}
 if(id==='general'){
  body='<div class="marketnav"><button data-tab="shop">ซื้อของ</button><button data-tab="sell">ขายของ</button></div>';
  body+=tab==='sell'?sellPanel(selected):'<div class="marketgrid">'+Object.entries(potionCatalog).map(([k,c])=>'<div class="marketcard"><div class="marketicon">'+gearIcon(k==='warp'?'rune':k==='reset'?'scroll':k,'#a88aeb')+'</div><b>'+c.name+'</b><small>'+(c.heal?'ฟื้น HP '+c.heal:k==='reset'?'คืนแต้มคุณสมบัติทั้งหมด':'กลับนครซากุระจันทรา')+'</small><button data-supply="'+k+'">'+c.price+' เหรียญ</button></div>').join('')+'</div>';
 }else if(id==='smith'||id==='armor'){
  if(id==='smith')body='<div class="marketnav"><button data-tab="shop">ซื้ออาวุธ</button><button data-tab="upgrade">ตีบวก / ใส่หิน</button></div>';
  body+=tab==='upgrade'&&id==='smith'?upgradeList():shopGear(id);
 }else{
  body='<div class="marketnav"><button data-tab="shop">สุ่มหิน</button><button data-tab="effects">สุ่มเอฟเฟกต์ตำนาน</button></div>';
  body+=tab==='effects'?legendaryPanel(): '<p>สุ่มหิน 1 ก้อน · ทั่วไป 65% · หายาก 28% · ตำนาน 7%</p><div class="marketgrid">'+['weapon','shirt'].map(t=>'<div class="marketcard"><div class="marketicon">'+gearIcon('rune',t==='weapon'?'#a78aef':'#73d8b1')+'</div><b>หิน'+GEAR_SLOTS[t]+'</b><small>สุ่มระดับและเอฟเฟกต์เมื่อเป็นทอง</small><button data-roll="'+t+'">' +RUNE_ROLL_COST+ ' เหรียญ</button></div>').join('')+'</div><button class="secondary" id="runeBag">ดูหินในกระเป๋า</button>';
 }
 showDialog(merchantHeader(id)+body);
 $('dialogContent').querySelectorAll('[data-buygear]').forEach(b=>b.onclick=()=>buyGear(b.dataset.buygear));
 $('dialogContent').querySelectorAll('[data-supply]').forEach(b=>b.onclick=()=>buySupply(b.dataset.supply));
 $('dialogContent').querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>openVendor(id,b.dataset.tab));
 $('dialogContent').querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>upgradeGear(b.dataset.upgrade));
 $('dialogContent').querySelectorAll('[data-socket]').forEach(b=>b.onclick=()=>socketDialog(b.dataset.socket));
 $('dialogContent').querySelectorAll('[data-reroll]').forEach(b=>b.onclick=()=>rerollRune(b.dataset.reroll));
 $('dialogContent').querySelectorAll('[data-roll]').forEach(b=>b.onclick=()=>{
  let t=b.dataset.roll;if(!canPay(RUNE_ROLL_COST))return;let r=rollRune(t);save();openVendor('rune');toast('ได้รับ '+runeName(r));
 });
 if(id==='general'&&tab==='sell'){
  $('dialogContent').querySelectorAll('[data-sell-check]').forEach(b=>b.onchange=()=>{
   let key=b.dataset.sellCheck;
   if(b.checked)saleSelection.set(key,1);else saleSelection.delete(key);
   saleConfirming=false;openVendor('general','sell');
  });
  $('dialogContent').querySelectorAll('[data-sell-qty]').forEach(b=>b.onchange=()=>{
   let o=saleOffers().find(a=>a.key===b.dataset.sellQty);
   if(!o||!saleSelection.has(o.key))return;
   saleSelection.set(o.key,Math.max(1,Math.min(o.count,Math.floor(Number(b.value))||1)));
   saleConfirming=false;openVendor('general','sell');
  });
  if($('sellAll'))$('sellAll').onclick=()=>{
   saleSelection.clear();for(let o of saleOffers())if(o.allowed)saleSelection.set(o.key,1);
   saleConfirming=false;openVendor('general','sell');
  };
  if($('sellClear'))$('sellClear').onclick=()=>{saleSelection.clear();saleConfirming=false;openVendor('general','sell')};
  if($('sellNext'))$('sellNext').onclick=()=>{saleConfirming=true;openVendor('general','sell')};
  if($('sellCancel'))$('sellCancel').onclick=()=>{saleConfirming=false;openVendor('general','sell')};
  if($('confirmSale'))$('confirmSale').onclick=()=>sellBatch();
 }
 $('dialogContent').querySelectorAll('[data-legend-roll]').forEach(b=>b.onclick=()=>rerollRune(b.dataset.legendRoll,'vendor'));
 if(id==='rune'&&tab!=='effects')$('runeBag').onclick=()=>bagDialog(gearState.runes[0]?.uid||'small');
}
function upgradeCost(item){return 10000*(catalog(item.id).level/10)*(item.plus+1)**2}
function upgradeList(){
 let items=gearState.items;
 return '<p>ตีบวกสำเร็จ 100% สูงสุด +10 · ใส่หินได้ในอาวุธและเสื้อ</p><div class="skilllist">'+(items.length?items.map(a=>{
  let c=catalog(a.id),r=socketRune(a);
  return '<div class="skillrow"><div class="marketicon">'+gearIcon(c.kind)+'</div><div><b>'+c.name+(gearState.equipped[c.slot]===a.uid?' · สวมอยู่':'')+'</b><small>'+gearDesc(a)+'</small><div class="marketnav"><button data-upgrade="'+a.uid+'" '+(a.plus>=10?'disabled':'')+'>'+(a.plus>=10?'เต็ม +10':'ตีบวก '+upgradeCost(a))+'</button>'+(['weapon','shirt'].includes(c.slot)?'<button data-socket="'+a.uid+'">'+(r?'เปลี่ยนหิน':'ใส่หิน')+'</button>':'')+'</div></div></div>';
 }).join(''):'<p>ยังไม่มีอุปกรณ์ ซื้อจากร้านในเมืองก่อน</p>')+'</div>';
}
function upgradeGear(uid){
 let a=gearState.items.find(i=>i.uid===uid);if(!a||a.plus>=10||!canPay(upgradeCost(a)))return;
 a.plus++;save();openVendor('smith','upgrade');toast('ตีบวก +'+a.plus+' สำเร็จ');
}
function socketDialog(uid){
 let a=gearState.items.find(i=>i.uid===uid);if(!a)return;
 let c=catalog(a.id),r=socketRune(a);
 let choices=gearState.runes.filter(b=>b.type===c.slot&&!b.socket);
 showDialog(panelHeading('◉','ใส่หินวิญญาณ','SOCKET')+'<p>'+c.name+' '+(r?'· '+runeName(r):'· ช่องว่าง')+'</p><div class="skilllist">'+choices.map(b=>'<div class="skillrow"><div class="marketicon">'+gearIcon('rune',RUNE_TIERS[b.tier].color)+'</div><div><b>'+runeName(b)+'</b><small>'+runeDesc(b)+'</small></div><button data-insert="'+b.uid+'">ใส่</button></div>').join('')+'</div>'+(choices.length?'':'<p>ไม่มีหินชนิดนี้ที่ว่างอยู่</p>')+(r?'<button class="secondary" id="removeRune">ถอดหิน</button>':'')+'<button class="secondary" id="backSmith">กลับช่างตีเหล็ก</button>');
 function detach(){if(r){r.socket=null;a.rune=null}}
 $('dialogContent').querySelectorAll('[data-insert]').forEach(b=>b.onclick=()=>{
  let n=gearState.runes.find(i=>i.uid===b.dataset.insert);if(!n||n.socket||n.type!==c.slot)return;
  detach();n.socket=a.uid;a.rune=n.uid;resetRuneBuffs();save();openVendor('smith','upgrade');
 });
 if(r)$('removeRune').onclick=()=>{detach();resetRuneBuffs();save();openVendor('smith','upgrade')};
 $('backSmith').onclick=()=>openVendor('smith','upgrade');
}
function rerollRune(uid,source='vendor'){
 if(source!=='vendor')return;
 let r=gearState.runes.find(a=>a.uid===uid);
 if(!r||r.tier!==2||!canPay(RUNE_EFFECT_COST))return;
 r.effect=rollEffect(r.type);resetRuneBuffs();save();
 lastLegendRoll=uid;openVendor('rune','effects');
 toast('สุ่มเอฟเฟกต์ใหม่แล้ว');
}
function equipGear(uid){
 let a=gearState.items.find(i=>i.uid===uid),c=a&&catalog(a.id);
 if(!c||p.lv<c.level||!compatible(c))return;
 gearState.equipped[c.slot]=uid;resetRuneBuffs();save();bagDialog(uid);
}
function unequipGear(uid){
 for(let s of Object.keys(GEAR_SLOTS))if(gearState.equipped[s]===uid)delete gearState.equipped[s];
 resetRuneBuffs();save();bagDialog(uid);
}
async function useSupply(key){
 if(key==='reset'){if(gearState.stock.reset>0)resetScrollDialog();return}
 if(key==='warp'&&currentMap===ARENA_MAP){toast('ออกจากลานผ่าน NPC ผู้ฝึกฝน');return}
 if(key==='warp'){
  if(!gearState.stock.warp)return;
  if(currentMap===HUB_MAP){toast('อยู่ในเมืองแล้ว');return}
  try{
   let result=online?await api('/api/return',{token}):null;
   changeMap(HUB_MAP,result?.mobs);p.x=1600;p.y=1600;gearState.stock.warp--;save();closeDialog();toast('กลับเมืองแล้ว');
  }catch{toast('วาร์ปไม่สำเร็จ')}
  return;
 }
 let c=potionCatalog[key];if(!c)return;
 if(key==='small'){if(!p.potions)return;p.potions--}else{if(!gearState.stock[key])return;gearState.stock[key]--}
 p.hp=Math.min(maxHp(),p.hp+c.heal);save();bagDialog(key);toast('ใช้ยาแล้ว');
}
function bagDialog(chosen='small'){
 let entries=[];
 for(let [key,c] of Object.entries(potionCatalog)){
  let count=key==='small'?p.potions:gearState.stock[key];
  if(count)entries.push({uid:key,name:c.name,desc:key==='warp'?'วาร์ปกลับเมือง':key==='reset'?'คืนแต้มคุณสมบัติทั้งหมด':'ฟื้น HP '+c.heal,kind:key==='warp'?'rune':key==='reset'?'scroll':key,count,type:'supply'});
 }
 entries.push({uid:'coin',name:'เหรียญจันทรา',desc:'ใช้ซื้อสินค้าและตีบวก',kind:'coin',count:p.coins,type:'coin'});
 for(let a of gearState.items){
  let c=catalog(a.id);entries.push({uid:a.uid,name:c.name,desc:gearDesc(a),kind:c.kind,color:'#b8a4df',type:'gear',equipped:gearState.equipped[c.slot]===a.uid});
 }
 for(let r of gearState.runes)entries.push({uid:r.uid,name:runeName(r),desc:runeDesc(r),kind:'rune',color:RUNE_TIERS[r.tier].color,type:'rune',r});
 let item=entries.find(a=>a.uid===chosen)||entries[0],n=Math.max(20,Math.ceil(entries.length/5)*5);
 let slots=Array.from({length:n},(_,i)=>{
  let a=entries[i];return a?'<button class="itemslot filled '+(a===item?'chosen':'')+'" data-item="'+a.uid+'" title="'+a.name+'">'+gearIcon(a.kind,a.color)+'<small>'+(a.equipped?'✓':a.count??'')+'</small></button>':'<div class="itemslot empty"><span>◇</span></div>';
 }).join('');
 let action=item.type==='supply'?'<button id="bagUse" class="primary">ใช้</button>':
  item.type==='gear'?'<button id="bagEquip" class="primary" '+(!compatible(catalog(gearState.items.find(a=>a.uid===item.uid).id))||p.lv<catalog(gearState.items.find(a=>a.uid===item.uid).id).level?'disabled':'')+'>'+(item.equipped?'ถอดอุปกรณ์':'สวมใส่')+'</button>':
  item.type==='rune'&&item.r.tier===2?'<small>สุ่มเอฟเฟกต์ใหม่ได้ที่ช่างหินวิญญาณ</small>':'';
 showDialog(panelHeading('▣','กระเป๋า','INVENTORY')+'<p>โจมตีจากอุปกรณ์ +'+gearAttack()+' · ป้องกัน +'+gearDefense()+'</p><div class="inventorygrid">'+slots+'</div><div class="itemdetails"><div class="itemportrait">'+gearIcon(item.kind,item.color)+'</div><div><b>'+item.name+'</b><small>'+item.desc+'</small></div></div><div class="panelactions">'+action+'</div>');
 $('dialogContent').querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>bagDialog(b.dataset.item));
 if(item.type==='supply')$('bagUse').onclick=()=>useSupply(item.uid);
 if(item.type==='gear')$('bagEquip').onclick=()=>item.equipped?unequipGear(item.uid):equipGear(item.uid);
}
let pendingVendor=null;
function closestVendor(){
 return arenaNpcs().filter(v=>Math.hypot(v.x-p.x,v.y-p.y)<=105).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
}
function nearClickedVendor(a){
 return arenaNpcs().map(v=>({v,pt:project(v.x,v.y)})).filter(({pt})=>Math.abs(pt.x-a.x)<28&&a.y>pt.y-100&&a.y<pt.y+8).sort((a,b)=>Math.abs(a.pt.x-a.x)-Math.abs(b.pt.x-b.x))[0]?.v||null;
}
function approachVendor(v){
 if(Math.hypot(v.x-p.x,v.y-p.y)<=105){openVendor(v.id);return}
 pendingVendor={v,until:clock+25};
 navigate(v.x,v.y);
}
function updateVendorApproach(){
 if(!pendingVendor)return;
 let {v,until}=pendingVendor;
 if(!arenaNpcs().some(n=>n.id===v.id)||clock>until){pendingVendor=null;return}
 if(Math.hypot(v.x-p.x,v.y-p.y)<=100){
  pendingVendor=null;destination=null;route=[];openVendor(v.id);
 }
}

// Small cached-cost visual cues for active rune effects.
function drawRuneAura(c,x,y,front){
 if(clock<runeBuffs.weapon){
  c.save();c.globalAlpha=.68;
  for(let i=0;i<3;i++){
   let a=clock*3+i*Math.PI*2/3,dx=Math.cos(a)*20,dy=Math.sin(a)*5;
   if((dy>=0)!==front)continue;
   star(c,x+dx,y-45+dy,3.4,'#a7e9ff');
  }
  c.restore();
 }
 if(clock<runeBuffs.shirt){
  c.save();c.globalAlpha=.58;
  c.beginPath();c.ellipse(x,y+1,29,8,0,front?0:Math.PI,front?Math.PI:Math.PI*2);
  c.strokeStyle='#ffd478';c.lineWidth=2;c.stroke();c.restore();
 }
}

function renderCharacterSheet(){
 let slots=Object.entries(GEAR_SLOTS).map(([slot,label])=>{
  let a=equippedItem(slot),c=a&&catalog(a.id),kind=c?.kind||(slot==='weapon'?(p.gender==='m'||p.job===0?'sword':'orb'):slot);
  return '<button class="charslot '+(a?'occupied':'')+'" data-char-slot="'+slot+'"><span class="charsloticon">'+gearIcon(kind,a?'#d6b6f3':'#827394')+'</span><span><b>'+label+'</b><small>'+(a?c.name+' +'+a.plus:'ยังไม่ได้สวม')+'</small></span></button>';
 }).join('');
 let stones=['weapon','shirt'].map(type=>{
  let a=equippedItem(type),r=socketRune(a);
  return '<button class="charslot '+(r?'occupied':'')+'" data-char-rune="'+type+'"><span class="charsloticon">'+gearIcon('rune',r?RUNE_TIERS[r.tier].color:'#827394')+'</span><span><b>หิน'+GEAR_SLOTS[type]+'</b><small>'+(r?RUNE_TIERS[r.tier].name+' · '+runeDesc(r):a?'ช่องว่าง':'สวมอุปกรณ์ก่อน')+'</small></span></button>';
 }).join('');
 let activeAtk=clock<runeBuffs.weapon?(runeEffect('weapon')?.percent||0):0;
 let activeDef=clock<runeBuffs.shirt?(runeEffect('shirt')?.percent||0):0;
 let attack=Math.round((19+(p.lv-1)*3+stats.str+gearAttack())*(1+activeAtk/100)*swordBoost());
 let defense=Math.round(gearDefense()*(1+activeDef/100));
 let totals=[['HP',Math.ceil(p.hp)+' / '+maxHp()],['MP',Math.ceil(p.mp)+' / '+maxMp()],['โจมตีปกติ',attack],['ป้องกัน',defense],['โบนัสเวทจาก INT',stats.int*2],['เลเวล',p.lv]];
 let summary=totals.map(([n,v])=>'<div class="charvalue"><small>'+n+'</small><b>'+v+'</b></div>').join('');
 let attrs=statInfo.map(([key,name,desc])=>'<div class="statrow"><div><b>'+name+'</b><small>'+desc+'</small></div><strong>'+stats[key]+'</strong><button data-stat="'+key+'" '+(p.points<1||stats[key]>=99?'disabled':'')+'>+1</button></div>').join('');
 showDialog('<div class="character-sheet">'+panelHeading('♙','ตัวละคร','CHARACTER')+
  '<div class="statprofile"><canvas id="statPortrait" width="80" height="84"></canvas><div><b id="statName"></b><small>'+jobs[p.job].name+' · Lv. '+p.lv+'</small></div></div>'+
  '<div class="charcolumns"><section><h3>อุปกรณ์สวมใส่</h3><div class="charslots">'+slots+'</div><h3>หินวิญญาณ</h3><div class="charslots">'+stones+'</div></section>'+
  '<section><h3>ค่าสถานะปัจจุบัน</h3><div class="charvalues">'+summary+'</div><h3>คุณสมบัติ</h3><p>แต้มคงเหลือ <b>'+p.points+'</b></p><div class="statlist">'+attrs+'</div></section></div>'+
  '<div class="panelactions"><button class="secondary" id="customizeChar">ปรับชื่อ / อาชีพ / เพศ</button></div></div>');
 $('statName').textContent=p.name;
 drawAvatar($('statPortrait').getContext('2d'),0,0,80,84,p.job,p.gender);
 $('dialogContent').querySelectorAll('[data-char-slot]').forEach(b=>b.onclick=()=>characterGearDialog(b.dataset.charSlot));
 $('dialogContent').querySelectorAll('[data-char-rune]').forEach(b=>b.onclick=()=>characterRuneDialog(b.dataset.charRune));
 $('dialogContent').querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{if(upgradeStat(b.dataset.stat))statsDialog()});
 $('customizeChar').onclick=characterDialog;
}
function characterGearDialog(slot){
 if(!Object.prototype.hasOwnProperty.call(GEAR_SLOTS,slot))return;
 let current=equippedItem(slot),items=gearState.items.filter(a=>catalog(a.id)?.slot===slot);
 let list=items.map(a=>{
  let c=catalog(a.id),ok=p.lv>=c.level&&compatible(c);
  return '<div class="skillrow"><div class="marketicon">'+gearIcon(c.kind)+'</div><div><b>'+c.name+' +'+a.plus+'</b><small>'+gearDesc(a)+(ok?'':' · ใช้ไม่ได้')+'</small></div><button data-select-gear="'+a.uid+'" '+(!ok||a===current?'disabled':'')+'>'+(a===current?'สวมอยู่':'สวม')+'</button></div>';
 }).join('');
 showDialog(panelHeading('◇','เลือก'+GEAR_SLOTS[slot],'EQUIPMENT')+'<div class="skilllist">'+(list||'<p>ยังไม่มีอุปกรณ์ช่องนี้</p>')+'</div>'+
  (current?'<div class="panelactions"><button class="secondary" id="charUnequip">ถอดอุปกรณ์</button></div>':'')+
  '<div class="panelactions"><button class="secondary" id="charBack">กลับหน้าตัวละคร</button></div>');
 $('dialogContent').querySelectorAll('[data-select-gear]').forEach(b=>b.onclick=()=>{
  let a=gearState.items.find(i=>i.uid===b.dataset.selectGear),c=a&&catalog(a.id);
  if(!c||c.slot!==slot||p.lv<c.level||!compatible(c))return;
  gearState.equipped[slot]=a.uid;resetRuneBuffs();save();statsDialog();
 });
 if(current)$('charUnequip').onclick=()=>{delete gearState.equipped[slot];resetRuneBuffs();save();statsDialog()};
 $('charBack').onclick=statsDialog;
}
function characterRuneDialog(type){
 if(!['weapon','shirt'].includes(type))return;
 let a=equippedItem(type),r=socketRune(a);
 let choices=gearState.runes.filter(n=>n.type===type&&!n.socket);
 let list=choices.map(n=>'<div class="skillrow"><div class="marketicon">'+gearIcon('rune',RUNE_TIERS[n.tier].color)+'</div><div><b>'+runeName(n)+'</b><small>'+runeDesc(n)+'</small></div><button data-select-rune="'+n.uid+'">ใส่</button></div>').join('');
 showDialog(panelHeading('◉','หิน'+GEAR_SLOTS[type],'SPIRIT RUNE')+
  '<p>'+(a?catalog(a.id).name:'สวมอุปกรณ์ก่อนใส่หิน')+(r?' · '+runeName(r):'')+'</p>'+
  (a?'<div class="skilllist">'+(list||'<p>ไม่มีหินชนิดนี้ที่ว่างอยู่</p>')+'</div>':'')+
  (r?'<div class="panelactions"><button class="secondary" id="charRemoveRune">ถอดหิน</button></div>':'')+
  '<div class="panelactions"><button class="secondary" id="charBack">กลับหน้าตัวละคร</button></div>');
 $('dialogContent').querySelectorAll('[data-select-rune]').forEach(b=>b.onclick=()=>{
  let n=gearState.runes.find(i=>i.uid===b.dataset.selectRune);
  if(!a||!n||n.type!==type||n.socket)return;
  if(r)r.socket=null;n.socket=a.uid;a.rune=n.uid;resetRuneBuffs();save();statsDialog();
 });
 if(r)$('charRemoveRune').onclick=()=>{r.socket=null;a.rune=null;resetRuneBuffs();save();statsDialog()};
 $('charBack').onclick=statsDialog;
}


let lastLegendRoll=null;
const saleSelection=new Map();
let saleConfirming=false;
function saleOffers(){
 let out=[];
 for(let [key,c] of Object.entries(potionCatalog)){
  let count=key==='small'?p.potions:gearState.stock[key];
  if(count>0)out.push({key:'s-'+key,type:'supply',id:key,name:c.name,kind:key==='warp'?'rune':key==='reset'?'scroll':key,count,price:Math.floor(c.price*.4),allowed:true});
 }
 for(let a of gearState.items){
  let c=catalog(a.id),equipped=Object.values(gearState.equipped).includes(a.uid);
  let n=a.plus,invested=10000*(c.level/10)*n*(n+1)*(2*n+1)/6;
  out.push({key:'g-'+a.uid,type:'gear',id:a.uid,name:c.name+' +'+a.plus,kind:c.kind,price:Math.floor((c.price+invested)*.4),
   allowed:!equipped&&!a.rune,reason:equipped?'ถอดอุปกรณ์ก่อนขาย':a.rune?'ถอดหินก่อนขาย':''});
 }
 for(let r of gearState.runes)out.push({key:'r-'+r.uid,type:'rune',id:r.uid,name:runeName(r),kind:'rune',color:RUNE_TIERS[r.tier].color,
  price:[8000,20000,100000][r.tier],allowed:!r.socket,reason:r.socket?'ถอดหินก่อนขาย':''});
 return out;
}
function saleSummary(){
 let entries=[];
 for(let o of saleOffers()){
  if(!o.allowed||!saleSelection.has(o.key))continue;
  let qty=Math.min(o.count||1,Math.max(1,Math.floor(saleSelection.get(o.key))||1));
  entries.push({...o,qty});
 }
 return {entries,count:entries.reduce((n,o)=>n+o.qty,0),total:entries.reduce((n,o)=>n+o.qty*o.price,0)};
}
function sellPanel(){
 let offers=saleOffers(),summary=saleSummary();
 let cards=offers.map(o=>{
  let checked=o.allowed&&saleSelection.has(o.key);
  return '<div class="salechoice '+(checked?'active':'')+(!o.allowed?' locked':'')+'"><label><input type="checkbox" data-sell-check="'+o.key+'" '+(checked?'checked ':'')+(!o.allowed?'disabled':'')+'/><span class="marketicon">'+gearIcon(o.kind,o.color)+'</span><span><b>'+o.name+'</b><small>'+(o.allowed?o.price+' เหรียญ / ชิ้น':'🔒 '+o.reason)+'</small></span></label>'+
   (o.count>1&&checked?'<label class="saleqty">จำนวน <input type="number" min="1" max="'+o.count+'" value="'+saleSelection.get(o.key)+'" data-sell-qty="'+o.key+'"/> / '+o.count+'</label>':'')+
   (o.count>1&&!checked?'<small>มี '+o.count+' ชิ้น</small>':'')+'</div>';
 }).join('');
 return '<p>ติ๊กเลือกหลายรายการได้ อุปกรณ์ที่สวมอยู่ขายไม่ได้</p><div class="marketnav"><button id="sellAll">เลือกทุกรายการ</button><button id="sellClear">ล้างที่เลือก</button></div>'+
  '<div class="salelist">'+(cards||'<p>ยังไม่มีของให้ขาย</p>')+'</div><div class="saleconfirm"><b>เลือก '+summary.count+' ชิ้น · รวม '+summary.total+' เหรียญ</b>'+
  (saleConfirming?'<p>ยืนยันขายรายการที่เลือกทั้งหมด?</p><div class="marketnav"><button id="confirmSale">ยืนยันขายทั้งหมด</button><button id="sellCancel">ยกเลิก</button></div>':
   '<div class="panelactions"><button id="sellNext" class="primary" '+(summary.count?'':'disabled')+'>ตรวจสอบและขาย</button></div>')+'</div>';
}
function applySale(o){
 if(o.type==='supply'){
  if(o.id==='small')p.potions-=o.qty;else gearState.stock[o.id]-=o.qty;
 }else if(o.type==='gear')gearState.items=gearState.items.filter(a=>a.uid!==o.id);
 else if(o.type==='rune')gearState.runes=gearState.runes.filter(r=>r.uid!==o.id);
 p.coins+=o.price*o.qty;
}
function sellBatch(){
 // Recheck availability and locks at confirmation time.
 let {entries,count,total}=saleSummary();
 if(!count)return;
 entries.forEach(applySale);saleSelection.clear();saleConfirming=false;
 save();openVendor('general','sell');toast('ขาย '+count+' ชิ้น · +'+total+' เหรียญ');
}
function sellItem(key){
 let o=saleOffers().find(a=>a.key===key);if(!o||!o.allowed)return;
 saleSelection.clear();saleSelection.set(key,1);sellBatch();
}
function legendaryPanel(){
 let stones=gearState.runes.filter(r=>r.tier===2);
 let cards=stones.map(r=>{
  let effect=RUNE_EFFECTS[r.type][r.effect],owner=r.socket&&gearState.items.find(a=>a.uid===r.socket);
  return '<div class="legendcard"><div class="skillrow"><span class="marketicon">'+gearIcon('rune',RUNE_TIERS[2].color)+'</span><div><b>'+runeName(r)+'</b><small>'+(owner?'ใส่ใน '+catalog(owner.id).name:'อยู่ในกระเป๋า')+'</small></div></div>'+
   '<p>เอฟเฟกต์ปัจจุบัน · '+(effect?effect.name+' +'+effect.percent+'% '+effect.seconds+' วิ':'ยังไม่มี')+'</p>'+
   (lastLegendRoll===r.uid?'<p class="rollresult">สุ่มล่าสุด · '+(effect?.name||'')+'</p>':'')+
   '<button class="secondary" data-legend-roll="'+r.uid+'" '+(p.coins<RUNE_EFFECT_COST?'disabled':'')+'>สุ่มเอฟเฟกต์ใหม่ · '+RUNE_EFFECT_COST+' เหรียญ</button></div>';
 }).join('');
 return '<p>เลือกหินตำนานเพื่อสุ่มเอฟเฟกต์ใหม่ ผลอาจซ้ำเดิม แต่ละเอฟเฟกต์มีโอกาสเท่ากัน</p>'+
  '<div class="legendoptions">'+['weapon','shirt'].map(t=>'<small>'+GEAR_SLOTS[t]+' · '+RUNE_EFFECTS[t].map(e=>e.name+' +'+e.percent+'% / '+e.seconds+' วิ').join(' หรือ ')+'</small>').join('')+'</div>'+
  (cards||'<p>ยังไม่มีหินระดับตำนาน</p>');
}


function resetScrollDialog(){
 let spent=statKeys.reduce((n,k)=>n+stats[k],0);
 showDialog(panelHeading('◇','ใช้ใบรีสเตตัส','STAT RESET')+'<p>คืนแต้ม STR, INT, VIT และ DEX ทั้งหมด '+spent+' แต้ม เพื่อจัดสรรใหม่</p>'+
  '<div class="panelactions"><button class="primary" id="confirmReset" '+(!spent||!gearState.stock.reset?'disabled':'')+'>ยืนยันใช้ใบรีสเตตัส</button><button class="secondary" id="cancelReset">ยกเลิก</button></div>');
 $('confirmReset').onclick=()=>resetStatsWithScroll();
 $('cancelReset').onclick=()=>bagDialog('reset');
}
function resetStatsWithScroll(){
 let spent=statKeys.reduce((n,k)=>n+stats[k],0);
 if(!gearState.stock.reset||!spent)return;
 gearState.stock.reset--;p.points+=spent;for(let k of statKeys)stats[k]=0;
 p.hp=Math.min(p.hp,maxHp());p.mp=Math.min(p.mp,maxMp());save();statsDialog();toast('คืนแต้ม '+spent+' แต้มแล้ว');
}
