// The one chapter that scrolling cannot tell: nothing is approved until the
// reader's own hand does it. Lay a hand on her raised palm, or on the ruby on
// the card, and keep it there; or use the card's keys. A hand taken away early
// leaves all as it was.
import {drag, frame, mounting, onward, play, story} from './stage.js';
import {mountGem} from './gem.js';

// The ring round what takes the hand: it fills for as long as the hand stays.
const ring = `<svg class="cr-ring" viewBox="0 0 100 100"><circle class="ring-rim" cx="50" cy="50" r="48"/><circle class="ring-answer" cx="50" cy="50" r="48"/><circle class="ring-fill" cx="50" cy="50" r="48" pathLength="1" transform="rotate(-90 50 50)"/><path class="ring-jewel" d="M50-7 55.5 2 50 11 44.5 2z"/></svg>`;

export const art = `<section class="cr-demo fg-surface" data-instrument="approval" aria-labelledby="cr-title">
  <header class="cr-header">
    <div><span class="fg-label">Local demo, no deployment</span><h3 id="cr-title">Deploy to staging?</h3></div>
    <div class="cr-hold cr-stone" aria-hidden="true" data-dock><svg class="cr-gem" viewBox="-66 -66 132 132"></svg>${ring}</div>
  </header>
  <dl class="cr-facts"><div><dt>Constraint</dt><dd>Keep the public API</dd></div><div><dt>Preflight</dt><dd class="fg-status" data-tone="ok">Passed</dd></div></dl>
  <div class="cr-choices" role="group" aria-labelledby="cr-title"><button type="button" class="fg-button" data-choice="running" aria-pressed="false">Approve</button><button type="button" class="fg-button fg-button--quiet" data-choice="held" aria-pressed="false">Hold</button></div>
  <div class="cr-result" role="status" aria-atomic="true"><strong></strong><span></span></div>
</section>`;

export const scene = `<div class="fg-pic"><div class="cr-hold cr-palm" aria-hidden="true">${ring}</div></div>`;

// What the card says, and how far the camera leans in on it.
const outcomes = {
  ready: ['Awaiting decision', 'No deploy attempt yet.', 0],
  running: ['Release started', 'Running the post-deploy /health check.', .6],
  failed: ['Release incomplete', 'Post-deploy /health check failed: HTTP 503.', 1],
  held: ['Release held', 'No deploy attempt. No /health check ran.', .45],
};
const CHECK = 1500;

function mountApproval(root, card, signal) {
  const holds = [...card.closest('.fg-chapter').querySelectorAll('.cr-hold')];
  const [title, detail] = card.querySelector('.cr-result').children, choices = [...card.querySelectorAll('[data-choice]')];
  const turn = mountGem(card.querySelector('.cr-gem'), signal);
  const enough = parseFloat(getComputedStyle(card).getPropertyValue('--component-hold-time'));
  let state = '', stop = () => {}, under = null, timer = 0;

  // The ring under the hand fills while the hand stays (control.css); once it
  // has stayed for `holdTime` the release is approved. One hand at a time.
  function lay(hold) {
    letGo();
    under = hold;
    hold.toggleAttribute('data-held', true);
    turn('pressed');
    timer = setTimeout(decide, enough, 'running');
  }
  function letGo() {
    clearTimeout(timer);
    if (!under) return;
    under.removeAttribute('data-held');
    under = null;
    turn(state);
  }
  function render(next) {
    state = next;
    for (const node of [card, ...holds]) node.dataset.state = next;
    const [head, body, shot] = outcomes[next];
    title.textContent = head; detail.textContent = body;
    choices.forEach(key => key.setAttribute('aria-pressed', String(key.dataset.choice === (next === 'failed' ? 'running' : next))));
    frame(card, shot); turn(next);
    // The decision is on record in the status room (operations.js).
    root.dataset.decision = next;
    root.dispatchEvent(new Event('decision'));
  }
  function decide(next) {
    stop(); letGo();
    render(next);
    if (next === 'held') onward(card);
    if (next === 'running') stop = play(k => card.style.setProperty('--check', k.toFixed(3)), CHECK, signal, () => { render('failed'); onward(card); });
  }
  // A key pressed again takes its decision back.
  choices.forEach(key => key.addEventListener('click', () => decide(key.getAttribute('aria-pressed') === 'true' ? 'ready' : key.dataset.choice), {signal}));

  // On a decision made, a tap on either takes it back: only the release counts,
  // so a scroll that starts there changes nothing.
  for (const hold of holds) {
    let undo = false;
    drag(hold, signal, {
      start() { undo = state !== 'ready'; if (!undo) lay(hold); },
      end(went, taken) { if (undo && !taken) decide('ready'); else if (under === hold) letGo(); },
    });
    hold.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  }
  // Once, as the reader comes to rest here, the ring asks for the hand.
  story(card, signal, t => { if (t > 0) holds.forEach(hold => hold.toggleAttribute('data-asks', true)); });
  render('ready');
}

export const mount = mounting((root, signal) => {
  root.querySelectorAll('[data-instrument="approval"]').forEach(card => mountApproval(root, card, signal));
});
