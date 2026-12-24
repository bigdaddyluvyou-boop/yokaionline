// Idle and spell poses use the latest sheet. Walking uses frames from the original sheet.
{
 const row=n=>Array.from({length:4},(_,dir)=>[{
  x:dir*128,y:n*112,w:128,h:112,footX:dir*128+64,
  footY:n*112+100,flip:false
 }]);
 const idleStatic=row(0),walkStatic=row(1),castStatic=row(3);
 const detail=sheet=>Array.from({length:4},(_,dir)=>[{
  sheet,x:dir*256,y:0,w:256,h:224,footX:dir*256+128,footY:200,flip:false
 }]);
 const idle=detail('detailIdle'),cast=detail('detailCast');
 const walk=Array.from({length:4},(_,dir)=>Array.from({length:4},(_,frame)=>({
  sheet:'walk',x:frame*256,y:dir*224,w:256,h:224,
  footX:frame*256+128,footY:dir*224+200,flip:false
 })));
 window.MOONVEIL_CUSTOM_ATLAS={
  path:'sprites/latest-character-final.png',walkPath:'sprites/walk-cycle-clean.png',
  idlePath:'sprites/idle-detail.png',castPath:'sprites/cast-detail.png',
  glowPath:'sprites/cast-glow-detail.png',idle,walk,run:walk,walkStatic,idleStatic,castStatic,
  magicCast:cast,magicAttack:cast,ultimate:cast
 };
}
