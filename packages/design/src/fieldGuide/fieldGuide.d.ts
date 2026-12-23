/** Static markup for the whole page; safe to render on a server. */
export function pageHtml(): string;
/** Wire the page rendered from `pageHtml()` inside `page`; returns cleanup. */
export function mountFieldGuide(page: HTMLElement): () => void;
/** The sheets along the C, in sheet units (left, top) and reading order: for landscape sheets, then for portrait ones. */
export const paths: [number, number][][];
/** Inline <head> script: decides the first-visit loader before the first paint. */
export const introGate: string;
