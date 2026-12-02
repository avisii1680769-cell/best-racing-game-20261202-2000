import { TRACK_LENGTH, START_DISTANCE, getCenterline, getPose } from './track.js';

function roundRect(ctx,x,y,w,h,r) {
  r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function text(ctx,label,x,y,size,color='#f5e6c7',weight=600,align='left',font='Arial,sans-serif') {
  ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(label,x,y);
}
function panel(ctx,x,y,w,h,alpha=.86) {
  roundRect(ctx,x,y,w,h,12);ctx.fillStyle=`rgba(17,37,39,${alpha})`;ctx.fill();
  ctx.strokeStyle='rgba(237,219,183,.14)';ctx.lineWidth=1;ctx.stroke();
}
function addButton(state,id,x,y,w,h) {state.uiRects.push({id,x,y,w,h});}
function timecode(seconds) {
  const n=Math.max(0,seconds||0),m=Math.floor(n/60),s=Math.floor(n%60),ms=Math.floor((n%1)*100);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`;
}
function drawHeader(ctx,state) {
  const gradient=ctx.createLinearGradient(0,0,0,112);
  gradient.addColorStop(0,'rgba(13,34,38,.97)');gradient.addColorStop(1,'rgba(13,34,38,.91)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1280,112);
  ctx.fillStyle='#e88b62';roundRect(ctx,24,27,4,56,2);ctx.fill();
  text(ctx,'SUNSET COAST',41,39,13,'#f2dcba',800);
  text(ctx,'GRAND PRIX  /  OPEN ROAD SERIES',41,65,8,'#9cb0a0',700);
  text(ctx,'P',250,40,9,'#a9b7a5',700);
  text(ctx,`${String(state.playerRank).padStart(2,'0')} / 08`,250,67,24,'#f0bc73',800);
  text(ctx,'POSITION',250,89,7,'#96aa9e',700);
  ctx.fillStyle='rgba(240,221,183,.14)';ctx.fillRect(357,26,1,58);
  text(ctx,'LAP',391,40,9,'#a9b7a5',700);
  text(ctx,`0${Math.min(3,state.player.lap+1)}  /  03`,391,69,23,'#f4ead5',800);
  text(ctx,'SUNSET COAST GP',391,90,7,'#96aa9e',700);
  ctx.fillStyle='rgba(240,221,183,.14)';ctx.fillRect(537,26,1,58);
  text(ctx,'SPEED',575,37,8,'#a9b7a5',700);
  const speed=Math.round(state.player.speed*0.93);
  text(ctx,String(speed).padStart(3,'0'),571,72,39,state.player.offTrack?'#ee9a65':'#f7e9cc',800,'left','Arial Black,Arial,sans-serif');
  text(ctx,'KM/H',651,80,8,'#a9b7a5',700);
  ctx.fillStyle='rgba(240,221,183,.14)';ctx.fillRect(708,26,1,58);
  text(ctx,'RACE TIME',745,39,8,'#a9b7a5',700);
  text(ctx,timecode(state.raceTimer),745,70,23,'#f1e6cf',700,'left','monospace');
  text(ctx,'BEST LAP',745,90,7,'#96aa9e',700);
  text(ctx,state.bestLap===null?'— — : — — . — —':timecode(state.bestLap),806,90,8,'#f0bc73',700);
  ctx.fillStyle='rgba(240,221,183,.14)';ctx.fillRect(1003,26,1,58);
  text(ctx,state.player.checkpointStage<2?'CHECKPOINT':'FINISH LINE',1030,42,8,'#a9b7a5',700);
  const gateProgress=state.player.checkpointStage===0?.12:state.player.checkpointStage===1?.52:.89;
  roundRect(ctx,1030,61,215,7,4);ctx.fillStyle='rgba(230,235,210,.15)';ctx.fill();
  roundRect(ctx,1030,61,215*gateProgress,7,4);ctx.fillStyle='#e69568';ctx.fill();
  text(ctx,'M  SOUND',1032,88,7,'#a5b39f',700);
  addButton(state,'mute',1210,12,54,28);
  panel(ctx,1209,19,45,25,.42);text(ctx,state.muted?'OFF':'ON',1231,31,8,state.muted?'#d17a69':'#8ac9ad',800,'center');
  ctx.fillStyle='rgba(232,215,182,.08)';ctx.fillRect(0,108,1280,2);
}

function drawStandings(ctx,state) {
  panel(ctx,22,129,190,229,.82);
  text(ctx,'ROAD ORDER',37,151,9,'#f0dfbe',800);
  text(ctx,'DRIVER',77,173,7,'#91a59a',700);
  text(ctx,'LAP',173,173,7,'#91a59a',700,'right');
  const rows=state.standings;
  rows.forEach((car,index)=>{
    const y=196+index*19;
    if(car.player){roundRect(ctx,31,y-9,170,18,5);ctx.fillStyle='rgba(241,187,104,.14)';ctx.fill();}
    ctx.beginPath();ctx.arc(42,y,3,0,Math.PI*2);ctx.fillStyle=car.color;ctx.fill();
    text(ctx,String(index+1).padStart(2,'0'),57,y,8,car.player?'#f2bc73':'#95a69c',800);
    text(ctx,car.name,71,y,7,car.player?'#f2e4c7':'#cad3c0',car.player?800:600);
    text(ctx,String(Math.min(car.lap,3)),181,y,8,'#b7c0ae',700,'right');
  });
}

function drawMap(ctx,state) {
  const x=22,y=575,w=190,h=151;panel(ctx,x,y,w,h,.84);
  text(ctx,'CIRCUIT MAP',x+14,y+16,8,'#eee0c3',800);
  text(ctx,'COAST / 2.84 KM',x+w-13,y+16,6,'#95aa9c',700,'right');
  const map={x:x+14,y:y+34,w:w-28,h:h-48},points=getCenterline();
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.min(map.w/(maxX-minX),map.h/(maxY-minY));
  const dx=map.x+(map.w-(maxX-minX)*scale)/2-minX*scale;
  const dy=map.y+(map.h-(maxY-minY)*scale)/2-minY*scale;
  ctx.beginPath();ctx.moveTo(points[0].x*scale+dx,points[0].y*scale+dy);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x*scale+dx,points[i].y*scale+dy);
  ctx.closePath();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='rgba(222,207,174,.38)';ctx.lineWidth=6;ctx.stroke();
  ctx.strokeStyle='#e8a26e';ctx.lineWidth=1.5;ctx.stroke();
  for(const car of state.racers){
    if(car.player)continue;
    const px=car.x*scale+dx,py=car.y*scale+dy;
    ctx.fillStyle=car.color;ctx.beginPath();ctx.arc(px,py,1.4,0,Math.PI*2);ctx.fill();
  }
  const px=state.player.x*scale+dx,py=state.player.y*scale+dy;
  ctx.fillStyle='#fff1c8';ctx.beginPath();ctx.arc(px,py,3.2,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(255,238,193,.6)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(px,py,5.5,0,Math.PI*2);ctx.stroke();
  const start=getPose(START_DISTANCE);ctx.fillStyle='#f3cb7e';ctx.beginPath();ctx.arc(start.x*scale+dx,start.y*scale+dy,2.5,0,Math.PI*2);ctx.fill();
}

function drawFooter(ctx,state) {
  const gradient=ctx.createLinearGradient(0,753,0,800);
  gradient.addColorStop(0,'rgba(19,43,44,.2)');gradient.addColorStop(1,'rgba(13,33,39,.96)');
  ctx.fillStyle=gradient;ctx.fillRect(0,752,1280,48);
  ctx.fillStyle='rgba(232,215,182,.12)';ctx.fillRect(0,752,1280,1);
  text(ctx,'↑ / W  ACCELERATE',26,777,8,'#cbd1bc',700);
  text(ctx,'↓ / S  BRAKE',187,777,8,'#cbd1bc',700);
  text(ctx,'← → / A D  STEER',320,777,8,'#cbd1bc',700);
  text(ctx,'SPACE  HANDBRAKE',480,777,8,'#cbd1bc',700);
  text(ctx,'R  RESET',652,777,8,'#cbd1bc',700);
  text(ctx,'P / ESC  PAUSE',750,777,8,'#cbd1bc',700);
  text(ctx,'M  MUTE',901,777,8,'#cbd1bc',700);
  text(ctx,'F  FULLSCREEN',974,777,8,'#cbd1bc',700);
  ctx.fillStyle='#da9870';ctx.beginPath();ctx.arc(1087,777,3,0,Math.PI*2);ctx.fill();
  text(ctx,'CLIFFSIDE   ·   CHECKPOINTS  2',1100,777,8,'#a5b1a1',700);
}

function drawBadge(ctx,label,x,y,color='#e9946e') {
  ctx.font='700 8px Arial,sans-serif';const width=ctx.measureText(label).width+18;
  roundRect(ctx,x,y,width,22,11);ctx.fillStyle='rgba(233,220,190,.09)';ctx.fill();
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x+9,y+11,2.5,0,Math.PI*2);ctx.fill();
  text(ctx,label,x+17,y+11,8,'#e3d9bd',700);return width;
}

function drawMenu(ctx,state) {
  ctx.fillStyle='rgba(7,25,30,.25)';ctx.fillRect(0,112,1280,640);
  const x=340,y=175,w=600,h=454;
  panel(ctx,x,y,w,h,.94);
  ctx.fillStyle='#e79069';roundRect(ctx,x+29,y+30,5,77,2);ctx.fill();
  text(ctx,'COASTAL GRAND TOUR  /  01',x+51,y+45,9,'#eac789',800);
  text(ctx,'SUNSET',x+45,y+114,42,'#f3e4c7',900,'left','Arial Black,Arial,sans-serif');
  text(ctx,'COAST',x+45,y+159,42,'#eea06d',900,'left','Arial Black,Arial,sans-serif');
  text(ctx,'A narrow strip of asphalt between sky and sea.',x+47,y+191,11,'#b4c2ad',500);
  drawBadge(ctx,'8 DISTINCT CARS',x+47,y+215,'#efb56f');
  drawBadge(ctx,'3-LAP GP',x+191,y+215,'#8cc4af');
  drawBadge(ctx,'HARBOR BRIDGE',x+292,y+215,'#9ec2d0');
  roundRect(ctx,x+45,y+260,509,66,9);ctx.fillStyle='rgba(219,225,197,.07)';ctx.fill();
  text(ctx,'ARROWS / WASD',x+62,y+281,8,'#e9d5b2',800);
  text(ctx,'DRIVE',x+62,y+303,8,'#96aa9b',600);
  text(ctx,'SPACE',x+195,y+281,8,'#e9d5b2',800);
  text(ctx,'HANDBRAKE',x+195,y+303,8,'#96aa9b',600);
  text(ctx,'P / ESC',x+344,y+281,8,'#e9d5b2',800);
  text(ctx,'PAUSE',x+344,y+303,8,'#96aa9b',600);
  text(ctx,'R  RESET TO ROAD',x+477,y+292,7,'#96aa9b',700,'center');
  const bx=x+45,by=y+355,bw=333,bh=60;
  roundRect(ctx,bx,by,bw,bh,9);ctx.fillStyle='#ed9e6a';ctx.fill();
  text(ctx,'TAKE THE GRID',bx+bw/2,by+30,13,'#182e31',900,'center');addButton(state,'start',bx,by,bw,bh);
  text(ctx,'M / SOUND',x+427,y+383,8,'#a8b6a5',700,'center');
  text(ctx,'MUTE',x+427,y+401,7,'#879d91',700,'center');
  addButton(state,'mute',x+382,y+359,94,57);
  text(ctx,'COAST ROAD  /  2.84 KM',x+45,y+437,8,'#9eb1a0',700);
}

function drawLight(ctx,x,y,on,label) {
  ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle=on?'#f25e4f':'#374b49';ctx.fill();
  if(on){ctx.shadowColor='#f25e4f';ctx.shadowBlur=16;}ctx.strokeStyle='rgba(255,230,190,.28)';ctx.lineWidth=1;ctx.stroke();ctx.shadowBlur=0;
  text(ctx,label,x,y,9,on?'#fff2d4':'#9ca991',900,'center');
}
function drawCountdown(ctx,state) {
  ctx.fillStyle='rgba(12,28,30,.24)';ctx.fillRect(0,112,1280,640);
  const centerX=640,centerY=388;
  roundRect(ctx,centerX-157,centerY-108,314,216,18);ctx.fillStyle='rgba(16,37,39,.9)';ctx.fill();
  ctx.strokeStyle='rgba(244,218,178,.18)';ctx.stroke();
  text(ctx,'GRID LIGHTS',centerX,centerY-70,10,'#decda9',800,'center');
  const count=Math.max(0,Math.ceil(state.countdown));
  for(let i=0;i<3;i++)drawLight(ctx,centerX-59+i*59,centerY-26,i<4-count,String(i+1));
  if(count<=0)drawLight(ctx,centerX,centerY-26,true,'GO');
  text(ctx,count>0?`ROLLING START IN ${count}`:'GREEN FLAG — GO!',centerX,centerY+35,12,count>0?'#f1c47a':'#8bd2a5',900,'center');
  text(ctx,'BUILD SPEED  ·  FIND THE BRAKING POINT',centerX,centerY+67,8,'#a9b8a7',700,'center');
}

function drawPause(ctx,state) {
  ctx.fillStyle='rgba(10,24,29,.66)';ctx.fillRect(0,112,1280,640);
  const x=440,y=266,w=400,h=276;panel(ctx,x,y,w,h,.97);
  text(ctx,'RACE ON HOLD',x+w/2,y+57,10,'#e7be7e',800,'center');
  text(ctx,'Catch your breath.',x+w/2,y+104,27,'#efe3c8',800,'center','Georgia,serif');
  text(ctx,'THE ROAD WILL STILL BE THERE.',x+w/2,y+148,8,'#a4b2a3',700,'center');
  roundRect(ctx,x+55,y+184,w-110,49,8);ctx.fillStyle='#ec9d68';ctx.fill();
  text(ctx,'BACK TO THE RACE',x+w/2,y+208,11,'#203638',900,'center');addButton(state,'resume',x+55,y+184,w-110,49);
  text(ctx,'P  /  ESC',x+w/2,y+252,7,'#99aa9d',700,'center');
}

function drawResults(ctx,state) {
  ctx.fillStyle='rgba(10,24,28,.72)';ctx.fillRect(0,112,1280,640);
  const x=349,y=138,w=582,h=526;panel(ctx,x,y,w,h,.97);
  text(ctx,'CHEQUERED FLAG  /  SUNSET COAST',x+39,y+38,9,'#e9c57f',800);
  text(ctx,state.player.finishTime===null?'RACE COMPLETE':'YOU MADE THE FLAG',x+38,y+86,27,'#f1e5cb',850,'left','Georgia,serif');
  text(ctx,'FINAL ORDER',x+40,y+126,8,'#9caf9e',800);
  for(let i=0;i<8;i++){
    const car=state.standings[i],ry=y+160+i*30;
    if(car.player){roundRect(ctx,x+28,ry-13,w-56,26,6);ctx.fillStyle='rgba(240,185,109,.15)';ctx.fill();}
    ctx.beginPath();ctx.arc(x+48,ry,4,0,Math.PI*2);ctx.fillStyle=car.color;ctx.fill();
    text(ctx,String(i+1).padStart(2,'0'),x+65,ry,9,i===0?'#f5c97e':'#afbcaa',800);
    text(ctx,car.name,x+96,ry,9,car.player?'#f3e3c0':'#d7ddca',car.player?800:600);
    text(ctx,car.lapTimes.length?timecode(car.lapTimes.at(-1)):'— — : — —',x+w-42,ry,8,'#c2c8b5',700,'right','monospace');
  }
  const fastest=state.fastestLap??state.bestLap;
  text(ctx,'FASTEST LAP',x+41,y+421,7,'#98aa9c',800);
  text(ctx,fastest===null?'— — : — —':timecode(fastest),x+41,y+444,14,'#f0bd76',800,'left','monospace');
  text(ctx,'LAP TIMES',x+228,y+421,7,'#98aa9c',800);
  text(ctx,state.player.lapTimes.map(timecode).join('   ')||'— — : — —',x+228,y+444,9,'#d7ddc8',700,'left','monospace');
  const bx=x+39,by=y+474,bw=237,bh=39;
  roundRect(ctx,bx,by,bw,bh,8);ctx.fillStyle='#ed9e6a';ctx.fill();
  text(ctx,'RACE AGAIN',bx+bw/2,by+20,9,'#1c3334',900,'center');addButton(state,'restart',bx,by,bw,bh);
  roundRect(ctx,x+305,by,bw,bh,8);ctx.fillStyle='rgba(220,226,197,.1)';ctx.fill();
  text(ctx,'BACK TO GRID',x+305+bw/2,by+20,9,'#e1dec7',800,'center');addButton(state,'menu',x+305,by,bw,bh);
}

export function drawHud(ctx,state) {
  state.uiRects=[];
  if(state.mode!=='menu')drawHeader(ctx,state);
  if(state.mode==='racing'||state.mode==='countdown') {drawStandings(ctx,state);drawMap(ctx,state);drawFooter(ctx,state);}
  if(state.mode==='menu')drawMenu(ctx,state);
  else if(state.mode==='countdown')drawCountdown(ctx,state);
  else if(state.mode==='paused')drawPause(ctx,state);
  else if(state.mode==='results')drawResults(ctx,state);
}

export { timecode };
