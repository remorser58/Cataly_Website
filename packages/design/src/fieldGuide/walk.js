// Tab walks the page in reading order, through every beat of every sheet to
// the closing invitation. A part the camera has not reached is inert, so the
// browser alone would step over it, and from the bar it would pull the reader
// back to the first sheet. Here the camera goes to the next part first and
// the focus follows. Everything else about Tab stays the browser's.

/**
 * @typedef {{ el: HTMLElement, go: () => void, shown: () => boolean }} Part
 *   `go` brings the camera to the part, `shown` tells whether it is there.
 * @param {HTMLElement[]} heads what comes before the parts: the bar, the guide
 * @param {Part[]} parts in reading order
 * @returns {() => void} cleanup
 */
export function walkByTab(heads, parts) {
  const controller = new AbortController();
  // Of a group of radios Tab knows one: the checked one, or the first while none is.
  const mates = (a, b) => a === b || (a?.type === "radio" && b?.type === "radio" && a.name === b.name);
  const stops = el => [...el.querySelectorAll("a[href], button, input, textarea, [tabindex]")].filter(n =>
    n.tabIndex >= 0 && !n.disabled && !n.closest("[inert]") && n.checkVisibility({ visibilityProperty: true })).filter((n, i, all) =>
    n.type !== "radio" || n === (all.find(m => mates(m, n) && m.checked) ?? all.find(m => mates(m, n))));
  document.addEventListener("keydown", ev => {
    if (ev.key !== "Tab" || ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
    const focus = document.activeElement, step = ev.shiftKey ? -1 : 1;
    const at = parts.findIndex(p => p.el.contains(focus));
    let next;
    if (at >= 0) {
      if (!mates(focus, stops(parts[at].el).at(step > 0 ? -1 : 0))) return;
      next = at + step;
    } else {
      // From the bar, or from nowhere once the first screen is behind, the
      // reader goes on with what is on screen.
      const shown = parts.findIndex(p => p.shown());
      const leaving = focus === heads.flatMap(stops).at(-1) || (focus === document.body && shown > 0);
      if (step < 0 || !leaving) return;
      next = Math.max(0, shown);
    }
    for (; parts[next]; next += step) {
      parts[next].go();
      const target = stops(parts[next].el).at(step > 0 ? 0 : -1);
      if (!target) continue;
      ev.preventDefault();
      target.focus({ preventScroll: true });
      return;
    }
  }, { signal: controller.signal });
  return () => controller.abort();
}
