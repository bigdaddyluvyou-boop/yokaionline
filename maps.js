// Shared world definitions used by the browser and the game server.
const HUB_MAP=11;
const MAX_LEVEL=30;
const ARENA_MAP=12;
const ARENA_CITY_TRAINER={x:1700,y:1800};
const ARENA_HEALER={x:1530,y:2690};
const ARENA_EXIT={x:1760,y:2690};
const ARENA_SPAWN={x:1600,y:2660};
const WORLD_MAPS=[
 {name:'ป่าซากุระจันทรา',enemy:'ภูตจันทรา',level:1,ground:['#283a80','#365198','#4259a5','#4e65b4','#233576','#5366af','#34478b'],flower:['#a9a3fa','#d57ce1','#f29ddf','#739bff'],water:['#63a5d9','#367db9','#315995'],path:['#76609a99','#695888'],tint:0},
 {name:'หุบเขาโทริชาด',enemy:'จิ้งจอกชาด',level:4,ground:['#63334e','#873b55','#a34a61','#bb5b68','#512e49','#a75c70','#75405b'],flower:['#ffb183','#ee698d','#f69d92','#e95168'],water:['#db807e','#a94b65','#713b61'],path:['#ad687999','#85455d'],tint:310},
 {name:'ป่าไผ่มรกต',enemy:'ทานูกิไผ่',level:7,ground:['#215d49','#31775a','#408866','#509a70','#194937','#61a977','#2d6b50'],flower:['#a9e69b','#71d9ad','#dfd887','#78dba1'],water:['#73cdb6','#3f998d','#28776f'],path:['#78985e99','#577950'],tint:110},
 {name:'บึงกระจกหมอก',enemy:'กัปปะหมอก',level:10,ground:['#285b69','#367989','#438c97','#559eaa','#204753','#6bacb2','#306b79'],flower:['#9ce6e2','#99bafb','#c6dded','#73c9d5'],water:['#8ce2df','#4caaa9','#397989'],path:['#729eaa99','#4a7789'],tint:55},
 {name:'สุสานโคมทมิฬ',enemy:'โอนิเงา',level:13,ground:['#28253e','#36304f','#473859','#564363','#211e35','#655374','#332c47'],flower:['#b785d7','#d36fa4','#8275ba','#aa91ce'],water:['#7464a5','#48446f','#302e53'],path:['#67577999','#49405e'],tint:255},
 {name:'ทุ่งหิมะจันทร์',enemy:'ยูคิอีดามะ',level:16,ground:['#627ea8','#81a6c8','#97b8d7','#accbe1','#506f98','#c0d9e8','#7091b5'],flower:['#e6faff','#a6d8ff','#c9b9ff','#92caff'],water:['#b6edff','#68b6dc','#4b83ba'],path:['#b6cce099','#839cbd'],tint:175},
 {name:'หุบเหวเพลิงอสูร',enemy:'อสูรเถ้าถ่าน',level:19,ground:['#613525','#82452d','#9b5134','#b75f3a','#49281f','#ce7145','#713c2b'],flower:['#ffcb71','#ff8050','#f5a24d','#fa6060'],water:['#ffb05b','#ed6335','#a2372a'],path:['#a46b4299','#80472e'],tint:20},
 {name:'สวนวิญญาณหยก',enemy:'กิเลนหยก',level:22,ground:['#256052','#35836d','#46a080','#62b393','#18493e','#78caa5','#2a715d'],flower:['#9af4c5','#70e3d1','#d4ed9c','#62c9ad'],water:['#95f2d5','#48bba6','#287e73'],path:['#86b99d99','#56846e'],tint:95},
 {name:'ถ้ำผลึกคราม',enemy:'มังกรผลึกน้อย',level:25,ground:['#293778','#34499a','#425bb2','#526ec7','#20285d','#6984d2','#303f87'],flower:['#8ccfff','#aaa3ff','#65b6fa','#d39aff'],water:['#7cdcff','#4188df','#354eaa'],path:['#6476ba99','#475997'],tint:195},
 {name:'ป่าจันทร์โลหิต',enemy:'จิ้งจอกโลหิต',level:27,ground:['#59243b','#792b48','#983653','#b34760','#411d30','#c25c70','#69283e'],flower:['#ff759a','#f44d71','#ff9a92','#d66ba7'],water:['#d96078','#9e344e','#642841'],path:['#a45a7199','#79394f'],tint:330},
 {name:'ศาลราชันเงา',enemy:'ราชันโอนิเงา',level:29,ground:['#302052','#48296e','#5c3789','#71489f','#24183d','#8655b4','#39255e'],flower:['#d9a1ff','#a987ff','#ef86db','#8d9bff'],water:['#b783ef','#7747bd','#4d3185'],path:['#8055a099','#593d80'],tint:275},
 {name:'นครซากุระจันทรา',enemy:'',level:1,ground:['#283a80','#365198','#4259a5','#4e65b4','#233576','#5366af','#34478b'],flower:['#a9a3fa','#d57ce1','#f29ddf','#739bff'],water:['#63a5d9','#367db9','#315995'],path:['#76609a99','#695888'],tint:0}
];
WORLD_MAPS.push({name:'ลานประลองจันทรา',enemy:'',level:1,ground:['#343663','#45477b','#55588b','#666798','#282b52','#7474a1','#3b416e'],flower:['#d59df0','#99bbff','#efafce','#a8a2ff'],water:['#7fa9d9','#456ca0','#35487d'],path:['#78688d','#62577c'],tint:0});
function mapRandom(seed){
 let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
const REGION_WEATHER=[
 ['กลีบซากุระ','ลมกลีบซากุระ','ซากุระโปรย'],
 ['ลมอุ่น','ลมกลีบชาด','กลีบชาดปลิว'],
 ['อากาศสงบ','ลมใบไผ่','ใบไผ่ปลิว'],
 ['หมอกบาง','หมอกลอย','หมอกหนา'],
 ['แสงโคมสงบ','วิญญาณลอย','หมอกเงา'],
 ['หิมะเบา','ลมหิมะ','หิมะโปรยหนัก'],
 ['ไอร้อน','ลมเถ้าถ่าน','สะเก็ดเพลิง'],
 ['ลมสวนหยก','ใบหยกปลิว','ละอองหยก'],
 ['แสงผลึก','ละอองผลึก','ประกายผลึกหนา'],
 ['ลมเย็น','กลีบโลหิต','กลีบโลหิตปลิว'],
 ['หมอกเงา','วิญญาณลอย','หมอกเงาหนา'],
 ['กลีบซากุระ','ลมกลีบซากุระ','ซากุระโปรย'],
 ['ลานประลอง','ลานประลอง','ลานประลอง']
];
function mapPonds(id){
 if(id===ARENA_MAP)return [];
 if(id===HUB_MAP)return [[900,2050,155,105],[2250,1120,165,120]];
 if(!id)return [[2010,1400,190,145],[1030,1840,175,125],[2270,2290,230,155],[700,750,190,160],[2650,900,170,135]];
 let r=mapRandom(7391+id*913);
 return Array.from({length:4+id%3},()=>[260+r()*2680,260+r()*2680,100+r()*120,85+r()*95])
  .filter(([x,y,rx,ry])=>Math.hypot(x-1600,y-1600)>Math.max(rx,ry)+400
   &&mapPortals(id).every(g=>Math.hypot(x-g.x,y-g.y)>Math.max(rx,ry)+260));
}
const REGION_ORDER=[0,1,3,5,7,9,10,8,6,4,2];
function mapPortals(id){
 if(id===HUB_MAP)return [
  {side:'south',to:0,x:1600,y:3140},{side:'east',to:1,x:3140,y:1600},
  {side:'west',to:2,x:60,y:1600},{side:'north',to:3,x:1600,y:60},
  {side:'north-west',to:4,x:800,y:60},{side:'north-east',to:5,x:2400,y:60},
  {side:'east-north',to:6,x:3140,y:800},{side:'east-south',to:7,x:3140,y:2400},
  {side:'south-west',to:8,x:800,y:3140},{side:'south-east',to:9,x:2400,y:3140},
  {side:'west-north',to:10,x:60,y:800}
 ];
 let k=REGION_ORDER.indexOf(id),n=REGION_ORDER.length;
 if(k<0)return [];
 let next=d=>REGION_ORDER[(k+d+n)%n];
 return [
  {side:'east',to:next(1),x:2940,y:1600},
  {side:'west',to:next(-1),x:260,y:1600},
  {side:'north',to:next(2),x:1600,y:260},
  {side:'south',to:next(-2),x:1600,y:2940},
  {side:'city',to:HUB_MAP,x:3100,y:100}
 ];
}
function mapEntry(from,to){
 let gate=mapPortals(to).find(g=>g.to===from);
 if(!gate)return {x:1600,y:1600};
 let dx=1600-gate.x,dy=1600-gate.y,d=Math.hypot(dx,dy);
 return {x:gate.x+dx/d*180,y:gate.y+dy/d*180};
}
function monsterAttack(level){let d=Math.max(0,Math.min(MAX_LEVEL,level)-1);return Math.round(10+2.8*d+.12*d*d)}
function makeMapMobs(id){
 if(id===ARENA_MAP)return [];
 if(id===HUB_MAP)return [];
 let a=[],r=mapRandom(3171+id*661),ponds=mapPonds(id),level=WORLD_MAPS[id].level;
 for(let i=0;i<60;i++){
  let x,y;
  if(!id){
   x=160+((i*433+1720)%2880);y=160+((i*739+1510)%2880);
   if(i<3)[x,y]=[[1770,1640],[1450,1760],[1700,1440]][i];
   if(mapPortals(id).some(g=>Math.hypot(x-g.x,y-g.y)<260)){
    do{x=160+r()*2880;y=160+r()*2880}
    while(mapPortals(id).some(g=>Math.hypot(x-g.x,y-g.y)<260)
     ||ponds.some(([a,b,rx,ry])=>((x-a)/rx)**2+((y-b)/ry)**2<1.2));
   }
  }else if(i<3){[x,y]=[[1790,1640],[1450,1760],[1700,1440]][i]}
  else{
   for(let tries=0;tries<80;tries++){
    x=130+r()*2940;y=130+r()*2940;
    if(!ponds.some(([a,b,rx,ry])=>((x-a)/rx)**2+((y-b)/ry)**2<1.2)&&Math.hypot(x-1600,y-1600)>350
     &&mapPortals(id).every(g=>Math.hypot(x-g.x,y-g.y)>300))break;
   }
  }
  let tier=id?Math.max(1,Math.min(MAX_LEVEL,level+Math.floor(r()*3)-1)):1;
  let d=tier-1,hp=Math.round(160+42*d+2.4*d*d);
  a.push({id:i+1,x,y,hp,maxHp:hp,respawn:0,level:tier,mapId:id,variant:i%3});
 }
 // Each region has one durable guardian with a distinct identity for quests and drops.
 // Keep the boss near the center route so a player can find it from the map.
 if(id>=0&&id<HUB_MAP){
  let bossLevel=Math.min(MAX_LEVEL,level+2),bossHp=Math.round((240+level*34)*5.5);
  a.push({id:1000+id,x:1600,y:1020,hp:bossHp,maxHp:bossHp,respawn:0,level:bossLevel,mapId:id,variant:id%3,boss:true});
 }
 return a;
}
if(typeof module!=='undefined'&&module.exports)module.exports={HUB_MAP,MAX_LEVEL,ARENA_MAP,ARENA_CITY_TRAINER,ARENA_HEALER,ARENA_EXIT,ARENA_SPAWN,monsterAttack,WORLD_MAPS,mapPonds,mapPortals,mapEntry,makeMapMobs};


