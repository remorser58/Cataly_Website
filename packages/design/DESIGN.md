---
name: "Cataly"
version: "alpha"
colors:
  # Board paper: the opening loader's porcelain, the surface every scene lies on.
  paper: "#fff9f3"
  paperMark: "#e9d3cb"
  paperInk: "#2a1420"
  paperQuiet: "#6b4a58"
  # Scene grounds, one per chapter family.
  ink: "#1c131d"
  wine: "#2b1226"
  dusk: "#1f1833"
  crimson: "#5d0b20"
  crimsonDeep: "#2a0812"
  rose: "#f3e7e1"
  # Type on dark and on rose.
  light: "#fff6f1"
  lightMuted: "#d9c4cb"
  roseMuted: "#5e3d4f"
  # One accent, used rarely; its deep form is for light grounds.
  ruby: "#ff5b78"
  rubyDeep: "#a80c2a"
  apricot: "#ffd0a0"
  # Status only.
  mint: "#8fe0b4"
  mintDeep: "#1d6e46"
  amber: "#f4b183"
  shade: "#12060c"
  # Semantic roles.
  canvas: "{colors.ink}"
  text: "{colors.light}"
  muted: "{colors.lightMuted}"
  stroke: "{colors.paperMark}"
  accent: "{colors.ruby}"
  action: "{colors.light}"
  onAction: "{colors.ink}"
  focus: "{colors.ruby}"
typography:
  display:
    size: "clamp(3rem, 8.4vw, 8.4rem)"
    family: "\"Bodoni Moda\", Georgia, serif"
    weight: 700
    height: 0.98
    tracking: "-.055em"
  title:
    size: "clamp(2.25rem, 4.1vw, 4.25rem)"
    family: "\"Bodoni Moda\", Georgia, serif"
    weight: 700
    height: 1.02
    tracking: "-.04em"
  lead:
    size: "clamp(1.5rem, 2.3vw, 2.125rem)"
    family: "\"Bodoni Moda\", Georgia, serif"
    weight: 700
    height: 1.12
    tracking: "-.025em"
  subhead:
    size: "1.375rem"
    family: "\"DM Sans\", system-ui, sans-serif"
    weight: 500
    height: 1.25
    tracking: "-.01em"
  body:
    size: "1rem"
    family: "\"DM Sans\", system-ui, sans-serif"
    weight: 400
    height: 1.6
    tracking: "normal"
  small:
    size: ".875rem"
    family: "\"DM Sans\", system-ui, sans-serif"
    weight: 500
    height: 1.45
    tracking: "normal"
  caption:
    size: ".8125rem"
    family: "\"DM Sans\", system-ui, sans-serif"
    weight: 500
    height: 1.4
    tracking: ".01em"
  code:
    size: ".9375rem"
    family: "\"JetBrains Mono\", ui-monospace, monospace"
    weight: 500
    height: 1.5
    tracking: "normal"
  numeral:
    size: "clamp(2.5rem, 4.4vw, 4rem)"
    family: "\"DM Sans\", system-ui, sans-serif"
    weight: 500
    height: 1
    tracking: "-.03em"
spacing:
  xs: ".25rem"
  sm: ".5rem"
  ms: ".75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  xxl: "3rem"
  huge: "4rem"
  vast: "6rem"
  edge: "clamp(1.5rem, 6vw, 7rem)"
  top: "clamp(5.5rem, 15svh, 10rem)"
  foot: "clamp(2rem, 7svh, 5rem)"
rounded:
  control: "10px"
  sheet: "18px"
  slip: "4px"
  round: "999px"
components:
  target: "2.75rem"
  line: "1px"
  focusWidth: "2px"
  focusOffset: "3px"
  measure: "34rem"
  column: "min(40vw, 34rem)"
  bar: "4.5rem"
  paperShadow: "0 24px 48px -24px color-mix(in srgb, var(--color-shade) 70%, transparent)"
  sheetShadow: "0 50px 90px -40px color-mix(in srgb, var(--color-paper-ink) 60%, transparent), 0 8px 24px -12px color-mix(in srgb, var(--color-paper-ink) 40%, transparent)"
  boardTile: "96px 92px"
  boardPerspective: "1500px"
  boardGap: ".05"
  boardTravel: "1.1"
  boardTravelTouch: "1.6"
  boardRest: ".15"
  boardRestBeat: ".3"
  boardRestTouch: ".35"
  boardRestBeatTouch: ".75"
  boardScrollScreen: "900"
  boardMeltFeather: ".2"
  boardMeltDrift: ".06"
  boardVeil: ".74"
  boardPull: ".42"
  boardPullNarrow: ".3"
  boardTilt: "10"
  boardTiltNarrow: "6"
  boardSmoothing: "95"
  boardLiftHead: "110"
  boardLiftStates: "64"
  boardLiftArt: "18"
  boardOverview: ".24"
  boardFilm: "3200"
  guideMap: "2.125rem"
  guideJewel: "2.75rem"
  guideTug: ".5rem"
  threadNode: ".625rem"
  threadStep: "3.25rem"
  sealSize: "4.5rem"
  slipWidth: "5.5rem"
  lensSize: "8.25rem"
  lensSizeNarrow: "5.75rem"
  lensZoom: "1.12"
  palmSize: "13%"
  lampSize: "1.375rem"
  settleTime: "640ms"
  settleCurve: "linear(0, .051, .171, .322, .477, .62, .742, .841, .916, .969, 1.004, 1.025, 1.035, 1.038, 1.037, 1.032, 1.026, 1.02, 1.015, 1.01, 1.006, 1.003, 1.001, 1)"
  holdTime: "900"
  jumpTime: "620ms"
  scrim: "linear-gradient(to right, color-mix(in srgb, var(--scene-bg) 92%, transparent) 0%, color-mix(in srgb, var(--scene-bg) 72%, transparent) 34%, transparent 62%)"
  scrimNarrow: "linear-gradient(to bottom, color-mix(in srgb, var(--scene-bg) 70%, transparent), transparent 24% 40%, color-mix(in srgb, var(--scene-bg) 88%, transparent) 66%, var(--scene-bg) 86%)"
  openingPaper: "{colors.paper}"
  openingWeight: 700
  introRuntime: "2200ms"
  introWord: "clamp(4rem, 19vw, 27rem)"
  introStroke: "2px"
  introSkipSize: ".875rem"
motion:
  duration:
    instant: "70ms"
    quick: "110ms"
    short: "150ms"
    medium: "240ms"
    long: "400ms"
    signature: "1350ms"
  easing:
    productive:
      standard: "cubic-bezier(.2,0,0,1)"
      entrance: "cubic-bezier(0,0,.2,1)"
      exit: "cubic-bezier(.4,0,1,1)"
    expressive:
      standard: "cubic-bezier(.4,0,.2,1)"
      entrance: "cubic-bezier(.2,.7,.2,1)"
      exit: "cubic-bezier(.5,0,.75,0)"
---
# Cataly — design contract

## Experience
A developer arrives with a software task, sees who Cataly is, installs it, then follows one request through the room, a lane, evidence, approval, operations and other machines. The page is one very large board of paper: the opening and every chapter are sheets laid out on it, and scrolling moves a camera across the board (owner, 2026-12-01: "엄청 큰 도화지 위에 각 요소들이 3D 로 트랜지션 … hero -> 1 -> 2 할 때 그 KPR 처럼"). Between chapters one sheet melts into the next while a verdict plays: the example lane says it is done, Cataly runs the agreed check and answers with the result (owner, 2026-12-02: "트랜지션 자체는 … 부드럽게 사라르륵 녹는 걸 … 그 사이에 이러한 내러티브를 함축한 트랜지션"); at rest the camera sits flat on one sheet. The last move pulls back, tilts and lifts each sheet's title, instrument and art to different depths until the whole board shows with the invitation to install. The sheets lie along the stroke of a C, Cataly's initial (owner, 2026-12-02: "마지막에 모여 있는거 C 처럼"): the camera writes the letter from the top right, leftwards, down the side and rightwards along the foot, and the overview shows it whole. The letter stays round on every screen (owner, 2026-12-02: "모바일도 둥근 C로"): landscape sheets draw a tall C (three along the top and the foot, three down the side), a phone's upright sheets a wide one (four along the top and the foot, one at the side); the board takes the stroke closer to a round C at the screen's proportion. Installation comes right after the opening. Scroll stays native everywhere; only the camera is smoothed. There is no chapter rail and no visible page scrollbar (owner, 2026-12-01). The guide's miniature comes closest to one; it stays, because without it the whole board opens only at the foot of the page (brief, 2026-12-23: "지도는 그대로 두고").

The page leads by what lies on it, not by instructions (brief, 2026-12-22: "텍스트나 버튼에 의존하지 말고 사용자 경험과 플로우를 유도해"). Scroll tells every instrument's story, forwards and back; the first drag, tap or key on one takes it over, until the camera has rested on another sheet. A thumb that only scrolls the page from there takes nothing over. The one story scroll cannot tell is the approval: nothing passes before the reader's own hand does it. What can be handled looks like it: a jewel is the thing to take hold of (the guide, the tape, the plug), a ring is a place to lay a hand, and no text explains how. What the reader writes goes with them: the sealed brief travels from sheet to sheet as a slip, and the room and the lane quote it. Finishing something points on (the jewel tugs once); a choice never moves the page by itself. A reload, Back and Forward come back to the same place on the board and the same words in the brief.

## Foundations
- **Board.** `paper` with the loader's crescent-and-jewel marks in `paperMark` (the loader's own mark path, painted once by the board in the `paperMark` token colour). It is only seen while the camera travels and at the closing overview. Between chapters the board is at night: `shade`, its marks faint, so a move never flashes paper between two dark scenes; it turns to paper only as the camera pulls back to the closing overview (owner, 2026-12-02: "전환은 다양하게 해도 되는데 연결감만 제대로"). Text on the paper board uses `paperInk`; on the night board the bar reads in `light`.
- **Scenes.** Each chapter sets one ground (`ink`, `wine`, `dusk`, `crimson`, `rose`) and reads its type from `light`/`lightMuted` or, on `rose`, `paperInk`/`roseMuted`. The accent is `ruby` on dark grounds and `rubyDeep` on rose; `apricot` is the accent on crimson. Status colours (`mint`, `amber`) only mark states.
- **No decoration surfaces.** No glass, backdrop blur, glow blobs, radial washes or gradient text. The evidence lens is the one optical surface on the page: inside it the record reads as the checks found it, a little larger (`lensZoom`), with no blur, because the lens is the instrument. A surface is either the scene ground, a solid tint of it (`color-mix` with its own text colour) or a paper object (brief, report) with `paperShadow`.
- **Contrast (computed, WCAG 2.x, solid grounds).**

  | Text | Ground | Ratio |
  | --- | --- | --- |
  | light / lightMuted | ink | 17.0 / 11.0 |
  | light / lightMuted | wine | 16.2 / 10.4 |
  | light / lightMuted | dusk | 15.9 / 10.3 |
  | light / lightMuted / apricot | crimson | 12.8 / 8.3 / 9.6 |
  | paperInk / roseMuted / rubyDeep / mintDeep | rose | 14.2 / 7.7 / 6.3 / 5.1 |
  | paperInk / paperQuiet | paper | 16.5 / 7.3 |
  | ruby | ink / wine / dusk | 6.1 / 5.8 / 5.7 |
  | ink on ruby, crimson on apricot (filled controls) | — | 6.1 / 9.6 |
  | mint / amber | ink | 11.6 / 9.9 |

  Text over art is only placed on a `scrim`; its contrast is checked in the page stories, not assumed.

## Typography
Bodoni Moda (bold) sets the wordmark, chapter titles and the few large serif phrases (`lead`). DM Sans sets everything else. JetBrains Mono is only for text a reader copies or reads as code: install commands and the example brief field (owner, 2026-12-01). Labels, times and status are DM Sans; times use tabular figures. The scale is closed: `display`, `title`, `lead`, `subhead`, `body`, `small`, `caption`, `code`, `numeral`. No uppercase labels, no eyebrow or numbered kicker above titles, no single accented word in a heading, no middle-dot meta strings, no arrows appended to link text. Headings use `text-wrap: balance`, body `pretty`; body lines stay under `measure`.

## Space and layout
Whitespace carries the hierarchy (owner, 2026-12-01: "여백이 매우 중요해"). Spacing comes from the 4px scale. Inside a group: `sm`–`md`; between groups: `xl`–`xxl`; around the sheet: `edge`; a title starts at `top`, below the fixed bar. Every sheet is exactly one viewport. Its column (title, instrument, caption) sits on the side the art leaves free, `column` wide, left-aligned to `edge`; the caption follows the instrument at `xl`, never pinned to the far bottom. Phones use one column under the title, and nothing on a phone is cut (owner, 2026-12-02: "모바일에서 화면 잘리지 않게 … 그 배경도 잘리지 않게"): a sheet is as tall as the large viewport, so its ground reaches the bottom whether toolbars show or not, while everything you read sits inside the small viewport; every beat fits above its marks (the shortest phones take one step less air, and a column that still overflows zooms down, never below 85%); pictures keep their whole 3:2 composition (see Imagery). On phones with the height for it, a chapter's art band starts under the bar, so the bar never sits on a picture, and the beat marks follow the tallest beat rather than the foot of the screen; what is handled in the picture is placed in percent of the picture (`.fg-pic`), so it stays on its spot at every size; a lane's keys stand on the foot of its strips; the evidence band always sits under the bar, and where the lens has no room between the bar and the title it lies ready on the paper; on the opening the verbs and wordmark fade in place instead of sliding through the portrait and the bar (owner, 2026-12-02: "글자나 컴포넌트가 겹치는게 있고"). A phone on its side, or any window as low, is too low for a column under a picture: the picture stands left with the title on its foot and the caption under it, the instrument right of them with the full height. A screen too small to compose a sheet on at all (a page zoomed to 400%, a wide window only a few lines high) has no board: the same sheets follow one another as an ordinary document (`src/fieldGuide/plain.css`), and a page zoomed in the middle of a visit changes over with the reader's place and everything done on the sheets kept. Nothing is centred except where symmetry is the idea (the closing invitation).

## Components and states
- **Board** (`src/fieldGuide/board.js`): stage, paper, world and track. Values: `board*` tokens. Reduced motion: the camera cuts between sheets, no pull-back, tilt or lift.
- **Bar**: brand at left, Install and GitHub at right; light on dark sheets, `paperInk` on the board and rose sheets, except where the bar lies on a picture (the rose sheet's brand on wide screens).
- **Guide** (`src/fieldGuide/guide.js`): the board in miniature with a jewel on a thread under it, in the margin left of the column, on phones in the foot of the sheet. A ruby frame moves over the miniature exactly as the camera moves over the board, and the sheets already read stay lit, so the letter is written as the page is read. The miniature opens the whole board. The jewel takes the reader to the next part: the page scrolls for them at a pace the verdict can be read at (`boardFilm`), and any wheel, touch, key or step back of theirs takes the scroll back; pressed again, the jewel is there at once. On the first screen, where nothing else says that the page goes on, the jewel hangs lower and larger (on phones from the wordmark) and tugs at its thread until the reader has moved.
- **Sheet**: a chapter's ground, art, title, beats and an optional beat indicator. Only the sheet under the resting camera takes input. At rest a sheet is the whole screen with square corners; its `sheet` radius shows only while the board does (travel and the closing overview), never as paper in the screen's corners (owner, 2026-12-02: "모바일에서 둥글게 짤리는 부분").
- **Instruments**: install path (three steps on one thread, starting with the way for the visitor's system; a command taken along lights the next step), fit check (starts on the visitor's own machine where the browser names it; one row of keys each for system and processor, the verdict in words; no native selects), sealed brief, room routing, lane strips (the picture itself in four), evidence lens, approval by hand (kept on her palm or on the ruby for `holdTime`, or with the card's keys), watch tape, worker cable. Each has focus-visible, hover and the states its story lists. Whatever can be dragged can also be tapped, and has a native control behind it for the keyboard. Pills are only for real controls; status is text.
- **Touch**: a control answers a pointer's hover and a finger's press with the same look. On touch that look shows only while the control is pressed, never as a hover left behind after the tap. A tap answers at once (no double-tap zoom on the page; pinch still zooms), and a focused field never zooms the page in.
- **Copy key** (`src/components/copyKey.js`): beside every command, here and in the documentation. It says and draws what it did: a tick for copied; where the clipboard is refused, the command stands selected and the key keeps its mark. A phone runs none of these commands, so there it sends them on through the share sheet. The command itself is always shown whole and breaks only at a space or after a slash.
- **Closing**: the whole board in view, one invitation, the install command with copy as the primary action, GitHub as a text link, licence as small print. The sheets on the board are the way back into the page: each rises to the pointer or the focus and opens where it lies.
- **Documentation** (`src/docs/`): one column on paper. The page's sections hang on one thread in the margin, with the jewel where the page is being read; where there is no margin, the section under way stays at the top of the screen and opens the thread.
- **404** (`src/pages/404.astro` of the site): the miniature with its frame off the board; pointing at a link takes the frame to the sheet it leads to.

## Motion
One signature: the board camera. Every move between chapters is a melt (owner, 2026-12-02: "존나 부드럽게 사라르륵 녹는 걸"; it replaces the eight varied KPR moves of 2026-12-01): both sheets stay in view and drift `boardMeltDrift` along the move, and the next sheet seeps in through a soft, uneven front (`boardMeltFeather`) from the side the C goes on to. The last move is the overview: the camera pulls back, tilts and lifts the layers until the whole board shows. Sheets lie edge to edge on one grid (`boardGap`) and the board stays at night between chapters, so the moves keep their connection (owner, 2026-12-02: "연결감만 제대로"); the leaving sheet's layers run on ahead while the arriving sheet's come in from the same side, the title fastest and the art slowest. In the middle of every melt a verdict plays (src/fieldGuide/verdict.js, copy in content.js): the example lane's claim, the command Cataly ran, the call, one line of evidence; a refuted claim is struck through in `ruby`, a confirmed call reads in `mint`. It is sharp and specific: a real command, a real number, a file and line (owner: "날카롭고 명확하면서 증거있게 반박"). The leaving sheet's words have gone before it and the arriving sheet's come after it; the scene dims (`boardVeil`) on the verdict's side only. Travel is `boardTravel` screens long so the verdict can be read. Within a sheet, beats hand over in turn: the old one clears in `short`, then the new one enters, never two layers of words at once. Beside the verdict the sealed brief crosses as a slip, from where the request stood on one sheet to where the next takes it up. Every other motion answers an action (select, seal, copy, approve) in `quick`–`medium`; a thing let go goes once past its place and settles on it (`settleTime`, `settleCurve`). A link to another stop is a cut, and the browser carries the eye across it (`jumpTime`): the sheet grows out of its place on the board, or shrinks back into it. What moves unasked is rare, ends by itself in under three seconds and is not repeated on a sheet once answered: the jewel's tug, the ring that asks for the hand, the sheets rising one after another when the board first lies whole. Travel is scroll-scrubbed, so it reverses exactly. Reduced motion: no camera travel, no melt, no loader, beats switch instantly; the verdict appears whole for the middle of a move, without building up.

A move is compositor work. From one frame to the next only transforms and opacities change: the melt's front is the arriving sheet's own mask, painted once and slid with the sheet as a window; the opening portrait is laid out where it rests and posed by transform in between; the board's night is a layer that thins out. Nothing on a sheet at rest needs an offscreen pass (no group opacity, no mask); an effect that is away is hidden, not transparent. A resized window or a turned phone keeps the camera's place on the board (the same stop and beat), not its offset in pixels.

Scroll is felt in wheel notches and finger travel, so the scroll budget is set by input, not by one number for all (owner, 2026-12-06: "한번 스크롤 했을때 화면이 안바뀌어가지고 이게 불편"; then "PC 는 조금 더 내려야 내려가는데 자연스럽게 안넘어가지는 느낌", "모바일은 너무 빨리 넘어가져"). A pull of a wheel is a few notches of 100 px; a finger's flick carries a screen or two. With a mouse a move is `boardTravel` screens and a chapter rests `boardRest` plus `boardRestBeat` for each beat: about ten notches to cross, about four to leave a rest. Where the pointer is coarse (`boardTravelTouch`, `boardRestTouch`, `boardRestBeatTouch`) both are longer, so a flick lands on a chapter and does not run past it. The opening plays over 2.56 screens and holds its lane for one beat's rest. A screen of this budget is the small viewport's height and never more than `boardScrollScreen` px: a taller screen does not ask for more notches.

## Imagery
The approved opening portrait and the single-outfit scene set (`src/assets/scene-*.webp`, provenance in `assets.json`). Art is never text background behind instruments without a scrim, and never cut by a shape: a choice in an instrument may push the camera in slightly on wide screens, nothing more. On phones art is never cropped: a chapter's band shows the whole picture, full width when the screen has the height, otherwise smaller and centred with its sides fading into the ground, and without push-in; the opening starts on the whole portrait as a full-width plate. No KPR media ships.

Each scene picture ships in three widths: the approved 1536 px original and 1200 and 840 px copies resized from it (`assets.json`, `src/fieldGuide/art.js`), so a phone fetches and decodes less. Once the page has loaded, the chapters' art is fetched in reading order, one picture at a time; a picture that is still not there when its sheet shows comes in softly once it is decoded, never as a pop.

## Governance
Change values here, run `bun run tokens`, then `bun run test`, `bun run test-storybook` and `bun run build-storybook`. Components read only generated custom properties. Storybook is the review surface; `bun run build` at the repository root builds the full page.
