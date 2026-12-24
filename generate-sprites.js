// Draw original pixel-art character sheets. No external dependencies.
// Run: node generate-sprites.js
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const OUT=path.join(__dirname,'sprites');fs.mkdirSync(OUT,{recursive:true});
const C=new Map();
function rgb(s){
 if(!s)return [0,0,0,0];
 if(!C.has(s)){let h=s.replace('#','');C.set(s,[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),255])}
 return C.get(s);
}
function surface(w,h){return {w,h,data:Buffer.alloc(w*h*4)}}
function dot(a,x,y,col){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=a.w||y>=a.h)return;let p=(y*a.w+x)*4;let v=rgb(col);for(let i=0;i<4;i++)a.data[p+i]=v[i]}
function line(a,x,y,xx,yy,col){
 x=Math.round(x);y=Math.round(y);xx=Math.round(xx);yy=Math.round(yy);
 let dx=Math.abs(xx-x),sx=x<xx?1:-1,dy=-Math.abs(yy-y),sy=y<yy?1:-1,e=dx+dy;
 for(;;){dot(a,x,y,col);if(x===xx&&y===yy)break;let v=2*e;if(v>=dy){e+=dy;x+=sx}if(v<=dx){e+=dx;y+=sy}}
}
function polygon(a,pts,col,outline=null){
 let ys=pts.map(p=>p[1]),min=Math.floor(Math.min(...ys)),max=Math.ceil(Math.max(...ys));
 for(let y=min;y<=max;y++){
  let hits=[];
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   let [x1,y1]=pts[j],[x2,y2]=pts[i];
   if((y1<=y&&y2>y)||(y2<=y&&y1>y))hits.push(x1+(y-y1)*(x2-x1)/(y2-y1));
  }
  hits.sort((u,v)=>u-v);
  for(let k=0;k<hits.length;k+=2)for(let x=Math.ceil(hits[k]);x<=Math.floor(hits[k+1]);x++)dot(a,x,y,col);
 }
 if(outline)for(let i=0;i<pts.length;i++)line(a,...pts[i],...pts[(i+1)%pts.length],outline);
}
function oval(a,x,y,rx,ry,col){
 for(let yy=Math.floor(y-ry);yy<=y+ry;yy++)for(let xx=Math.floor(x-rx);xx<=x+rx;xx++)
  if(((xx-x)/rx)**2+((yy-y)/ry)**2<=1)dot(a,xx,yy,col);
}
function rect(a,x,y,w,h,col){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(a,x+i,y+j,col)}
const glyph={
 A:['01110','10001','10001','11111','10001','10001','10001'],
 B:['11110','10001','10001','11110','10001','10001','11110'],
 D:['11110','10001','10001','10001','10001','10001','11110'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 F:['11111','10000','10000','11110','10000','10000','10000'],
 G:['01110','10001','10000','10111','10001','10001','01110'],
 H:['10001','10001','10001','11111','10001','10001','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111'],
 L:['10000','10000','10000','10000','10000','10000','11111'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 P:['11110','10001','10001','11110','10000','10000','10000'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','10001','10001','01110'],
 W:['10001','10001','10001','10101','10101','10101','01010'],
 N:['10001','11001','11001','10101','10011','10011','10001']
};
function textPixels(a,str,x,y,col,scale=2){
 for(let ch of str){
  let g=glyph[ch];if(g)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(g[j][i]==='1')rect(a,x+i*scale,y+j*scale,scale,scale,col);
  x+=6*scale;
 }
}
function flower(a,x,y,col){
 for(let [dx,dy] of [[0,-2],[2,-1],[1,2],[-2,1],[-2,-1]])dot(a,x+dx,y+dy,col);
 dot(a,x,y,'#ffe1a2');
}
const palettes=[
 {hair:['#34204e','#573780','#8353b4','#bc83df','#edb2ee'],cloth:['#34204f','#66346f','#a54289','#e66bb2','#ff9dcc'],trim:'#ffd394'},
 {hair:['#292450','#47428c','#7066c5','#a29bf3','#d1bdff'],cloth:['#272252','#473c83','#6955b3','#9479ed','#c2a6ff'],trim:'#f1ca91'},
 {hair:['#49254e','#79446e','#ae658f','#e69fc1','#ffd0d4'],cloth:['#204b60','#267284','#3a9fa6','#69d0c2','#a4f4de'],trim:'#ffe0a3'},
 {hair:['#59304c','#855063','#b77870','#e4a486','#ffd0a2'],cloth:['#493052','#82505f','#b56e53','#e9a35f','#ffda86'],trim:'#ffe4a5'}
];
const ink='#2c2045',skin='#f8c7a9',skinShade='#dc968e',skinLight='#ffe0bd';
function character(job,gender,dir,frame){
 let a=surface(64,72),p=palettes[job],h=p.hair,b=p.cloth;
 let side=dir===1||dir===3,back=dir===2,step=[0,3,0,-3][frame],bob=frame%2?-1:0;
 // Draw right-facing profile and mirror it for left.
 let P=(pts,col,out=null)=>polygon(a,pts.map(([x,y])=>[x,y+bob]),col,out);
 let O=(x,y,rx,ry,col)=>oval(a,x,y+bob,rx,ry,col);
 let L=(x,y,xx,yy,col)=>line(a,x,y+bob,xx,yy+bob,col);
 // Ribbon and wind-swept cape behind the body.
 P([[24,35],[19,40],[16,52],[11,58],[19,59],[25,55],[39,57],[47,54],[42,42],[38,35]],b[0],ink);
 P([[23,38],[19,48],[16,55],[23,53],[29,49],[40,54],[43,52],[38,38]],b[1]);
 L(16,56,23,54,p.trim);L(23,54,29,51,p.trim);L(29,51,40,55,p.trim);
 // Alternating boots.
 for(let k of [-1,1]){
  let x=32+k*(side?4:7),yy=k*step;
  P([[x-4,53],[x+4,53],[x+4,63+yy],[x+7,65+yy],[x+6,67+yy],[x-5,67+yy],[x-5,62+yy]],'#34234c',ink);
  P([[x-3,56],[x+2,56],[x+2,63+yy],[x-3,64+yy]],'#59406a');
  L(x-4,60+yy,x+3,60+yy,p.trim);L(x-3,65+yy,x+4,65+yy,'#8e6084');
 }
 // Layered embroidered robes.
 P([[23,36],[38,36],[42,42],[40,49],[45,57],[35,59],[29,57],[20,59],[18,55],[22,46]],b[0],ink);
 P([[24,37],[37,37],[40,44],[38,49],[42,55],[35,56],[30,54],[22,56],[21,53],[24,46]],b[2]);
 P([[26,38],[31,43],[30,54],[23,55],[26,47]],b[3]);
 P([[34,39],[38,39],[37,49],[40,54],[34,54],[32,47]],b[1]);
 P([[24,37],[28,37],[33,43],[38,37],[40,39],[32,48]],p.trim);
 P([[28,37],[31,37],[34,42],[32,44]],b[4]);
 P([[22,48],[40,48],[40,51],[22,51]],p.trim);
 P([[29,48],[34,48],[35,51],[32,53],[29,51]],b[0],ink);
 dot(a,32,50+bob,'#fff0be');
 for(let x of [24,27,36,39])dot(a,x,55+bob,p.trim);
 if(back){
  P([[25,39],[39,39],[40,47],[35,49],[28,49],[24,45]],b[1]);
  P([[30,40],[34,40],[37,44],[33,47],[29,44]],p.trim);
  dot(a,33,44+bob,b[3]);
 }
 // Sleeves and hands.
 for(let k of [-1,1]){
  let x=32+k*(side?8:12),dy=k*step*.5;
  P([[x-3,38],[x+3,38],[x+5,43],[x+5,48+dy],[x-4,49+dy],[x-5,44]],b[2],ink);
  P([[x-2,39],[x+1,39],[x+2,45+dy],[x-3,45+dy]],b[3]);
  L(x-4,47+dy,x+4,47+dy,p.trim);
  O(x,50+dy,3,3,skinShade);O(x-1,49+dy,2,2,skin);
 }
 // Long hair and tied ornaments behind head.
 if(gender==='f'||back){
  P([[19,21],[22,17],[42,17],[46,28],[45,37],[48,44],[43,43],[39,39],[24,40],[18,44],[19,37],[16,32]],h[0],ink);
  P([[20,25],[24,23],[24,37],[20,40]],h[2]);
  if(gender==='f'){P([[41,26],[45,27],[46,38],[49,41],[44,40],[41,35]],h[1]);L(44,34,47,35,p.trim)}
 }
 // Head silhouette and face.
 O(32,23,15,17,ink);O(32,22,14,16,h[1]);
 if(!back){
  let fx=side?35:32;
  O(fx,26,side?11:12,12,skinShade);O(fx,24,side?10:11,11,skin);
  P([[fx-9,22],[fx-5,18],[fx+4,18],[fx+8,22],[fx+4,24],[fx-7,25]],skinLight);
  if(side){
   P([[43,27],[46,29],[43,30]],skinLight);
   rect(a,39,25+bob,4,6,ink);rect(a,40,28+bob,2,3,h[3]);dot(a,40,25+bob,'#fff0cc');
   L(38,24,42,24,ink);L(39,32,41,32,'#e68c94');dot(a,43,34+bob,'#ab6676');
  }else{
   for(let x of [25,36]){
    rect(a,x,25+bob,4,7,ink);rect(a,x+1,28+bob,3,4,h[2]);dot(a,x+1,26+bob,'#fff1d5');
    dot(a,x+2,30+bob,h[4]);L(x-1,25,x+3,25,ink);
   }
   L(22,32,24,32,'#eb9897');L(40,32,42,32,'#eb9897');
   dot(a,32,31+bob,skinShade);L(30,35,33,35,'#ab6676');
  }
 }
 // Hair cap and hand-cut shining locks.
 if(back){
  P([[19,16],[22,10],[29,7],[38,8],[44,13],[46,21],[44,33],[40,38],[34,35],[28,39],[21,34],[18,27]],h[1],ink);
  P([[21,17],[26,11],[33,9],[38,10],[33,18],[24,27],[20,26]],h[2]);
  P([[29,15],[35,11],[40,14],[39,27],[35,35],[31,34]],h[2]);
  L(24,17,23,28,h[3]);L(32,15,29,28,h[3]);L(38,18,36,28,h[3]);
  if(gender==='f'){P([[28,33],[36,33],[37,40],[33,45],[28,40]],h[1],ink);L(29,36,35,36,p.trim)}
 }else{
  P([[18,22],[19,15],[23,10],[30,7],[38,8],[44,12],[47,19],[46,25],[42,22],[39,17],[37,21],[33,23],[33,18],[29,21],[25,22],[23,27],[19,26]],h[1],ink);
  P([[20,17],[24,12],[30,9],[36,9],[32,13],[25,15],[21,21]],h[3]);
  P([[26,15],[33,10],[39,11],[36,15],[30,18],[26,19]],h[2]);
  L(24,14,29,11,h[4]);L(30,12,34,10,h[4]);
  P([[39,14],[44,16],[46,22],[42,20]],h[2]);
  if(side)P([[20,20],[24,19],[26,25],[23,31],[20,28]],h[1]);
 }
 // Class hair ornament.
 if(job===1){P([[29,9],[32,3],[36,9],[32,12]],'#d9bcff',p.trim);dot(a,32,7+bob,'#fff1be')}
 else if(job===2){L(22,15,42,13,p.trim);dot(a,32,13+bob,'#94f2dd')}
 else if(job===3){P([[20,15],[16,8],[23,12]],p.trim,ink)}
 flower(a,41,15+bob,job===0?'#ff9edb':b[4]);L(42,13,46,10,p.trim);
 L(22,19,24,16,h[3]);L(27,13,30,11,h[4]);dot(a,36,12+bob,h[4]);
 if(frame===2){dot(a,48,12+bob,'#ffe5b0');dot(a,49,11+bob,'#fff1ce')}
 if(dir===1){let m=surface(64,72);for(let y=0;y<72;y++)for(let x=0;x<64;x++){let s=(y*64+x)*4,d=(y*64+63-x)*4;a.data.copy(m.data,d,s,s+4)}return m}
 return a;
}
function blit(dst,src,ox,oy,scale=1){
 for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){
  let i=(y*src.w+x)*4;if(!src.data[i+3])continue;
  for(let yy=0;yy<scale;yy++)for(let xx=0;xx<scale;xx++){
   let u=ox+x*scale+xx,v=oy+y*scale+yy;if(u<0||v<0||u>=dst.w||v>=dst.h)continue;
   src.data.copy(dst.data,(v*dst.w+u)*4,i,i+4);
  }
 }
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function chunk(type,data){
 let name=Buffer.from(type),buf=Buffer.concat([name,data]),crc=0xffffffff;
 for(let b of buf)crc=crcTable[(crc^b)&255]^(crc>>>8);
 let n=Buffer.alloc(4),end=Buffer.alloc(4);n.writeUInt32BE(data.length);end.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([n,buf,end]);
}
function png(a){
 let hdr=Buffer.alloc(13);hdr.writeUInt32BE(a.w,0);hdr.writeUInt32BE(a.h,4);hdr[8]=8;hdr[9]=6;
 let raw=Buffer.alloc((a.w*4+1)*a.h);
 for(let y=0;y<a.h;y++)a.data.copy(raw,y*(a.w*4+1)+1,y*a.w*4,(y+1)*a.w*4);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
for(let job=0;job<4;job++)for(let gender of ['m','f']){
 let sheet=surface(256,288);
 for(let dir=0;dir<4;dir++)for(let frame=0;frame<4;frame++)blit(sheet,character(job,gender,dir,frame),frame*64,dir*72);
 fs.writeFileSync(path.join(OUT,'hero-'+job+'-'+gender+'.png'),png(sheet));
 if(job===0&&gender==='f'){
  let preview=surface(900,940);
  for(let y=0;y<preview.h;y++)for(let x=0;x<preview.w;x++){
   let q=y/preview.h,col=q<.4?'#202451':q<.75?'#29265b':'#302969';dot(preview,x,y,col);
  }
  for(let k=0;k<160;k++)dot(preview,(k*173+31)%900,(k*97+13)%940,k%3?'#7775ae':'#e6b3df');
  for(let col=0;col<4;col++)textPixels(preview,['IDLE','STEP A','IDLE B','STEP B'][col],155+col*200,12,'#ffd69b');
  for(let row=0;row<4;row++){
   textPixels(preview,['DOWN','LEFT','UP','RIGHT'][row],8,125+row*222,'#ffd69b',2);
   line(preview,0,30+row*222,899,30+row*222,'#514779');
  }
  // Each row is a direction, each column an animation frame.
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
   let cx=200+col*200,base=42+row*222+188;
   for(let yy=-4;yy<=4;yy++)for(let xx=-42;xx<=42;xx++)if((xx/42)**2+(yy/4)**2<1)dot(preview,cx+xx,base+yy,'#17183e');
   blit(preview,character(0,'f',row,col),cx-96,base-204,3);
  }
  fs.writeFileSync(path.join(__dirname,'sprite-preview.png'),png(preview));
 }
}
fs.writeFileSync(path.join(OUT,'atlas.json'),JSON.stringify({cellWidth:64,cellHeight:72,columns:4,rows:4,directions:['down','left','up','right'],frames:['idle','step A','idle B','step B']},null,2));
console.log('Created 8 character sheets in '+OUT);
