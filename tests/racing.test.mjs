import assert from 'node:assert/strict';
import { TRACK_LENGTH, START_DISTANCE, getPose, projectToTrack } from '../game/src/track.js';
import * as physics from '../game/src/car.js';

const cases=[];
function test(name,run){cases.push({name,run});}

test('start line is on the open bridge straight', () => {
  const p=getPose(START_DISTANCE);
  assert.ok(p.x>500&&p.x<800&&p.y>640&&p.y<700);
  assert.ok(Math.abs(p.heading)<.2);
});

test('closed track projection is continuous over the finish line', () => {
  for (const distance of [-1, 0, 1, 300, TRACK_LENGTH-1, TRACK_LENGTH+1]) {
    const p = getPose(distance);
    const q = projectToTrack(p.x,p.y);
    const expected=(distance%TRACK_LENGTH+TRACK_LENGTH)%TRACK_LENGTH;
    const delta = Math.abs(q.distance-expected);
    assert.ok(Math.min(delta, TRACK_LENGTH-delta) < 1);
  }
});

test('free steering changes heading and handbrake loses speed', () => {
  const c = physics.createRacers()[0];
  const heading = c.heading;
  for(let i=0;i<60;i++) physics.integrateCar(c,{throttle:1,brake:0,steer:0,handbrake:false},1/60);
  const speed = c.speed;
  physics.integrateCar(c,{throttle:0,brake:0,steer:1,handbrake:true},0.1);
  assert.notEqual(c.heading, heading);
  assert.ok(c.speed < speed);
});

test('crossing finish without ordered checkpoints never awards a lap', () => {
  const c=physics.createRacers()[0];
  c.previousDistance=START_DISTANCE+TRACK_LENGTH-1; c.progress=START_DISTANCE+TRACK_LENGTH+1;
  const events=physics.updateRaceGates(c,20);
  assert.equal(c.lap,0);
  assert.ok(events.some(e=>e.type==='missed'));
});

test('three complete ordered laps produce lap times and a finish', () => {
  const c=physics.createRacers()[0];
  for(let lap=0;lap<3;lap++) {
    for(const f of [.31,.68,1]) {
      const marker=START_DISTANCE+TRACK_LENGTH*(lap+f);
      c.previousDistance=marker-1; c.progress=marker+1; c.offTrack=false;
      physics.updateRaceGates(c,(lap+f)*20);
    }
  }
  assert.equal(c.lap,3); assert.equal(c.lapTimes.length,3); assert.equal(c.finishTime,60);
});

for(const item of cases){item.run();console.log(`ok - ${item.name}`);}
console.log(`${cases.length} behavior checks passed`);
