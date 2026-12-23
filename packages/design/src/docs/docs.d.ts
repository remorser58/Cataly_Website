/** The map of a documentation page: its section headings on one thread. Titles are HTML. */
export function mapHtml(sections: { id: string, title: string }[], lang: "en" | "ko"): string;
/** Wire a documentation page, its map and its copy keys; returns cleanup. */
export function mountDocs(page: HTMLElement): () => void;
