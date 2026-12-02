import { TRACK_LENGTH, TRACK_WIDTH, WORLD, START_DISTANCE, getCenterline, getPose, wrappedTrackDistance } from './track.js';

const landPalette=['#356a53','#2d644e','#39735a','#48805d'];
const ornamentSeeds=Array.from({length:124},(_,i)=>({
  x:((i*137.508+41)%1240)+20,
  y:((i*83.713+17)%690)+35,
  r:4+((i*31)%7),
  hue:i%landPalette.length
}));

function roundRect(ctx,x,y,w,h,r) {
  r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}

function drawIsland(ctx,points,fill,stroke='rgba(182,196,130,.22)',width=2) {
  ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();
}

function drawCoast(ctx,time) {
  const ocean=ctx.createLinearGradient(0,0,1280,800);
  ocean.addColorStop(0,'#145166');ocean.addColorStop(.45,'#0e4156');ocean.addColorStop(1,'#082e44');
  ctx.fillStyle=ocean;ctx.fillRect(0,0,WORLD.width,WORLD.height);
  for(let i=0;i<80;i++) {
    const x=(i*83+23)%1270, y=(i*127+45)%800;
    ctx.beginPath();ctx.ellipse(x,y,12+(i%5)*4,1.2,Math.sin(i*8)*.04,0,Math.PI*2);
    ctx.strokeStyle=`rgba(124,208,203,${.035+(i%3)*.014})`;ctx.lineWidth=1;ctx.stroke();
  }
  drawIsland(ctx,[[-50,-25],[1320,-25],[1320,150],[1250,186],[1190,218],[1224,288],[1243,362],[1215,464],[1167,516],[1100,548],[1050,583],[1000,594],[960,588],[910,595],[860,599],[798,595],[750,605],[680,596],[615,596],[560,588],[492,586],[430,578],[370,570],[310,557],[250,550],[185,557],[120,576],[-30,604]],'#355f4d');
  drawIsland(ctx,[[-70,38],[60,40],[146,96],[184,177],[176,238],[119,272],[44,266],[-70,235]],'#406e52','rgba(185,201,139,.28)',2);
  drawIsland(ctx,[[80,626],[178,596],[258,598],[314,626],[367,671],[399,741],[364,828],[66,828]],'#315f4c');
  drawIsland(ctx,[[1082,610],[1170,568],[1266,574],[1326,648],[1326,823],[1154,825],[1087,760]],'#345b4b');
  for(let i=0;i<16;i++) {
    const x=1110+i*10,y=606+Math.sin(i*.42)*14;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+21,y-13);ctx.lineTo(x+7,y+4);
    ctx.strokeStyle='rgba(215,190,142,.15)';ctx.lineWidth=1;ctx.stroke();
  }
  // Elevation rings make the northern headland read as a raised cliff shelf.
  for(let ring=0;ring<4;ring++) {
    ctx.beginPath();ctx.ellipse(809-ring*6,202+ring*7,178-ring*15,45-ring*4,-.08,Math.PI*1.05,Math.PI*1.95);
    ctx.strokeStyle=`rgba(184,190,126,${.18-ring*.026})`;ctx.lineWidth=2;ctx.stroke();
  }
  const sunGlow=ctx.createRadialGradient(340,185,15,340,185,310);
  sunGlow.addColorStop(0,'rgba(246,172,110,.17)');sunGlow.addColorStop(1,'rgba(246,172,110,0)');
  ctx.fillStyle=sunGlow;ctx.fillRect(0,0,710,500);
  for(const shrub of ornamentSeeds) {
    const pose=nearestRoad(shrub.x,shrub.y);
    if(pose.distance<72 || (shrub.y>590&&shrub.x<1030) || (shrub.x<220&&shrub.y>560))continue;
    ctx.fillStyle='rgba(11,38,41,.19)';ctx.beginPath();ctx.ellipse(shrub.x+4,shrub.y+7,shrub.r*1.2,shrub.r*.7,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=landPalette[shrub.hue];ctx.beginPath();ctx.arc(shrub.x,shrub.y,shrub.r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(190,193,122,.35)';ctx.beginPath();ctx.arc(shrub.x-shrub.r*.25,shrub.y-shrub.r*.3,shrub.r*.45,0,Math.PI*2);ctx.fill();
  }
  drawLighthouse(ctx,148,153,time);
}

function nearestRoad(x,y) {
  // Decorative vegetation is deterministic; the conservative filter keeps the road clear.
  let best=1e9;
  for(const p of getCenterline())best=Math.min(best,Math.hypot(x-p.x,y-p.y));
  return {distance:best};
}

function drawLighthouse(ctx,x,y,time) {
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(3,23,30,.35)';ctx.beginPath();ctx.ellipse(7,26,20,8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e8dec2';ctx.beginPath();ctx.moveTo(-9,19);ctx.lineTo(-5,-8);ctx.lineTo(5,-8);ctx.lineTo(10,19);ctx.closePath();ctx.fill();
  ctx.fillStyle='#d86b55';ctx.fillRect(-6,-3,12,4);ctx.fillRect(-8,8,15,4);
  ctx.fillStyle='#2b454b';ctx.fillRect(-8,-13,17,7);ctx.fillStyle='#f5cf7d';ctx.fillRect(-6,-12,13,4);
  const beam=ctx.createRadialGradient(0,-10,4,0,-10,62);
  beam.addColorStop(0,`rgba(255,228,164,${.12+.04*Math.sin(time*1.4)})`);beam.addColorStop(1,'rgba(255,228,164,0)');
  ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(0,-10);ctx.arc(0,-10,63,-.6,.6);ctx.closePath();ctx.fill();
  ctx.restore();
}

function drawRoadPath(ctx,lineWidth,color) {
  const points=getCenterline();ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
  ctx.closePath();ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.stroke();
}

function drawRoad(ctx) {
  ctx.save();ctx.shadowColor='rgba(0,15,24,.45)';ctx.shadowBlur=20;ctx.shadowOffsetY=11;
  drawRoadPath(ctx,TRACK_WIDTH+38,'#213d3d');ctx.restore();
  drawRoadPath(ctx,TRACK_WIDTH+20,'#c9a777');
  drawRoadPath(ctx,TRACK_WIDTH+12,'#e0c094');
  drawRoadPath(ctx,TRACK_WIDTH,'#424c4b');
  drawRoadPath(ctx,TRACK_WIDTH-6,'#4b5551');
  drawRoadPath(ctx,2,'rgba(232,223,190,.26)');
  const points=getCenterline();
  ctx.save();ctx.lineCap='round';ctx.setLineDash([3,22]);ctx.lineDashOffset=-3;
  ctx.strokeStyle='rgba(235,224,194,.57)';ctx.lineWidth=2.4;drawRoadPath(ctx,2,'rgba(235,224,194,.43)');
  ctx.restore();
  ctx.save();ctx.lineCap='round';ctx.setLineDash([11,16]);ctx.lineDashOffset=0;
  ctx.strokeStyle='rgba(241,220,172,.56)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);ctx.closePath();ctx.stroke();ctx.restore();
  // Repeating low rumble strips outside the asphalt, especially visible through S-curves.
  for(let s=210;s<TRACK_LENGTH;s+=145) {
    const p=getPose(s);
    for(const side of [-1,1]) {
      const x=p.centerX+p.normalX*side*(TRACK_WIDTH/2+6),y=p.centerY+p.normalY*side*(TRACK_WIDTH/2+6);
      ctx.save();ctx.translate(x,y);ctx.rotate(p.heading+Math.PI/2);
      ctx.fillStyle=Math.floor(s/145)%2?'#f1d39a':'#cc705d';ctx.fillRect(-10,-3,20,6);ctx.restore();
    }
  }
}

function drawBridge(ctx) {
  for(let s=50;s<790;s+=24) {
    const p=getPose(s);
    ctx.save();ctx.translate(p.centerX,p.centerY);ctx.rotate(p.heading+Math.PI/2);
    ctx.strokeStyle='rgba(30,43,41,.67)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-TRACK_WIDTH/2-18,0);ctx.lineTo(TRACK_WIDTH/2+18,0);ctx.stroke();
    ctx.strokeStyle=(Math.floor(s/24)%2?'rgba(244,207,143,.60)':'rgba(122,83,57,.58)');ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-TRACK_WIDTH/2-9,1);ctx.lineTo(TRACK_WIDTH/2+9,1);ctx.stroke();
    if(Math.floor(s/24)%3===0) {
      ctx.fillStyle='#273d3d';ctx.fillRect(-TRACK_WIDTH/2-17,-2,4,5);ctx.fillRect(TRACK_WIDTH/2+13,-2,4,5);
    }
    ctx.restore();
  }
  for(const side of [-1,1]) {
    ctx.beginPath();
    for(let s=32;s<=810;s+=18) {
      const p=getPose(s,side*(TRACK_WIDTH/2+12));
      if(s===32)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);
    }
    ctx.strokeStyle='rgba(236,196,130,.82)';ctx.lineWidth=3;ctx.stroke();
  }
  ctx.save();ctx.translate(628,722);ctx.rotate(-.02);
  ctx.font='700 10px Arial,sans-serif';ctx.letterSpacing='2px';ctx.textAlign='center';
  ctx.fillStyle='rgba(195,223,204,.61)';ctx.fillText('PELAGIC SPAN   ·   420 M',0,0);ctx.restore();
}

function drawGate(ctx,distance,color,label) {
  const p=getPose(distance);
  ctx.save();ctx.translate(p.centerX,p.centerY);ctx.rotate(p.heading+Math.PI/2);
  ctx.shadowColor=color;ctx.shadowBlur=13;
  ctx.fillStyle=color;ctx.fillRect(-TRACK_WIDTH/2-6,-3,7,6);ctx.fillRect(TRACK_WIDTH/2-1,-3,7,6);
  ctx.shadowBlur=0;ctx.font='700 9px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';
  ctx.fillStyle=color;ctx.fillText(label,0,-TRACK_WIDTH/2-8);ctx.restore();
}

function drawFinishLine(ctx) {
  const p=getPose(START_DISTANCE);
  ctx.save();ctx.translate(p.centerX,p.centerY);ctx.rotate(p.heading+Math.PI/2);
  const size=10,cols=10,rows=2;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++) {
    ctx.fillStyle=(c+r)%2?'#efddbd':'#293636';
    ctx.fillRect(-TRACK_WIDTH/2+c*size,-size+r*size,size,size);
  }
  ctx.strokeStyle='rgba(255,228,168,.6)';ctx.lineWidth=1;ctx.strokeRect(-TRACK_WIDTH/2,-size,cols*size,rows*size);
  ctx.restore();
}

export function drawTrack(ctx,time,checkpointStage=0) {
  drawCoast(ctx,time);drawRoad(ctx);drawBridge(ctx);
  drawGate(ctx,wrappedTrackDistance(START_DISTANCE+TRACK_LENGTH*.31),checkpointStage<1?'#f2c36f':'#7ac8b5','CHECKPOINT 1');
  drawGate(ctx,wrappedTrackDistance(START_DISTANCE+TRACK_LENGTH*.68),checkpointStage<2?'#f2c36f':'#7ac8b5','CHECKPOINT 2');
  drawFinishLine(ctx);
  // Hairpin and elevation callouts sit in clear pockets of terrain.
  ctx.save();ctx.translate(1040,145);ctx.rotate(-.11);
  ctx.fillStyle='rgba(17,43,43,.74)';roundRect(ctx,-48,-13,96,27,8);ctx.fill();
  ctx.font='700 9px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e6d2a8';ctx.fillText('NORTH HEADLAND',0,0);ctx.restore();
  ctx.save();ctx.translate(692,616);ctx.rotate(-.04);ctx.fillStyle='rgba(17,43,43,.66)';roundRect(ctx,-40,-11,80,22,7);ctx.fill();
  ctx.font='700 8px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#d9bd90';ctx.fillText('S-CURVE',0,0);ctx.restore();
}

function carBodyPath(ctx,style) {
  ctx.beginPath();
  if(style==='formula') {
    ctx.moveTo(20,0);ctx.lineTo(11,-4);ctx.lineTo(4,-4);ctx.lineTo(0,-7);ctx.lineTo(-10,-6);ctx.lineTo(-14,-3);ctx.lineTo(-18,-3);ctx.lineTo(-19,3);ctx.lineTo(-14,3);ctx.lineTo(-10,6);ctx.lineTo(0,7);ctx.lineTo(4,4);ctx.lineTo(11,4);ctx.closePath();return;
  }
  if(style==='van') {
    ctx.moveTo(16,-7);ctx.lineTo(13,-10);ctx.lineTo(-13,-10);ctx.lineTo(-16,-7);ctx.lineTo(-16,7);ctx.lineTo(-13,10);ctx.lineTo(13,10);ctx.lineTo(16,7);ctx.closePath();return;
  }
  if(style==='pickup') {
    ctx.moveTo(16,-7);ctx.lineTo(12,-10);ctx.lineTo(2,-10);ctx.lineTo(-2,-7);ctx.lineTo(-3,-5);ctx.lineTo(-13,-5);ctx.lineTo(-15,-7);ctx.lineTo(-17,-7);ctx.lineTo(-17,7);ctx.lineTo(-14,7);ctx.lineTo(-13,5);ctx.lineTo(-3,5);ctx.lineTo(1,9);ctx.lineTo(12,9);ctx.lineTo(16,6);ctx.closePath();return;
  }
  if(style==='wagon') {
    ctx.moveTo(18,0);ctx.lineTo(13,-8);ctx.lineTo(6,-10);ctx.lineTo(-12,-10);ctx.lineTo(-17,-7);ctx.lineTo(-18,7);ctx.lineTo(-12,10);ctx.lineTo(7,10);ctx.lineTo(15,7);ctx.closePath();return;
  }
  if(style==='hatch') {
    ctx.moveTo(17,0);ctx.lineTo(12,-8);ctx.lineTo(4,-10);ctx.lineTo(-9,-10);ctx.lineTo(-15,-7);ctx.lineTo(-16,7);ctx.lineTo(-10,10);ctx.lineTo(6,10);ctx.lineTo(14,7);ctx.closePath();return;
  }
  if(style==='roadster') {
    ctx.moveTo(19,0);ctx.lineTo(13,-7);ctx.lineTo(5,-9);ctx.lineTo(-10,-8);ctx.lineTo(-16,-5);ctx.lineTo(-17,5);ctx.lineTo(-10,8);ctx.lineTo(8,9);ctx.lineTo(15,6);ctx.closePath();return;
  }
  if(style==='rally') {
    ctx.moveTo(20,0);ctx.lineTo(12,-7);ctx.lineTo(4,-10);ctx.lineTo(-9,-9);ctx.lineTo(-15,-6);ctx.lineTo(-18,-2);ctx.lineTo(-17,5);ctx.lineTo(-9,9);ctx.lineTo(6,10);ctx.lineTo(14,7);ctx.closePath();return;
  }
  ctx.moveTo(20,0);ctx.lineTo(13,-6);ctx.lineTo(7,-9);ctx.lineTo(-8,-8);ctx.lineTo(-15,-4);ctx.lineTo(-17,0);ctx.lineTo(-15,4);ctx.lineTo(-8,8);ctx.lineTo(7,9);ctx.lineTo(14,6);ctx.closePath();
}

export function drawCar(ctx,car,options={}) {
  const player=car.player,ghost=options.ghost??false;
  ctx.save();ctx.translate(car.x,car.y);ctx.rotate(car.heading);
  ctx.fillStyle='rgba(3,16,20,.34)';ctx.beginPath();ctx.ellipse(-1,5,22,11,0,0,Math.PI*2);ctx.fill();
  const wheelColor='#1f292a';
  if(car.style==='formula') {
    ctx.fillStyle=wheelColor;ctx.fillRect(-12,-13,8,7);ctx.fillRect(-12,6,8,7);ctx.fillRect(9,-12,7,6);ctx.fillRect(9,6,7,6);
  } else {
    ctx.fillStyle=wheelColor;ctx.fillRect(-11,-11,8,4);ctx.fillRect(-11,7,8,4);ctx.fillRect(9,-11,7,4);ctx.fillRect(9,7,7,4);
  }
  ctx.globalAlpha=ghost?.72:1;
  carBodyPath(ctx,car.style);ctx.fillStyle=car.color;ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=player?'#fff0bd':'#222b2a';ctx.stroke();
  ctx.beginPath();ctx.moveTo(11,-5);ctx.lineTo(6,-7);ctx.lineTo(-6,-6);ctx.lineTo(-11,-3);ctx.lineTo(-11,3);ctx.lineTo(-5,6);ctx.lineTo(7,6);ctx.lineTo(12,3);ctx.closePath();
  ctx.fillStyle=car.style==='formula'?'#283d43':'#243b40';ctx.fill();ctx.strokeStyle='rgba(245,232,199,.64)';ctx.lineWidth=.7;ctx.stroke();
  ctx.fillStyle='rgba(222,242,231,.75)';ctx.beginPath();ctx.moveTo(9,-4);ctx.lineTo(5,-5);ctx.lineTo(-1,-4);ctx.lineTo(-1,4);ctx.lineTo(6,4);ctx.lineTo(10,2);ctx.closePath();ctx.fill();
  ctx.fillStyle=car.trim;ctx.fillRect(13,-1.1,3,2.2);
  ctx.fillStyle='#f7815d';ctx.fillRect(-16,-5,2,3);ctx.fillRect(-16,2,2,3);
  if(car.style==='pickup'){ctx.strokeStyle='rgba(58,40,31,.55)';ctx.lineWidth=1;ctx.strokeRect(-13,-4,8,8);}
  if(car.style==='formula'){ctx.fillStyle=car.trim;ctx.fillRect(-17,-10,5,20);ctx.fillRect(14,-10,4,20);}
  if(car.style==='rally'||car.style==='coupe'){
    ctx.fillStyle=car.trim;ctx.fillRect(-15,-7,2,14);
    if(car.style==='rally'){ctx.fillRect(-19,-9,4,18);ctx.fillRect(9,-10,4,20);}
  }
  ctx.font='900 7px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=player?'#263b39':'#eff2d7';ctx.fillText(car.number,1,0);
  ctx.restore();
  if(player) {
    ctx.save();ctx.translate(car.x,car.y);ctx.fillStyle='#fff1c4';ctx.beginPath();ctx.moveTo(0,-23);ctx.lineTo(-4,-31);ctx.lineTo(4,-31);ctx.closePath();ctx.fill();ctx.restore();
  } else if(options.labels) {
    ctx.save();ctx.font='700 7px Arial,sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(16,33,36,.8)';
    ctx.fillText(car.name,car.x+1,car.y-16);ctx.restore();
  }
}

export function drawSkids(ctx,skids) {
  for(const mark of skids) {
    ctx.globalAlpha=clampAlpha(mark.life/3)*.34;ctx.lineCap='round';ctx.lineWidth=2.6;ctx.strokeStyle='#19201f';
    ctx.beginPath();ctx.moveTo(mark.x1,mark.y1);ctx.lineTo(mark.x2,mark.y2);ctx.stroke();
  }
  ctx.globalAlpha=1;
}
function clampAlpha(v){return Math.max(0,Math.min(1,v));}

export function drawSpeedLines(ctx,car,time) {
  if(car.speed<205)return;
  const strength=Math.min(1,(car.speed-205)/95);
  ctx.save();ctx.globalAlpha=.10*strength;
  const backX=-Math.cos(car.heading),backY=-Math.sin(car.heading);
  for(let i=0;i<5;i++) {
    const side=(i-2)*24,startX=car.x+backX*(35+i*8)-Math.sin(car.heading)*side;
    const startY=car.y+backY*(35+i*8)+Math.cos(car.heading)*side;
    ctx.strokeStyle=i%2?'#b7e0d4':'#ffe3a9';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(startX,startY);
    ctx.lineTo(startX+backX*(24+(i%3)*11),startY+backY*(24+(i%3)*11));ctx.stroke();
  }
  ctx.restore();
}

export function drawWorldLabels(ctx) {
  ctx.save();ctx.fillStyle='rgba(242,214,170,.62)';ctx.font='700 9px Arial,sans-serif';ctx.textAlign='left';ctx.letterSpacing='1.6px';
  ctx.fillText('THE SUNSET COAST',62,448);ctx.restore();
}
