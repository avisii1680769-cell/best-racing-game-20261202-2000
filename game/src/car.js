import { TRACK_LENGTH, TRACK_WIDTH, START_DISTANCE, getPose, projectToTrack } from './track.js';

export const ROSTER = [
  { id: 0, name: 'SUNDOWNER GT', number: '07', color: '#f5bb55', trim: '#fff0bf', style: 'coupe', topSpeed: 306, accel: 148, grip: 1.00, corner: 1.00, player: true },
  { id: 1, name: 'PELAGIC RALLY', number: '12', color: '#f16f58', trim: '#ffe5ca', style: 'rally', topSpeed: 298, accel: 156, grip: 0.94, corner: 1.05 },
  { id: 2, name: 'CITRUS VAN', number: '33', color: '#e9d86c', trim: '#fff8d6', style: 'van', topSpeed: 270, accel: 132, grip: 0.88, corner: 0.91 },
  { id: 3, name: 'BLUE HOUR', number: '24', color: '#55b5c1', trim: '#e4fbff', style: 'hatch', topSpeed: 286, accel: 145, grip: 1.05, corner: 1.02 },
  { id: 4, name: 'TIN FIN', number: '61', color: '#d49365', trim: '#ffedc8', style: 'pickup', topSpeed: 260, accel: 118, grip: 0.85, corner: 0.89 },
  { id: 5, name: 'PINSTRIPE', number: '08', color: '#c4d5d1', trim: '#fff5d5', style: 'formula', topSpeed: 320, accel: 167, grip: 1.08, corner: 1.12 },
  { id: 6, name: 'ORANGE BLOSSOM', number: '46', color: '#ec8f43', trim: '#fff0d8', style: 'wagon', topSpeed: 281, accel: 139, grip: 0.97, corner: 0.98 },
  { id: 7, name: 'NIGHT JET', number: '19', color: '#a99bd3', trim: '#f1eaff', style: 'roadster', topSpeed: 298, accel: 151, grip: 1.02, corner: 1.05 }
];

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function angleDelta(a,b) { return Math.atan2(Math.sin(b-a),Math.cos(b-a)); }

export function createRacers(selected = 0) {
  return ROSTER.map((model,index) => {
    const gridOffset = -36 - index * 29;
    const progress = START_DISTANCE + gridOffset;
    const lane = index%2 ? -13 : 13;
    const pose = getPose(progress,lane);
    return { ...model, player: index===selected, x:pose.x, y:pose.y, vx:0, vy:0,
      heading:pose.heading, progress, gridOffset, raceDistance:0, previousDistance:progress, distance:progress, lane,
      speed:0, lap:0, checkpointStage:0, nextGateIndex:0, lapStartTime:0,
      lapTimes:[], finishTime:null, missedCheckpoints:0, offTrack:false, drifting:false,
      skid:0, pace:0.91+(index*7%10)*0.008, resetCooldown:0, wrongWay:0 };
  });
}

export function integrateCar(car, controls, dt) {
  const oldX=car.x, oldY=car.y;
  const forwardX=Math.cos(car.heading), forwardY=Math.sin(car.heading);
  let forward=car.vx*forwardX+car.vy*forwardY;
  let lateral=-car.vx*forwardY+car.vy*forwardX;
  const speedRatio=clamp(Math.abs(forward)/120,0,1);
  const handbrake=controls.handbrake;
  const steering=controls.steer*2.52*speedRatio*(0.68+0.32/(1+Math.abs(forward)/220));
  car.heading+=steering*dt*(handbrake?1.38:1)*(forward<0?-1:1);
  forward+=controls.throttle*car.accel*dt*(1-Math.max(0,forward/car.topSpeed)*0.48);
  if(controls.brake) forward-=Math.sign(forward)*Math.min(Math.abs(forward),325*controls.brake*dt);
  if(handbrake) forward-=Math.sign(forward)*Math.min(Math.abs(forward),120*dt);
  forward*=Math.exp(-dt*(0.15+(car.offTrack?2.3:0)));
  forward=clamp(forward,-40,car.topSpeed);
  // Reproject old momentum onto the newly rotated body before applying tyre grip.
  const newForwardX=Math.cos(car.heading), newForwardY=Math.sin(car.heading);
  lateral+=Math.sin(angleDelta(car.heading, Math.atan2(car.vy,car.vx)))*Math.hypot(car.vx,car.vy)*Math.abs(steering)*dt;
  const grip=(handbrake?1.1:8.5)*car.grip*(car.offTrack?0.7:1);
  lateral*=Math.exp(-grip*dt);
  car.vx=newForwardX*forward-newForwardY*lateral;
  car.vy=newForwardY*forward+newForwardX*lateral;
  car.x+=car.vx*dt; car.y+=car.vy*dt;
  const projection=projectToTrack(car.x,car.y);
  let delta=projection.distance-((car.distance%TRACK_LENGTH+TRACK_LENGTH)%TRACK_LENGTH);
  if(delta>TRACK_LENGTH/2)delta-=TRACK_LENGTH;
  if(delta<-TRACK_LENGTH/2)delta+=TRACK_LENGTH;
  car.previousDistance=car.progress;
  // A projection may jump across adjacent road segments; never credit such a jump.
  if(Math.abs(delta)<Math.max(14,Math.hypot(car.x-oldX,car.y-oldY)*2+3)) {
    car.progress+=delta; car.raceDistance+=Math.max(0,delta); car.distance+=delta;
  }
  car.lane=projection.lane;
  car.offTrack=Math.abs(car.lane)>TRACK_WIDTH/2-5;
  car.speed=Math.hypot(car.vx,car.vy);
  car.skid=Math.abs(lateral)+Math.abs(steering)*car.speed*0.13;
  car.drifting=car.skid>40 || (handbrake&&car.speed>35);
  car.wrongWay= Math.cos(angleDelta(car.heading,projection.heading))<-.15 && car.speed>25 ? car.wrongWay+dt : 0;
  car.resetCooldown=Math.max(0,car.resetCooldown-dt);
  // Soft cliff barriers permit gravel excursions but cannot be used to shortcut.
  if(Math.abs(car.lane)>TRACK_WIDTH/2+28) {
    const p=getPose(car.distance,Math.sign(car.lane)*(TRACK_WIDTH/2+26));
    car.x=p.x;car.y=p.y;car.vx*=.56;car.vy*=.56;car.skid=85;
  }
}

export function updateRaceGates(car,raceTimer) {
  if(car.finishTime!==null) return [];
  const events=[];
  const old=car.previousDistance, now=car.progress;
  if(now<=old) return events;
  const from=Math.floor((old-START_DISTANCE)/TRACK_LENGTH), to=Math.floor((now-START_DISTANCE)/TRACK_LENGTH);
  for(let turn=from;turn<=to;turn++) {
    for(const [index,fraction] of [.31,.68,1].entries()) {
      const marker=START_DISTANCE+(turn+fraction)*TRACK_LENGTH;
      if(marker<=old||marker>now||marker<=START_DISTANCE)continue;
      if(index<2) {
        if(!car.offTrack&&car.checkpointStage===index) {
          car.checkpointStage++; events.push({type:'checkpoint',index:index+1,car});
        }
      } else {
        if(car.checkpointStage===2&&!car.offTrack) {
          car.lap++; const lapTime=raceTimer-car.lapStartTime;
          car.lapTimes.push(lapTime);car.lapStartTime=raceTimer;
          events.push({type:'lap',lap:car.lap,lapTime,car});
          if(car.lap===3) {car.finishTime=raceTimer;events.push({type:'finish',car});}
        } else {car.missedCheckpoints++;events.push({type:'missed',car});}
        car.checkpointStage=0;
      }
    }
  }
  return events;
}

export function sortedStandings(racers) {
  return [...racers].sort((a,b)=> {
    if(a.finishTime!==null&&b.finishTime!==null)return a.finishTime-b.finishTime;
    if(a.finishTime!==null)return -1;
    if(b.finishTime!==null)return 1;
    return b.raceDistance-a.raceDistance;
  });
}

export function resetPlayerCar(car) {
  const pose=getPose(car.progress,0);
  car.x=pose.x;car.y=pose.y;car.heading=pose.heading;
  car.speed*=.3;car.vx=Math.cos(pose.heading)*car.speed;car.vy=Math.sin(pose.heading)*car.speed;
  car.lane=0;car.offTrack=false;car.wrongWay=0;car.resetCooldown=1;
}

export function resolveCarContacts(racers) {
  const contacts=[];
  for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++) {
    const a=racers[i],b=racers[j];
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    if(d<17&&d>0.01) {
      const nx=dx/d,ny=dy/d,overlap=(17-d)*.5;
      a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
      const closing=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      if(closing>0) {
        const impulse=closing*.56;
        a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
        if(closing>45)contacts.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,player:a.player||b.player});
      }
    }
  }
  return contacts;
}
