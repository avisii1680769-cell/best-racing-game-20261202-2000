export const TRACK_WIDTH = 70;
export const START_DISTANCE = 300;
export const WORLD = { width: 1280, height: 800 };

const controlPoints = [
  [340, 653], [580, 680], [820, 670], [1020, 620], [1155, 540],
  [1200, 420], [1180, 290], [1100, 210], [940, 178], [780, 182],
  [630, 215], [535, 270], [515, 330], [550, 375], [625, 375],
  [705, 330], [785, 315], [855, 345], [925, 420], [965, 480],
  [935, 520], [865, 545], [750, 530], [640, 480], [540, 460],
  [445, 470], [370, 520], [315, 585]
];

const samples = [];
const subdivisions = 18;
for (let i = 0; i < controlPoints.length; i++) {
  const p0 = controlPoints[(i - 1 + controlPoints.length) % controlPoints.length];
  const p1 = controlPoints[i];
  const p2 = controlPoints[(i + 1) % controlPoints.length];
  const p3 = controlPoints[(i + 2) % controlPoints.length];
  for (let step = 0; step < subdivisions; step++) {
    const t = step / subdivisions;
    const t2 = t * t;
    const t3 = t2 * t;
    const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2*p0[0] - 5*p1[0] + 4*p2[0] - p3[0]) * t2 + (-p0[0] + 3*p1[0] - 3*p2[0] + p3[0]) * t3);
    const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2*p0[1] - 5*p1[1] + 4*p2[1] - p3[1]) * t2 + (-p0[1] + 3*p1[1] - 3*p2[1] + p3[1]) * t3);
    samples.push({ x, y, s: 0 });
  }
}

let measuredLength = 0;
for (let i = 0; i < samples.length; i++) {
  const current = samples[i];
  const next = samples[(i + 1) % samples.length];
  current.s = measuredLength;
  measuredLength += Math.hypot(next.x - current.x, next.y - current.y);
}
export const TRACK_LENGTH = measuredLength;

function wrapDistance(s) {
  return ((s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
}

function sampleIndexAt(distance) {
  const target = wrapDistance(distance);
  let low = 0;
  let high = samples.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (samples[mid].s < target) low = mid + 1;
    else high = mid;
  }
  return Math.max(0, low - 1);
}

export function getPose(distance, lane = 0) {
  const index = sampleIndexAt(distance);
  const nextIndex = (index + 1) % samples.length;
  const point = samples[index];
  const next = samples[nextIndex];
  let startS = point.s;
  let endS = nextIndex === 0 ? TRACK_LENGTH : next.s;
  if (endS <= startS) endS += TRACK_LENGTH;
  const target = wrapDistance(distance);
  const localDistance = target < startS ? target + TRACK_LENGTH : target;
  const amount = Math.max(0, Math.min(1, (localDistance - startS) / Math.max(0.001, endS - startS)));
  const x = point.x + (next.x - point.x) * amount;
  const y = point.y + (next.y - point.y) * amount;
  const back = samples[(index - 2 + samples.length) % samples.length];
  const ahead = samples[(index + 2) % samples.length];
  const heading = Math.atan2(ahead.y - back.y, ahead.x - back.x);
  const normalX = -Math.sin(heading);
  const normalY = Math.cos(heading);
  const h1 = Math.atan2(point.y - back.y, point.x - back.x);
  const h2 = Math.atan2(ahead.y - point.y, ahead.x - point.x);
  let angle = h2 - h1;
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  const curvature = angle / Math.max(1, Math.hypot(ahead.x - back.x, ahead.y - back.y) * 0.5);
  return { x: x + normalX * lane, y: y + normalY * lane, centerX: x, centerY: y, heading, curvature, normalX, normalY };
}

export function projectToTrack(x, y) {
  let best = Infinity;
  let result;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (y-a.y)*dy) / (dx*dx + dy*dy)));
    const px = a.x + dx*t, py = a.y + dy*t;
    const d2 = (x-px)**2 + (y-py)**2;
    if (d2 < best) {
      best = d2;
      const heading = Math.atan2(dy, dx);
      result = { distance: a.s + Math.hypot(dx,dy)*t, lane: -(x-px)*Math.sin(heading)+(y-py)*Math.cos(heading), x:px, y:py, heading };
    }
  }
  return result;
}

export function getCenterline() { return samples; }
export function getCheckpointPositions() { return [0.31, 0.68].map(f => getPose(START_DISTANCE+TRACK_LENGTH*f)); }
export function wrappedTrackDistance(distance) { return wrapDistance(distance); }
