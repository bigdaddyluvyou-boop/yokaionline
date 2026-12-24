'use strict';
// Original illustrated artwork, painted into canvas sprites at game resolution.
function artRandom(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
function artPath(c,commands,fill,stroke=null,width=1){
 c.beginPath();
 for(let [op,...v] of commands){
  if(op==='M')c.moveTo(...v);
  else if(op==='L')c.lineTo(...v);
  else if(op==='C')c.bezierCurveTo(...v);
  else if(op==='Q')c.quadraticCurveTo(...v);
  else if(op==='Z')c.closePath();
 }
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()}
}
function artGradient(c,x,y,xx,yy,stops){
 let g=c.createLinearGradient(x,y,xx,yy);for(let [n,col] of stops)g.addColorStop(n,col);return g;
}
function blossom(c,x,y,r,col,center='#ffdbab'){
 for(let i=0;i<5;i++){
  let a=i*Math.PI*2/5-.3;
  ellipse(c,x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.52,r*.48,r*.42,col);
 }
 ellipse(c,x,y,r*.24,r*.22,center);
}
function paintTree(c,x,y,s=1){
 let r=artRandom(8852);
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,1,65,13,'#101b4f88');glow(c,0,-155,195,'#ee57dc38');
 // Twisting roots and trunk.
 let bark=artGradient(c,-37,-60,36,-60,[[0,'#271b42'],[.25,'#58335e'],[.49,'#9a5784'],[.65,'#673865'],[1,'#261c43']]);
 artPath(c,[['M',-67,2],['Q',-35,-12,-24,-43],['C',-10,-77,-30,-103,-25,-132],['L',-47,-160],['Q',-19,-153,-7,-127],['Q',7,-144,26,-164],['L',43,-172],['Q',24,-144,22,-116],['C',13,-80,27,-36,33,-20],['Q',40,-7,66,1],['Q',36,5,20,-3],['Q',9,-12,2,-20],['Q',-12,-5,-27,0],['Q',-48,8,-67,2],['Z']],bark,'#342044',2.5);
 for(let k=0;k<12;k++){
  let xx=(r()-.5)*29;
  artPath(c,[['M',xx,-12-r()*8],['C',xx*1.4,-48,xx-11,-83,xx*.8,-121]],null,k%3?'#ac668e88':'#2d1b4488',1+r()*2);
 }
 for(let k=0;k<12;k++){
  let side=k%2?1:-1,ex=side*(42+r()*92),ey=-147-r()*42;
  artPath(c,[['M',side*7,-91-r()*20],['Q',side*35,-124,ex,ey]],null,'#51305b',6+r()*5);
  artPath(c,[['M',side*8,-96],['Q',side*35,-130,ex,ey]],null,'#ae658d77',1.4);
 }
 // Layered canopy masses, with hundreds of individual petals.
 let clusters=[];
 for(let k=0;k<115;k++){
  let a=r()*Math.PI*2,rr=Math.sqrt(r()),xx=Math.cos(a)*143*rr,yy=-191+Math.sin(a)*55*rr;
  clusters.push([xx,yy,13+r()*22]);
 }
 clusters.sort((a,b)=>a[1]-b[1]);
 for(let [xx,yy,sz] of clusters){
  let lit=Math.max(0,Math.min(1,(-yy-139)/105));
  let g=c.createRadialGradient(xx-sz*.3,yy-sz*.38,1,xx,yy,sz*1.2);
  g.addColorStop(0,lit>.5?'#ff95e7':'#e955cd');g.addColorStop(.48,lit>.5?'#d943c2':'#b62fae');g.addColorStop(1,'#74278b');
  ellipse(c,xx,yy,sz,sz*.72,g);
  for(let k=0;k<23;k++){
   let a=r()*6.283,rr=Math.sqrt(r())*sz*.91,px=xx+Math.cos(a)*rr,py=yy+Math.sin(a)*rr*.68;
   let col=['#ffadea','#f57cd8','#e85acb','#c845b9','#ff91e1'][Math.floor(r()*5)];
   if(k%5===0)blossom(c,px,py,2.4+r()*1.6,col);
   else ellipse(c,px,py,1.1+r()*2.2,.8+r()*1.6,col);
  }
 }
 // Cascading wisteria-like sprays.
 for(let k=0;k<30;k++){
  let xx=(r()-.5)*245,yy=-150+r()*13,len=9+r()*28;
  artPath(c,[['M',xx,yy],['Q',xx+5,yy+len*.6,xx+2,yy+len]],null,'#d75ab5aa',.9);
  for(let j=0;j<5;j++){
   let f=j/5;ellipse(c,xx+Math.sin(j*2)*2,yy+len*f,2.6*(1-f)+.6,3.1*(1-f)+.7,j%2?'#f982d9':'#cd4bbd');
  }
 }
 for(let k=0;k<10;k++)star(c,(r()-.5)*275,-155-r()*78,2+r()*2,'#ffd5f4');
 c.restore();
}
function paintHero(c,x,y,job=0,gender='m',flip=1,t=0,walking=false,back=false){
 const palettes=[
  ['#fc98d0','#ae3b8d','#5a286e'],['#b899ff','#6e46b4','#37286f'],
  ['#81eadb','#328e9e','#245774'],['#ffda86','#bc7742','#69405c']
 ];
 let [light,mid,dark]=palettes[job];
 c.save();c.translate(x,y);c.scale(flip*1.08,1.08);
 ellipse(c,0,1,24,5,'#12184299');
 let bob=walking?Math.sin(t*13)*1.8:Math.sin(t*2.5)*.65;
 c.translate(0,bob);
 let step=walking?Math.sin(t*13)*5:0;
 // Flowing silk cape.
 let cape=artGradient(c,-28,-43,20,-11,[[0,dark],[.45,mid],[1,'#2e2055']]);
 artPath(c,[['M',-11,-44],['Q',-25,-40,-23,-26],['Q',-25,-15,-33,-10],['Q',-20,-7,-8,-13],['L',12,-10],['Q',22,-11,26,-15],['Q',16,-29,14,-43],['Z']],cape,'#302048',1.7);
 artPath(c,[['M',-27,-12],['Q',-14,-11,-7,-17],['L',12,-13],['Q',19,-13,23,-16]],null,'#f7cb8a',1.2);
 for(let k of [-1,1]){
  c.save();c.translate(k*8,0);c.rotate(k*step*.035);
  artPath(c,[['M',-5,-20],['L',5,-20],['L',5,-6],['Q',10,-4,9,0],['L',-7,0],['L',-6,-9],['Z']],artGradient(c,-7,-10,7,-10,[[0,'#262042'],[.5,'#554064'],[1,'#2c2142']]),'#261936',1.4);
  line(c,[[-4,-8],[4,-8]],'#e8b878',2);c.restore();
 }
 let silk=artGradient(c,-18,-43,19,-13,[[0,light],[.28,mid],[.54,light],[1,dark]]);
 artPath(c,[['M',-12,-45],['Q',0,-49,12,-44],['L',16,-28],['L',22,-15],['Q',12,-11,2,-15],['Q',-9,-11,-21,-15],['L',-15,-29],['Z']],silk,'#452451',1.6);
 artPath(c,[['M',-9,-43],['L',0,-34],['L',8,-43],['L',11,-40],['L',0,-28],['L',-12,-39],['Z']],'#f7d9a3','#a87368',.8);
 line(c,[[-16,-24],[0,-21],[16,-24]],'#f3c789',3);
 poly(c,[[-3,-23],[3,-23],[5,-17],[0,-14],[-4,-18]],'#ffd99b','#86546a',1);
 for(let k of [-1,1]){
  artPath(c,[['M',k*11,-42],['Q',k*19,-41,k*21,-32],['L',k*24,-24],['Q',k*20,-20,k*16,-23],['L',k*10,-34],['Z']],silk,'#43274e',1.3);
  line(c,[[k*17,-27],[k*22,-28]],'#f3c789',1.7);
  ellipse(c,k*21,-22,3.8,4.1,'#f4bea9','#8b5668',.8);
 }
 for(let k=0;k<5;k++){star(c,-12+k*6,-17,1.6,'#ffd6a1')}
 let hairColors=[
  ['#b58cdb','#624394','#342456'],['#a7a5ff','#534999','#292452'],
  ['#e6a3c6','#874a7f','#49254f'],['#f5c695','#9b605e','#553455']
 ][job];
 let hair=artGradient(c,-23,-80,24,-43,[[0,hairColors[0]],[.25,hairColors[1]],[.55,hairColors[2]],[.8,hairColors[1]],[1,'#241b43']]);
 ellipse(c,0,-60,23,24,hair,'#2b1b42',1.8);
 if(gender==='f'){
  for(let k of [-1,1])artPath(c,[['M',k*17,-63],['Q',k*26,-55,k*20,-43],['Q',k*19,-36,k*24,-34],['Q',k*13,-36,k*15,-49],['Z']],hair,'#342047',1.2);
 }
 if(back){
  ellipse(c,0,-60,20,22,hair,'#39224f',1);
  for(let k=-2;k<=2;k++)artPath(c,[['M',k*5,-77],['Q',k*8,-62,k*5,-44]],null,'#aa80c488',1.1);
  if(gender==='f'){ellipse(c,0,-40,7,11,hair,'#39224f',1);line(c,[[-5,-44],[5,-44]],'#f5c789',2)}
 }else{
  let skin=artGradient(c,0,-69,0,-42,[[0,'#ffe1c4'],[.6,'#f6c7ad'],[1,'#e6a19e']]);
  ellipse(c,0,-57,17,18,skin,'#965d6c',.9);
  artPath(c,[['M',-21,-60],['Q',-22,-78,-7,-81],['Q',9,-86,20,-70],['L',22,-57],['Q',12,-61,6,-72],['Q',1,-64,-5,-62],['L',-6,-68],['Q',-12,-60,-21,-57],['Z']],hair,'#33204a',1.2);
  artPath(c,[['M',-15,-73],['Q',-6,-81,3,-78],['M',5,-77],['Q',13,-76,16,-69]],null,'#bd93e499',1.6);
  for(let k of [-1,1]){
   ellipse(c,k*7.4,-56,3.5,5.2,'#372348');
   ellipse(c,k*7.4,-54.5,2.5,2.9,'#a16ac0');
   ellipse(c,k*7.4-1,-58.3,1.35,1.65,'#fff3da');
   ellipse(c,k*12,-50,3.4,1.7,'#eb8e9c88');
  }
  artPath(c,[['M',-3,-47],['Q',0,-45,3,-47]],null,'#a45c70',1);
 }
 // Gold hairpin and plum blossom.
 line(c,[[10,-73],[19,-77]],'#f6c486',1.7);
 blossom(c,13,-72,5.2,light,'#ffe1a0');star(c,-15,-72,2.6,'#fff0c9');
 if(job===1){
  poly(c,[[-7,-80],[0,-91],[7,-80],[0,-75]],'#d8b5ff','#f6d59f',1.2);
 }else if(job===2){
  line(c,[[-18,-70],[18,-70]],'#e8bc83',2);
  star(c,0,-71,3.5,'#adf5e6');
 }else if(job===3){
  poly(c,[[-18,-71],[-26,-84],[-13,-77]],'#e7ba80','#845775',1);
 }
 c.restore();
}
const avatarImages={};
if(typeof Image!=='undefined')for(let gender of ['m','f']){
 let img=new Image();avatarImages[gender]=img;
 img.onload=()=>{if(typeof portrait==='function')portrait()};
 img.src='sprites/avatar-'+gender+'.png';
}
function drawAvatar(c,x,y,w,h,job,gender){
 let img=avatarImages[gender];
 if(img&&img.complete&&img.naturalWidth){
  let side=Math.min(img.naturalWidth,img.naturalHeight);
  c.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,x,y,w,h);
 }else{
  c.save();c.translate(x+w/2,y+h);c.scale(w/75,h/85);hero(c,0,0,job,gender);c.restore();
 }
}
const maleSheets={};
if(typeof Image!=='undefined')for(let key of ['idle','walk','attack']){
 let img=new Image();maleSheets[key]=img;img.onload=()=>{if(typeof portrait==='function')portrait()};img.src='sprites/male-'+key+'.png';
}
// Short, inexpensive ribbons around the blade during the melee strike.
function drawMaleSlash(c,dir,phase,front){
 if(phase<.14||phase>.86)return;
 let q=(phase-.14)/.72,alpha=Math.sin(q*Math.PI);
 c.save();c.translate(0,-43);
 if(dir===1)c.scale(-1,1);
 else if(dir===0)c.rotate(Math.PI/2);
 else if(dir===2)c.rotate(-Math.PI/2);
 c.globalAlpha=alpha*(front?.9:.68);
 if(front){
  c.beginPath();c.moveTo(42,-10);c.quadraticCurveTo(54,-2,61,9);
  c.strokeStyle='#e4faff';c.lineWidth=1.5;c.lineCap='round';c.stroke();
 }else{
  c.beginPath();c.moveTo(8,-27);c.quadraticCurveTo(49,-24,64,14);
  c.quadraticCurveTo(43,-13,8,-27);c.fillStyle='#a78bff';c.fill();
  c.beginPath();c.moveTo(21,-24);c.quadraticCurveTo(49,-18,61,9);
  c.strokeStyle='#74dfff';c.lineWidth=2;c.lineCap='round';c.stroke();
 }
 c.restore();
}
function drawMale(c,x,y,dir,t,walking,action){
 let key=walking?'walk':['magicAttack','magicCast','ultimate'].includes(action)?'attack':'idle';
 let img=maleSheets[key];if(!img||!img.complete||!img.naturalWidth)return false;
 let rate=action==='run'?22:15;
 let duration=action==='magicCast'?.48:MALE_ATTACK_DURATION;
 let phase=key==='attack'?Math.min(1,(t>duration+.1?t%duration:t)/duration):0;
 let frame=key==='idle'?0:key==='walk'?Math.floor(t*rate)%8:action==='magicCast'?[0,2,1,2][Math.min(3,Math.floor(phase*4))]:Math.min(3,Math.floor(phase*4));
 let sy=key==='idle'?0:dir*224,sx=key==='idle'?dir*256:frame*256;
 c.save();c.translate(x,y);
 if(key==='attack'&&action==='magicCast'){
  let pulse=Math.max(0,Math.sin((phase*4%1)*Math.PI))*2.8;
  c.translate(dir===1?-pulse:dir===3?pulse:0,dir===0?pulse*.45:dir===2?-pulse*.45:0);
 }
 if(key==='idle'){let breath=1+Math.sin(t*2.2)*.008;c.scale(1,breath)}
 if(key!=='attack')ellipse(c,0,1,22,5,'#12184266');
 if(key==='attack'&&action!=='magicCast')drawMaleSlash(c,dir,phase,false);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.drawImage(img,sx,sy,256,224,-64,-100,128,112);
 if(key==='attack'&&action!=='magicCast')drawMaleSlash(c,dir,phase,true);
 c.restore();return true;
}
const spriteSheets={};
const spriteSettings=window.MOONVEIL_SPRITES||{enabled:false};
let customSprite=null,walkSprite=null,castGlow=null,detailIdle=null,detailCast=null;
if(spriteSettings.customAtlas&&window.MOONVEIL_CUSTOM_ATLAS&&typeof Image!=='undefined'){
 customSprite=new Image();customSprite.onload=()=>{if(typeof portrait==='function')portrait()};
 customSprite.src=window.MOONVEIL_CUSTOM_ATLAS.path;
 if(window.MOONVEIL_CUSTOM_ATLAS.walkPath){
  walkSprite=new Image();walkSprite.src=window.MOONVEIL_CUSTOM_ATLAS.walkPath;
 }
 if(window.MOONVEIL_CUSTOM_ATLAS.glowPath){
  castGlow=new Image();castGlow.src=window.MOONVEIL_CUSTOM_ATLAS.glowPath;
 }
 if(window.MOONVEIL_CUSTOM_ATLAS.idlePath){
  detailIdle=new Image();detailIdle.onload=()=>{if(typeof portrait==='function')portrait()};
  detailIdle.src=window.MOONVEIL_CUSTOM_ATLAS.idlePath;
 }
 if(window.MOONVEIL_CUSTOM_ATLAS.castPath){
  detailCast=new Image();detailCast.src=window.MOONVEIL_CUSTOM_ATLAS.castPath;
 }
}
if(spriteSettings.enabled&&typeof Image!=='undefined'){
 for(let job=0;job<4;job++)for(let gender of ['m','f']){
  let img=new Image();spriteSheets[job+'-'+gender]=img;
  img.onload=()=>{if(typeof portrait==='function')portrait()};
  img.src=spriteSettings.path.replace('{job}',job).replace('{gender}',gender);
 }
}
// Cache gentle idle deformations once per direction. The feet stay anchored.
const idleBreathCache=new Map();
function idleBreathFrames(source,f){
 let key=f.x+','+f.y+','+f.w+','+f.h;
 let cached=idleBreathCache.get(key);
 if(cached&&cached.source===source)return cached;
 let pad=8,foot=f.footY-f.y,anchor=f.footX-f.x,frames=[];
 for(let n=0;n<16;n++){
  let phase=n*Math.PI*2/16,inhale=(1-Math.cos(phase))/2;
  let a=makeCanvas(f.w+pad*2,f.h+pad*2),d=a.getContext('2d');
  let weight=v=>{let q=Math.max(0,Math.min(1,(foot-v)/105));return q*q*(3-2*q)};
  let yAt=v=>pad+v-inhale*4.5*weight(v);
  for(let y0=0;y0<f.h;y0+=8){
   let y1=Math.min(f.h,y0+8.5),mid=(y0+y1)/2;
   let chest=Math.exp(-Math.pow((mid-(foot-65))/30,2));
   let width=1+inhale*.035*chest;
   let sway=Math.sin(phase)*2.4*weight(mid);
   let dx=pad+anchor-anchor*width+sway,dy=yAt(y0);
   d.drawImage(source,f.x,f.y+y0,f.w,y1-y0,dx,dy,f.w*width,yAt(y1)-dy);
  }
  frames.push(a);
 }
 cached={source,frames,pad};idleBreathCache.set(key,cached);return cached;
}
function hero(c,x,y,job=0,gender='m',flip=1,t=0,walking=false,back=false,direction=null,action=null){
 if(gender==='m'&&drawMale(c,x,y,direction??(back?2:flip<0?1:0),t,walking,action))return;
 if(gender==='f'&&customSprite&&customSprite.complete&&customSprite.naturalWidth){
  let atlas=window.MOONVEIL_CUSTOM_ATLAS,dir=direction??(back?2:flip<0?1:0);
  let sequence=(atlas[action|| (walking?'walk':'idle')]||atlas.idle)[dir];
  let fps=action==='ultimate'?3:action==='magicCast'||action==='magicAttack'?4:action==='run'?12:walking?8:2;
  let f=sequence[Math.floor(t*fps)%sequence.length],source=customSprite,s=1;
  if(f.sheet==='walk'){
   if(walkSprite&&walkSprite.complete&&walkSprite.naturalWidth){source=walkSprite;s=.5}
   else f=atlas.walkStatic[dir][0];
  }
  if(f.sheet==='detailIdle'||f.sheet==='detailCast'){
   let image=f.sheet==='detailIdle'?detailIdle:detailCast;
   if(image&&image.complete&&image.naturalWidth){source=image;s=.5}
   else f=(f.sheet==='detailIdle'?atlas.idleStatic:atlas.castStatic)[dir][0];
  }
  let bob=walking?Math.abs(Math.sin(t*(action==='run'?15:10)))*(action==='run'?3:2):0;
  c.save();c.translate(Math.round(x),Math.round(y-bob));if(f.flip)c.scale(-1,1);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(!['magicCast','magicAttack','ultimate'].includes(action))
   ellipse(c,0,1,22,5,'#12184266');
  if(action==='idle'&&!walking&&source===detailIdle){
   let breath=idleBreathFrames(source,f),frame=breath.frames[Math.floor(t*16/2.8)%16],pad=breath.pad;
   c.drawImage(frame,(f.x-f.footX-pad)*s,(f.y-f.footY-pad)*s,(f.w+pad*2)*s,(f.h+pad*2)*s);
  }else c.drawImage(source,f.x,f.y,f.w,f.h,(f.x-f.footX)*s,(f.y-f.footY)*s,f.w*s,f.h*s);
  c.restore();return;
 }
 let img=spriteSheets[job+'-'+gender];
 if(!img||!img.complete||!img.naturalWidth){paintHero(c,x,y,job,gender,flip,t,walking,back);return}
 let dir=direction??(back?2:flip<0?1:0);
 let frame=walking?Math.floor(t*9)%4:(Math.floor(t*2)%2)*2;
 let w=spriteSettings.displayWidth,h=spriteSettings.displayHeight;
 c.save();c.imageSmoothingEnabled=spriteSettings.smooth;
 ellipse(c,x,y+1,23,5,'#12184288');
 c.drawImage(img,frame*spriteSettings.cellWidth,dir*spriteSettings.cellHeight,
  spriteSettings.cellWidth,spriteSettings.cellHeight,
  x-w*spriteSettings.anchorX,y-h*spriteSettings.anchorY,w,h);
 c.restore();
}
function spirit(c,m,t,selected){
 let r=artRandom(m.id*41),kind=m.id%3,x=m.x,y=m.y,bob=Math.sin(t*3+m.id)*4;
 let palettes=[
  ['#a9f3fa','#44a9dc','#3b56b3'],
  ['#fface7','#d756b9','#74348d'],
  ['#ffe5a7','#e59370','#995489']
 ];
 let [hi,mid,lo]=palettes[kind];
 c.save();c.translate(x,y+bob);
 ellipse(c,0,2,24,5,'#101b4d88');glow(c,0,-25,42,mid+'66');
 if(selected)ellipse(c,0,2,28,7,null,'#ffdc91',2);
 let g=artGradient(c,-16,-48,13,-2,[[0,hi],[.43,mid],[1,lo]]);
 if(kind===1){
  // A small fox spirit with a curled tail.
  artPath(c,[['M',12,-19],['C',33,-14,37,-39,27,-41],['Q',38,-48,41,-36],['C',48,-15,29,-5,12,-8],['Z']],g,lo,1.6);
  poly(c,[[-17,-37],[-22,-54],[-6,-44]],mid,lo,1.5);poly(c,[[6,-44],[23,-54],[18,-34]],mid,lo,1.5);
  poly(c,[[-17,-43],[-19,-50],[-10,-44]],'#ffd2d7');poly(c,[[12,-44],[20,-50],[17,-42]],'#ffd2d7');
  ellipse(c,0,-27,21,19,g,lo,1.5);
  artPath(c,[['M',-18,-23],['Q',-10,-16,0,-19],['Q',10,-16,18,-23],['Q',12,-10,0,-9],['Q',-14,-10,-18,-23],['Z']],'#ffe0d9');
 }else{
  artPath(c,[['M',-19,-15],['C',-26,-29,-20,-44,-8,-47],['Q',10,-53,19,-37],['Q',24,-26,19,-15],['L',23,-8],['Q',15,-9,12,-5],['L',5,-1],['L',-3,-8],['Q',-14,-2,-18,-5],['Z']],g,lo,1.6);
  if(kind===0){
   artPath(c,[['M',-11,-43],['Q',-7,-56,2,-57],['Q',-1,-48,8,-43]],hi,mid,1);
   ellipse(c,-12,-35,5,2,'#d4ffff88');
  }else{
   poly(c,[[-15,-42],[-19,-53],[-7,-45]],hi,lo,1.3);poly(c,[[8,-45],[19,-53],[16,-39]],hi,lo,1.3);
  }
 }
 for(let k of [-1,1]){
  ellipse(c,k*7,-28,4,5.8,'#35234f');ellipse(c,k*7-1,-30,1.5,2,'#fff3d6');
  ellipse(c,k*13,-22,3,1.6,'#f49cbc');
 }
 artPath(c,[['M',-3,-19],['Q',0,-16,4,-20]],null,lo,1.3);
 for(let k=0;k<4;k++)star(c,(r()-.5)*52,-10-r()*46,1.5+r()*1.6,hi);
 c.restore();
 c.save();c.textAlign='center';c.font='600 12px Tahoma, sans-serif';c.lineWidth=3;c.strokeStyle='#22214d';c.strokeText('ภูตจันทรา',x,y-63+bob);c.fillStyle='#ffe4f3';c.fillText('ภูตจันทรา',x,y-63+bob);
 c.fillStyle='#25234b';c.fillRect(x-23,y-58+bob,46,5);c.fillStyle='#f284bc';c.fillRect(x-22,y-57+bob,44*Math.max(0,m.hp/m.maxHp),3);c.restore();
 if(selected){
  let yy=y-76+bob;c.save();
  poly(c,[[x-5,yy-4],[x+5,yy-4],[x,yy+3]],'#ffe0a0','#654180',1.4);
  c.restore();
 }
}
function paintFlowerbed(c,x,y,s=1){
 let r=artRandom(955);
 c.save();c.translate(x,y);c.scale(s,s);ellipse(c,0,1,24,6,'#18205288');
 for(let k=0;k<28;k++){
  let xx=(r()-.5)*43,yy=(r()-.5)*8,h=7+r()*14;
  artPath(c,[['M',xx,yy],['Q',xx-4,yy-h*.7,xx-2,yy-h]],null,'#5775bf',1.2);
  ellipse(c,xx-2,yy-h*.5,2.6,1.1,'#7294db');
  blossom(c,xx-2,yy-h,2.7+r()*2.1,['#719bff','#d881ef','#f38fda','#9d8efb'][k%4]);
 }
 c.restore();
}
function paintShrine(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,2,75,12,'#17204a88');
 poly(c,[[-58,0],[-50,-9],[47,-9],[59,0],[45,5],[-45,5]],'#625783','#352b55',1.5);
 for(let xx of [-42,34]){
  c.fillStyle=artGradient(c,xx,0,xx+9,0,[[0,'#843f62'],[.4,'#e17878'],[1,'#a84765']]);c.fillRect(xx,-91,9,82);
  line(c,[[xx,-17],[xx+9,-17]],'#f0b87e',2);
 }
 c.fillStyle=artGradient(c,0,-76,0,-12,[[0,'#824268'],[1,'#452952']]);c.fillRect(-34,-77,68,65);
 c.fillStyle=artGradient(c,0,-65,0,-24,[[0,'#ffe5a1'],[1,'#da8291']]);c.fillRect(-27,-64,54,37);
 for(let xx=-25;xx<=25;xx+=8)line(c,[[xx,-65],[xx,-27]],'#99536b',1.5);
 artPath(c,[['M',-74,-83],['Q',-49,-82,-28,-104],['Q',0,-122,28,-104],['Q',48,-82,74,-83],['Q',62,-73,45,-73],['L',-45,-73],['Q',-65,-73,-74,-83],['Z']],artGradient(c,0,-117,0,-72,[[0,'#7779bd'],[.5,'#414779'],[1,'#29294f']]),'#d394a7',2);
 for(let xx=-52;xx<=52;xx+=9)artPath(c,[['M',xx,-78],['Q',xx*.72,-94,xx*.4,-105]],null,'#9a90c788',1);
 line(c,[[-70,-81],[-45,-77],[0,-76],[45,-77],[70,-81]],'#e1a47f',1.6);
 c.restore();
}
function paintGate(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,1,46,7,'#20204e88');
 for(let k of [-1,1]){
  poly(c,[[k*39,0],[k*28,0],[k*24,-77],[k*33,-77]],artGradient(c,k*24,0,k*40,0,[[0,'#f58c88'],[1,'#984669']]),'#713652',1.4);
  ellipse(c,k*34,0,8,3,'#4c3d68','#9981a0',1);
 }
 poly(c,[[-43,-58],[43,-58],[43,-50],[-43,-50]],'#c26078','#713752',1.5);
 artPath(c,[['M',-57,-86],['Q',-35,-77,0,-79],['Q',35,-77,57,-86],['L',50,-71],['Q',0,-65,-50,-71],['Z']],artGradient(c,0,-86,0,-68,[[0,'#ed908e'],[.5,'#b65171'],[1,'#723b61']]),'#713652',1.5);
 artPath(c,[['M',-57,-87],['Q',-26,-76,0,-80],['Q',30,-76,57,-87]],null,'#34315d',5);
 c.restore();
}
function paintLamp(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 glow(c,0,-32,29,'#ffbc6955');
 line(c,[[0,0],[0,-22]],'#684565',4);ellipse(c,0,0,8,2,'#39305a');
 ellipse(c,0,-30,9,11,artGradient(c,-9,0,9,0,[[0,'#e47d99'],[.5,'#ffe5a4'],[1,'#d36f91']]),'#bd7184',1);
 for(let yy of [-35,-30,-25])line(c,[[-6,yy],[6,yy]],'#d58a8366',.8);
 poly(c,[[-12,-39],[0,-45],[12,-39],[8,-37],[-8,-37]],'#534068','#e9b77f',1.2);
 c.restore();
}
function paintGuardian(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 ellipse(c,0,3,74,12,'#10174499');glow(c,0,-36,80,'#f7a3c533');
 let fur=artGradient(c,-45,-85,42,0,[[0,'#fff0bd'],[.3,'#f8a277'],[.65,'#d46068'],[1,'#89456b']]);
 artPath(c,[['M',33,-28],['C',72,-20,81,-50,66,-57],['Q',87,-60,83,-42],['Q',78,-12,35,-13],['Z']],fur,'#683354',2);
 ellipse(c,10,-29,43,25,fur,'#693855',2);
 for(let k of [-1,1]){
  let xx=k*22+10;
  artPath(c,[['M',xx-8,-24],['Q',xx-12,-8,xx-8,-3],['Q',xx,-8,xx+10,-2],['L',xx+12,2],['L',xx-12,2],['Z']],fur,'#693855',1.6);
 }
 for(let k=0;k<4;k++){
  let xx=-8+k*12;
  artPath(c,[['M',xx,-48],['Q',xx+7,-39,xx+3,-32],['Q',xx-2,-37,xx-5,-45],['Z']],'#693b62');
 }
 // Radiant mane, ears, face and luminous eyes.
 let pts=[];for(let k=0;k<26;k++){let a=k*Math.PI/13,rr=k%2?30:38;pts.push([-31+Math.cos(a)*rr,-48+Math.sin(a)*rr])}
 poly(c,pts,'#e9c2a3','#8e5065',1.6);
 poly(c,[[-54,-69],[-61,-89],[-39,-76]],fur,'#81435f',1.5);
 poly(c,[[-20,-76],[-10,-90],[-5,-67]],fur,'#81435f',1.5);
 ellipse(c,-32,-51,25,24,fur,'#774360',1.5);
 for(let k of [-1,1]){
  artPath(c,[['M',-32+k*4,-67],['Q',-32+k*15,-72,-32+k*19,-62],['L',-32+k*9,-64],['Z']],'#694062');
  ellipse(c,-32+k*11,-53,4.2,5.2,'#442449');ellipse(c,-32+k*11-1,-55,1.7,2,'#fff2bb');
  ellipse(c,-32+k*8,-40,8,5.5,'#ffe0b5');
 }
 ellipse(c,-32,-46,4.5,3,'#a45765');star(c,-32,-73,5,'#fff2bd');
 c.restore();
}
function paintNightSky(){
 let a=makeCanvas(2400,360),c=a.getContext('2d'),r=artRandom(3417);c.scale(2,2);
 c.fillStyle=artGradient(c,0,0,0,180,[[0,'#101451'],[.35,'#24258b'],[.68,'#6450b7'],[1,'#b48bd5']]);c.fillRect(0,0,1200,180);
 glow(c,895,35,120,'#a394f066');
 ellipse(c,895,34,17,17,'#f8dbdb');
 for(let k=0;k<410;k++){let x=r()*1200,y=r()*125;ellipse(c,x,y,.3+r()*1.1,.3+r()*1.1,k%3?'#b8b6ff':'#ffe5d6')}
 for(let k=0;k<23;k++)star(c,r()*1200,r()*90,1.8+r()*2.6,'#e8d8ff');
 // Curled clouds inspired by traditional painted cloud motifs.
 for(let [x,y,s] of [[82,46,.8],[258,81,.66],[788,58,.8],[1057,39,1.05],[1165,100,.7]]){
  c.save();c.translate(x,y);c.scale(s,s);
  let cloud=artGradient(c,0,-20,0,17,[[0,'#bda6ed'],[.5,'#8d83db'],[1,'#5e58aa']]);
  artPath(c,[['M',-60,6],['Q',-40,9,-28,-2],['Q',-31,-17,-16,-19],['Q',-3,-24,4,-12],['Q',17,-23,29,-10],['Q',40,-5,32,4],['Q',43,14,66,3],['Q',46,23,22,13],['Q',-3,25,-22,9],['Q',-40,19,-60,6],['Z']],cloud,'#d1b7f2',1.8);
  artPath(c,[['M',-23,2],['Q',-13,-14,-4,-6],['Q',3,1,-6,5],['Q',-14,8,-15,1],['M',6,-6],['Q',20,-14,25,-3],['Q',29,6,17,9]],null,'#e1c8f8',1.4);
  c.restore();
 }
 // Long, curling cloud ribbons and a distant wandering spirit.
 for(let [x,y,scale,dir] of [[380,22,.8,1],[953,90,.7,-1]]){
  c.save();c.translate(x,y);c.scale(scale*dir,scale);
  artPath(c,[['M',-75,-9],['C',-42,13,-14,12,4,-2],['C',26,-19,48,-6,39,9],['Q',29,24,17,14],['Q',8,5,20,1],['Q',28,0,28,7],['Q',23,11,21,6]],null,'#c9b8f1',3);
  artPath(c,[['M',-71,-3],['C',-35,20,-11,18,9,5],['Q',22,-4,30,0]],null,'#9d88d8',2);
  c.restore();
 }
 c.save();c.translate(734,91);
 glow(c,0,0,27,'#7bffe766');
 artPath(c,[['M',-13,3],['Q',-22,-8,-10,-16],['Q',-8,-25,1,-22],['Q',-3,-15,10,-12],['Q',19,-5,11,5],['Q',6,15,-4,10],['L',-11,15],['Z']],artGradient(c,0,-22,0,14,[[0,'#a4f7dd'],[.5,'#4bcdbd'],[1,'#4d65a8']]),'#63a4c9',1);
 ellipse(c,-5,-5,2.1,3,'#254674');ellipse(c,5,-5,2.1,3,'#254674');
 c.restore();
 for(let layer=0;layer<3;layer++){
  let pts=[[-20,180],[-20,118+layer*13]];
  for(let x=0;x<=1220;x+=22)pts.push([x,116+layer*14-12*Math.sin(x*.023+layer)-r()*(18-layer*3)]);
  pts.push([1220,180]);poly(c,pts,['#6863ae','#6755a5','#514895'][layer]);
 }
 c.globalCompositeOperation='destination-in';
 let mask=c.createLinearGradient(0,0,0,180);mask.addColorStop(0,'#fff');mask.addColorStop(.43,'#fff');mask.addColorStop(1,'#ffffff00');c.fillStyle=mask;c.fillRect(0,0,1200,180);
 c.globalCompositeOperation='source-over';return a;
}
