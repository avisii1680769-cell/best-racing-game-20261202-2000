import { WORLD, TRACK_LENGTH, getPose } from './track.js';
import { createRacers, integrateCar, updateRaceGates, sortedStandings, resetPlayerCar, resolveCarContacts } from './car.js';
import { planAIControls } from './ai.js';
import { attachInput } from './input.js';
import { AudioEngine } from './audio.js';
import { drawTrack, drawCar, drawSkids, drawSpeedLines, drawWorldLabels } from './render.js';
import { drawHud } from './hud.js';

const canvas=document.querySelector('#race-canvas');
const context=canvas.getContext('2d',{alpha:false,desynchronized:true});
const audio=new AudioEngine();
const state={
  mode:'menu',racers:createRacers(),player:null,standings:[],playerRank:1,
  countdown:3.2,raceTimer:0,simTime:0,bestLap:null,fastestLap:null,
  muted:false,skids:[],skidClock:0,toast:'',toastTimer:0,pauseReturnMode:'racing',
  uiRects:[],manual:false,demo:false,finishClock:null,cameraTrauma:0
};
state.player=state.racers[0];

function refreshStandings(){
  state.standings=sortedStandings(state.racers);
  state.playerRank=state.standings.findIndex(car=>car===state.player)+1;
}

function resize(){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==WORLD.width*dpr||canvas.height!==WORLD.height*dpr){
    canvas.width=WORLD.width*dpr;canvas.height=WORLD.height*dpr;
  }
  context.setTransform(dpr,0,0,dpr,0,0);
  render();
}

function startRace(){
  if(state.mode==='countdown'||state.mode==='racing')return;
  state.racers=createRacers();state.player=state.racers[0];state.raceTimer=0;
  state.countdown=3.2;state.mode='countdown';state.fastestLap=null;
  state.finishClock=null;state.skids.length=0;state.skidClock=0;state.toast='';
  refreshStandings();audio.start();
}

const game={startRace,resize,resume(){state.mode=state.pauseReturnMode||'racing';}};
const input=attachInput(canvas,state,audio,game);

function ageSkids(dt){
  for(let i=state.skids.length-1;i>=0;i--){state.skids[i].life-=dt;if(state.skids[i].life<=0)state.skids.splice(i,1);}
}
function leaveMarks(car){
  const backX=Math.cos(car.heading),backY=Math.sin(car.heading);
  const leftX=-backY,rightX=backY,leftY=backX,rightY=-backX;
  const bx=car.x-backX*12,by=car.y-backY*12;
  for(const sign of [-1,1]){
    const sideX=sign<0?leftX:rightX,sideY=sign<0?leftY:rightY;
    state.skids.push({x1:bx+sideX*6,y1:by+sideY*6,x2:bx+sideX*11,y2:by+sideY*11,life:3.1});
  }
  if(state.skids.length>200)state.skids.splice(0,state.skids.length-200);
}
function reactToEvents(events){
  for(const event of events){
    if(event.car!==state.player)continue;
    if(event.type==='checkpoint'){
      audio.checkpoint();state.toast=`CHECKPOINT ${event.index}  ·  CLEAN LINE`;state.toastTimer=1.35;
    }else if(event.type==='missed'){
      audio.scrape();state.toast='GATE MISSED  ·  COMPLETE A CLEAN LAP';state.toastTimer=2.1;
    }else if(event.type==='lap'){
      audio.beep(690,.15);state.fastestLap=state.fastestLap===null?event.lapTime:Math.min(state.fastestLap,event.lapTime);
      if(state.bestLap===null||event.lapTime<state.bestLap)state.bestLap=event.lapTime;
      state.toast=event.lap<3?`LAP ${event.lap}  ·  ${formatTime(event.lapTime)}`:'LAST LAP COMPLETE';state.toastTimer=1.7;
    }else if(event.type==='finish'){
      audio.beep(1050,.24);state.toast='CHEQUERED FLAG  ·  NICE DRIVE';state.toastTimer=3;
    }
  }
}
function formatTime(t){
  const n=Math.max(0,t||0),m=Math.floor(n/60),s=Math.floor(n%60),ms=Math.floor(n*100%100);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`;
}

function tick(dt){
  state.simTime+=dt;state.toastTimer=Math.max(0,state.toastTimer-dt);
  if(state.mode==='countdown'){
    state.countdown-=dt;
    if(state.countdown<=0){state.countdown=0;state.mode='racing';state.raceTimer=0;audio.beep(1160,.26);}
    return;
  }
  if(state.mode!=='racing')return;
  state.raceTimer+=dt;
  const playerCar=state.player;
  let controls=input.controls();
  if(state.demo&&playerCar.finishTime===null){
    const rival=state.standings.find(car=>car!==playerCar&&car.finishTime===null)||state.racers[1];
    controls=planAIControls(playerCar,rival);
  }
  if(playerCar.finishTime===null){
    integrateCar(playerCar,controls,dt);
    reactToEvents(updateRaceGates(playerCar,state.raceTimer));
  }else{
    playerCar.vx*=Math.exp(-1.2*dt);playerCar.vy*=Math.exp(-1.2*dt);
  }

  const contactEvents=[];
  for(const car of state.racers){
    if(car.player||car.finishTime!==null)continue;
    const aiControl=planAIControls(car,playerCar);
    integrateCar(car,aiControl,dt);
    contactEvents.push(...updateRaceGates(car,state.raceTimer));
  }
  const impacts=resolveCarContacts(state.racers);
  for(const impact of impacts){if(impact.player){audio.scrape();state.cameraTrauma=Math.min(1,state.cameraTrauma+.12);}}
  ageSkids(dt);
  state.skidClock+=dt;
  if((playerCar.drifting||playerCar.offTrack)&&playerCar.speed>58&&state.skidClock>.055){
    leaveMarks(playerCar);state.skidClock=0;
  }
  if(playerCar.offTrack&&playerCar.speed>90&&Math.floor(state.simTime*9)!==Math.floor((state.simTime-dt)*9)){
    state.skids.push({x1:playerCar.x-4,y1:playerCar.y-4,x2:playerCar.x+4,y2:playerCar.y+3,life:.5});
  }
  state.cameraTrauma=Math.max(0,state.cameraTrauma-dt*1.6);
  refreshStandings();
  if(state.racers.every(car=>car.finishTime!==null)){state.mode='results';state.finishClock=state.raceTimer;}
  if(state.raceTimer>145){state.mode='results';state.toast='RACE TIME EXPIRED';}
}

function drawToast(){
  if(state.toastTimer<=0||!state.toast)return;
  const alpha=Math.min(1,state.toastTimer*2);
  context.save();context.globalAlpha=alpha;context.font='800 10px Arial,sans-serif';
  const width=context.measureText(state.toast).width+42;
  roundRect(context,(1280-width)/2,122,width,31,15);
  context.fillStyle='rgba(17,39,41,.89)';context.fill();context.strokeStyle='rgba(232,189,126,.32)';context.lineWidth=1;context.stroke();
  context.fillStyle='#f2d79e';context.textAlign='center';context.textBaseline='middle';context.fillText(state.toast,640,138);context.restore();
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}

function render(){
  context.setTransform(Math.min(2,window.devicePixelRatio||1),0,0,Math.min(2,window.devicePixelRatio||1),0,0);
  context.clearRect(0,0,WORLD.width,WORLD.height);
  drawTrack(context,state.simTime,state.player.checkpointStage);
  drawWorldLabels(context);drawSkids(context,state.skids);
  const cars=[...state.racers].sort((a,b)=>a.y-b.y);
  for(const car of cars)if(!car.player)drawCar(context,car,{labels:false});
  if(state.player.speed>0)drawSpeedLines(context,state.player,state.simTime);
  drawCar(context,state.player,{labels:false});
  if(state.player.drifting&&state.player.speed>80){
    const glow=context.createRadialGradient(state.player.x,state.player.y,2,state.player.x,state.player.y,24);
    glow.addColorStop(0,'rgba(245,204,126,.11)');glow.addColorStop(1,'rgba(245,204,126,0)');
    context.fillStyle=glow;context.beginPath();context.arc(state.player.x,state.player.y,24,0,Math.PI*2);context.fill();
  }
  drawHud(context,state);drawToast();
  audio.update(state.player.speed,state.player.drifting,state.mode==='racing');
}

function advanceTime(ms){
  state.manual=true;
  const steps=Math.min(11000,Math.max(1,Math.ceil(ms/(1000/60))));
  const dt=(ms/1000)/steps;
  for(let i=0;i<steps;i++)tick(dt);
  render();
  return window.render_game_to_text();
}

function renderGameToText(){
  refreshStandings();
  const pose=getPose(state.player.distance,state.player.lane);
  return JSON.stringify({
    coordinateSystem:'world origin top-left; +x right, +y down; car angle radians clockwise',
    mode:state.mode,lap:`${Math.min(3,state.player.lap+1)}/3`,completedLaps:state.player.lap,
    checkpoint:state.player.checkpointStage,position:`${state.playerRank}/8`,raceTime:Number(state.raceTimer.toFixed(2)),
    player:{x:Number(state.player.x.toFixed(1)),y:Number(state.player.y.toFixed(1)),heading:Number(state.player.heading.toFixed(3)),
      speed:Math.round(state.player.speed),kmh:Math.round(state.player.speed*.93),lane:Number(state.player.lane.toFixed(1)),
      distance:Number(state.player.progress.toFixed(1)),raceDistance:Number(state.player.raceDistance.toFixed(1)),
      offTrack:state.player.offTrack,drifting:state.player.drifting,finishTime:state.player.finishTime},
    rivals:state.racers.slice(1).map(car=>({name:car.name,style:car.style,lap:car.lap,finishTime:car.finishTime,
      speed:Math.round(car.speed),distance:Number(car.progress.toFixed(1))})),
    lapTimes:state.player.lapTimes.map(t=>Number(t.toFixed(2))),bestLap:state.bestLap===null?null:Number(state.bestLap.toFixed(2)),
    missedGates:state.player.missedCheckpoints,trackLength:Math.round(TRACK_LENGTH),sound:state.muted?'muted':'on',demo:state.demo,
    pose:{x:Number(pose.x.toFixed(1)),y:Number(pose.y.toFixed(1))}
  });
}

function frame(now){
  if(!state.manual){
    if(frame.last===undefined)frame.last=now;
    let elapsed=Math.min(.12,(now-frame.last)/1000);frame.last=now;frame.accumulator=(frame.accumulator||0)+elapsed;
    const step=1/60;
    while(frame.accumulator>=step){tick(step);frame.accumulator-=step;}
    render();
  }
  requestAnimationFrame(frame);
}

window.render_game_to_text=renderGameToText;
window.advanceTime=advanceTime;
window.__raceControls=input;
window.__raceAudio=audio;
window.addEventListener('beforeunload',()=>audio.destroy());
resize();refreshStandings();requestAnimationFrame(frame);
if(new URLSearchParams(window.location.search).has('demo')){
  state.demo=true;setTimeout(startRace,450);
}
