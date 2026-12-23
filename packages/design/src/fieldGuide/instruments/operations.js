// Two chapters about what goes on out of sight: a watch, whose tape can be
// scrubbed and which posts only once, and a lane's cable between machines.
import {clamp01, drag, frame, mix, mounting, onward, placeIn, play, settle, share, smooth, story} from './stage.js';

// Each look of the example watch: the minute past nine, what it was, what it saw.
const looks = [
  [0, 'Watch set', 'The repository watch takes its first snapshot.'],
  [5, 'No change', 'The pull request is unchanged. Nothing is posted.'],
  [10, 'Merged', 'The next snapshot shows the pull request has merged.'],
  [15, 'Posted', 'A merge notice is now in #cataly-ops.'],
];
const END = 15;
const clock = minute => `09:${String(Math.floor(minute + .05)).padStart(2, '0')}`;

// A light in the picture: a point with four rays, and one ring as it comes on.
const light = attrs => `<svg class="fg-light" viewBox="0 0 22 22" aria-hidden="true" ${attrs}><circle cx="11" cy="11" r="10"/><path d="M11 0 12.5 9.5 22 11l-9.5 1.5L11 22 9.5 12.5 0 11l9.5-1.5z"/></svg>`;
const jewel = '<path d="M7 1 1.5 12 7 27z"/><path d="M7 1l5.5 11L7 27z"/>';

export const art = {
  ops: `<section class="ci ci-watch" data-instrument="ops" aria-label="Example repository watch">
    <div class="ci-spool"><button type="button" class="ci-play" aria-label="Play the watch"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5"/><circle class="ci-ring" cx="22" cy="22" r="20.5" pathLength="1" transform="rotate(-90 22 22)"/><path class="ci-go" d="M18 14.5 31 22 18 29.5z"/><path class="ci-rest" d="M16.5 15h3.8v14h-3.8zM23.7 15h3.8v14h-3.8z"/></svg></button><b class="ci-time">09:00</b></div>
    <div class="ci-tape"><input type="range" min="0" max="${END}" step="5" value="0" aria-label="Time on the watch"><ol aria-hidden="true">${looks.map(([minute, name]) => `<li style="--m:${minute / END}"><small>${clock(minute)}</small><span>${name}</span></li>`).join('')}</ol><svg class="ci-head" viewBox="0 0 14 28" aria-hidden="true">${jewel}</svg></div>
    <p class="ci-detail">${looks[0][2]}</p>
    <div class="ci-room fg-surface" data-dock><span class="fg-label">#cataly-ops</span><p class="ci-post" data-decision hidden></p><p class="ci-quiet">Nothing to post.</p><p class="ci-post" data-merge>PR #18 was merged after your approval.</p></div>
    <output class="fg-sr" aria-live="polite"></output>
  </section>`,
  workers: `<section class="ci ci-bay" data-instrument="workers" aria-label="Example lane and its machines">
    <div class="ci-wiring">
      <div class="ci-lane fg-surface"><span class="fg-label">Lane</span><b data-dock>fix-login-flake</b></div>
      <svg class="ci-cable" aria-hidden="true"><path/></svg>
      <fieldset class="ci-sockets"><legend class="fg-sr">Machine for the lane</legend>
        <label class="ci-socket"><input type="radio" name="machine" value="local"><i></i><span><b>Local</b> <small>Online</small></span></label>
        <label class="ci-socket"><input type="radio" name="machine" value="remote"><i></i><span><b>Remote</b> <small data-link>Offline</small></span></label>
      </fieldset>
      <button type="button" class="ci-power" role="switch" aria-checked="false" aria-label="Remote machine online"><i></i></button>
      <span class="ci-plug" aria-hidden="true"><svg viewBox="0 0 14 28">${jewel}</svg></span>
    </div>
    <p class="ci-detail"></p>
    <output class="fg-sr" aria-live="polite"></output>
  </section>`,
};

export const scene = {
  // The lamp on the tower, and the two machines among the city's towers.
  ops: `<div class="fg-pic">${light('style="left:46.5%;top:37.9%"')}</div>`,
  workers: `<div class="fg-pic">${light('data-machine="local" style="left:35.3%;top:30.4%"')}${light('data-machine="remote" style="left:59%;top:17.4%"')}</div>`,
};

// The decision from the chapter before, on record in the same room.
const decisions = {
  failed: 'You approved the staging release. It is incomplete: /health returned 503.',
  held: 'You held the staging release. Nothing was deployed.',
};

function mountWatch(root, el, signal) {
  const chapter = el.closest('.fg-chapter'), tape = el.querySelector('.ci-tape'), dial = tape.querySelector('input');
  const button = el.querySelector('.ci-play'), marks = [...tape.querySelectorAll('li')], output = el.querySelector('output');
  const time = el.querySelector('.ci-time'), detail = el.querySelector('.ci-detail'), lamp = chapter.querySelector('.fg-light');
  let now = 0, look = -1, set = -1, sent = -1, stop = () => {};
  // The dial says where the watch is or, once the reader has sent it on,
  // where it is going: the next key goes on from there, and is read out so.
  function turn(n) {
    if (n === set) return;
    set = n;
    const [at, name] = looks[n];
    dial.value = String(at);
    dial.setAttribute('aria-valuetext', `${clock(at)}, ${name}`);
  }
  /** Its jewel at `minute` of the tape. Swinging past its place (`settle`), the watch still reads `at`. */
  function show(minute, at = minute) {
    now = minute;
    el.style.setProperty('--at', (minute / END).toFixed(4));
    time.textContent = clock(at);
    const n = looks.findLastIndex(([from]) => at > from - .05);
    turn(sent < 0 ? n : sent);
    if (n === look) return;
    look = n;
    marks.forEach((mark, i) => mark.toggleAttribute('data-on', i === n));
    detail.textContent = looks[n][2];
    // Three looks and one post: the room stays empty until there is something to say.
    const posted = n === looks.length - 1;
    el.toggleAttribute('data-posted', posted);
    lamp.toggleAttribute('data-lit', posted);
    frame(el, n / (looks.length - 1));
  }
  function halt() {
    stop(); sent = -1;
    el.removeAttribute('data-playing');
    button.setAttribute('aria-label', 'Play the watch');
  }
  const take = story(el, signal, t => { halt(); show(share(t, .04, .88) * END); });
  // What the reader has set off comes to rest on a look, and says which.
  const rest = () => {
    halt();
    output.textContent = `${clock(now)}. ${looks[look][2]}`;
    if (now === END) onward(el);
  };
  function go(minute) {
    take(); halt();
    const from = now, way = k => mix(from, minute, k);
    turn(sent = looks.findIndex(([at]) => at === minute));
    stop = play(k => show(k === 1 ? minute : clamp01(way(settle(k)) / END) * END, way(Math.min(1, settle(k)))), 460, signal, rest);
  }
  dial.addEventListener('input', () => go(dial.valueAsNumber), {signal});
  button.addEventListener('click', () => {
    if (el.hasAttribute('data-playing')) { halt(); return; }
    take(); halt();
    const from = now === END ? 0 : now;
    el.toggleAttribute('data-playing', true);
    button.setAttribute('aria-label', 'Pause the watch');
    stop = play(k => show(mix(from, END, k)), (END - from) / END * 4600, signal, rest);
  }, {signal});
  // The tape itself is the control: press anywhere on it, or run along it.
  const under = e => { const {left, width} = tape.getBoundingClientRect(); return clamp01((e.clientX - left) / width) * END; };
  const nearest = minute => Math.round(minute / 5) * 5;
  drag(tape, signal, {
    sideways: true,
    move(dx, dy, e) { take(); halt(); tape.toggleAttribute('data-held', true); show(under(e)); },
    end(went, taken, e) {
      tape.removeAttribute('data-held');
      if (!taken) go(nearest(under(e)));
      else if (went) go(nearest(now));
    },
  });
  const post = el.querySelector('[data-decision]');
  const record = () => { post.textContent = decisions[root.dataset.decision] ?? ''; post.hidden = !post.textContent; };
  root.addEventListener('decision', record, {signal});
  record(); halt(); show(0);
}

/**
 * Where a lane is: the machine it is routed to, whether the remote is up, and
 * its session. A lane waits for a machine that is off, and goes on with the
 * same session when a lost one comes back.
 * @typedef {{ target: "" | "local" | "remote", online: boolean, session: number, started: boolean, resumed: boolean }} Route
 */
/** @type {Route} */
const start = {target: '', online: false, session: 0, started: false, resumed: false};
/** @returns {Route} */
const routeTo = (route, target) => {
  if (target === route.target) return route;
  const started = target === 'local' || route.online;
  return {...route, target, started, resumed: false, session: route.session + (started ? 1 : 0)};
};
/** @returns {Route} */
const switchRemote = route => {
  const online = !route.online;
  if (!online || route.target !== 'remote') return {...route, online};
  return {...route, online, started: true, resumed: route.started, session: route.session + (route.started ? 0 : 1)};
};
const runs = ({target, online}) => target === 'local' || (target === 'remote' && online);
function describe(route) {
  const {target, online, session, started, resumed} = route, link = online ? 'Remote online.' : 'Remote offline.';
  if (!target) return `${link} The lane is not on a machine yet.`;
  if (runs(route)) return `${link} Session ${session} ${resumed ? 'resumed' : 'running'} on ${target}.`;
  return `${link} ${started ? `Session ${session} paused; waiting for remote.` : 'Lane waiting; no session started.'}`;
}
// The story: the lane goes to a machine that is off and waits, runs once it is
// up, and when the line drops and comes back, the same session goes on.
const PLUGGED = .28;
const tale = [[PLUGGED, route => routeTo(route, 'remote')], [.46, switchRemote], [.64, switchRemote], [.82, switchRemote]];

function mountBay(el, signal) {
  const chapter = el.closest('.fg-chapter'), wiring = el.querySelector('.ci-wiring'), lane = el.querySelector('.ci-lane');
  const plug = el.querySelector('.ci-plug'), cable = el.querySelector('.ci-cable path'), detail = el.querySelector('.ci-detail'), output = el.querySelector('output');
  const inputs = [...el.querySelectorAll('input')], sockets = inputs.map(input => input.nextElementSibling);
  const power = el.querySelector('.ci-power'), lights = [...chapter.querySelectorAll('.fg-light')];
  let route = null, told = 0, held = false, tip, outlet, spots, stop = () => {};

  function measure() {
    const box = placeIn(wiring, lane);
    outlet = {x: box.x + box.w, y: box.cy};
    spots = Object.fromEntries(inputs.map((input, i) => { const {cx, cy} = placeIn(wiring, sockets[i]); return [input.value, {x: cx, y: cy}]; }));
    // On no machine yet, the plug hangs from the lane by its own weight.
    spots[''] = {x: outlet.x + (spots.local.x - outlet.x) * .36, y: Math.min(box.y + box.h + 2, wiring.offsetHeight - 14)};
  }
  // The cable to a plug at `tip`. On its way to a machine it sags under its
  // own length; left alone it runs out of the lane and straight down to the
  // plug, whose weight pulls it taut.
  function lay(x, y) {
    tip = {x, y};
    plug.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    const dx = x - outlet.x, sag = Math.max(10, (spots.local.x - outlet.x) * .24 - Math.abs(dx) * .06), rest = spots[''];
    const free = 1 - clamp01(Math.hypot(x - rest.x, y - rest.y) / 72);
    const bend = [mix(outlet.x + dx * .3, x, free), mix(outlet.y + sag, outlet.y, free), mix(x - dx * .3, x, free), mix(y + sag * .7, outlet.y + 4, free)];
    cable.setAttribute('d', `M${outlet.x.toFixed(1)} ${outlet.y.toFixed(1)}C${bend.map(n => n.toFixed(1)).join(' ')} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  function draw(next) {
    if (route === next) return;
    route = next;
    const {target, online} = route, running = runs(route);
    el.dataset.route = !target ? '' : running ? 'running' : 'waiting';
    el.toggleAttribute('data-online', online);
    inputs.forEach(input => { input.checked = input.value === target; });
    power.setAttribute('aria-checked', String(online));
    el.querySelector('[data-link]').textContent = online ? 'Online' : 'Offline';
    lights.forEach(lamp => lamp.toggleAttribute('data-lit', running && lamp.dataset.machine === target));
    detail.textContent = describe(route);
    frame(el, target === 'remote' ? (online ? 1 : .64) : target ? .32 : 0);
  }
  function show(t) {
    stop(); measure();
    told = t; held = false;
    const {x, y} = spots[''], k = smooth(share(t, .06, PLUGGED));
    lay(mix(x, spots.remote.x, k), mix(y, spots.remote.y, k));
    const step = tale.filter(([from]) => t >= from).length;
    if (step !== show.step) { show.step = step; draw(tale.slice(0, step).reduce((now, [, next]) => next(now), start)); }
  }
  const takeOver = story(el, signal, show);
  const take = () => { stop(); measure(); takeOver(); held = true; show.step = -1; };
  function glide(target) {
    const from = tip, to = spots[target];
    stop = play(k => lay(mix(from.x, to.x, settle(k)), mix(from.y, to.y, settle(k))), 520, signal);
  }
  function act(next) {
    draw(next);
    output.textContent = describe(route);
    if (runs(route)) onward(el);
  }
  el.addEventListener('change', e => { take(); act(routeTo(route, e.target.value)); glide(route.target); }, {signal});
  power.addEventListener('click', () => { take(); act(switchRemote(route)); glide(route.target); }, {signal});

  // Take the plug to a machine. Near a socket it is drawn in; let go anywhere
  // else, it swings back to where it was. A tap sends it to the next one.
  let from, near = '';
  const reach = (to, x, y) => Math.hypot(spots[to].x - x, spots[to].y - y);
  drag(plug, signal, {
    start() { take(); from = tip; near = ''; el.toggleAttribute('data-held', true); },
    move(dx, dy) {
      const x = from.x + dx, y = from.y + dy;
      near = ['local', 'remote'].sort((a, b) => reach(a, x, y) - reach(b, x, y)).find(to => reach(to, x, y) < 44) ?? '';
      sockets.forEach((socket, i) => socket.toggleAttribute('data-near', inputs[i].value === near));
      if (near) lay(mix(x, spots[near].x, .7), mix(y, spots[near].y, .7)); else lay(x, y);
    },
    end(went, taken) {
      el.removeAttribute('data-held');
      sockets.forEach(socket => socket.removeAttribute('data-near'));
      const to = taken ? '' : went ? near : route.target === 'remote' ? 'local' : 'remote';
      if (to) act(routeTo(route, to));
      glide(route.target);
    },
  });
  const fit = new ResizeObserver(() => {
    if (!held) { show(told); return; }
    stop(); measure();
    const {x, y} = spots[route.target];
    lay(x, y);
  });
  fit.observe(wiring);
  signal.addEventListener('abort', () => fit.disconnect(), {once: true});
  show(0);
}

export const mount = mounting((root, signal) => {
  root.querySelectorAll('[data-instrument="ops"]').forEach(el => mountWatch(root, el, signal));
  root.querySelectorAll('[data-instrument="workers"]').forEach(el => mountBay(el, signal));
});
