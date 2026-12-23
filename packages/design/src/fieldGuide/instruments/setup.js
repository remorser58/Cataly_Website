import {commandHtml, copyKey, marks, mountCopy} from '../../components/copyKey.js';
import {visitor} from '../../components/visitor.js';
import {frame, mounting, onward} from './stage.js';

// The ways onto a machine. Each starts differently and then goes on the same
// way: setup, then the first goal.
const methods = [
  {id: 'windows', label: 'Windows', download: 'https://github.com/vntrevx/Cataly/releases/latest/download/cataly-windows-x64-setup.exe'},
  {id: 'script', label: 'Script', name: 'Install script', command: 'curl -fsSL https://raw.githubusercontent.com/vntrevx/Cataly/main/install.sh | sh'},
  {id: 'npm', label: 'npm', name: 'npm', command: 'npm install --global cataly'},
  {id: 'bun', label: 'Bun', name: 'Bun', command: 'bun add --global cataly'},
];
const standard = 'npm';
// What a part belongs to: it shows for these ways only.
const only = (...ids) => `data-for="${ids.join(' ')}"${ids.includes(standard) ? '' : ' hidden'}`;
const commands = methods.filter(m => m.command);

const strip = (attrs, command, name) => `<div class="st-cmd fg-surface" ${attrs}>${commandHtml(command)}${copyKey(command, name)}</div>`;

// The fit check: one row of keys per question, the answer below them, and
// what else the chosen way takes.
const choices = [
  ['os', 'System', [['linux', 'Linux'], ['macos', 'macOS'], ['windows', 'Windows']]],
  ['arch', 'Processor', [['x86_64', 'x86_64'], ['arm64', 'arm64']]],
];

export const art = {
  install: `<div class="st-install ct-strip" data-instrument="get-started">
    <fieldset class="ct-methods">
      <legend class="fg-label">Install with</legend>
      <div class="ct-tabs">${methods.map(m => `<label class="fg-key"><input type="radio" name="installer" value="${m.id}"${m.id === standard ? ' checked' : ''}>${m.label}</label>`).join('')}</div>
    </fieldset>
    <ol class="fg-thread st-path">
      <li data-node="on">
        ${commands.map(m => strip(only(m.id), m.command, m.name)).join('\n        ')}
        <div class="st-cmd fg-surface" ${only('windows')}><span>Cataly Setup for Windows 11 (x64)</span><a class="copy-key" href="${methods[0].download}" data-load data-step-done>${marks}<span>Download</span></a></div>
      </li>
      <li>
        ${strip(only(...commands.map(m => m.id)), 'cataly setup', 'cataly setup')}
        <p class="st-step" ${only('windows')}>Choose Install, then Connect Discord.</p>
      </li>
      <li><p class="st-step"><span>Write your first goal in <code>#cataly</code>.</span></p></li>
    </ol>
    <ul class="fg-links"><li><a href="/docs/quickstart/">Quickstart</a></li><li><a href="https://github.com/vntrevx/Cataly/releases/latest">Latest release</a></li></ul>
    <span class="fg-sr" role="status"></span>
  </div>`,
  fit: `<section class="ct-ticket" data-instrument="fit" data-verdict="most" aria-label="System compatibility check">
    <div class="ct-pick">${choices.map(([name, label, options]) => `
      <span class="fg-label" id="ct-${name}-label">${label}</span>
      <div class="ct-tabs" role="radiogroup" aria-labelledby="ct-${name}-label">${options.map(([value, text], i) => `<label class="fg-key"><input type="radio" name="${name}" value="${value}" ${i ? '' : 'checked'}>${text}</label>`).join('')}</div>`).join('')}
    </div>
    <output class="ct-stub" aria-live="polite" aria-atomic="true"><span class="fg-label ct-own" hidden>This machine</span><span class="ct-route">Linux on x86_64</span><strong class="fg-status" data-tone="ok">Most used</strong></output>
    <ul class="ct-need" aria-label="Requirements"><li ${only(...commands.map(m => m.id))}>OMP 19.1.1 or newer</li><li>A Discord, Telegram or Slack bot</li><li ${only('npm', 'bun')}>Node.js 18 for npm and Bun</li></ul>
  </section>`,
};

function mountTicket(ticket, signal) {
  const picked = name => ticket.querySelector(`[name=${name}]:checked`);
  const index = input => [...ticket.querySelectorAll(`[name=${input.name}]`)].indexOf(input);
  const route = ticket.querySelector('.ct-route');
  const verdict = ticket.querySelector('strong');
  const own = ticket.querySelector('.ct-own');
  let machine = null, touched = false;
  function inspect() {
    const os = picked('os'), arch = picked('arch');
    frame(ticket, (index(os) * 2 + index(arch)) / 5);
    const cpu = os.value !== 'macos' ? '' : arch.value === 'arm64' ? ' (Apple silicon)' : ' (Intel)';
    const system = os.value === 'windows' ? 'Windows 11' : os.parentElement.textContent;
    route.textContent = `${system} on ${arch.value}${cpu}`;
    let state = 'same';
    if (os.value === 'windows') state = arch.value === 'x86_64' ? 'supported' : 'no';
    else if (os.value === 'linux' && arch.value === 'x86_64') state = 'most';
    verdict.textContent = {no: 'Not supported', supported: 'Supported', most: 'Most used', same: 'Passes the same tests'}[state];
    verdict.dataset.tone = state === 'no' ? 'warn' : 'ok';
    ticket.dataset.verdict = state;
    own.hidden = !machine?.known || os.value !== machine.os || arch.value !== machine.arch;
  }
  ticket.addEventListener('change', () => { touched = true; inspect(); }, {signal});
  inspect();
  visitor().then(found => {
    if (signal.aborted || touched || !found.os) return;
    machine = found;
    ticket.querySelector(`[name=os][value=${found.os}]`).checked = true;
    ticket.querySelector(`[name=arch][value=${found.arch}]`).checked = true;
    inspect();
  });
}

function mountStrip(strip, signal) {
  const steps = [...strip.querySelectorAll('.st-path > li')];
  // What shows for the way chosen, here and in the fit check.
  const parts = [...strip.closest('.fg-chapter').querySelectorAll('[data-for]')];
  let touched = false, done = 0;
  // The thread runs to the step that is next: what is done stays lit.
  function reach(n) {
    done = n;
    steps.forEach((step, i) => { step.dataset.node = i < n ? 'done' : i === n ? 'on' : ''; });
  }
  function choose() {
    const method = strip.querySelector(':checked').value;
    frame(strip, methods.findIndex(m => m.id === method) / (methods.length - 1));
    parts.forEach(part => { part.hidden = !part.dataset.for.split(' ').includes(method); });
    reach(0);
  }
  strip.addEventListener('change', () => { touched = true; choose(); }, {signal});
  // A command taken along, or the download started: the next step is up.
  const advance = event => {
    const step = steps.findIndex(li => li.contains(event.target));
    if (step < done) return;
    reach(step + 1);
    if (step + 2 === steps.length) onward(strip);
  };
  strip.addEventListener('copied', advance, {signal});
  strip.querySelector('[data-step-done]').addEventListener('click', advance, {signal});
  choose();
  visitor().then(({os}) => {
    if (signal.aborted || touched || os !== 'windows') return;
    strip.querySelector('[value=windows]').checked = true;
    choose();
  });
}

export const mount = mounting((root, signal) => {
  root.querySelectorAll('.ct-ticket').forEach(ticket => mountTicket(ticket, signal));
  root.querySelectorAll('.st-install').forEach(strip => mountStrip(strip, signal));
  root.querySelectorAll('[data-copy]').forEach(button => mountCopy(button, button.closest('[data-instrument], .fg-closing').querySelector('[role=status]'), signal));
});
