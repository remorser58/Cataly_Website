// The ruby on the request card: an eight-sided stone in two halves, drawn from
// its faces. It answers the decision. It hangs while it waits, turns under a
// hand pressing for it, lies down on a hold, and comes apart along its girdle
// when the release does not pass its check.
import {calm} from './stage.js';

const SIDES = 8, ns = 'http://www.w3.org/2000/svg';
// The turn about its own length, then towards and across the screen; the gap between the halves.
const poses = {
  ready: [.3, -.3, -1.57, 0],
  pressed: [2.2, -.16, -1.57, 0],
  running: [3.44, -.16, -1.57, 0],
  failed: [3.7, -.24, -1.28, 15],
  held: [.15, 0, 0, 0],
};

function cut() {
  const faces = [];
  for (const side of [-1, 1]) {
    const ring = (x, r) => Array.from({length: SIDES}, (_, i) => [side * x, r * Math.cos(i * 2 * Math.PI / SIDES), r * Math.sin(i * 2 * Math.PI / SIDES)]);
    const waist = ring(0, 23), shoulder = ring(18, 21), tip = [side * 58, 0, 0];
    faces.push({side, points: waist, tone: .4});
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      faces.push({side, points: [waist[i], waist[j], shoulder[j]], tone: .94}, {side, points: [waist[i], shoulder[j], shoulder[i]], tone: .72}, {side, points: [shoulder[i], shoulder[j], tip], tone: 1.08});
    }
  }
  return faces;
}

/** @returns {(name: keyof typeof poses) => void} turns the stone to a pose */
export function mountGem(svg, signal) {
  const faces = cut().map(face => ({...face, el: svg.appendChild(svg.ownerDocument.createElementNS(ns, 'polygon'))}));
  let pose = poses.ready, target = pose, frame = 0, last = 0;

  function draw() {
    const [a, b, c, gap] = pose, [ca, sa, cb, sb, cc, sc] = [a, b, c].flatMap(n => [Math.cos(n), Math.sin(n)]);
    for (const f of faces) {
      const p = f.points.map(([along, y, z]) => {
        const x = along + f.side * gap, v = y * ca - z * sa, w = y * sa + z * ca, u = x * cb + w * sb;
        return [u * cc - v * sc, u * sc + v * cc, -x * sb + w * cb];
      });
      f.depth = p.reduce((sum, q) => sum + q[2], 0) / p.length;
      const [d, e] = [1, 2].map(k => p[k].map((n, i) => n - p[0][i]));
      const n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const facing = (n[2] < 0 ? -1 : 1) / (Math.hypot(...n) || 1), light = Math.max(0, (-.45 * n[0] - .72 * n[1] + .51 * n[2]) * facing);
      f.el.setAttribute('points', p.map(([x, y, z]) => { const near = 280 / (280 - z); return `${(x * near).toFixed(2)},${(y * near).toFixed(2)}`; }).join(' '));
      f.el.setAttribute('fill', `color-mix(in srgb, var(--scene-accent) ${Math.min(100, 30 + light * light * 78 * f.tone).toFixed(1)}%, var(--scene-bg))`);
    }
    faces.sort((f, g) => f.depth - g.depth).forEach(f => svg.append(f.el));
  }
  function turn(now) {
    if (signal.aborted) return;
    const k = 1 - Math.exp(-Math.min(64, last ? now - last : 16) / 110);
    last = now;
    pose = pose.map((n, i) => n + (target[i] - n) * k);
    const there = pose.every((n, i) => Math.abs(n - target[i]) < .002);
    if (there) pose = target;
    draw();
    frame = there ? 0 : requestAnimationFrame(turn);
  }
  draw();
  signal.addEventListener('abort', () => { cancelAnimationFrame(frame); svg.replaceChildren(); }, {once: true});
  return name => {
    if (signal.aborted) return;
    target = poses[name];
    if (calm()) { pose = target; draw(); return; }
    last = 0;
    frame ||= requestAnimationFrame(turn);
  };
}
