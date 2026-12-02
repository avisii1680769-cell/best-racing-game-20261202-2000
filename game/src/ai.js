import { getPose } from './track.js';
import { clamp, angleDelta } from './car.js';

// Rivals use the same physical controls as the player: no teleporting or lap scripts.
export function planAIControls(car, player) {
  const lookahead=25+car.speed*.24;
  const lane=Math.sin(car.distance*.003+car.id*2.1)*9+(car.id%2?7:-7);
  const target=getPose(car.distance+lookahead,lane);
  const desired=Math.atan2(target.y-car.y,target.x-car.x);
  const difference=angleDelta(car.heading,desired);
  let tightest=0;
  for(const ahead of [15,40,75,115])tightest=Math.max(tightest,Math.abs(getPose(car.distance+ahead).curvature));
  const curveSpeed=clamp(Math.sqrt(210*car.corner/Math.max(.001,tightest)),80,car.topSpeed);
  const relative=player.raceDistance-car.raceDistance;
  const rubberBand=clamp(relative/1900,-.08,.12);
  const desiredSpeed=Math.min(curveSpeed,car.topSpeed*car.pace)*(1+rubberBand);
  const error=Math.abs(difference);
  const safeTarget=desiredSpeed*(error>.8?.55:1);
  return { throttle:car.speed<safeTarget?1:0, brake:car.speed>safeTarget+7?1:0,
    steer:clamp(difference*2.1,-1,1),handbrake:false };
}
