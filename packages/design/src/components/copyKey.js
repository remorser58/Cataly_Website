// The key that takes a command along, the same wherever one stands: the
// homepage's install path and invitation, and every command in the
// documentation. A phone, which cannot run any of them, sends the command on
// to the computer that will, through whatever its owner already uses.
import { visitor } from "./visitor.js";

const words = {
  en: {
    copy: "Copy", send: "Send", copied: "Copied", sent: "Sent", selected: "Selected",
    copies: "Copy command", sends: "Send to your computer",
    blocked: "Copying was blocked. The command is selected.", title: "Install Cataly", guide: "/docs/quickstart/",
  },
  ko: {
    copy: "복사", send: "보내기", copied: "복사됨", sent: "보냄", selected: "선택됨",
    copies: "명령어 복사", sends: "내 컴퓨터로 보내기",
    blocked: "복사가 막혀 명령어를 선택해 두었습니다.", title: "카탈리 설치", guide: "/ko/docs/quickstart/",
  },
};
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/**
 * A command as it is shown. Where it has to break, it does so at a space or
 * after a slash: a flag parted from its dashes, or half of a quoted value,
 * would read as another command.
 */
export const commandHtml = command => `<code>${esc(command).replace(/\/(?!\/)/g, "/<wbr>").replace(/(?<=^| )[-'][^ ]+/g, '<span class="cmd-word">$&</span>')}</code>`;

/** What a key does, drawn: two sheets, a tray with an arrow out or in, and the tick that answers. */
export const marks = `<svg viewBox="0 0 16 16" aria-hidden="true"><path class="mark-copy" d="M5.5 5V2.5h8v8H11M2.5 5.5h8v8h-8z"/><path class="mark-send" d="M8 9.5V2M5.2 4.6 8 1.8l2.8 2.8M5 7H3v7h10V7h-2"/><path class="mark-load" d="M8 2v7.5M5.2 6.8 8 9.6l2.8-2.8M3 10v4h10v-4"/><path class="mark-done" pathLength="1" d="M3 8.6 6.4 12 13 4.6"/></svg>`;

/**
 * @param {string} command
 * @param {string} name what the command is, for a reader who hears the key
 * @param {"en" | "ko"} lang
 */
export const copyKey = (command, name, lang = "en") => `<button class="copy-key" type="button" data-copy="${esc(command)}" data-lang="${lang}" aria-label="${words[lang].copies}: ${esc(name)}">${marks}<span>${words[lang].copy}</span></button>`;

/**
 * Wire one copy key: the command goes to the clipboard, or is selected for
 * the reader where that is refused, and the key says which. It dispatches
 * `copied` once the command is with the reader.
 * @param {HTMLButtonElement} button
 * @param {HTMLElement} status the live region that says it aloud
 * @param {AbortSignal} signal
 * @param {{ title: string, url: string }} [page] what goes with a command sent on: the install guide, or the page it stands on
 */
export function mountCopy(button, status, signal, page) {
  const say = words[button.dataset.lang], word = button.querySelector("span"), command = button.dataset.copy;
  // Whatever the key says is part of what it is called.
  const which = button.getAttribute("aria-label").slice(say.copies.length);
  const call = (text, name = text) => { word.textContent = text; button.setAttribute("aria-label", name + which); };
  let sends = false, timer, said = null;
  function rest() {
    clearTimeout(timer);
    delete button.dataset.answer;
    if (sends) call(say.send, say.sends); else call(say.copy, say.copies);
    // Another key may have spoken since, if only the same words: the region is theirs then.
    if (status.firstChild === said) status.textContent = "";
  }
  function answer(kind, message) {
    if (signal.aborted) return;
    clearTimeout(timer);
    button.dataset.answer = kind;
    call(say[kind]);
    status.textContent = message;
    said = status.firstChild;
    timer = setTimeout(rest, 1800);
    button.dispatchEvent(new CustomEvent("copied", { bubbles: true }));
  }
  async function copy() {
    // Refused, or not there at all: outside a secure page the browser has no clipboard to offer.
    try { await navigator.clipboard.writeText(command); } catch {
      getSelection().selectAllChildren(button.parentElement.querySelector("code"));
      answer("selected", say.blocked);
      return;
    }
    answer("copied", `${say.copied}: ${command}`);
  }
  const send = () => navigator.share({ ...(page ?? { title: say.title, url: new URL(say.guide, location.href).href }), text: command }).then(
    () => answer("sent", `${say.sent}: ${command}`),
    // Closing the share sheet is a change of mind, not a failure.
    error => { if (error.name !== "AbortError") return copy(); },
  );
  button.addEventListener("click", () => { if (sends) send(); else copy(); }, { signal });
  visitor().then(({ phone }) => {
    if (signal.aborted || !phone || !navigator.share) return;
    sends = true;
    button.toggleAttribute("data-sends", true);
    rest();
  });
  signal.addEventListener("abort", () => {
    sends = false;
    button.removeAttribute("data-sends");
    rest();
  }, { once: true });
}
