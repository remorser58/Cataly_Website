import {frame} from './stage.js';

const methods = [
  ['script', 'Script', 'Install script', 'curl -fsSL https://raw.githubusercontent.com/vntrevx/Cataly/main/install.sh | sh'],
  ['npm', 'npm', 'npm', 'npm install --global cataly'],
  ['bun', 'Bun', 'Bun', 'bun add --global cataly'],
];

// The fit check: one row of keys per question, the answer below them.
const choices = [
  ['os', 'System', [['linux', 'Linux'], ['macos', 'macOS'], ['windows', 'Windows']]],
  ['arch', 'Processor', [['x86_64', 'x86_64'], ['arm64', 'arm64']]],
];

export const art = {
  install: `<div class="st-install ct-strip" data-instrument="get-started">
    <fieldset class="ct-methods">
      <legend class="fg-label">Install with</legend>
      <div class="ct-tabs">${methods.map(([id, label]) => `<label class="fg-key" data-method="${id}"><input type="radio" name="installer" value="${id}" ${id === 'npm' ? 'checked' : ''}>${label}</label>`).join('')}</div>
    </fieldset>
    ${methods.map(([id, , label, command]) => `<div class="st-cmd fg-surface" data-method="${id}" ${id === 'npm' ? '' : 'hidden'}><code>${command}</code><button id="st-copy-${id}" class="st-copy fg-button fg-button--quiet" type="button" data-copy="${command}" aria-label="Copy command: ${label}"><span id="st-feedback-${id}">Copy</span></button></div>`).join('')}
    <ul class="st-need" aria-label="Requirements"><li>OMP 19.1.1 or newer</li><li>A Discord, Telegram or Slack bot</li><li>Node.js 18 for npm and Bun</li></ul>
    <ul class="fg-links"><li><a href="https://github.com/vntrevx/Cataly/releases/latest/download/cataly-windows-x64-setup.exe">Windows Setup</a></li><li><a href="/docs/quickstart/">Quickstart</a></li><li><a href="https://github.com/vntrevx/Cataly/releases/latest">Latest release</a></li></ul>
  </div>`,
  fit: `<section class="ct-ticket" data-instrument="fit" data-verdict="most" aria-label="System compatibility check">
    <div class="ct-pick">${choices.map(([name, label, options]) => `
      <span class="fg-label" id="ct-${name}-label">${label}</span>
      <div class="ct-tabs" role="radiogroup" aria-labelledby="ct-${name}-label">${options.map(([value, text], i) => `<label class="fg-key"><input type="radio" name="${name}" value="${value}" ${i ? '' : 'checked'}>${text}</label>`).join('')}</div>`).join('')}
    </div>
    <output class="ct-stub" aria-live="polite" aria-atomic="true"><span class="ct-route">Linux on x86_64</span><strong class="fg-status" data-tone="ok">Most used</strong></output>
  </section>`,
};

function mountTicket(ticket, signal) {
  const picked = name => ticket.querySelector(`[name=${name}]:checked`);
  const index = input => [...ticket.querySelectorAll(`[name=${input.name}]`)].indexOf(input);
  const route = ticket.querySelector('.ct-route');
  const verdict = ticket.querySelector('strong');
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
  }
  ticket.addEventListener('change', inspect, {signal});
  inspect();
}

function mountStrip(strip, signal) {
  const commands = [...strip.querySelectorAll('.st-cmd')];
  function choose() {
    const method = strip.querySelector(':checked').value;
    frame(strip, commands.findIndex(block => block.dataset.method === method) / (commands.length - 1));
    commands.forEach(block => { block.hidden = block.dataset.method !== method; });
  }
  strip.addEventListener('change', choose, {signal});
  choose();
  for (const block of commands) {
    const button = block.querySelector('button');
    const feedback = button.querySelector('span');
    let timer;
    function reset() {
      clearTimeout(timer);
      feedback.textContent = 'Copy';
      button.removeAttribute('aria-labelledby');
    }
    button.addEventListener('click', async () => {
      let result = 'Copied';
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
      } catch {
        if (signal.aborted) return;
        const range = document.createRange();
        range.selectNodeContents(block.querySelector('code'));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        result = 'Selected';
      }
      if (signal.aborted) return;
      clearTimeout(timer);
      feedback.textContent = result;
      // Retain the command label and include the visible confirmation in its name.
      button.setAttribute('aria-labelledby', `${button.id} ${feedback.id}`);
      timer = setTimeout(reset, 1800);
    }, {signal});
    signal.addEventListener('abort', reset, {once: true});
  }
}

const mounts = new WeakMap();
export function mount(root) {
  mounts.get(root)?.();
  const controller = new AbortController();
  root.querySelectorAll('.ct-ticket').forEach(ticket => mountTicket(ticket, controller.signal));
  root.querySelectorAll('.st-install').forEach(strip => mountStrip(strip, controller.signal));
  const stop = () => {
    controller.abort();
    if (mounts.get(root) === stop) mounts.delete(root);
  };
  mounts.set(root, stop);
  return stop;
}
