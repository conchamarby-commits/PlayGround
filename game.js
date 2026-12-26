const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
let W=1280,H=720,dpr=1;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
const keys={},touch={};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')e.preventDefault()});addEventListener('keyup',e=>keys[e.code]=false);
let time=0,shake=0,combo=0,comboTimer=0,score=0,gameOver=false;
const ground=()=>H*.82;
const player={x:W*.22,y:ground(),vx:0,vy:0,facing:1,hp:100,atk:0,block:false,jump:false,skill:0,inv:0,walk:0};
let enemies=[],pickups=[];
function spawn(){return{x:W*.75+Math.random()*W*.22,y:ground(),vx:0,vy:0,hp:48,maxHp:48,facing:-1,atk:0,hit:0,dead:0,walk:Math.random()*6};}
for(let i=0;i<3;i++)enemies.push(spawn());

function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function line(x1,y1,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function text(s,x,y,size,c,align='left'){ctx.font=`900 ${size}px Impact,Arial Black,sans-serif`;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle='#090b10';ctx.fillText(s,x+3,y+3);ctx.fillStyle=c;ctx.fillText(s,x,y)}

function drawBackground(){
  let gy=ground();
  let sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#6477a1');sky.addColorStop(.55,'#c47887');sky.addColorStop(1,'#7d4d68');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#d69a94';ctx.beginPath();ctx.arc(W*.72,H*.16,58,0,7);ctx.fill();
  ctx.fillStyle='#53688a';for(let i=-1;i<12;i++){let x=i*170-(time*8%170);ctx.fillRect(x,H*.43,100,gy-H*.43);ctx.fillRect(x+110,H*.36,80,gy-H*.36)}
  ctx.fillStyle='#3b4664';for(let i=-1;i<14;i++){let x=i*130-(time*18%130);ctx.beginPath();ctx.moveTo(x,gy-80);ctx.lineTo(x+55,gy-210-(i%3)*25);ctx.lineTo(x+110,gy-80);ctx.fill()}
  ctx.fillStyle='#191d29';ctx.fillRect(0,gy,W,H-gy);ctx.fillStyle='#282d3d';ctx.fillRect(0,gy,W,8);ctx.fillStyle='#34394a';for(let i=0;i<W;i+=55)ctx.fillRect(i-(time*20%55),gy+18,28,5);
  ctx.fillStyle='#6f3f48';ctx.fillRect(W*.04,gy-150,12,150);ctx.fillRect(W*.04-12,gy-150,36,12);ctx.fillRect(W*.91,gy-190,14,190);ctx.fillRect(W*.91-18,gy-190,50,12);
}

function drawPlayer(){
  let p=player,s=p.facing,base=p.y,phase=p.walk;
  ctx.save();ctx.translate(p.x,base);ctx.scale(s,1);if(p.inv&&Math.floor(time*12)%2)ctx.globalAlpha=.45;
  let bob=p.jump?0:Math.sin(phase)*3;
  ctx.translate(0,bob);
  // shadow
  ctx.fillStyle='#11131bcc';ctx.beginEllipse?ctx.ellipse:ctx.ellipse=()=>{};
  ctx.beginPath();ctx.ellipse(0,3,42,9,0,0,7);ctx.fill();
  // back arm
  ctx.save();ctx.translate(-17,-77);ctx.rotate(p.atk?-.8:Math.sin(phase)*.08);rr(-8,-5,16,46,7,'#7e3d45');ctx.restore();
  // legs
  let run=p.jump?0:Math.sin(phase)*.45;
  ctx.save();ctx.translate(-15,-45);ctx.rotate(run);rr(-10,-2,22,44,8,'#252936');rr(-12,34,32,12,5,'#b64d54');ctx.restore();
  ctx.save();ctx.translate(15,-45);ctx.rotate(-run);rr(-10,-2,22,44,8,'#252936');rr(-12,34,32,12,5,'#b64d54');ctx.restore();
  // coat and body
  rr(-31,-102,62,62,14,'#202838');rr(-30,-96,60,35,10,'#e0a84f');rr(-23,-91,46,55,12,'#252f43');rr(-20,-83,40,12,5,'#6f7e99');
  // arm with axe
  ctx.save();ctx.translate(20,-86);ctx.rotate(p.atk>0?.95:-.12);rr(-7,-5,16,55,8,'#8e4a4a');
  // handle and axe head
  ctx.save();ctx.translate(6,38);ctx.rotate(-p.atk*.18);line(0,0,60,18,9,'#a16a3b');line(0,0,60,18,3,'#d59a55');ctx.fillStyle='#dce4eb';ctx.beginPath();ctx.moveTo(56,12);ctx.lineTo(88,-7);ctx.lineTo(106,12);ctx.lineTo(92,30);ctx.lineTo(55,29);ctx.closePath();ctx.fill();ctx.fillStyle='#7e929f';ctx.beginPath();ctx.moveTo(88,-7);ctx.lineTo(106,12);ctx.lineTo(92,30);ctx.lineTo(82,23);ctx.closePath();ctx.fill();ctx.restore();ctx.restore();
  // head
  ctx.fillStyle='#efb68f';ctx.beginPath();ctx.arc(0,-119,36,0,7);ctx.fill();ctx.fillStyle='#c98e70';ctx.fillRect(-34,-123,68,12);
  // modern hair
  ctx.fillStyle='#29303e';ctx.beginPath();ctx.moveTo(-34,-128);ctx.quadraticCurveTo(-26,-164,12,-153);ctx.lineTo(34,-139);ctx.lineTo(28,-123);ctx.lineTo(12,-132);ctx.lineTo(2,-116);ctx.lineTo(-10,-133);ctx.lineTo(-22,-116);ctx.closePath();ctx.fill();ctx.fillStyle='#3b4354';ctx.beginPath();ctx.moveTo(-22,-145);ctx.lineTo(-3,-158);ctx.lineTo(13,-145);ctx.closePath();ctx.fill();
  // face
  ctx.fillStyle='#20212b';ctx.fillRect(7,-122,7,4);ctx.fillRect(-18,-122,7,4);ctx.fillStyle='#d99a7d';ctx.fillRect(-5,-111,12,4);
  // block shield
  if(p.block){ctx.strokeStyle='#65d5ec';ctx.lineWidth=6;ctx.beginPath();ctx.arc(46,-78,36,-1.2,1.2);ctx.stroke();ctx.fillStyle='#65d5ec44';ctx.beginPath();ctx.arc(46,-78,31,-1.2,1.2);ctx.fill()}
  ctx.restore();
}

function drawEnemy(e){
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.facing,1);if(e.dead){ctx.rotate(.8);ctx.translate(0,-8)}
  ctx.fillStyle='#101217bb';ctx.beginPath();ctx.ellipse(0,3,32,8,0,0,7);ctx.fill();
  if(!e.dead){
    let phase=e.walk,run=Math.sin(phase)*.35;ctx.save();ctx.translate(-11,-42);ctx.rotate(run);rr(-8,-2,18,38,7,'#332a3c');ctx.restore();ctx.save();ctx.translate(11,-42);ctx.rotate(-run);rr(-8,-2,18,38,7,'#332a3c');ctx.restore();
    rr(-25,-93,50,52,12,'#5a3c67');rr(-20,-87,40,16,6,'#33283c');rr(-29,-72,58,10,5,'#d14955');
    ctx.fillStyle=e.hit?'#fff':'#a56f62';ctx.beginPath();ctx.arc(0,-112,30,0,7);ctx.fill();ctx.fillStyle='#1d1b29';ctx.beginPath();ctx.moveTo(-28,-126);ctx.quadraticCurveTo(-18,-151,12,-148);ctx.lineTo(30,-128);ctx.lineTo(25,-117);ctx.lineTo(12,-123);ctx.lineTo(-5,-116);ctx.lineTo(-24,-116);ctx.fill();
    ctx.fillStyle='#f1c4a8';ctx.fillRect(8,-117,8,5);ctx.fillRect(-19,-117,7,5);ctx.fillStyle='#1c1b22';ctx.fillRect(-5,-106,11,4);
  }else{rr(-32,-48,64,30,10,'#5a3c67')}
  ctx.restore();
  if(!e.dead&&e.hp<e.maxHp){ctx.fillStyle='#1b1d27';ctx.fillRect(e.x-28,e.y-153,56,7);ctx.fillStyle='#ed6070';ctx.fillRect(e.x-26,e.y-151,52*(e.hp/e.maxHp),3)}
}

function drawEffects(){
  if(player.atk>0){ctx.save();ctx.translate(player.x,player.y-72);ctx.scale(player.facing,1);ctx.strokeStyle='#f8d36b';ctx.lineWidth=12;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(0,0,68,-1.1,.9);ctx.stroke();ctx.strokeStyle='#fff1b8';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,58,-1,.8);ctx.stroke();ctx.restore()}
  if(player.skill>0){ctx.save();ctx.translate(player.x,player.y-45);ctx.strokeStyle='#65d5ec';ctx.lineWidth=10;ctx.globalAlpha=Math.min(1,player.skill);ctx.beginPath();ctx.arc(0,0,55+player.skill*2,0,7);ctx.stroke();ctx.restore()}
}

function hitEnemies(){
  if(player.atk!==1)return;player.atk=2;
  for(let e of enemies)if(!e.dead&&Math.abs(e.x-player.x)<95&&Math.abs(e.y-e.y)<50&&e.facing!==player.facing===false){let dist=e.x-player.x;if(player.facing*(dist)>-20&&Math.abs(dist)<95){e.hp-=22;e.hit=.18;e.vx=player.facing*260;combo++;comboTimer=1.8;score+=100;shake=8;if(e.hp<=0){e.dead=.5;e.vx=player.facing*220}}}
}

function update(dt){time+=dt;shake*=.85;comboTimer-=dt;if(comboTimer<=0)combo=0;player.inv=Math.max(0,player.inv-dt);
  let move=(keys.KeyD||keys.ArrowRight||touch.right?1:0)-(keys.KeyA||keys.ArrowLeft||touch.left?1:0);
  if(touch.jx)move=Math.abs(touch.jx)>.15?touch.jx:0;
  if(!player.block){player.vx+=((move*190)-player.vx)*Math.min(1,dt*12)}else player.vx*=.7;
  player.x=Math.max(55,Math.min(W-55,player.x+player.vx*dt));if(move)player.facing=move>0?1:-1;
  player.walk+=Math.abs(player.vx)*dt*.035;
  if(player.jump){player.vy+=980*dt;player.y+=player.vy*dt;if(player.y>=ground()){player.y=ground();player.vy=0;player.jump=false}}
  if(keys.Space&&gameOver)return;
  player.atk=Math.max(0,player.atk-dt*2.8);if(player.atk>0&&player.atk<.3)hitEnemies();
  player.skill=Math.max(0,player.skill-dt*2.2);
  for(let e of enemies){if(e.dead){e.dead-=dt;if(e.dead<0)e.dead=-99;continue}e.hit=Math.max(0,e.hit-dt);let dx=player.x-e.x,dist=Math.abs(dx);e.facing=dx>0?1:-1;if(dist>58)e.vx+=((e.facing*85)-e.vx)*dt*3;else e.vx*=.8;e.walk+=Math.abs(e.vx)*dt*.04;e.x+=e.vx*dt;if(dist<62&&!e.atk){e.atk=.8;if(!player.block&&player.inv<=0&&Math.random()<.7){player.hp-=8;player.inv=.8;shake=12}}e.atk=Math.max(0,e.atk-dt)}
  for(let e of enemies)if(e.dead===-99&&Math.random()<.002)Object.assign(e,spawn());
}

function drawHUD(){
  rr(32,28,260,18,9,'#191c28');rr(35,31,254*(player.hp/100),12,6,player.hp>30?'#e95f68':'#ff9b45');text('NYX',32,70,30,'#fff1d5');text(Math.max(0,Math.ceil(player.hp)),300,47,22,'#fff', 'right');
  rr(W-214,28,182,44,12,'#191c28cc');text('SCORE',W-198,48,16,'#9fa9bd');text(String(score).padStart(5,'0'),W-196,66,21,'#f7df75');
  if(combo>1){text('COMBO',W/2,86,18,'#d7daf0','center');text('×'+combo,W/2,125,44,'#f6cf64','center')}
  let bs=W*.5-100;rr(bs,H-72,200,11,6,'#191c28');rr(bs+3,H-69,194*player.skill,5,3,'#65d5ec');
  drawTouchControls();
}

function drawTouchControls(){
  // joystick
  let cx=110,cy=H-100;ctx.globalAlpha=.45;ctx.fillStyle='#16202d';ctx.beginPath();ctx.arc(cx,cy,63,0,7);ctx.fill();ctx.strokeStyle='#9db1c6';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,63,0,7);ctx.stroke();let jx=cx+(touch.jx||0)*30,jy=cy+(touch.jy||0)*30;ctx.fillStyle='#d4dbe4';ctx.beginPath();ctx.arc(jx,jy,28,0,7);ctx.fill();ctx.globalAlpha=1;
  let bx=W-90,by=H-92;
  function btn(x,y,r,label,color){ctx.fillStyle='#171c27aa';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();text(label,x,y+11,r*.55,'#eff3f6','center')}
  btn(bx,by,44,'ATK','#efb75e');btn(bx-92,by+24,36,'BLK','#74aee5');btn(bx-16,by-96,38,'JUMP','#ec7c78');btn(bx-112,by-65,34,'SKL','#73d4c7');
}

function loop(now){let dt=Math.min(.033,(now-(loop.last||now))/1000||0);loop.last=now;update(dt);ctx.save();if(shake)ctx.translate((Math.random()-0.5)*shake,(Math.random()-0.5)*shake);drawBackground();for(let e of enemies)drawEnemy(e);drawPlayer();drawEffects();ctx.restore();drawHUD();requestAnimationFrame(loop)}requestAnimationFrame(loop);

function pos(e){let r=canvas.getBoundingCanvasRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function zone(x,y){let Hh=H;let b1=distance(x,y,W-90,H-92)<55,b2=distance(x,y,W-182,H-68)<48,b3=distance(x,y,W-106,H-188)<50,b4=distance(x,y,W-202,H-157)<46;return b1?'atk':b2?'block':b3?'jump':b4?'skill':distance(x,y,110,H-100)<75?'joy':null}
function distance(ax,ay,bx,by){return Math.hypot(ax-bx,ay-by)}
canvas.addEventListener('pointerdown',e=>{e.preventCapture=e.preventDefault();canvas.setPointerCapture(e.pointerId);let p={x:e.clientX,y:e.clientY};let z=zone(p.x,p.y);touch[z]=true;if(z==='atk')player.atk=.55;if(z==='jump'&&!player.jump){player.jump=true;player.vy=-520}if(z==='skill'&&player.skill<=.05){player.skill=.9;player.inv=.35;for(let en of enemies)if(!en.dead&&Math.abs(en.x-player.x)<150){en.hp-=35;en.hit=.2;en.vx=(en.x>=player.x?1:-1)*300;if(en.hp<=0)en.dead=.5}shake=15}if(z==='joy')touch.joyId=e.pointerId},{passive:false});
canvas.addEventListener('pointermove',e=>{if(touch.joyId===e.pointerId){let dx=e.clientX-110,dy=e.clientY-(H-100);touch.jx=Math.max(-1,Math.min(1,dx/55));touch.jy=Math.max(-1,Math.min(1,dy/55))}});
canvas.addEventListener('pointerup',e=>{touch.right=touch.left=touch.atk=touch.block=touch.jump=touch.skill=false;if(touch.joyId===e.pointerId){touch.jx=touch.jy=0;touch.joyId=null}player.block=false});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
