# Cataly design
Own the visual system and the homepage implementation for the Astro site at the repository root, which imports this workspace package. Use Bun and the root lockfile. Never commit or publish without explicit owner instruction.

## Commands
- Install from the repository root: `bun install --frozen-lockfile`.
- Generate (needs `uv`): `bun run tokens`. Check: `bun run tokens:check`, `bun run test`, `bun run typecheck`, `bun run design:lint`.
- Review: `bun run storybook`. Verify: `bun run test-storybook` and `bun run build-storybook`.
- Full page: `bun run build` at the repository root (writes `dist/`).

## Layout
DESIGN.md owns every value; generated/ is compiler output. src/fieldGuide/ is the homepage: board.js (scroll-driven camera over one paper board), fieldGuide.js (page assembly), sheet.js/sheet.css (chapter sheets), content.js (copy and structure), opening.ts/opening.css (opening sheet), guide.js (miniature, jewel and the closing board's links), slip.js (the request between sheets), walk.js (Tab in reading order), instruments/ (one module per hands-on instrument; base.css holds the shared control primitives, stage.js the story, drag and placing rules). src/docs/ is the documentation pages' map and styles. src/components/ holds the copy key and the visitor's machine, and wraps the page for React (Homepage, Sheet). src/assets/ holds licensed fonts and approved Cataly art. stories/ renders the same implementation the website imports.

## Rules
- Pages and instruments never define colours, font sizes or families: add a value to DESIGN.md, run `bun run tokens`, use the generated custom property. `test/tokens.test.ts` rejects literals under src/.
- Scene colours come from the `--scene-*` variables set per chapter theme in sheet.css.
- Every instrument mount works when its chapter is rendered alone, is idempotent and returns a cleanup.
- An instrument tells its story as a function of the scroll through `story()` (stage.js) and gives it up to the first hand; what a drag does, a tap and the keyboard do too.
- Scroll stays native; only the board camera reads it. Do not intercept wheel or touch.
- A move changes only transforms and opacities from frame to frame: no layout, mask, clip or colour change per frame. Nothing on a sheet at rest may need an offscreen pass (group opacity below 1, a mask): an effect that is away is `visibility: hidden`, not `opacity: 0`. A layer of its own is for what moves or fades and holds no small text.
- Chapter art comes from `src/fieldGuide/art.js`, three widths per picture; a new picture brings its smaller copies and their `assets.json` entries.
- The site renders `pageHtml()` on the server and mounts it with `mountFieldGuide` (`./field-guide` entry, no React). Module scope stays browser-free; the first frame before mount must equal the mounted opening (board.css), and `introGate` in <head> decides the loader before the first paint.
- Below `LEAST` (fieldGuide.js) nothing may depend on the board: `mountPlain` leaves no part inert and plain.css overrides what the board writes on the elements.
- Phones: sheets are `100lvh` tall and content keeps above `--sheet-hidden`; art is never cropped; every beat fits (sheet.css short-phone rules, then `fitSheets`).
- Do not import historical scratch prototypes or KPR assets.
