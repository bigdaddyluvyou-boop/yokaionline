'use strict';
// Orthographic, 2.5D world. Characters and scenery stand upright above the tile plane.
const ORX=.82, ORY=.42, CX=600, CY=325;
function project(x,y){
 return {x:CX+((x-p.x)-(y-p.y))*ORX,y:CY+((x-p.x)+(y-p.y))*ORY};
}
function unproject(x,y){
 let a=(x-CX)/ORX,b=(y-CY)/ORY;
 return {x:p.x+(a+b)/2,y:p.y+(b-a)/2};
}
function hash(x,y,n=0){
 let v=Math.imul(x+8191,374761393)^Math.imul(y+12289,668265263)^Math.imul(n+31+currentMap*97,1274126177);
 v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;
}
let ponds=mapPonds(currentMap);
function waterAt(x,y){return ponds.some(([a,b,rx,ry])=>((x-a)/rx)**2+((y-b)/ry)**2<1)}
function pathMid(u,axis){
 if(currentMap===HUB_MAP||currentMap===ARENA_MAP)return 1600;
 let d=u-1600;
 let fade=Math.min(1,Math.max(0,(Math.min(u,3200-u)-260)/400));
 return 1600+fade*(Math.sin(d/(axis?300:280))*(axis?85:90)
  +(currentMap?Math.sin(d/(125+currentMap*9))*Math.min(80,currentMap*9):0));
}
function pathAt(x,y){
 let d=Math.min(Math.abs(y-pathMid(x,0)),Math.abs(x-pathMid(y,1)));
 if(currentMap>=0&&currentMap<HUB_MAP){
  let xx=Math.max(1600,Math.min(3100,x));
  d=Math.min(d,Math.hypot(x-xx,y-100),Math.hypot(x-1600,y-Math.max(100,Math.min(1600,y))));
 }
 if(currentMap===HUB_MAP){
  let xx=Math.max(100,Math.min(3100,x)),yy=Math.max(100,Math.min(3100,y));
  d=Math.min(d,Math.hypot(x-xx,y-100),Math.hypot(x-xx,y-3100),Math.hypot(x-100,y-yy),Math.hypot(x-3100,y-yy));
 }
 return d;
}
function tileType(x,y){
 if(waterAt(x,y))return 2;
 if(pathAt(x,y)<75)return 1;
 return 0;
}
let tiles=[];
function buildTiles(){
 tiles=[];let palette=WORLD_MAPS[currentMap];
 for(let variant=0;variant<20;variant++){
 let a=makeCanvas(108,56),c=a.getContext('2d'),cx=54;
 poly(c,[[cx,0],[108,28],[cx,56],[0,28]],palette.ground[0]);
 c.save();c.beginPath();c.moveTo(cx,0);c.lineTo(108,28);c.lineTo(cx,56);c.lineTo(0,28);c.closePath();c.clip();
 for(let k=0;k<190;k++){
  let xx=hash(k,variant,1)*108,yy=hash(k+95,variant,2)*56;
  let col=palette.ground[1+k%6];
  line(c,[[xx-2,yy],[xx,yy-1.3-hash(k,variant)*2.4],[xx+1,yy]],col,.8);
  if(k%13===0){
   let pet=palette.flower[Math.floor(k/13)%4];
   ellipse(c,xx,yy-3,1.8,1.4,pet);ellipse(c,xx+1.8,yy-2,1.3,1.2,pet);
   ellipse(c,xx-.8,yy-1.5,1.3,1.2,pet);
   ellipse(c,xx+.4,yy-2, .7,.7,'#ffe1af');
  }
 }
 c.restore();tiles.push(a);
 }
}
// Fixed landmarks anchor the starting plaza. Other objects are generated from the map grid.
const landmarks=[
 {x:1520,y:1530,kind:'tree',s:1.04},
 {x:1300,y:1630,kind:'tree',s:.58},
 {x:1770,y:1490,kind:'shrine',s:.88},
 {x:1840,y:1520,kind:'guardian',s:.92},
 {x:1490,y:1740,kind:'gate',s:.85},
 {x:1530,y:1530,kind:'lamp',s:1},
 {x:1690,y:1670,kind:'lamp',s:1},
 {x:1740,y:1570,kind:'lamp',s:1},
 {x:1450,y:1660,kind:'npc',s:1}
];
let props=[];
function buildProps(){
 if(currentMap===ARENA_MAP){
  props=ARENA_NPCS.map(n=>({...n,kind:"vendor",s:1}));
  for(let x=300;x<=2900;x+=160)for(let y of [300,2900])props.push({x,y,kind:"lamp",s:.85});
  for(let y=460;y<2900;y+=160)for(let x of [300,2900])props.push({x,y,kind:"lamp",s:.85});
  return;
 }
 props=currentMap?[]:landmarks.slice();
 let spawnPoints=makeMapMobs(currentMap),gates=mapPortals(currentMap);
 if(currentMap>=0&&currentMap<HUB_MAP)props.push({x:1600,y:900,kind:'questgiver',s:1,label:'ผู้ดูแลเขต'});
 if(currentMap&&currentMap!==HUB_MAP){
  props.push({x:1350,y:1500,kind:'shrine',s:.58},{x:1850,y:1490,kind:'guardian',s:.55});
  for(let [x,y,v] of [[1500,1670,0],[1680,1490,1],[1580,1770,2],[1770,1510,0]]){
   props.push({x,y,kind:'regional',variant:v,s:1.1});
  }
 }
if(currentMap===HUB_MAP){
  props.push(
   {x:1390,y:1390,kind:'hanok',s:1.12,label:'ศาลากลางนคร'},
   {x:1590,y:1450,kind:'tree',s:1.15},
   {x:1220,y:1710,kind:'hanok',s:.84,label:'เรือนพ่อค้า'},
   {x:1840,y:1320,kind:'hanok',s:.84,label:'หอจันทรา'},
   {x:1850,y:1850,kind:'hanok',s:.8,label:'เรือนพัก'},
   {x:1410,y:1910,kind:'tree',s:.78},
   {x:1700,y:1250,kind:'tree',s:.72},
   {x:1090,y:1450,kind:'tree',s:.85}
  );
  for(let n of CITY_VENDORS)props.push({...n,kind:'vendor',s:1});
  for(let [x,y] of [[1480,1470],[1480,1720],[1730,1480],[1730,1720],[1350,1580],[1850,1580],[1580,1850]])
   props.push({x,y,kind:'lamp',s:1.1});
 }
 for(let i=0;i<50;i++)for(let j=0;j<50;j++){
 let x=i*TILE+16+hash(i,j,1)*32,y=j*TILE+16+hash(i,j,2)*32;
 if(Math.hypot(x-1600,y-1600)<390||waterAt(x,y)||pathAt(x,y)<110)continue;
 if(gates.some(g=>Math.hypot(x-g.x,y-g.y)<220))continue;
 if(currentMap&&spawnPoints.some(m=>Math.hypot(x-m.x,y-m.y)<48))continue;
 let h=hash(i,j,3);
 if(currentMap&&currentMap!==HUB_MAP&&h<.16)props.push({x,y,kind:'regional',variant:Math.floor(hash(i,j,6)*3),s:.7+hash(i,j,4)*.55});
 else if(h<.075)props.push({x,y,kind:'tree',s:.38+hash(i,j,4)*.33});
 else if(h<.12)props.push({x,y,kind:'lamp',s:.8});
 else if(h<.37)props.push({x,y,kind:'flowers',s:.7+hash(i,j,5)*.6});
 else if(h<.40)props.push({x,y,kind:'stone',s:1});
}
if(currentMap!==HUB_MAP){
for(let k=0;k<85;k++){
 let x=1300+hash(k,4)*600,y=1300+hash(k,7)*600;
 if(pathAt(x,y)>85&&Math.hypot(x-1600,y-1600)>70)props.push({x,y,kind:'flowers',s:.7+hash(k,8)*.55});
}
for(let [x,y,s] of [[1470,1490,1.4],[1510,1460,1.2],[1430,1530,1.1],[1560,1450,1.3],[1430,1600,1.2],[1680,1510,1],[1700,1490,1.2],[1600,1750,1.3],[1650,1770,1.2],[1770,1650,1.1]]){
 props.push({x,y,kind:'flowers',s});
}
 }
 for(let g of mapPortals(currentMap))props.push({...g,kind:'portal',s:.48});
}
// Painted hanok pavilion with curved tiled eaves and illuminated lattice doors.
function paintHanok(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,0,108,17,'#24254c88');
 poly(c,[[-95,-15],[53,-15],[96,3],[-54,13]],'#8e83a3','#493c60',2);
 for(let k=0;k<3;k++)poly(c,[[-53,8+k*3],[94,0+k*3],[89,3+k*3],[-52,13+k*3]],k%2?'#887794':'#a398b1','#574765',.8);
 poly(c,[[-83,-76],[53,-76],[53,-15],[-83,-15]],'#885348','#49334c',2);
 poly(c,[[53,-76],[86,-62],[86,-8],[53,-15]],'#56364a','#392b45',2);
 for(let k=0;k<5;k++){
  let xx=-76+k*26;
  poly(c,[[xx,-65],[xx+21,-65],[xx+21,-24],[xx,-24]],'#e4aa77','#573543',2);
  for(let j=1;j<4;j++)line(c,[[xx,-65+j*10],[xx+21,-65+j*10]],'#895344',1);
  for(let j=1;j<3;j++)line(c,[[xx+j*7,-65],[xx+j*7,-24]],'#895344',1);
 }
 for(let xx of [-84,-29,25,53])line(c,[[xx,-78],[xx,-14]],'#5b3443',5);
 for(let yy of [-74,-20])line(c,[[-86,yy],[55,yy]],'#573342',4);
 let roof=artGradient(c,0,-132,0,-66,[[0,'#7895a8'],[.5,'#405f80'],[1,'#283c5e']]);
 artPath(c,[['M',-110,-85],['Q',-67,-85,-40,-122],['Q',0,-116,40,-122],['Q',70,-84,108,-88],['Q',91,-65,52,-68],['Q',-28,-59,-94,-70],['Q',-106,-74,-110,-85]],roof,'#283253',2.5);
 for(let k=-8;k<=8;k++){
  let xx=k*10;
  artPath(c,[['M',xx*.46,-118],['Q',xx*.8,-90,xx,-73]],null,'#7892a2',1);
 }
 artPath(c,[['M',-112,-87],['Q',-93,-67,-58,-70],['Q',0,-65,55,-72],['Q',93,-68,110,-90]],null,'#92aaba',3);
 line(c,[[-43,-123],[0,-119],[43,-123]],'#a7b8be',4);
 for(let xx of [-91,78]){
  line(c,[[xx,-69],[xx,-56]],'#704455',2);
  ellipse(c,xx,-49,6,9,'#ffc784','#884d49',1);
  line(c,[[xx,-41],[xx,-36]],'#bc6e67',1);
 }
 c.restore();
}
// Cache illustrated scenery so it remains stable while the camera moves.
const propArt={};
for(let kind of ['tree','shrine','gate','lamp','guardian','hanok']){
 let a=makeCanvas(840,600),c=a.getContext('2d');
 c.scale(2,2);c.translate(210,285);
 if(kind==='hanok')paintHanok(c,0,0,1);
 if(kind==='tree')paintTree(c,0,0,1);
 if(kind==='shrine')paintShrine(c,0,0,1);
 if(kind==='gate')paintGate(c,0,0,1);
 if(kind==='lamp')paintLamp(c,0,0,1);
 if(kind==='guardian')paintGuardian(c,0,0,1);
 propArt[kind]=a;
}
const bedArt=makeCanvas(112,72),bedCtx=bedArt.getContext('2d');
bedCtx.scale(2,2);paintFlowerbed(bedCtx,28,32,1);
let regionalBed=bedArt;
const portalRingArt=(()=>{
 let a=makeCanvas(160,64),c=a.getContext('2d');
 c.save();c.translate(80,34);c.scale(1,.32);
 glow(c,0,0,65,'#48bfff88');
 ellipse(c,0,0,49,49,'#1475bd55','#7cddff',3);
 ellipse(c,0,0,39,39,null,'#4c9dff',2);
 for(let i=0;i<12;i++){
  let t=i*Math.PI/6,x=Math.cos(t)*44,y=Math.sin(t)*44;
  ellipse(c,x,y,2.5,2.5,'#c7faff');
 }
 c.restore();return a;
})();
const portalMistArt=(()=>{
 let a=makeCanvas(64,80),c=a.getContext('2d');
 c.save();c.translate(32,48);c.scale(.65,1);glow(c,0,0,31,'#4dbbff77');c.restore();
 return a;
})();
function drawPortalFloors(c){
 for(let g of mapPortals(currentMap)){
  let v=project(g.x,g.y);if(v.x< -90||v.x>W+90||v.y< -30||v.y>H+50)continue;
  c.save();c.globalAlpha=.7+Math.sin(clock*2.5)*.12;
  c.drawImage(portalMistArt,v.x-28,v.y-48,56,70);
  let size=140+Math.sin(clock*3)*3;
  c.drawImage(portalRingArt,v.x-size/2,v.y-30,size,56);c.restore();
 }
}
// Floating blossoms are tied to world coordinates, independent of any player.
const sakuraFrames=Array.from({length:4},(_,frame)=>{
 let a=makeCanvas(24,24),c=a.getContext('2d');
 c.translate(12,12);c.rotate(frame*Math.PI/8);c.scale(1,.78);
 blossom(c,0,0,7,['#f399d9','#e988cf','#ffb1df','#e797e7'][frame],'#ffd8bd');
 return a;
});
let driftingSakura=[],driftFrames=sakuraFrames,mistArt=null,weatherMode=0,weatherBucket=-1;
function updateWeather(){
 let bucket=Math.floor(Date.now()/75000)*11+currentMap;
 if(bucket===weatherBucket)return;
 weatherBucket=bucket;weatherMode=currentMap?Math.floor(mapRandom(bucket+913)()*3):0;
 $('worldWeather').textContent=REGION_WEATHER[currentMap][weatherMode];
}
function buildDrift(){
 driftingSakura=Array.from({length:600},(_,i)=>({
  x:hash(i,81)*WORLD,y:hash(i,96)*WORLD,phase:hash(i,23)*Math.PI*2,
  speed:3+hash(i,74)*5,size:7+hash(i,19)*5,lift:10+hash(i,42)*22
 }));
 driftFrames=currentMap&&currentMap!==HUB_MAP?Array.from({length:4},(_,i)=>{
  let a=makeCanvas(32,32),c=a.getContext('2d'),m=WORLD_MAPS[currentMap];
  c.translate(16,16);c.rotate(i*Math.PI/8);
  if(currentMap===5){star(c,0,0,7,m.flower[i]);ellipse(c,0,0,2,2,'#fffaff')}
  else if(currentMap===6||currentMap===9){glow(c,0,0,12,m.flower[i]+'99');ellipse(c,0,0,2,5,m.flower[i])}
  else if(currentMap===4||currentMap===10){glow(c,0,0,12,m.flower[i]+'66');star(c,0,0,4,m.flower[i])}
  else if(currentMap===8){poly(c,[[0,-9],[5,0],[0,9],[-5,0]],m.flower[i])}
  else{poly(c,[[-8,1],[-2,-5],[8,-2],[1,4]],m.flower[i]);line(c,[[-6,1],[5,-2]],m.water[0],1)}
  return a;
 }):sakuraFrames;
 mistArt=null;
 if([3,4,10].includes(currentMap)){
  mistArt=makeCanvas(160,48);let c=mistArt.getContext('2d');
  c.scale(1,.3);glow(c,80,80,76,WORLD_MAPS[currentMap].water[0]+'66');
 }
}
function flowers(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,0,16,4,'#33274d88');
 for(let k=0;k<7;k++){
  let dx=(k-3)*4,dy=-7-(k%3)*3;
  line(c,[[dx,0],[dx-2,dy]],'#7774b2',1.4);
  ellipse(c,dx-3,dy,3.4,3.3,k%2?'#e88bcf':'#a792ef');
  ellipse(c,dx-3,dy,1.2,1.2,'#ffdaa1');
 }
 c.restore();
}
function drawProp(o){
 let v=project(o.x,o.y),x=v.x,y=v.y;
 if(x< -240||x>W+240||y< -20||y>H+300)return;
 if(o.kind==='portal'){
  if(Math.hypot(o.x-p.x,o.y-p.y)<500)label(ctx,'ไป · '+WORLD_MAPS[o.to].name,x,y-38,'#9ee7ff');
  return;
 }
 if(o.kind==='regional'&&regionalArt.length){
  ctx.drawImage(regionalArt[o.variant],x-40*o.s,y-77.5*o.s,80*o.s,90*o.s);return;
 }
 if(o.kind==='questgiver'){
  hero(ctx,x,y,2,'f',1,clock,false);label(ctx,'✧ '+o.label,x,y-92,'#e8c8ff');return;
 }
 let art=regionalProps[o.kind]||propArt[o.kind];
 if(art)ctx.drawImage(art,x-210*o.s,y-285*o.s,420*o.s,300*o.s);
 if(o.kind==='flowers')ctx.drawImage(regionalBed,x-28*o.s,y-32*o.s,56*o.s,36*o.s);
 if(o.kind==='stone'){
  ellipse(ctx,x,y,13,4,'#2d254b88');
  poly(ctx,[[x-10,y-2],[x-7,y-14],[x+2,y-19],[x+10,y-11],[x+11,y-2]],'#75608c','#493653',1.5);
  star(ctx,x+1,y-10,4,'#c3a1dd');
 }
 if(o.kind!=='vendor'&&o.label&&Math.hypot(o.x-p.x,o.y-p.y)<700)label(ctx,o.label,x,y-140*o.s,'#ffe2ad');
 if(o.kind==='vendor'){
  hero(ctx,x,y,o.job,'f',1,clock,false);
  label(ctx,o.icon+' '+o.label,x,y-92,'#ffe2ad');
 }
 if(o.kind==='npc'){hero(ctx,x,y,2,'f',1,clock,false);label(ctx,'ผู้เฝ้าศาล',x,y-89,'#ffe2a0')}
}
function label(c,s,x,y,col='#ffe6ad'){
 c.save();c.textAlign='center';c.font='600 12px Tahoma, sans-serif';c.lineWidth=3;c.strokeStyle='#30233e';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y);c.restore();
}
function drawGround(ctx){
 let corners=[[-180,-120],[W+180,-120],[-180,H+100],[W+180,H+100]].map(([x,y])=>unproject(x,y));
 let minX=Math.max(0,Math.floor(Math.min(...corners.map(a=>a.x))/TILE)-1);
 let maxX=Math.min(49,Math.ceil(Math.max(...corners.map(a=>a.x))/TILE)+1);
 let minY=Math.max(0,Math.floor(Math.min(...corners.map(a=>a.y))/TILE)-1);
 let maxY=Math.min(49,Math.ceil(Math.max(...corners.map(a=>a.y))/TILE)+1);
 for(let i=minX;i<=maxX;i++)for(let j=minY;j<=maxY;j++){
  let x=i*TILE,y=j*TILE,v=project(x,y),n=Math.floor(hash(i,j)*20);
  ctx.drawImage(tiles[n],v.x-54,v.y-1,108,56);
 }
 drawTerrainDetails(ctx);
}
let pathStones=[];
function buildPathStones(){
 pathStones=[];
 for(let k=0;k<1600;k++){
 let along=hash(k,31)*WORLD,off=(hash(k,62)-.5)*108;
 let x,y;
 if(k%2){x=along;y=pathMid(x,0)+off}
 else{y=along;x=pathMid(y,1)+off}
 pathStones.push({x,y,r:2+hash(k,93)*5});
 }
}
function drawTerrainDetails(ctx){
 // Curved stone paths painted across the tile grid.
 for(let axis=0;axis<2;axis++){
  for(let band of [72,59]){
   let pts=[];
   for(let u=0;u<=WORLD;u+=32){
    let mid=pathMid(u,axis);
    let d=band+Math.sin(u*.035)*4,v=axis?project(mid-d,u):project(u,mid-d);
    pts.push([v.x,v.y]);
   }
   for(let u=WORLD;u>=0;u-=32){
    let mid=pathMid(u,axis);
    let d=band+Math.sin(u*.035)*4,v=axis?project(mid+d,u):project(u,mid+d);
    pts.push([v.x,v.y]);
   }
   poly(ctx,pts,WORLD_MAPS[currentMap].path[band===72?0:1]);
  }
 }
 if(currentMap>=0&&currentMap<HUB_MAP){
  for(let band of [72,59]){
   let pts=[];
   for(let [x,y] of [[1600,100-band],[3100,100-band],[3100,100+band],[1600,100+band]]){
    let v=project(x,y);pts.push([v.x,v.y]);
   }
   poly(ctx,pts,WORLD_MAPS[currentMap].path[band===72?0:1]);
  }
 }
 if(currentMap===HUB_MAP){
  for(let band of [72,59]){
   for(let [ax,ay,bx,by] of [[100,100,3100,100],[100,3100,3100,3100],[100,100,100,3100],[3100,100,3100,3100]]){
    let coords=ay===by?[[ax,ay-band],[bx,by-band],[bx,by+band],[ax,ay+band]]:[[ax-band,ay],[bx-band,by],[bx+band,by],[ax+band,ay]];
    poly(ctx,coords.map(([x,y])=>{let v=project(x,y);return [v.x,v.y]}),WORLD_MAPS[currentMap].path[band===72?0:1]);
   }
  }
  function plazaRing(radius){
   return Array.from({length:64},(_,i)=>{let a=i*Math.PI/32,v=project(1600+Math.cos(a)*radius,1600+Math.sin(a)*radius);return [v.x,v.y]});
  }
  poly(ctx,plazaRing(325),'#665781','#9c83a7',3);
  poly(ctx,plazaRing(295),'#79668e','#a893b0',2);
  for(let r of [110,200,275])poly(ctx,plazaRing(r),null,'#9b84a7',1.4);
  for(let i=0;i<24;i++){
   let a=i*Math.PI/12,pt=r=>{let v=project(1600+Math.cos(a)*r,1600+Math.sin(a)*r);return [v.x,v.y]};
   line(ctx,[pt(112),pt(294)],'#655478',1.2);
  }
 }
 if(currentMap===ARENA_MAP){
  let projectPoly=coords=>coords.map(([x,y])=>{let v=project(x,y);return [v.x,v.y]});
  poly(ctx,projectPoly([[340,340],[2860,340],[2860,2860],[340,2860]]),'#595981','#b596bc',5);
  for(let k=400;k<2860;k+=120){
   line(ctx,projectPoly([[k,340],[k,2860]]),'#727098',1);
   line(ctx,projectPoly([[340,k],[2860,k]]),'#727098',1);
  }
  poly(ctx,projectPoly([[850,850],[2350,850],[2350,2350],[850,2350]]),null,'#c4a0cd',4);
 }
 for(let a of pathStones){
  let v=project(a.x,a.y);if(v.x<0||v.x>W||v.y<0||v.y>H)continue;
  ellipse(ctx,v.x,v.y+1,a.r*1.2,a.r*.42,'#42376988');
  ellipse(ctx,v.x,v.y,a.r*1.2,a.r*.4,'#a187b4');
 }
 // Smooth ponds with reflected light and floating blossoms.
 for(let [x,y,rx,ry] of ponds){
  let center=project(x,y),pts=[];
  if(center.x< -320||center.x>W+320||center.y< -200||center.y>H+200)continue;
  for(let k=0;k<64;k++){
   let a=k/64*Math.PI*2,v=project(x+Math.cos(a)*rx,y+Math.sin(a)*ry);
   pts.push([v.x,v.y]);
  }
  let water=WORLD_MAPS[currentMap].water;
  let g=artGradient(ctx,center.x,center.y-80,center.x,center.y+80,[[0,water[0]],[.5,water[1]],[1,water[2]]]);
  poly(ctx,pts,g,'#8e81bc',3);
  for(let k=0;k<22;k++){
   let a=hash(k,x)*6.283,rr=Math.sqrt(hash(k,y))*.82;
   let v=project(x+Math.cos(a)*rx*rr,y+Math.sin(a)*ry*rr);
   if(k%4===0){ellipse(ctx,v.x,v.y,6,2.4,'#72a8a2');blossom(ctx,v.x,v.y-2,2.7,WORLD_MAPS[currentMap].flower[0])}
   else line(ctx,[[v.x-7,v.y],[v.x,v.y-1],[v.x+8,v.y]],'#9ec9e088',1);
  }
 }
}
// Reuse the static terrain while fighting in place.
const groundCache=makeCanvas(W,H),groundCtx=groundCache.getContext('2d');
let groundX=NaN,groundY=NaN,groundD=0;
function drawCachedGround(){
 let d=Math.min(2,window.devicePixelRatio||1);
 if(groundX!==p.x||groundY!==p.y||groundD!==d){
  if(groundD!==d){groundCache.width=W*d;groundCache.height=H*d;groundD=d}
  groundCtx.setTransform(d,0,0,d,0,0);
  groundCtx.fillStyle=WORLD_MAPS[currentMap].ground[0];groundCtx.fillRect(0,0,W,H);
  drawGround(groundCtx);
  groundX=p.x;groundY=p.y;
 }
 ctx.drawImage(groundCache,0,0,W,H);
}
// Small, cached glows keep spell effects near the shoulders inexpensive.
const shoulderGlows=['#a778ff','#62bdff'].map(col=>{
 let a=makeCanvas(40,40),c=a.getContext('2d');
 let g=c.createRadialGradient(20,20,1,20,20,19);
 g.addColorStop(0,'#d5c6ffbb');g.addColorStop(.3,col+'88');g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(0,0,40,40);
 c.strokeStyle=col;c.lineWidth=1.3;
 c.beginPath();c.arc(20,20,9,-2.4,-.6);c.stroke();
 c.fillStyle='#d9eaff';c.fillRect(11,16,2,2);
 return a;
});
// A short two-pulse glint at the hands and shoulders on each offensive cast.
function drawFemaleFlash(c,x,y,age,dir,front){
 if(age<0||age>.30)return;
 let pulse=Math.max(0,1-Math.abs(age-.035)/.045,
  .85*(1-Math.abs(age-.145)/.065));
 if(pulse<=0)return;
 let side=dir===1?-1:dir===3?1:0;
 let points=side?(front?[[side*18,-38]]:[[-side*9,-45]]):
  (front?[[-16,-37],[16,-37]]:[[-12,-46],[12,-46]]);
 c.save();c.globalAlpha=pulse;
 for(let [dx,dy] of points){
  let px=x+dx,py=y+dy;
  c.drawImage(shoulderGlows[dx<0?0:1],px-15,py-15,30,30);
  star(c,px,py,front?3.8:2.8,'#e8f9ff');
  c.beginPath();c.arc(px,py,7,-2.4,-.4);c.strokeStyle='#bd9aff';c.lineWidth=1.5;c.stroke();
 }
 c.restore();
}
function drawCasterAura(c,x,y,time,strength,dir=0){
 if(strength<=0)return;
 c.save();
 if(castGlow&&castGlow.complete&&castGlow.naturalWidth){
  // Reuse the purple painted into the cast pose and gently shimmer it.
  c.globalCompositeOperation='lighter';
  c.globalAlpha=(.38+.22*Math.sin(time*9))*strength;
  c.drawImage(castGlow,dir*256,0,256,224,
   x-64+Math.sin(time*6)*1.2,y-100+Math.cos(time*7)*.8,128,112);
  c.restore();return;
 }
 // The side poses already include the front orb. Avoid a fallback glow behind the hair.
 if(dir===1||dir===3){c.restore();return}
 c.globalAlpha=.72*strength;
 for(let k=0;k<2;k++){
  let side=k?1:-1,px=x+side*15,py=y-38+Math.sin(time*5+k)*1.5;
  c.drawImage(shoulderGlows[k],px-15,py-15,30,30);
 }
 c.restore();
}
// A cached orb keeps the normal attack lightweight.
const magicOrbArt=(()=>{
 let a=makeCanvas(128,128),c=a.getContext('2d');c.scale(2,2);
  glow(c,32,32,28,'#8054ff83');
  glow(c,31,32,21,'#39bcffcf');
 let core=c.createRadialGradient(29,28,1,32,32,15);
  core.addColorStop(0,'#f1ffff');core.addColorStop(.22,'#a2f4ff');
  core.addColorStop(.48,'#38d5ff');core.addColorStop(.72,'#438bff');
  core.addColorStop(.9,'#7954e8');core.addColorStop(1,'#ba8cff');
 ellipse(c,32,32,15,15,core);
 c.lineCap='round';
 for(let [r,start,end,col,width] of [
  [17,-2.7,-.5,'#69caff',2.2],[17,.3,2.1,'#d894ff',2],
  [12,-1.5,.6,'#aa86ff',1.4],[20,2.6,3.8,'#f397dc',1.5]
 ]){
  c.beginPath();c.arc(32,32,r,start,end);c.strokeStyle=col;c.lineWidth=width;c.stroke();
 }
 star(c,25,23,4,'#e8f5ff');star(c,42,39,2.7,'#f5a8e4');
 return a;
})();
let magicShots=[];
let pendingOrbLaunches=[],footRings=[];
let swordWaves=[],swordThrusts=[];
function queueSwordWave(x,y,tx,ty,age=0){
 let duration=Math.min(.48,.16+Math.hypot(tx-x,ty-y)/850);
 if(age<duration){if(swordWaves.length>=12)swordWaves.shift();swordWaves.push({x,y,tx,ty,start:clock-age,duration})}
 return duration;
}
function queueSwordThrust(x,y,tx,ty,age=0){
 if(age<.42){if(swordThrusts.length>=8)swordThrusts.shift();swordThrusts.push({x,y,tx,ty,start:clock-age})}
}
function drawSwordSkills(c){
 swordWaves=swordWaves.filter(v=>clock-v.start<v.duration);
 for(let v of swordWaves){
  let q=Math.max(0,Math.min(1,(clock-v.start)/v.duration)),a=project(v.x,v.y),b=project(v.tx,v.ty);
  let x=a.x+(b.x-a.x)*q,y=a.y+(b.y-a.y)*q-38,angle=Math.atan2(b.y-a.y,b.x-a.x);
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=Math.min(1,(1-q)*5);
  c.beginPath();c.moveTo(-9,-29);c.quadraticCurveTo(32,0,-9,29);
  c.quadraticCurveTo(12,0,-9,-29);c.fillStyle='#f4fbff';c.fill();
  c.beginPath();c.moveTo(-12,-25);c.quadraticCurveTo(20,0,-12,25);
  c.strokeStyle='#a9ddff';c.lineWidth=2;c.stroke();c.restore();
 }
 swordThrusts=swordThrusts.filter(v=>clock-v.start<.42);
 for(let v of swordThrusts){
  let age=Math.max(0,clock-v.start),q=(age/.1)%1,a=project(v.x,v.y),b=project(v.tx,v.ty);
  let angle=Math.atan2(b.y-a.y,b.x-a.x);
  c.save();c.translate(a.x,a.y-40);c.rotate(angle);c.globalAlpha=(1-q)*.8;
  c.beginPath();c.moveTo(20+q*20,-3);c.lineTo(49+q*18,0);c.lineTo(20+q*20,3);
  c.fillStyle='#effaff';c.fill();c.restore();
 }
}
function drawSwordWard(c,x,y,t,front){
 for(let i=0;i<3;i++){
  let a=t*2.6+i*Math.PI*2/3,depth=Math.sin(a);
  if((depth>=0)!==front)continue;
  let xx=x+Math.cos(a)*29,yy=y-43+depth*12;
  c.save();c.translate(xx,yy);c.rotate(Math.cos(a)*.4);
  c.globalAlpha=.82; c.beginPath();c.moveTo(0,-14);c.lineTo(3,3);c.lineTo(0,8);c.lineTo(-3,3);c.closePath();
  c.fillStyle='#f3fbff';c.fill();c.strokeStyle='#9bcfff';c.lineWidth=1;c.stroke();
  c.beginPath();c.moveTo(-6,7);c.lineTo(6,7);c.moveTo(0,7);c.lineTo(0,13);
  c.strokeStyle='#eaf6ff';c.lineWidth=2;c.lineCap='round';c.stroke();c.restore();
 }
}
let meteors=[],lowEffects=false,autoLowEffects=false,frameAverage=1/60,slowTime=0,steadyTime=0;
let castBarVisible=false,castBarTenth=-1;
function updateCastBar(){
 let visible=clock<meteorCastUntil,bar=$('castBar');
 if(!visible){if(castBarVisible){bar.classList.add('hidden');castBarVisible=false}return}
 if(!castBarVisible){bar.classList.remove('hidden');castBarVisible=true;castBarTenth=-1}
 let left=Math.max(0,meteorCastUntil-clock),progress=Math.min(1,1-left/METEOR_WINDUP);
 $('castFill').style.width=100*progress+'%';
 let tenth=Math.ceil(left*10);
 if(tenth!==castBarTenth){
  castBarTenth=tenth;$('castTime').textContent=(tenth/10).toFixed(1)+' วิ';
  $('castProgress').setAttribute('aria-valuenow',Math.round(progress*100));
 }
}
const seenRemoteShots=new Map();
const footRingArt=(()=>{
 let a=makeCanvas(128,48),c=a.getContext('2d');
 ellipse(c,64,24,49,13,null,'#9572ff88',3);
 ellipse(c,64,24,43,10,null,'#7ce6ffcc',1.5);
 return a;
})();
const meteorOrbitArt=(()=>{
 let a=makeCanvas(160,160),c=a.getContext('2d');
 c.lineCap='round';
 for(let [r,s,e,col,w] of [[62,-2.8,-.7,'#8ae5ffcc',3],[62,.2,1.8,'#b58affcc',3],[55,2.1,3.9,'#e79cdd99',2]]){
  c.beginPath();c.arc(80,80,r,s,e);c.strokeStyle=col;c.lineWidth=w;c.stroke();
 }
 return a;
})();
const risingLightArt=(()=>{
 let a=makeCanvas(96,112),c=a.getContext('2d');
 for(let [x,h,w] of [[15,63,5],[29,94,7],[67,83,6],[81,54,4]]){
  let g=c.createLinearGradient(0,108-h,0,108);
  g.addColorStop(0,'#9872ff00');g.addColorStop(.55,'#78caff66');g.addColorStop(1,'#a78affaa');
  poly(c,[[x,108-h],[x+w,99],[x,108],[x-w,99]],g);
 }
 return a;
})();
function drawMeteorAura(c,x,y,t,front=false){
 if(!front){
  let pulse=Math.sin(t*5)*2;
  c.save();c.globalAlpha=.68;c.drawImage(risingLightArt,x-42,y-83-pulse,84,84+pulse);
  c.drawImage(footRingArt,x-38,y-13,76,28);c.restore();
  c.save();c.translate(x,y-35);c.scale(1,.64);c.rotate(t*2.4);
  c.globalAlpha=.8;c.drawImage(meteorOrbitArt,-56,-56,112,112);c.restore();
 }
 for(let i=0;i<(lowEffects?2:3);i++){
  let a=t*3+i*Math.PI*2/(lowEffects?2:3),xx=x+Math.cos(a)*48,yy=y-35+Math.sin(a)*29;
  let edge=Math.abs(xx-x)>38||yy<y-94||yy>y+11;
  let inFront=Math.sin(a)>0&&edge;
  if(inFront===front)c.drawImage(magicOrbArt,xx-7,yy-7,14,14);
 }
}
function queueMeteor(x,y,targetId,elapsed=0){
 if(elapsed>=METEOR_IMPACT+.4)return;
 if(meteors.length>=10)meteors.shift();
 meteors.push({x,y,targetId,start:clock-elapsed});
}
function drawMeteors(c){
 meteors=meteors.filter(m=>clock-m.start<METEOR_IMPACT+.4);
 for(let m of meteors){
  let age=clock-m.start;if(age<METEOR_WINDUP-.3)continue;
  let v=project(m.x,m.y);c.save();
  if(age<METEOR_IMPACT){
   c.globalAlpha=Math.min(.65,(age-METEOR_WINDUP+.3)*2);
   c.drawImage(footRingArt,v.x-38,v.y-14,76,28);
   if(age>=METEOR_WINDUP){
    let q=Math.min(1,(age-METEOR_WINDUP)/METEOR_FALL),yy=v.y-28-(1-q*q)*210;
    c.globalAlpha=.35;c.drawImage(magicOrbArt,v.x-40,yy-67,80,80);
    c.globalAlpha=.55;c.drawImage(magicOrbArt,v.x-48,yy-53,96,96);
    c.globalAlpha=1;c.drawImage(magicOrbArt,v.x-64,yy-64,128,128);
   }
  }else{
   let q=(age-METEOR_IMPACT)/.4,size=80+q*55;
   c.globalAlpha=Math.max(0,1-q);c.drawImage(footRingArt,v.x-size/2,v.y-size*3/16,size,size*3/8);
   c.drawImage(magicOrbArt,v.x-35,v.y-60,70,70);
  }
  c.restore();
 }
}
function queueOrbBurst(x,y,tx,ty,targetId,local=false,lv=1,bonus=0,hitGear=null){
 if(footRings.length>=12)footRings.shift();
 footRings.push({x,y,start:clock});
 let total=local?gearAmount(28+(lv-1)*3+bonus,hitGear):28+(lv-1)*3+bonus,base=Math.floor(total/3);
 if(pendingOrbLaunches.length>=72)pendingOrbLaunches.splice(0,3);
 for(let i=0;i<3;i++)pendingOrbLaunches.push({x,y,tx,ty,targetId,local,
  at:clock+i*.1,damage:base+(i<total%3?1:0)});
}
function updateOrbBursts(){
 for(let i=0;i<pendingOrbLaunches.length;){
  let s=pendingOrbLaunches[i];if(clock<s.at){i++;continue}
  pendingOrbLaunches.splice(i,1);
  let m=mobs.find(a=>a.id===s.targetId&&a.hp>0);
  if(s.local&&!m)continue;
  let duration=launchMagicOrb(s.x,s.y,m?m.x:s.tx,m?m.y:s.ty,s.targetId);
  if(s.local)pendingLocalHits.push({m,slot:1,amount:s.damage,at:clock+duration});
 }
}
function drawFootRings(c){
 footRings=footRings.filter(r=>clock-r.start<.55);
 for(let r of footRings){
  let q=(clock-r.start)/.55,v=project(r.x,r.y),size=64+q*24;
  c.save();c.globalAlpha=(1-q)*.8;
  c.drawImage(footRingArt,v.x-size/2,v.y-size*3/16,size,size*3/8);c.restore();
 }
}
 function orbTravelTime(x,y,tx,ty){
 let dx=tx-x,dy=ty-y,dist=Math.hypot((dx-dy)*ORX,(dx+dy)*ORY);
  return Math.max(.11,Math.min(.19,.08+dist/2200));
 }
 function launchMagicOrb(x,y,tx,ty,targetId){
  let duration=orbTravelTime(x,y,tx,ty);
 if(magicShots.length>=24)magicShots.shift();
  magicShots.push({x,y,tx,ty,targetId,start:clock,duration});
  return duration;
}
function drawMagicOrbs(c){
 magicShots=magicShots.filter(s=>clock-s.start<s.duration+.18);
 for(let s of magicShots){
  let age=clock-s.start,q=Math.min(1,age/s.duration);
  let target=mobs.find(m=>m.id===s.targetId&&m.hp>0);
  if(target){s.tx=target.x;s.ty=target.y}
  let a=project(s.x,s.y),b=project(s.tx,s.ty),side=b.x>=a.x?1:-1;
  let ax=a.x+side*15,ay=a.y-35,bx=b.x,by=b.y-28;
  let pos=u=>[ax+(bx-ax)*u,ay+(by-ay)*u-Math.sin(u*Math.PI)*9];
  c.save();
  if(q<1){
   for(let k=lowEffects?1:3;k>=1;k--){
    let u=q-k*.065;if(u<0)continue;
    let [x,y]=pos(u),size=17-k*3;
    c.globalAlpha=.33-k*.065;c.drawImage(magicOrbArt,x-size/2,y-size/2,size,size);
   }
   let [x,y]=pos(q),size=35+Math.sin(age*24)*2;
   c.globalAlpha=1;c.translate(x,y);c.rotate(age*5);
   c.drawImage(magicOrbArt,-size/2,-size/2,size,size);
  }else{
   let fade=Math.max(0,1-(age-s.duration)/.18),size=26+(1-fade)*18;
   c.globalAlpha=fade*.75;c.drawImage(magicOrbArt,bx-size/2,by-size/2,size,size);
  }
  c.restore();
 }
}
function drawEffects(dt){
 // Only short, small feedback particles for damage and level changes.
 particles=particles.filter(a=>a.life>0);
 for(let a of particles){
  a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;
  let v=project(a.x,a.y);
  ctx.save();ctx.globalAlpha=Math.max(0,a.life/a.max);
  ctx.fillStyle=a.col;ctx.fillRect(v.x,v.y-25,a.r,a.r);ctx.restore();
 }
}
function lockedTarget(){return mobs.find(m=>m.id===selected&&m.hp>0)||null}
function updateTargetHud(){
 if(currentMap===ARENA_MAP){
  let a=others.find(o=>o.id===arenaTarget&&!o.dead),panel=$('targetHud');
  if(!a){panel.classList.add('hidden');return}
  panel.classList.remove('hidden');$('targetName').textContent=a.name+' · PVP';
  $('targetHpBar').style.width=(100*a.hp/a.maxHp)+'%';$('targetHpText').textContent=a.hp+' / '+a.maxHp+' HP';return;
 }
 let m=lockedTarget(),panel=$('targetHud');
 if(!m){panel.classList.add('hidden');return}
 panel.classList.remove('hidden');
 $('targetName').textContent=(m.boss?'บอส · ':'')+WORLD_MAPS[m.mapId||0].enemy+' · Lv.'+m.level;
 $('targetHpBar').style.width=(100*m.hp/m.maxHp)+'%';
 $('targetHpText').textContent=Math.ceil(m.hp)+' / '+m.maxHp+' HP';
}
function clearTarget(){
 arenaTarget=null;arenaAuto=false;arenaApproach=null;
 stopBot();
 cancelApproach();
 if(autoFight){destination=null;route=[]}
 selected=null;autoFight=false;updateTargetHud();
}
function cycleTarget(){
 if(currentMap===ARENA_MAP){cycleArenaTarget();return}
 stopBot();
 cancelApproach();
 // Cycle through nearby spirits that are currently visible on the map.
 let list=mobs.filter(m=>{
  if(m.hp<=0||Math.hypot(m.x-p.x,m.y-p.y)>450)return false;
  let v=project(m.x,m.y);return v.x>=20&&v.x<=W-20&&v.y>=60&&v.y<=H-65;
 }).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.id-b.id);
 if(!list.length){clearTarget();toast('ไม่มีเป้าหมายใกล้ตัว');return}
 let index=list.findIndex(m=>m.id===selected);
 if(autoFight){destination=null;route=[]}
 autoFight=false;selected=list[(index+1)%list.length].id;updateTargetHud();
}
function updateHud(){
 updateWeather();
 updateTargetHud();
 $('playerName').textContent=p.name;$('level').textContent='Lv. '+p.lv;$('jobName').textContent=jobs[p.job].name;
 $('hpBar').style.width=100*p.hp/maxHp()+'%';$('mpBar').style.width=100*p.mp/maxMp()+'%';
 $('buffStatus').textContent=[
  p.gender==='m'&&clock<swordBuffUntil?'วงดาบ +25% · '+Math.ceil(swordBuffUntil-clock)+' วิ':'',
  gearBuffLabel()
 ].filter(Boolean).join(' · ');
 $('hpText').textContent=Math.ceil(p.hp)+' / '+maxHp();$('mpText').textContent=Math.ceil(p.mp)+' / '+maxMp();
 $('expBar').style.width=(p.lv>=MAX_LEVEL?100:100*p.exp/nextExp())+'%';$('expText').textContent=p.lv>=MAX_LEVEL?'MAX':p.exp+' / '+nextExp();
 let count=p.kills%5;if(p.kills>0&&count===0)count=5;
 $('questCount').textContent=count+' / 5';$('questBar').style.width=count*20+'%';
 $('questHint').textContent=count===5?'สำเร็จ! ปราบต่อเพื่อเริ่มรอบใหม่':'กำจัดภูตเพื่อรับค่าประสบการณ์';
 $('coords').textContent='X '+Math.round(p.x)+' · Y '+Math.round(p.y);
 $('locationName').textContent=currentMap?WORLD_MAPS[currentMap].name:(Math.hypot(p.x-1600,p.y-1600)<430?'ลานต้นจันทร์':'ป่าบุปผาจันทรา');
 $('worldTitle').textContent=WORLD_MAPS[currentMap].name;
 $('worldLevel').textContent=currentMap===ARENA_MAP?'PVP':currentMap===HUB_MAP?'เขตปลอดภัย':'เลเวลแนะนำ '+WORLD_MAPS[currentMap].level+'+';
 $('hotbar').querySelectorAll('.skill').forEach((b,i)=>{
  let left=Math.max(0,cools[i]-clock),frac=left/[.65,2.4,5,8][i];
  b.querySelector('.cool').style.height=100*frac+'%';b.querySelector('.seconds').textContent=left>0?Math.ceil(left):'';
 });
}
function drawMap(){
 let c=$('map').getContext('2d'),mw=190,mh=100;
 c.clearRect(0,0,mw,mh);c.fillStyle='#51447f';c.fillRect(0,0,mw,mh);
 c.fillStyle='#8c739d';c.fillRect(0,48,mw,5);c.fillRect(93,0,5,mh);
 for(let [x,y,rx,ry] of ponds)ellipse(c,x/WORLD*mw,y/WORLD*mh,rx/WORLD*mw,ry/WORLD*mh,'#68a4c8');
 for(let m of mobs)if(m.hp>0)ellipse(c,m.x/WORLD*mw,m.y/WORLD*mh,1.7,1.7,'#f194dd');
 for(let g of mapPortals(currentMap))ellipse(c,g.x/WORLD*mw,g.y/WORLD*mh,3.3,3.3,'#55caff','#d6f7ff',1);
 for(let a of others)ellipse(c,a.x/WORLD*mw,a.y/WORLD*mh,2.5,2.5,'#80f0d9');
 if(currentMap===ARENA_MAP){
  c.strokeStyle='#ce9fc8';c.lineWidth=2;c.strokeRect(340/WORLD*mw,340/WORLD*mh,2520/WORLD*mw,2520/WORLD*mh);
  for(let n of ARENA_NPCS)ellipse(c,n.x/WORLD*mw,n.y/WORLD*mh,3,3,'#ffdd91');
 }else if(currentMap===HUB_MAP)for(let n of CITY_VENDORS)ellipse(c,n.x/WORLD*mw,n.y/WORLD*mh,2.5,2.5,'#ee9fe0');
 else ellipse(c,1460/WORLD*mw,1480/WORLD*mh,3.5,3.5,'#ee9fe0');
 ellipse(c,p.x/WORLD*mw,p.y/WORLD*mh,4,4,'#ffe09c','#fff5d6',1);
}
let attackTimer=0,regen=0,syncBusy=false,room=new URLSearchParams(location.search).get('room')||'moon';
let hudTick=0,route=[],back=false,spriteDir=0;
let obstacles=[];
function buildMapScenery(){
 if(currentMap===HUB_MAP)$('stage').classList.add('hubmap');else $('stage').classList.remove('hubmap');
 ponds=mapPonds(currentMap);buildTiles();buildProps();buildDrift();buildPathStones();buildRegionalArt(currentMap);
 regionalBed=bedArt;
 if(currentMap&&currentMap!==HUB_MAP){
  regionalBed=makeCanvas(112,72);let c=regionalBed.getContext('2d');
  c.filter='hue-rotate('+WORLD_MAPS[currentMap].tint+'deg)';c.drawImage(bedArt,0,0);
 }
 obstacles=props.filter(o=>['tree','shrine','stone','guardian','hanok'].includes(o.kind))
  .map(o=>({x:o.x,y:o.y,r:o.kind==='hanok'?72*o.s:o.kind==='tree'?34*o.s:o.kind==='shrine'?43*o.s:o.kind==='guardian'?38*o.s:12}));
 groundX=NaN;groundY=NaN;
}
function blocked(x,y){
 if(currentMap===ARENA_MAP&&(x<340||x>2860||y<340||y>2860))return true;
 return x<20||y<20||x>WORLD-20||y>WORLD-20||waterAt(x,y)||obstacles.some(o=>Math.hypot(o.x-x,o.y-y)<o.r);
}
function clearLine(a,b){
 let n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/18);
 for(let i=1;i<=n;i++){let f=i/n;if(blocked(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f))return false}
 return true;
}
function navigate(x,y,maxSteps=2500){
 destination=null;route=[];
 let end={x:Math.max(20,Math.min(WORLD-20,x)),y:Math.max(20,Math.min(WORLD-20,y))};
 if(blocked(end.x,end.y))return;
 route=[];
 if(clearLine(p,end)){destination=end;return}
 // Search the tile grid when a pond or landmark blocks the direct path.
 const size=64,N=50,key=(i,j)=>i+','+j,center=(i,j)=>({x:i*size+32,y:j*size+32});
 let si=Math.floor(p.x/size),sj=Math.floor(p.y/size),ei=Math.floor(end.x/size),ej=Math.floor(end.y/size);
 let start={i:si,j:sj,g:0,f:0,prev:null},open=[start],best=new Map([[key(si,sj),0]]),found=null;
 for(let limit=0;open.length&&limit<maxSteps;limit++){
  open.sort((a,b)=>b.f-a.f);let n=open.pop();
  if(n.i===ei&&n.j===ej){found=n;break}
  for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
   if(!di&&!dj)continue;
   let i=n.i+di,j=n.j+dj;if(i<0||j<0||i>=N||j>=N)continue;
   let v=center(i,j),u=n.prev?center(n.i,n.j):p;
   if(blocked(v.x,v.y)||!clearLine(u,v))continue;
   let g=n.g+Math.hypot(di,dj),k=key(i,j);
   if(g>=(best.get(k)??Infinity))continue;
   best.set(k,g);open.push({i,j,g,f:g+Math.hypot(ei-i,ej-j),prev:n});
  }
 }
 if(!found){destination=null;return}
 let nodes=[];for(let n=found;n&&n.prev;n=n.prev)nodes.unshift(center(n.i,n.j));
 nodes.push(end);
 let origin={x:p.x,y:p.y};
 while(nodes.length){let far=nodes.length-1;while(far>0&&!clearLine(origin,nodes[far]))far--;let next=nodes[far];route.push(next);origin=next;nodes.splice(0,far+1)}
 destination=route.shift()||null;
}
function cancelApproach(){
 if(!approachCast)return;
 approachCast=null;destination=null;route=[];
}
const botState={enabled:false,target:null,moving:false,nextScan:0,nextPlan:0,nextAction:0,ignored:new Map(),status:'ปิด'};
function botStatus(text){
 if(botState.status===text)return;
 botState.status=text;$('botStatus').textContent=text;
}
function stopBot(){
 if(!botState.enabled)return;
 botState.enabled=false;botState.target=null;botState.ignored.clear();
 if(botState.moving){destination=null;route=[]}
 botState.moving=false;autoFight=false;
 $('botBtn').setAttribute('aria-pressed','false');botStatus('ปิด');
}
function toggleBot(){
 if(currentMap===ARENA_MAP){toast('บอทใช้ในลาน PVP ไม่ได้');return}
 if(botState.enabled){stopBot();return}
 if(modal||travelBusy)return;
 cancelApproach();destination=null;route=[];autoFight=false;selected=null;
 Object.assign(botState,{enabled:true,target:null,moving:false,nextScan:0,nextPlan:0,nextAction:0});
 botState.ignored.clear();$('botBtn').setAttribute('aria-pressed','true');botStatus('ค้นหา');
}
function updateBot(){
 if(!botState.enabled)return;
 if(modal||travelBusy||clock<meteorCastUntil){autoFight=false;botStatus('พักชั่วคราว');return}
 if(p.hp<=0){stopBot();return}
 if(settings.botPotions&&p.hp<maxHp()*.35&&p.potions>0){
  p.potions--;p.hp=Math.min(maxHp(),p.hp+60);save();
 }
 let m=mobs.find(a=>a.id===botState.target&&a.hp>0);
 if(!m){
  if(botState.moving){destination=null;route=[];botState.moving=false}
  autoFight=false;botState.target=null;
  if(clock<botState.nextScan)return;
  botState.nextScan=clock+.5;
  for(let [id,until] of botState.ignored)if(clock>=until)botState.ignored.delete(id);
  m=mobs.filter(a=>a.hp>0&&!botState.ignored.has(a.id))
   .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  if(!m){botStatus('รอเกิดใหม่');return}
  botState.target=m.id;selected=m.id;botState.nextPlan=0;
 }
 selected=m.id;
 let d=Math.hypot(m.x-p.x,m.y-p.y),range=(p.gender==='m'||p.job===0)?95:210;
 if(d<=range-4){
  if(botState.moving){destination=null;route=[];botState.moving=false}
  if(clock<botState.nextAction){autoFight=false;return}
  if(p.mp<5){autoFight=false;botStatus('รอ MP');return}
  botStatus('โจมตี');autoFight=true;
  if(settings.botSkills&&p.gender==='m'){
   let slot=clock>=swordBuffUntil&&cools[3]<=clock&&p.mp>=18?3:
    d<=105&&cools[2]<=clock&&p.mp>=16?2:cools[1]<=clock&&p.mp>=12?1:-1;
   if(slot!==-1){autoFight=false;cast(slot);botState.nextAction=clock+.5}
  }
  if(settings.botSkills&&p.gender==='f'){
   let slot= d<=240&&p.mp>=27&&cools[2]<=clock?2:
    d<=170&&p.mp>=17&&cools[1]<=clock?1:-1;
   if(slot!==-1){
    autoFight=false;cast(slot);botState.nextAction=clock+(slot===2?METEOR_WINDUP+.12:.95);
   }
  }
  return;
 }
 autoFight=false;botStatus('เดินหาเป้าหมาย');
 if(destination&&botState.moving)return;
 if(clock<botState.nextPlan)return;
 botState.nextPlan=clock+.65;
 let angle=Math.atan2(m.y-p.y,m.x-p.x),step=Math.min(340,Math.max(0,d-range*.7)),found=false;
 for(let offset of [0,.55,-.55]){
  let x=p.x+Math.cos(angle+offset)*step,y=p.y+Math.sin(angle+offset)*step;
  if(blocked(x,y))continue;
  navigate(x,y,400);
  if(destination){found=true;botState.moving=true;break}
 }
 if(!found){
  botState.ignored.set(m.id,clock+8);botState.target=null;botState.nextScan=clock+.2;
 }
}
function updateApproach(){
 if(!approachCast)return;
 let a=approachCast,m=mobs.find(v=>v.id===a.id&&v.hp>0);
 if(modal||!m||selected!==a.id){cancelApproach();return}
 let range=p.gender==='m'?MALE_SKILLS[a.slot].range:[p.job===0?95:210,170,240][a.slot],d=Math.hypot(m.x-p.x,m.y-p.y);
 if(d<=range-3){let slot=a.slot;cancelApproach();cast(slot);return}
 if(clock<a.nextPlan)return;
 a.nextPlan=clock+.55;
 if(destination&&Math.hypot(m.x-a.planX,m.y-a.planY)<25)return;
 let angle=Math.atan2(p.y-m.y,p.x-m.x),radius=range*.72,found=false;
 for(let offset of [0,.65,-.65,1.3,-1.3,Math.PI]){
  let x=m.x+Math.cos(angle+offset)*radius,y=m.y+Math.sin(angle+offset)*radius;
  if(blocked(x,y))continue;
  navigate(x,y);if(destination){found=true;a.planX=m.x;a.planY=m.y;break}
 }
 if(!found){cancelApproach();toast('ไม่พบทางไปหาเป้าหมาย')}
}
let travelBusy=false,portalReadyAt=0;
function changeMap(id,areaMobs){
 stopBot();
 let entry=mapEntry(currentMap,id);
 arenaTarget=null;arenaApproach=null;arenaAuto=false;
 pendingVendor=null;currentMap=id;p.x=entry.x;p.y=entry.y;mobs=areaMobs||makeMapMobs(id);others=[];
 selected=null;autoFight=false;destination=null;route=[];approachCast=null;
 pendingLocalHits=[];pendingOrbLaunches=[];magicShots=[];meteors=[];footRings=[];swordWaves=[];swordThrusts=[];
 meteorCastUntil=0;p.animUntil=0;seenRemoteShots.clear();portalReadyAt=clock+.9;
 buildMapScenery();updateHud();drawMap();
 toast('เข้าสู่ '+WORLD_MAPS[id].name);
}
function startPortal(to){
 let g=mapPortals(currentMap).find(a=>a.to===to);
 if(!g||travelBusy||clock<meteorCastUntil)return;
 if(Math.hypot(g.x-p.x,g.y-p.y)>90){toast('เดินเข้าวงประตูเพื่อวาร์ป');return}
 finishPortal(to);
}
async function finishPortal(to){
 if(travelBusy||!mapPortals(currentMap).some(g=>g.to===to&&Math.hypot(g.x-p.x,g.y-p.y)<=90))return;
 cancelApproach();autoFight=false;travelBusy=true;destination=null;route=[];
 try{
  let result=online?await api('/api/travel',{token,to,x:p.x,y:p.y}):null;
  changeMap(to,result?.mobs);
 }catch{toast('เดินทางไม่สำเร็จ')}finally{travelBusy=false}
}
function checkPortals(){
 if(modal||travelBusy||botState.enabled||clock<meteorCastUntil||clock<portalReadyAt)return;
 let g=mapPortals(currentMap).find(a=>Math.hypot(a.x-p.x,a.y-p.y)<=44);
 if(g)finishPortal(g.to);
}
function moveTo(x,y){
 x=Math.max(20,Math.min(WORLD-20,x));y=Math.max(20,Math.min(WORLD-20,y));
 if(!blocked(x,y)){p.x=x;p.y=y}
 else if(!blocked(x,p.y))p.x=x;
 else if(!blocked(p.x,y))p.y=y;
}
function frame(ms){
 let t=ms/1000,raw=last?t-last:0,dt=Math.min(.04,raw);
 if(raw>.004&&raw<.2){
  frameAverage=frameAverage*.93+raw*.07;
  slowTime=frameAverage>.032?slowTime+raw:0;
  steadyTime=frameAverage<.023?steadyTime+raw:0;
  if(!autoLowEffects&&slowTime>1.8){autoLowEffects=true;if(settings.effects==='auto')toast('เฟรมเรตต่ำ ลดเอฟเฟกต์อัตโนมัติแล้ว')}
  if(autoLowEffects&&steadyTime>5){autoLowEffects=false;slowTime=0}
 }
 lowEffects=settings.effects==='low'||autoLowEffects;
 last=t;clock+=Math.min(.2,Math.max(0,raw));
 updateCastBar();
 updateArena();
 updateVendorApproach();
 if(typeof updateQuestNpcApproach==='function')updateQuestNpcApproach();
 for(let i=pendingLocalHits.length-1;i>=0;i--){
  let hit=pendingLocalHits[i];
  if(clock>=hit.at){
   pendingLocalHits.splice(i,1);
   if(hit.meteor){for(let m of mobs)if(m.hp>0&&Math.hypot(m.x-hit.x,m.y-hit.y)<145)damageLocal(m,2,hit.amount)}
   else damageLocal(hit.m,hit.slot,hit.amount);
  }
 }
 updateOrbBursts();
 if(keys.has('w')||keys.has('a')||keys.has('s')||keys.has('d')||keys.has('arrowup')||keys.has('arrowdown')||keys.has('arrowleft')||keys.has('arrowright')){
  cancelApproach();stopBot();
 }
 checkPortals();
 updateBot();
 updateApproach();
 let sx=0,sy=0;
 if(clock<meteorCastUntil){destination=null;route=[];autoFight=false}
 if(!modal&&!travelBusy&&!dashActive()&&!arenaDeadUntil&&clock>=meteorCastUntil){
  sx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
  sy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
  if(sx||sy){destination=null;route=[];autoFight=false}
  else if(destination){
   let dx=destination.x-p.x,dy=destination.y-p.y,d=Math.hypot(dx,dy);
   if(d>5){let step=Math.min(180*dt,d);moveTo(p.x+dx/d*step,p.y+dy/d*step);walk=true}
   else {destination=route.shift()||null;walk=false}
  }
 }
 if((sx||sy)&&!arenaDeadUntil&&!dashActive()){
  let dx=(sx/ORX+sy/ORY)/2,dy=(sy/ORY-sx/ORX)/2,n=Math.hypot(dx,dy);
  let speed=180;
  moveTo(p.x+dx/n*speed*dt,p.y+dy/n*speed*dt);walk=true;
 }else if(!destination)walk=false;
 if(sx)face=sx>0?1:-1;
 else if(destination)face=((destination.x-p.x)-(destination.y-p.y))>0?1:-1;
 if(sx||sy)back=sy<0;
 else if(destination)back=((destination.x-p.x)+(destination.y-p.y))<0;
 if(sx||sy){
  spriteDir=Math.abs(sy)>Math.abs(sx)?(sy<0?2:0):(sx<0?1:3);
 }else if(destination){
  let dx=(destination.x-p.x)-(destination.y-p.y),dy=(destination.x-p.x)+(destination.y-p.y);
  spriteDir=Math.abs(dy*ORY)>Math.abs(dx*ORX)*.75?(dy<0?2:0):(dx<0?1:3);
 }
 if(selected!==null){
  let m=mobs.find(a=>a.id===selected&&a.hp>0);
  if(!m){selected=null;autoFight=false}
  else if(!approachCast&&destination===null&&(keys.has(' ')||autoFight)&&!modal&&p.mp>=5&&cools[0]<=clock){
   if(Math.hypot(m.x-p.x,m.y-p.y)<=((p.gender==='m'||p.job===0)?95:210))cast(0);
   else autoFight=false;
  }
 }
 regen+=dt;attackTimer+=dt;
 if(regen>=1){regen=0;p.mp=Math.min(maxMp(),p.mp+3);p.hp=Math.min(maxHp(),p.hp+1)}
 if(attackTimer>=2.5){
  attackTimer=0;let near=mobs.find(m=>m.hp>0&&Math.hypot(m.x-p.x,m.y-p.y)<(m.boss?82:53));
  if(!online&&near&&!modal){let damage=monsterAttack(near.level)*(near.boss?1.75:1);p.hp=Math.max(0,p.hp-incomingDamage(damage));burst(p.x,p.y,near.boss?'#f18ba9':'#d77eaa',near.boss?14:8);
   if(!p.hp){stopBot();p.x=1600;p.y=1600;p.hp=maxHp();p.mp=maxMp();selected=null;destination=null;toast('กลับสู่ลานต้นจันทร์แล้ว')}
  }
 }
 if(!online)for(let m of mobs)if(!m.hp&&clock>=m.respawn)m.hp=m.maxHp;
 drawCachedGround();
 drawPortalFloors(ctx);
 let actors=[];
 for(let o of props){let v=project(o.x,o.y);if(v.x>=-250&&v.x<=W+250&&v.y>=-20&&v.y<=H+300)actors.push({z:o.x+o.y,draw:()=>drawProp(o)})}
 let wind=currentMap?Math.sin(clock*.19+currentMap)*(12+weatherMode*12):0;
 let driftCount=currentMap?[260,420,600][weatherMode]:420;
 for(let i=0;i<driftCount;i++){
  let petal=driftingSakura[i];
  let x=(petal.x+clock*petal.speed+wind+WORLD)%WORLD;
  let y=(petal.y+Math.sin(clock*.45+petal.phase)*15+wind*.35+WORLD)%WORLD;
  let v=project(x,y);
  if(v.x< -15||v.x>W+15||v.y<0||v.y>H+40)continue;
  let py=v.y-petal.lift+Math.sin(clock*1.4+petal.phase)*3;
  let frame=(Math.floor(clock*2+petal.phase*2)&3),size=petal.size;
  if(mistArt&&i%8===0){
   actors.push({z:x+y-10,draw:()=>{ctx.save();ctx.globalAlpha=.35;ctx.drawImage(mistArt,v.x-54,v.y-26,108,32);ctx.restore()}});
  }else actors.push({z:x+y,draw:()=>ctx.drawImage(driftFrames[frame],v.x-size/2,py-size/2,size,size)});
 }
 for(let m of mobs)if(m.hp>0){
  let v=project(m.x,m.y);if(v.x>-50&&v.x<W+50&&v.y>0&&v.y<H+60)actors.push({z:m.x+m.y,draw:()=>{
   if(m.boss){
    ctx.save();ctx.globalAlpha=.72;ellipse(ctx,v.x,v.y+4,38,10,null,'#ffbd78',2.2);ctx.restore();
    ctx.save();ctx.translate(v.x,v.y);ctx.scale(1.55,1.55);ctx.translate(-v.x,-v.y);
    if(m.mapId)drawRegionalSpirit(ctx,m,v,clock,selected===m.id);
    else spirit(ctx,{...m,x:v.x,y:v.y},clock,selected===m.id);
    ctx.restore();
    label(ctx,'บอส · '+WORLD_MAPS[currentMap].enemy+'เงา',v.x,v.y-112,'#ffd27e');
   }else if(m.mapId)drawRegionalSpirit(ctx,m,v,clock,selected===m.id);
   else spirit(ctx,{...m,x:v.x,y:v.y},clock,selected===m.id);
  }});
 }
 for(let a of others){
  let v=project(a.x,a.y);if(v.x>-60&&v.x<W+60&&v.y>0&&v.y<H+70)actors.push({z:a.x+a.y,draw:()=>{
   let aura=['magicCast','magicAttack','ultimate'].includes(a.action);
   if(a.action==='ultimate'&&a.gender==='f')drawMeteorAura(ctx,v.x,v.y,clock);
   if(a.gender==='m'&&a.buffRemaining>0)drawSwordWard(ctx,v.x,v.y,clock,false);
   if(a.gender==='f')drawFemaleFlash(ctx,v.x,v.y,clock-(a.flashStart??-Infinity),a.dir||0,false);
   if(currentMap===ARENA_MAP&&a.id===arenaTarget)ellipse(ctx,v.x,v.y+2,28,7,null,"#ff82aa",2);
   hero(ctx,v.x,v.y,a.job,a.gender,a.face||1,a.gender==='m'&&!a.walk&&a.shot?(a.shot.elapsed||0)/1000:clock,a.walk,a.back,a.dir,a.action);
   if(a.action==='ultimate'&&a.gender==='f')drawMeteorAura(ctx,v.x,v.y,clock,true);
   else if(aura&&a.gender==='f')drawCasterAura(ctx,v.x,v.y,clock,.8,a.dir||0);

   if(a.gender==='m'&&a.buffRemaining>0)drawSwordWard(ctx,v.x,v.y,clock,true);
   if(a.gender==='f')drawFemaleFlash(ctx,v.x,v.y,clock-(a.flashStart??-Infinity),a.dir||0,true);
   label(ctx,a.name,v.x,v.y-88,'#a9e9f0')
  }});
 }
 actors.push({z:p.x+p.y,draw:()=>{
  let active=p.animUntil>clock?p.anim:null;
  let action=active||(dashActive()?'run':dashActive()?'run':walk?'walk':'idle');
  let aura=active?Math.min(1,(clock-p.animStart)/.08,(p.animUntil-clock)/.18):0;
  ellipse(ctx,CX,CY+2,25,6,null,'#f7d596',1.5);
  if(dashActive())drawDashTrail(ctx);
  drawRuneAura(ctx,CX,CY,false);
  if(clock<meteorCastUntil)drawMeteorAura(ctx,CX,CY,clock);
  if(p.gender==='m'&&clock<swordBuffUntil)drawSwordWard(ctx,CX,CY,clock,false);
  if(p.gender==='f')drawFemaleFlash(ctx,CX,CY,clock-femaleFlashStart,spriteDir,false);
  hero(ctx,CX,CY,p.job,p.gender,face,active?clock-p.animStart:clock,walk,back,spriteDir,action);
  if(clock<meteorCastUntil)drawMeteorAura(ctx,CX,CY,clock,true);
  else if(p.gender==='f'&&aura>0&&active!=='ultimate')drawCasterAura(ctx,CX,CY,clock,aura,spriteDir);
  if(p.gender==='m'&&clock<swordBuffUntil)drawSwordWard(ctx,CX,CY,clock,true);
  if(p.gender==='f')drawFemaleFlash(ctx,CX,CY,clock-femaleFlashStart,spriteDir,true);
  drawRuneAura(ctx,CX,CY,true);
  label(ctx,p.name,CX,CY-90);poly(ctx,[[CX-4,CY-84],[CX+4,CY-84],[CX,CY-79]],'#ffe0a0');
 }});
 if(destination){let v=project(destination.x,destination.y);ellipse(ctx,v.x,v.y,12+Math.sin(clock*5)*2,5,null,'#f8d69a',2)}
 drawFootRings(ctx);
 actors.sort((a,b)=>a.z-b.z).forEach(a=>a.draw());
 drawMagicOrbs(ctx);drawMeteors(ctx);drawSwordSkills(ctx);drawEffects(dt);
 hudTick+=dt;if(hudTick>.12){updateHud();drawMap();hudTick=0}
 requestAnimationFrame(frame);
}
function point(e){
 let r=canvas.getBoundingClientRect();
 return {x:((e.clientX-r.left)/r.width*canvas.width-viewX)/viewScale,
         y:((e.clientY-r.top)/r.height*canvas.height-viewY)/viewScale};
}
canvas.tabIndex=0;
canvas.setAttribute('aria-label','พื้นที่เกม ใช้ WASD หรือลูกศรเพื่อเดิน');
canvas.addEventListener('pointerdown',e=>{
 canvas.focus({preventScroll:true});
 if(modal||travelBusy||clock<meteorCastUntil)return;stopBot();cancelApproach();pendingVendor=null;let a=point(e);
 if(arenaDeadUntil)return;
 let vendor=nearClickedVendor(a);
 if(vendor){approachVendor(vendor);return}
 if(typeof nearClickedQuestNpc==='function'&&nearClickedQuestNpc(a)){approachQuestNpc();return}
 if(clickedArenaTarget(a))return;
 arenaAuto=false;arenaApproach=null;
 let gate=mapPortals(currentMap).map(g=>({g,v:project(g.x,g.y)}))
  .find(({v})=>Math.abs(v.x-a.x)<49&&a.y>v.y-140&&a.y<v.y+14);
 if(gate){startPortal(gate.g.to);return}
 let m=mobs.filter(m=>m.hp>0).map(m=>({m,v:project(m.x,m.y)})).filter(({v})=>Math.abs(v.x-a.x)<30&&a.y>v.y-65&&a.y<v.y+12).sort((u,v)=>Math.abs(u.v.x-a.x)-Math.abs(v.v.x-a.x))[0]?.m;
 if(m){
  selected=m.id;autoFight=true;
  let d=Math.hypot(m.x-p.x,m.y-p.y),range=(p.gender==='m'||p.job===0)?85:185;
  if(d<range){destination=null;route=[];cast(0)}
  else navigate(m.x+(p.x-m.x)/d*range*.75,m.y+(p.y-m.y)/d*range*.75);
 }else{
  let v=unproject(a.x,a.y);selected=null;autoFight=false;
  navigate(v.x,v.y);
 }
});
$('map').addEventListener('pointerdown',e=>{
 if(travelBusy||clock<meteorCastUntil)return;
 stopBot();cancelApproach();
 let r=$('map').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*WORLD,y=(e.clientY-r.top)/r.height*WORLD;
 navigate(x,y);
 selected=null;autoFight=false;
});
window.addEventListener('keydown',e=>{
 if(startScreenOpen)return;
 if(e.key==='Escape'){if(modal)closeDialog();else if(menuOpen)setGameMenu(false);else clearTarget();return}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable)return;
 let k=e.key.toLowerCase();
 if(modal)return;
 if(k==='shift'){if(!e.repeat)startDash();return}
 if(arenaDeadUntil)return;
 if(k==='b'){if(!e.repeat)toggleBot();return}
 if(k==='c'){if(!e.repeat)statsDialog();return}
 if(k==='k'){if(!e.repeat)skillsDialog();return}
 if(k==='i'){if(!e.repeat)bagDialog();return}
 if(k==='e'&&!e.repeat){
  let vendor=closestVendor();
  if(vendor){openVendor(vendor.id);return}
  let questNpc=typeof getQuestNpc==='function'?getQuestNpc():null;
  if(questNpc&&Math.hypot(questNpc.x-p.x,questNpc.y-p.y)<=110){openCampaign();return}
  stopBot();
  let gate=mapPortals(currentMap).find(g=>Math.hypot(g.x-p.x,g.y-p.y)<=90);
  if(gate)startPortal(gate.to);else toast('เข้าใกล้ประตูเพื่อเดินทาง');
  return;
 }
 if(k==='tab'){e.preventDefault();if(!e.repeat)cycleTarget();return}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){pendingVendor=null;arenaAuto=false;arenaApproach=null}
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','1','2','3','4'].includes(k))stopBot();
 if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
 keys.add(k);
 if(/^[1-4]$/.test(k)&&!e.repeat)cast(+k-1);
 if(k===' '&&!e.repeat){
  if(!selected){let near=mobs.filter(m=>m.hp>0).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(near)selected=near.id}
  cast(0);
 }
});
$('targetNext').onclick=cycleTarget;$('targetClear').onclick=clearTarget;
$('botBtn').onclick=toggleBot;
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
$('overlay').addEventListener('pointerdown',e=>{if(e.target===$('overlay'))closeDialog()});
async function join(){
 if(location.protocol==='file:'){$('connection').textContent='เล่นคนเดียว';return}
 try{
  let a=await api('/api/join',{room,accountId,name:p.name,job:p.job,gender:p.gender,x:p.x,y:p.y});
  token=a.token;online=true;mobs=a.mobs;lastParty=a.party||null;
  if(a.profile&&typeof applyServerProfile==='function')applyServerProfile(a.profile);
  $('connection').textContent='ห้อง '+room.slice(0,16);setInterval(sync,180);
 }catch{$('connection').textContent='เล่นคนเดียว'}
}
async function sync(){
 if(syncBusy||!online||travelBusy)return;syncBusy=true;
 let sentMap=currentMap;
 try{
  let action=p.animUntil>clock?p.anim:dashActive()?'run':walk?'walk':'idle';
  let a=await api('/api/sync',{token,mapId:sentMap,x:p.x,y:p.y,name:p.name,job:p.job,gender:p.gender,face,walk,back,dir:spriteDir,action,arenaLife,...arenaStats(),profile:localServerProfile()});
  if(sentMap!==currentMap||a.mapId!==currentMap||travelBusy)return;
  if(typeof receivePartyRewards==='function')receivePartyRewards(a.partyRewards);
  if(typeof receivePvEHits==='function')receivePvEHits(a.pveHits);
  if(typeof detectServerDefeats==='function')detectServerDefeats(mobs,a.mobs,currentMap,false);
  mobs=a.mobs;others=a.players;lastParty=a.party||null;
  if(currentMap===ARENA_MAP)applyArenaSelf(a.self);
  for(let other of others){
   let shot=other.shot;if(!shot)continue;
   if(other.gender==='f')other.flashStart=clock-(shot.elapsed||0)/1000;
   if(seenRemoteShots.get(other.id)!==shot.seq){
    seenRemoteShots.set(other.id,shot.seq);
    if(other.gender==='m'){
     if(shot.maleSlot===1)queueSwordWave(shot.x,shot.y,shot.tx,shot.ty,(shot.elapsed||0)/1000);
     if(shot.maleSlot===2)queueSwordThrust(shot.x,shot.y,shot.tx,shot.ty,(shot.elapsed||0)/1000);
    }else if(shot.meteor)queueMeteor(shot.tx,shot.ty,shot.targetId,(shot.elapsed||0)/1000);
    else if(shot.burst)queueOrbBurst(shot.x,shot.y,shot.tx,shot.ty,shot.targetId);
    else launchMagicOrb(shot.x,shot.y,shot.tx,shot.ty,shot.targetId);
   }
  }
  $('connection').textContent='ห้อง '+room.slice(0,16);
 }catch{$('connection').textContent='กำลังเชื่อมต่อใหม่'}finally{syncBusy=false}
}
let viewScale=1,viewX=0,viewY=0;
function resize(){
 let d=Math.min(2,window.devicePixelRatio||1),r=canvas.getBoundingClientRect();
 canvas.width=Math.max(1,Math.round((r.width||W)*d));
 canvas.height=Math.max(1,Math.round((r.height||H)*d));
 viewScale=Math.max(canvas.width/W,canvas.height/H);
 viewX=(canvas.width-W*viewScale)/2;viewY=(canvas.height-H*viewScale)/2;
 ctx.setTransform(viewScale,0,0,viewScale,viewX,viewY);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
}
window.addEventListener('resize',resize);resize();
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe($('stage'));
buildMapScenery();updateSkills();portrait();updateHud();drawMap();initStartScreen();requestAnimationFrame(frame);

