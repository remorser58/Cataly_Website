// The field guide's copy and structure, in reading order. Installation comes
// first, then one example request followed from the room to the proof. Each
// chapter keeps one hands-on instrument; a second beat appears only where the
// same example needs one more step. Instruments own their markup (`art`).
import { scenes } from "./art.js";
import * as setup from "./instruments/setup.js";
import * as signal from "./instruments/signal.js";
import * as objects from "./instruments/objects.js";
import * as operations from "./instruments/operations.js";
import { controlArt } from "./instruments/control.js";

// The documentation pages the sheets point to for the full answer.
export const docs = {
  quickstart: "/docs/quickstart/",
  lanes: "/docs/lanes/",
  korean: "/ko/",
};

/**
 * @typedef {{ h: string, p: string, art: string }} Beat
 * @typedef {{ id: string, title: string, art: import("./art.js").Art, theme: string, col: "left" | "right",
 *   whole?: boolean, states: Beat[] }} Chapter
 */

/** @type {Chapter[]} */
export const chapters = [
  {
    id: "get-started", title: "Get started.", art: scenes.install, theme: "dusk", col: "left",
    states: [
      {
        h: "Install Cataly",
        p: "On Windows 11 x64, download Windows Setup and choose Install, then Connect Discord. If you install from the command line, run cataly setup.",
        art: setup.art.install,
      },
      {
        h: "Check where it runs",
        p: "Cataly runs on Linux and macOS (x86_64 or arm64) and natively on Windows 11 (x64). No WSL required.",
        art: setup.art.fit,
      },
    ],
  },
  {
    id: "example", title: "Give it an outcome, not a script.", art: scenes.request, theme: "ink", col: "left",
    states: [
      {
        h: "A goal, in your own words",
        p: "Say what you want and what must stay intact. This is an example brief; nothing is sent.",
        art: signal.art.example,
      },
      {
        h: "Three things in one sentence",
        p: "The flaky test is the symptom. The request also says what must not change and how the fix should be proven.",
        art: signal.art.principles,
      },
    ],
  },
  {
    id: "channels", title: "Write in a room. The lead picks it up.", art: scenes.channels, theme: "wine", col: "left",
    states: [
      {
        h: "A request arrives",
        p: "Write in your home room, #cataly after setup, on Discord, Telegram or Slack. The hub on your machine passes it to the lead: one long-running OMP session.",
        art: signal.art.channels,
      },
    ],
  },
  {
    id: "lanes", title: "Big work gets its own lane.", art: scenes.lanes, theme: "dusk", col: "left", whole: true,
    states: [
      {
        h: "A lane is a session with a job",
        p: `The lead answers small requests itself. For a bigger job it opens a lane: another OMP session in its own worktree, with a brief, done checks and its own thread. <a href="${docs.lanes}">How lanes work</a>`,
        art: objects.art.lanes,
      },
    ],
  },
  {
    id: "proof", title: "Done is checked, not claimed.", art: scenes.evidence, theme: "rose", col: "right", whole: true,
    states: [
      {
        h: "A lane saying it is done is not proof",
        p: `Done checks are agreed when the lane opens. Cataly runs them and reports what passed and what remains unverified. <a href="${docs.lanes}#done-checks">How Cataly checks a lane is done</a>`,
        art: objects.art.proof,
      },
    ],
  },
  {
    id: "control", title: "You stay in control.", art: scenes.approval, theme: "ink", col: "left",
    states: [
      {
        h: "Permission is not proof",
        p: "Cataly asks in your room before it deploys, merges, publishes, deletes or spends. Approving lets it try; the release still has to pass its checks.",
        art: controlArt,
      },
    ],
  },
  {
    id: "ops", title: "One quiet room for status.", art: scenes.ops, theme: "wine", col: "right",
    states: [
      {
        h: "Only post what changed",
        p: "Watch jobs stay quiet until something matters, then post it in #cataly-ops. Play this example watch, or jump to any time on the tape.",
        art: `<div class="example-log" data-control-log hidden></div>${operations.art.ops}`,
      },
    ],
  },
  {
    id: "workers", title: "More machines, one hub.", art: scenes.environment, theme: "dusk", col: "left",
    states: [
      {
        h: "Other machines become workers",
        p: "One hub and one bot can use other machines as workers over SSH. If a worker is offline the lane waits; if the connection drops, the same session resumes.",
        art: operations.art.workers,
      },
    ],
  },
];

/**
 * What plays between two chapters: the example lane says it is done, Cataly
 * runs the check agreed for it and answers with the result. One entry per
 * move into a chapter (the first is opening → Get started); the same example
 * as the chapters, the flaky login test and PR #18.
 * @typedef {{ claim: string, run: string, result: string, call: string, held: boolean, evidence: string }} Verdict
 * @type {Verdict[]}
 */
export const verdicts = [
  { claim: "Fixed the flaky login test.", run: "bun test login.spec.ts --rerun-each 20", result: "17 of 20 passed", call: "Not done.", held: false, evidence: "login.spec.ts:41  timed out after 5000 ms" },
  { claim: "All 20 runs pass now.", run: "git diff main -- test/login.spec.ts", result: "The fix is a retry", call: "Not done.", held: false, evidence: "login.spec.ts:38  + retry: 3" },
  { claim: "Race fixed. 20 of 20 pass.", run: "git diff main --stat -- src/api/", result: "The API changed", call: "Not done.", held: false, evidence: "src/api/session.ts  login() now returns a Promise" },
  { claim: "API untouched. Ready for review.", run: "bun test --rerun-each 20", result: "240 of 240 passed", call: "Checked.", held: true, evidence: "git diff main --stat -- src/api/  (empty)" },
  { claim: "PR #18 is merged.", run: "gh pr view 18 --json state,reviewDecision", result: "It is still open", call: "Not done.", held: false, evidence: "state: OPEN  reviewDecision: REVIEW_REQUIRED" },
  { claim: "Approved. Merging now.", run: "gh pr view 18 --json reviews", result: "Nobody has approved it", call: "Not yet.", held: false, evidence: "reviews: []" },
  { claim: "Merged.", run: "gh pr view 18 --json state,mergedAt", result: "Merged after your approval", call: "Checked.", held: true, evidence: "state: MERGED  mergedAt: 2026-12-02T14:02:11Z" },
  { claim: "Deployed and healthy.", run: "curl -fsS staging.example.com/health", result: "200 from 3 of 3 workers", call: "Done.", held: true, evidence: "HTTP/2 200  worker-1 worker-2 worker-3" },
];

export const install = {
  command: "npm install --global cataly",
  guide: docs.quickstart,
  source: "https://github.com/vntrevx/Cataly",
};
