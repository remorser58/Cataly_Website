// Two chapters worked in the picture itself: a lane, whose four parts are
// strips of the scene to pick up, and the lens Cataly holds, which shows what
// is behind a claim wherever it is laid.
import {calm, clamp01, drag, mix, mounting, onward, placeIn, play, settle, share, smooth, story} from './stage.js';
import {defaultGoal} from './signal.js';

// What a lane has of its own: what that is, and what it holds for the example.
const parts = [
  ['Worktree', 'A separate working copy of the repository.', '<code>fix-login-flake</code>'],
  ['Brief', 'The job to do, and where it ends.', '<q></q>'],
  ['Done checks', 'The agreed tests for calling the job done.', '<code>bun test login.spec.ts --rerun-each 20</code>'],
  ['Thread', 'A conversation reserved for this lane.', '<code>#cataly-work</code>'],
];

// What the lane says is done, what the check on it found, and the trace of it.
// The same example as the verdicts around this chapter (content.js).
const claims = [
  ['Public API unchanged', 'Passed', 'no diff'],
  ['All 240 runs pass', 'Passed', '240/240'],
  ['Staging smoke test', 'Unverified', 'no run'],
];
const tone = result => result === 'Passed' ? 'ok' : 'warn';
const head = `<div class="pf-head"><div><span class="fg-label">fix-login-flake</span><q>Done.</q></div><div class="pf-call"><span class="fg-label">Cataly</span><strong>Not yet.</strong></div></div>`;

export const art = {
  lanes: `<section class="ln-read" data-instrument="lanes" aria-label="What a lane has of its own">${parts.map(([name, what, holds], n) => `
    <div class="ln-part" id="ln-part-${n}"${n ? '' : ' data-on'}><b>${name}</b><p>${what}</p>${holds}</div>`).join('')}
  </section>`,
  // The record twice over, line for line: as the lane tells it and, seen only
  // through the lens, as the checks found it.
  proof: `<section class="pf" data-instrument="proof" aria-label="Example check record">
    <div class="pf-report fg-paper" data-dock>
      ${head}
      <fieldset class="pf-rows"><legend class="fg-sr">Lay the lens on a claim</legend>${claims.map(([claim], i) => `
        <label class="pf-row"><input type="radio" name="claim" value="${i}"><span>${claim}</span> <b>Done</b></label>`).join('')}
      </fieldset>
      <div class="pf-truth" aria-hidden="true">${head}<div class="pf-rows">${claims.map(([claim, result, trace]) => `
        <div class="pf-row"><span>${claim}</span><b data-tone="${tone(result)}">${result}<code>${trace}</code></b></div>`).join('')}</div></div>
    </div>
    <output class="fg-sr" aria-live="polite"></output>
  </section>`,
};

export const scene = {
  lanes: `<fieldset class="ln-strips"><legend class="fg-sr">Parts of a lane</legend>${parts.map(([name], n) => `
    <label class="ln-strip" style="--n:${n}"><input type="radio" name="part" value="${n}" aria-describedby="ln-part-${n}"${n ? '' : ' checked'}><span class="fg-key"${n === 1 ? ' data-dock' : ''}>${name}</span></label>`).join('')}
  </fieldset>`,
  proof: `<div class="fg-pic"><i class="pf-stone"></i></div>
    <div class="pf-lens" aria-hidden="true"><svg viewBox="0 0 132 132"><circle class="lens-rim" cx="66" cy="66" r="62.5"/><circle class="lens-line" cx="66" cy="66" r="65.5"/><circle class="lens-line" cx="66" cy="66" r="59.5"/><path class="lens-shine" d="M20 52A48 48 0 0 1 48 21"/><path class="lens-jewel" d="M102 102l14 4 4 14-14-4z"/></svg></div>`,
};

function mountLane(root, read, signal) {
  const sheet = read.closest('.fg-chapter'), strips = sheet.querySelector('.ln-strips');
  const inputs = [...strips.querySelectorAll('input')], seen = new Set();
  // A strip is its key, its piece of the picture and what is read about it.
  const strands = [inputs.map(input => input.parentElement), [...sheet.querySelectorAll('.negative')], [...read.children]];
  let up = -1;
  function lift(n) {
    if (n === up) return;
    up = n;
    inputs[n].checked = true;
    strands.forEach(strand => strand.forEach((node, i) => node.toggleAttribute('data-on', i === n)));
  }
  const take = story(read, signal, t => lift(Math.min(parts.length - 1, Math.floor(t * parts.length))));
  function choose(n) {
    take(); lift(n);
    if (!seen.has(n) && seen.add(n).size === parts.length) onward(read);
  }
  strips.addEventListener('change', e => choose(Number(e.target.value)), {signal});
  // Run a finger along the strips and each comes up as it passes.
  drag(strips, signal, {
    late: true, sideways: true,
    move(dx, dy, e) {
      const {left, width} = strips.getBoundingClientRect();
      choose(Math.min(parts.length - 1, Math.max(0, Math.floor((e.clientX - left) / width * parts.length))));
    },
  });
  const brief = read.querySelector('q');
  const write = () => { brief.textContent = root.dataset.goal || defaultGoal; };
  root.addEventListener('briefchange', write, {signal});
  write(); lift(0);
}

// The lens's way through the story: from her fingers to each claim in turn,
// resting on it before it goes on.
const legs = [[0, .3], [.42, .56], [.66, .8]];

function mountRecord(file, signal) {
  const chapter = file.closest('.fg-chapter'), face = chapter.querySelector('.fg-screen');
  const report = file.querySelector('.pf-report'), truth = file.querySelector('.pf-truth'), output = file.querySelector('output');
  const inputs = [...file.querySelectorAll('input')], cells = inputs.map(input => input.parentElement.querySelector('b'));
  const lens = chapter.querySelector('.pf-lens'), stone = chapter.querySelector('.pf-stone');
  const seen = new Set();
  let home, spots, paper, near, at, on = -1, told = 0, held = false, marked = '', stop = () => {};

  function measure() {
    [home, ...spots] = [stone, ...cells].map(node => placeIn(face, node)).map(({cx, cy}) => ({x: cx, y: cy}));
    paper = placeIn(face, report);
    // On a phone the title is right below the picture: between her fingers the
    // ring is only as large as leaves the title clear. With too little room for
    // that the lens lies ready on the paper, beside the lane's word.
    const title = placeIn(face, chapter.querySelector('.fg-head h2')), below = home.x > title.x && home.x < title.x + title.w;
    near = below ? Math.min(1, (title.y - home.y) / (lens.offsetWidth / 2 + 4)) : 1;
    if (near < .5) { near = 1; home = {x: spots[0].x, y: mix(paper.y, spots[0].y, .4)}; }
  }
  // Lay the lens somewhere on the sheet. What it opens in the paper is given in
  // percent of the paper, so a column zoomed to fit (sheet.js) changes nothing.
  function lay(x, y) {
    at = {x, y};
    const size = mix(near, 1, clamp01(Math.hypot(x - home.x, y - home.y) / lens.offsetWidth));
    lens.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    lens.style.setProperty('--size', size.toFixed(3));
    const opening = lens.offsetWidth * size * .45 / (Math.hypot(paper.w, paper.h) / Math.SQRT2);
    for (const [name, part] of [['--lx', (x - paper.x) / paper.w], ['--ly', (y - paper.y) / paper.h], ['--lr', opening]]) truth.style.setProperty(name, `${(part * 100).toFixed(2)}%`);
  }
  // A claim the lens has been on keeps its finding. Once it has been on all of
  // them the lane's word falls and Cataly's stands.
  function mark(found) {
    if (marked === String(found)) return;
    marked = String(found);
    cells.forEach((cell, i) => {
      cell.textContent = found[i] ? claims[i][1] : 'Done';
      if (found[i]) cell.dataset.tone = tone(claims[i][1]); else delete cell.dataset.tone;
    });
    file.toggleAttribute('data-called', found.every(Boolean));
  }
  const check = i => { on = i; inputs.forEach((input, k) => { input.checked = k === i; }); };

  function show(t) {
    stop(); measure();
    told = t; held = false;
    const n = legs.findLastIndex(([from]) => t > from), k = n < 0 ? 0 : calm() ? 1 : share(t, ...legs[n]);
    const from = spots[n - 1] ?? home, to = spots[n] ?? home;
    // Out of the picture it dips below her eyes on its way to the paper.
    const dip = n === 0 ? Math.sin(Math.PI * k) * Math.min(face.offsetHeight * .1, Math.hypot(to.x - from.x, to.y - from.y) * .2) : 0;
    lay(mix(from.x, to.x, smooth(k)), mix(from.y, to.y, smooth(k)) + dip);
    mark(legs.map(([, end]) => t >= end));
    check(k === 1 ? n : -1);
  }
  const takeOver = story(file, signal, show);
  function take() {
    stop(); measure();
    if (held) return;
    takeOver();
    held = true;
    seen.clear();
    legs.forEach(([, end], i) => { if (told >= end) seen.add(i); });
  }
  function look(i) {
    if (seen.has(i) && on === i) return;
    const last = !seen.has(i) && seen.add(i).size === claims.length;
    mark(claims.map((_, k) => seen.has(k)));
    const [claim, result, trace] = claims[i];
    output.textContent = `${claim}: ${result}, ${trace}.${last ? ' Cataly says: not yet.' : ''}`;
    if (last) onward(file);
  }
  function glide(i) {
    const from = at, to = spots[i] ?? home;
    if (i >= 0) look(i);
    check(i);
    stop = play(k => lay(mix(from.x, to.x, settle(k)), mix(from.y, to.y, settle(k))), 560, signal);
  }
  // The claim the lens is over, or -1 off the paper.
  const under = () => {
    const over = at.x > paper.x - 40 && at.x < paper.x + paper.w + 40 && at.y > paper.y - 40 && at.y < paper.y + paper.h + 40;
    const far = spots.map(spot => Math.abs(spot.y - at.y));
    return over ? far.indexOf(Math.min(...far)) : -1;
  };

  file.addEventListener('change', e => { take(); glide(Number(e.target.value)); }, {signal});
  // It goes wherever it is taken and settles on the nearest claim, or back
  // between her fingers. A tap sends it to the next claim.
  let from;
  drag(lens, signal, {
    start() { take(); from = at; lens.toggleAttribute('data-held', true); },
    move(dx, dy) {
      lay(from.x + dx, from.y + dy);
      const i = under();
      if (i >= 0 && Math.abs(spots[i].y - at.y) < 24) { look(i); on = i; }
    },
    end(went, taken) {
      lens.removeAttribute('data-held');
      const next = claims.findIndex((_, i) => !seen.has(i));
      if (went || taken) glide(under());
      else glide(next < 0 ? (on + 1) % claims.length : next);
    },
  });
  const fit = new ResizeObserver(() => {
    if (!held) { show(told); return; }
    stop(); measure();
    const {x, y} = spots[on] ?? home;
    lay(x, y);
  });
  fit.observe(face); fit.observe(report);
  signal.addEventListener('abort', () => fit.disconnect(), {once: true});
  show(0);
}

export const mount = mounting((root, signal) => {
  root.querySelectorAll('[data-instrument="lanes"]').forEach(read => mountLane(root, read, signal));
  root.querySelectorAll('[data-instrument="proof"]').forEach(file => mountRecord(file, signal));
});
