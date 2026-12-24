// Cached illustrations for the regions beyond the sakura forest.
let regionalArt=[],regionalSpirits=[],regionalProps={};
function buildRegionalArt(id){
 regionalArt=[];regionalSpirits=[];regionalProps={};
 if(!id||id===HUB_MAP||id===ARENA_MAP)return;
 let m=WORLD_MAPS[id],hi=m.flower[0],mid=m.flower[1],dark=m.ground[4],light=m.water[0];
 for(let variant=0;variant<3;variant++){
  let a=makeCanvas(160,180),c=a.getContext('2d');c.translate(80,155);c.scale(2,2);
  ellipse(c,0,1,32,6,dark+'99');
  let primary=[0,3,0,6,1,5,4,0,2,3,1][id];
  let motif=variant===2?(primary+1)%7:primary;
  if(motif===0){
   // Jointed bamboo and narrow leaves.
   for(let j=-1;j<=1;j++){
    let x=j*13,h=49+(j+2)%3*10;
    line(c,[[x,0],[x-3,-h]],m.ground[2],5);
    for(let k=1;k<4;k++){
     let yy=-h*k/4;line(c,[[x-5,yy],[x+1,yy-1]],hi,1.3);
     poly(c,[[x-2,yy],[x-16,yy-9],[x-8,yy-2]],mid);
     poly(c,[[x-2,yy],[x+12,yy-12],[x+5,yy-1]],hi);
    }
   }
  }else if(motif===1){
   // Carved stone lantern with a lit chamber.
   poly(c,[[-19,0],[-14,-6],[14,-6],[19,0]],m.ground[2],dark,1);
   poly(c,[[-8,-6],[-6,-28],[6,-28],[8,-6]],m.ground[3],dark,1);
   poly(c,[[-13,-28],[-11,-43],[11,-43],[13,-28]],dark,hi,1);
   ellipse(c,0,-35,5,5,light);
   poly(c,[[-22,-43],[-13,-49],[0,-57],[13,-49],[22,-43],[10,-41],[-10,-41]],m.ground[3],dark,1.5);
   star(c,0,-57,3,hi);
  }else if(motif===2){
   // Faceted spirit crystals rise from a stone base.
   for(let j of [-1,1,0]){
    let x=j*14,h=j===0?57:37;
    poly(c,[[x-8,0],[x-10,-h*.72],[x,-h],[x+9,-h*.7],[x+7,0]],mid,dark,1.2);
    poly(c,[[x,-h],[x+2,-h*.65],[x-2,-2],[x-8,0],[x-10,-h*.72]],hi);
    line(c,[[x,-h],[x+2,-h*.65],[x-2,-2]],light,1);
   }
  }else if(motif===3){
   // A weathered torii with a curved lintel.
   for(let x of [-16,16]){
    poly(c,[[x-4,0],[x-3,-46],[x+3,-46],[x+4,0]],mid,dark,1.2);
    line(c,[[x-4,-5],[x+4,-5]],hi,2);
   }
   poly(c,[[-28,-51],[-17,-47],[17,-47],[28,-51],[24,-44],[-24,-44]],mid,dark,1.5);
   line(c,[[-21,-35],[21,-35]],hi,3);
  }else if(motif===4){
   // Basalt outcrop with glowing seams.
   for(let j of [-1,1,0]){
    let x=j*15,h=j===0?53:34;
    poly(c,[[x-12,0],[x-11,-h*.68],[x-3,-h],[x+9,-h*.85],[x+13,0]],m.ground[2],dark,1.5);
    line(c,[[x-3,-h+3],[x+1,-h*.6],[x-4,-h*.4],[x+2,-2]],hi,2);
   }
  }else if(motif===5){
   // Snow-laden cedar.
   line(c,[[0,0],[0,-45]],m.ground[2],5);
   for(let k=0;k<3;k++){
    let yy=-k*13,w=23-k*5;
    poly(c,[[-w,yy-10],[0,yy-31],[w,yy-10],[w*.5,yy-8],[-w*.5,yy-8]],m.ground[2],dark,1);
    poly(c,[[-w,yy-10],[0,yy-31],[w,yy-10],[0,yy-17]],hi);
   }
  }else{
   // A mossy stone arch over a spirit pool.
   ellipse(c,0,0,30,7,light,dark,1);
   for(let x of [-18,18]){
    poly(c,[[x-7,0],[x-6,-32],[x+5,-37],[x+8,0]],m.ground[3],dark,1.5);
   }
   poly(c,[[-25,-30],[-17,-42],[0,-50],[18,-42],[25,-30],[13,-33],[0,-39],[-13,-33]],mid,dark,1.5);
   line(c,[[-19,-39],[0,-47],[17,-39]],hi,2);
  }
  regionalArt.push(a);
  let b=makeCanvas(160,160),d=b.getContext('2d');d.translate(80,135);d.scale(2,2);
  ellipse(d,0,2,29,6,dark+'99');
  let g=d.createLinearGradient(-15,-55,15,0);g.addColorStop(0,hi);g.addColorStop(.48,mid);g.addColorStop(1,dark);
  if(id===1||id===9){
   // Foxlike spirits with a curled tail and pointed ears.
   artPath(d,[['M',10,-12],['C',45,-5,40,-37,26,-42],['Q',33,-25,13,-24],['Z']],g,dark,1.5);
   poly(d,[[-18,-36],[-23,-54],[-6,-43]],mid,dark,1);
   poly(d,[[6,-43],[22,-55],[18,-34]],mid,dark,1);
   ellipse(d,0,-25,22,20,g,dark,1.5);
   poly(d,[[-17,-20],[0,-12],[17,-20],[9,-9],[-9,-9]],hi);
  }else if(id===2){
   // Tanuki with round ears, a striped tail and leaf cap.
   ellipse(d,24,-12,13,10,g,dark,1.5);
   line(d,[[18,-19],[23,-6]],dark,3);line(d,[[25,-20],[30,-8]],dark,3);
   ellipse(d,-15,-44,7,8,mid,dark,1.5);ellipse(d,15,-44,7,8,mid,dark,1.5);
   ellipse(d,0,-25,22,21,g,dark,1.5);
   ellipse(d,-8,-29,7,7,mid);ellipse(d,8,-29,7,7,mid);
   poly(d,[[-8,-45],[0,-55],[9,-45]],hi,dark,1);
  }else if(id===3){
   // Kappa shell and dish.
   ellipse(d,5,-23,23,22,g,dark,2);
   ellipse(d,-5,-31,18,16,g,dark,1.5);
   ellipse(d,-5,-46,13,4,light,dark,1.5);
   poly(d,[[-20,-29],[-26,-24],[-17,-21]],hi,dark,1);
  }else if(id===4||id===6||id===10){
   // Horned oni with a mask.
   poly(d,[[-16,-38],[-21,-55],[-7,-42]],hi,dark,1.3);
   poly(d,[[7,-42],[20,-55],[17,-36]],hi,dark,1.3);
   ellipse(d,0,-25,23,23,g,dark,2);
   poly(d,[[-15,-17],[-8,-8],[8,-8],[15,-17]],dark,hi,1);
   poly(d,[[-10,-15],[-7,-8],[-4,-15]],hi);
   poly(d,[[4,-15],[7,-8],[10,-15]],hi);
   if(id===6)poly(d,[[-9,-43],[0,-62],[9,-43]],hi,dark,1);
   if(id===10){
    poly(d,[[-16,-43],[-12,-55],[0,-48],[12,-55],[16,-43]],hi,dark,1);
    star(d,0,-47,4,light);
   }
  }else if(id===5){
   // Round snow spirit with a frosted leaf crown.
   ellipse(d,0,-24,25,24,g,dark,1.5);
   poly(d,[[-13,-43],[0,-56],[13,-43]],light,mid,1);
   ellipse(d,-16,-18,5,3,hi);ellipse(d,16,-18,5,3,hi);
  }else if(id===7){
   // Jade qilin with branching antlers and a flowing mane.
   artPath(d,[['M',10,-35],['Q',36,-48,28,-18],['Q',42,-10,20,-5],['L',8,-12],['Z']],mid,dark,1.5);
   ellipse(d,0,-24,19,21,g,dark,1.5);
   for(let x of [-10,10]){
    line(d,[[x,-40],[x*1.4,-52],[x*1.9,-57]],hi,3);
    line(d,[[x*1.4,-50],[x*.8,-56]],hi,2);
   }
   poly(d,[[-14,-19],[0,-12],[14,-19],[7,-7],[-7,-7]],hi);
  }else{
   // Crystal dragon with a crest and small wings.
   poly(d,[[-15,-28],[-32,-44],[-27,-18],[-13,-13]],mid,dark,1);
   poly(d,[[15,-28],[32,-44],[27,-18],[13,-13]],mid,dark,1);
   ellipse(d,0,-24,21,22,g,dark,1.5);
   poly(d,[[-8,-42],[0,-59],[8,-42]],hi,dark,1);
  }
  for(let x of [-8,8]){
   ellipse(d,x,-29,4,5,dark);ellipse(d,x-1,-31,1.5,2,hi);
  }
  star(d,0,-40,3,light);regionalSpirits.push(b);
 }
 for(let kind of ['tree','shrine','gate','lamp','guardian']){
  let a=makeCanvas(840,600),c=a.getContext('2d');
  c.filter='hue-rotate('+m.tint+'deg)';c.drawImage(propArt[kind],0,0);regionalProps[kind]=a;
 }
}
function drawRegionalSpirit(c,m,v,t,selected){
 let bob=Math.sin(t*3+m.id)*3,s=.9+(m.variant||0)*.08;
 c.save();c.drawImage(regionalSpirits[m.variant||0],v.x-40*s,v.y-67.5*s+bob,80*s,80*s);c.restore();
 if(selected)ellipse(c,v.x,v.y+2,28,7,null,'#ffdc91',2);
 label(c,WORLD_MAPS[m.mapId].enemy+' · Lv.'+m.level,v.x,v.y-65+bob,'#ffe4f3');
 c.fillStyle='#25234b';c.fillRect(v.x-23,v.y-59+bob,46,5);
 c.fillStyle='#f284bc';c.fillRect(v.x-22,v.y-58+bob,44*Math.max(0,m.hp/m.maxHp),3);
 if(selected)poly(c,[[v.x-5,v.y-76+bob],[v.x+5,v.y-76+bob],[v.x,v.y-69+bob]],'#ffe0a0');
}
