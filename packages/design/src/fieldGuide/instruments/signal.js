import {frame, mounting, story, share, smooth, play, onward} from './stage.js';
import {wax} from './seal.js';

export const defaultGoal = 'Investigate the flaky login test.';
const stations = ['Discord', 'Telegram', 'Slack'];
// The three things a brief says, and why each is there.
const lines = [
  ['Outcome', 'The failure is the symptom. The outcome is a fix someone can review.'],
  ['Constraint', 'Trace the failure inside the implementation. Existing callers must not need to change.', 'Keep the public API unchanged.'],
  ['Proof', 'Name the test that ran and what it showed. Call out anything still unverified.', 'Show the test results.'],
];

/** The brief's caption: what a brief is, and in the same place what the line being read is for. */
export const says = about => `<span class="cti-says"><span data-on>${about}</span>${lines.map(([, note], i) => `<span id="cti-note-${i}">${note}</span>`).join('')}</span>`;

export const art = {
  example: `<form class="cti cti-brief fg-paper" data-instrument="example">
    ${lines.map(([label, , text], i) => `<div class="cti-line">${text
      ? `<span class="fg-label">${label}</span><p>${text}</p>`
      : `<label class="fg-label" for="cti-goal">${label}</label><textarea id="cti-goal" name="goal" rows="1" required maxlength="80" autocomplete="off" enterkeyhint="done" aria-describedby="cti-note-${i}">${defaultGoal}</textarea>`}</div>`).join('')}
    <small class="cti-small">An example brief. Nothing is sent.</small>
    <button class="cti-seal" type="submit" aria-label="Seal the brief" data-dock><svg viewBox="0 0 72 72" aria-hidden="true">${wax}</svg></button>
    <output class="fg-sr" aria-live="polite"></output>
  </form>`,
  channels: `<section class="cti cti-radio" data-instrument="channels">
    <fieldset class="cti-room-picker">
      <legend class="fg-label">Example room</legend>
      <div class="cti-stations">${stations.map((s, i) => `<label class="fg-key" data-app="${s}"><input type="radio" name="cti-station" value="${s}" ${i ? '' : 'checked'}>${s}</label>`).join('')}</div>
    </fieldset>
    <ol class="fg-thread cti-route">
      <li><q data-dock></q><span class="fg-label">#cataly on <span data-room></span></span></li>
      <li><b>Your hub</b><span class="fg-label">On your machine</span></li>
      <li><b>The lead</b><span class="fg-label">One long-running OMP session</span></li>
    </ol>
    <output class="fg-sr" aria-live="polite" aria-atomic="true"></output>
  </section>`,
};

// The reader's own goal goes with them: to the room, the lane, a page away and back.
const goalKey = 'cataly:goal';
const kept = {
  get goal() { try { return sessionStorage.getItem(goalKey) ?? ''; } catch { return ''; } },
  set goal(text) { try { if (text) sessionStorage.setItem(goalKey, text); else sessionStorage.removeItem(goalKey); } catch { /* The visit still works. */ } },
};

function mountBrief(root, form, signal) {
  const on = (node, type, handler) => node.addEventListener(type, handler, {signal});
  const field = form.elements.goal, status = form.querySelector('output'), rows = [...form.querySelectorAll('.cti-line')];
  const turns = [...form.closest('.fg-state').querySelectorAll('.cti-says > span')];
  let current = null, sealed = null;
  function read(i) {
    if (i === current) return;
    current = i;
    rows.forEach((row, k) => row.toggleAttribute('data-on', k === i));
    turns.forEach((turn, k) => turn.toggleAttribute('data-on', k === i + 1));
  }
  // 0: the seal is in the hand above the paper; 1: it is on it.
  const press = depth => form.style.setProperty('--stamp', String(depth));
  function close(yes) {
    if (yes === sealed) return;
    sealed = yes;
    form.toggleAttribute('data-sealed', yes);
    frame(form, yes ? 1 : 0);
    // What was said of a sealed brief is not true of an open one.
    if (!yes) status.textContent = '';
  }
  function show(t) {
    form.removeAttribute('data-hand');
    read(t > 0 ? Math.min(2, Math.floor(share(t, 0, .8) * 3)) : -1);
    press(smooth(share(t, .82, .96)));
    close(t >= .96);
  }
  const take = story(form, signal, show);
  const hand = i => { take(); form.toggleAttribute('data-hand', true); read(i); };
  const reopen = i => { hand(i); press(0); close(false); };
  const send = () => {
    const goal = field.value.trim();
    root.dataset.goal = goal;
    kept.goal = goal === defaultGoal ? '' : goal;
    root.dispatchEvent(new Event('briefchange'));
  };
  if (kept.goal) { field.value = kept.goal; root.dataset.goal = kept.goal; }
  // The whole goal stays in sight, however long: the field grows with it.
  if (!CSS.supports('field-sizing', 'content')) {
    const grow = new ResizeObserver(() => { field.style.height = ''; field.style.height = `${field.scrollHeight}px`; });
    grow.observe(field);
    on(field, 'input', () => { field.style.height = ''; field.style.height = `${field.scrollHeight}px`; });
    signal.addEventListener('abort', () => grow.disconnect(), {once: true});
  }
  // One line of thought: Enter seals it.
  on(field, 'keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });

  on(field, 'focus', () => reopen(0));
  on(field, 'input', () => {
    if (field.value.includes('\n')) field.value = field.value.replace(/\s*\n\s*/g, ' ');
    field.setCustomValidity(''); reopen(0); send();
  });
  // Each line can be read on its own by pressing it; a thumb that only
  // scrolls the page from there presses nothing.
  rows.forEach((row, i) => on(row, 'click', () => hand(i)));
  on(form, 'submit', event => {
    event.preventDefault();
    if (!field.value.trim()) {
      field.setCustomValidity('Write a goal before sealing the brief.');
      field.reportValidity();
      return;
    }
    take();
    form.toggleAttribute('data-hand', true);
    send(); press(1); close(true);
    // Closed, the brief lets go of the hand that wrote it: a phone's keyboard
    // goes down and leaves the seal in sight, and Tab goes on from there.
    if (document.activeElement === field) form.querySelector('.cti-seal').focus({preventScroll: true});
    status.textContent = `Sealed goal: ${field.value.trim()}`;
    onward(form);
  });
  show(0);
}

function mountRoom(root, dial, signal) {
  const steps = [...dial.querySelectorAll('.cti-route > li')], status = dial.querySelector('output');
  const picked = () => dial.querySelector('input:checked').value;
  let stop = () => {};
  // The request goes down the thread: from the room to the hub, to the lead.
  function show(t) {
    const hops = [share(t, .12, .44), share(t, .52, .84)];
    steps.forEach((step, i) => {
      const reached = i === 0 ? t > 0 : hops[i - 1] === 1;
      step.style.setProperty('--drawn', String(smooth(hops[i] ?? 0)));
      step.dataset.node = !reached ? '' : i === 2 || hops[i] > 0 ? 'done' : 'on';
    });
  }
  const write = () => {
    dial.dataset.app = picked();
    dial.querySelector('[data-room]').textContent = picked();
    const request = dial.querySelector('q');
    request.textContent = root.dataset.goal || defaultGoal;
    request.toggleAttribute('data-long', request.textContent.length > 48);
  };
  const take = story(dial, signal, t => { stop(); show(t); });
  dial.addEventListener('change', () => {
    take(); stop(); write();
    frame(dial, stations.indexOf(picked()) / (stations.length - 1));
    status.textContent = `From #cataly on ${picked()}, via your hub to the lead`;
    stop = play(show, 1300, signal);
  }, {signal});
  root.addEventListener('briefchange', write, {signal});
  write(); show(0);
}

export const mount = mounting((root, signal) => {
  root.querySelectorAll('[data-instrument="example"]').forEach(form => mountBrief(root, form, signal));
  root.querySelectorAll('[data-instrument="channels"]').forEach(dial => mountRoom(root, dial, signal));
});
