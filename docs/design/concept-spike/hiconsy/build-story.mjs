// Hiconsy lecture subtitles, as a scroll story: ten scenes on one picture.
// The picture follows the pipeline as I draw it when I present it: a conveyor belt. A recording rides in as a waveform,
// is cut into utterances, passes through Whisper with an adapter board on top, comes out as cards of text,
// is scanned (evaluation), stamped (correction) and dropped into three boxes (subtitles, timeline, summary).
// Under it runs the work's own history, one dot for about ten commits, and each scene lights the months it happened in.
//
// What is public here is deliberately abstract (spec §3 and §7.5): a drawing of how the system is organised;
// company data, lecture text and internal screens are left out; counts are rounded; the words on the cards are made up.
// The facts come from my own commit history and notes in the work repository, which is not part of this site.
//
//   node hiconsy/build-story.mjs   →   work/hiconsy-lecture-asr/story/index.html
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KIT = process.env.ANATOMY_KIT ?? join(homedir(), ".claude/skills/anatomy");   // the anatomy skill's folder (MIT)
const k = await import(`${KIT}/kit/iso-kit.mjs`);
const { kitScript } = await import(`${KIT}/scripts/inline-kit.mjs`);
const HERE = dirname(fileURLToPath(import.meta.url)), REPO = join(HERE, "..", "..", "..", "..");
const katex = (await import(`${REPO}/node_modules/katex/dist/katex.mjs`)).default;
const KATEX_VERSION = JSON.parse(readFileSync(`${REPO}/node_modules/katex/package.json`, "utf8")).version;
const { iso, depthOf } = k;

/* ---- the history: commits per month in the work repository, June 2025 to June 2026
        (git log --format=%ad --date=format:%Y-%m | sort | uniq -c). Counts only; nothing else of the repository is used ---- */
const MONTHS = [["J", 59], ["J", 567], ["A", 119], ["S", 1], ["O", 1], ["N", 0], ["D", 44], ["J", 67], ["F", 27], ["M", 23], ["A", 38], ["M", 5], ["J", 7]];
const COMMITS = MONTHS.reduce((n, [, c]) => n + c, 0);                       // 958
const ALL = MONTHS.map((_, i) => i);

// each scene: the step it belongs to, a heading, lines, the months it happened in (lit on the history strip),
// and a dated line from the commit log or my notes (translated)
const steps = [
  ["Lecture subtitle pipeline", "A lecture goes in. Subtitles, a timeline and a summary come out.", ["An education company records lectures every week, and every one of them needs subtitles.", "As the AI R&D intern I built the line that makes them: seven steps, from a recording to files a reviewer only has to check.", `Under the picture is the work itself: ${COMMITS} commits over a year, lit where each step happened.`],
    ALL, "2025-06-25 · first commit · “initial Korean ASR project structure”"],
  ["Step 1 · VAD chunking", "Cut the lecture where the speech pauses.", ["Whisper listens to thirty seconds at a time. Fed a whole lecture, the audio and its text stop lining up, and training fails.", "A voice detector finds where speech starts and stops, and each clip is paired with its own lines: about 100 hours became about 100,000 clips.", "Two sources: public Korean education speech, and the company's own lectures."],
    [1], "2025-07-01 · “apply the voice detector's API change, fix silent sections”"],
  ["Step 2 · LoRA fine-tuning", "Freeze the model. Train a small adapter.", ["Whisper stays as it is. Only an adapter trains, about 0.5% of the weights, on six GPUs.", "Training from scratch came first, then a larger setup that also trained the embeddings. Both did worse than the untouched model.", "One early bug: nothing dealt the data out, so all six GPUs read the same clips. The only sign was a counter reading epoch 0.08 where 0.27 was due."],
    [0, 1, 6, 7], "LoRA r = 16 · α = 64 · dropout 0.167 · 6 GPUs · 7 epochs · issue log #3.2 “epoch calculation error”"],
  ["Step 2 · Root cause: the repetition loop", "It would not stop.", ["The first fine-tuned models repeated themselves: a syllable, then the same syllable, until the output ran out of room.", "Decoding penalties hid it. Printing the token IDs showed something else: padding, end-of-text and start were all the same number, 50257. A rule about padding was also a rule about stopping.", "I gave padding its own ID, resized the embeddings to match and trained again. I claim the diagnosis; how much each change mattered I could not later measure."],
    [1], "2025-07-29 · my comment in the code · “EOS, PAD, BOS: why did these all come out the same value”"],
  ["Step 3 · Transcription", "Mount the adapter and transcribe.", ["For use, the adapter is mounted on the original Whisper.", "A folder of lectures is spread over the GPUs, one worker each, and one bad file does not stop the rest.", "Word-level timing turns the text into a subtitle file: every line knows when it was said."],
    [1, 2, 8], "2025-07-31 · “stable-ts” · 2026-02-02 · “batch test”"],
  ["Step 4 · Evaluation", "The lines never match.", ["A subtitle file is scored against a reviewer's. But every version cuts the lecture into lines differently.", "Paired by line number, a correct sentence in the wrong line counts as wrong, and the score says more about where the lines were cut than about what was heard.", "So each line is paired with the reviewer's line it overlaps most in time, and the words are compared after that. The limit: about a fifth of the reviewer's lines find no partner."],
    [7, 8, 9], "2026-03-01 · “implement timestamp-based evaluation”"],
  ["Step 5 · Correction", "Fix what sounds right and is wrong.", ["What is left after training is mostly sound: a term written as something that sounds the same.", "First I let a language model rewrite the lines. On one lecture it added about 3,600 words nobody had said, so that was dropped.", "Now known mistakes are replaced by rule and the rest are looked up: a term that sounds alike, letter by letter inside each syllable, and fits the sentence."],
    [2, 7, 10], "2026-04-06 · “automated detection of missed patterns, from corrected vs reference subtitles”"],
  ["Step 5 · A language model, kept to one job", "Spoken formulas into symbols.", ["A language model still has a place where sound is not the problem. A teacher says a formula aloud; the subtitle should show it written.", "An open 32-billion-parameter model does this from context, with no fine-tuning for it.", "It runs on the company's own server: squeezed to 4 bits, it fits on a single GPU."],
    [9, 10], "2026-04-06 · “feat(math): add a formula pass for Unicode conversion”"],
  ["Step 6 · Downstream generation", "One corrected file, three things to use.", ["From the corrected subtitles the line makes three files: the subtitles, a timeline and a summary of the lecture.", "The timeline groups lines three minutes at a time, finds where the topic turns, then names each part from what comes before and after it.", "The summary is written from the whole script and the timeline, in a fixed layout, and saved as a PDF."],
    [7], "2026-01-27 · “summary and timeline”"],
  ["Step 7 · Feedback loop", "Every correction goes back in.", ["Reviewers correct what is left. Their fixes return to the line twice: into the dictionary the correction step looks things up in, and into the next round of training.", "The model in use learned from the fixes made to the one before it."],
    [2, 6, 7, 10], "2025-08-06 · “prepare subtitle files for review”"],
];

/* ---- drawing helpers ---- */
const S = (paths, style) => k.solidSvg(paths, style);
const FLOOR = { x: -30, y: -124, w: 862, d: 250, r: 6 };
const BELT = { x: 40, y: -18, w: 624, d: 36, r: 3 }, BZ = 10;             // the belt, and the height of its top
const CUTS = [88, 122, 150, 186, 214];                                      // where the speech pauses
const CRATES = [[736, -86, "subtitles", ".srt"], [764, -16, "timeline", ".txt"], [736, 54, "summary", ".md"]];

/* ---- the line: one drawing. Built whole for a wide stage and for a tall one, and cut into four nearer views:
        with `crop`, only the floor inside it and what stands on that floor are drawn.
        The machines are always there; what changes from scene to scene is what rides on the belt ---- */
function line(P, id, crop = null) {
  const inside = (x, y) => !crop || (x >= crop.x && x <= crop.x + crop.w && y >= crop.y && y <= crop.y + crop.d);
  const at = (p) => iso(p, P), pt = (p) => at(p).map((v) => v.toFixed(1)).join(" ");
  const slab = (plan, z, h, { tone = "hi", bevel = 0.6 } = {}) => S(k.slabOf(plan, z, h, P, 4, bevel), { tone, crease: "lo" });
  const cyl = (cx, cy, r, z, h, { tone = "hi" } = {}) => S(k.cylinder(cx, cy, r, z, h, P, 24, 0.4), { tone, crease: "lo" });
  const res = (name, html) => `<g data-res="${name}">${html}</g>`, hot = (html) => `<g class="hot">${html}</g>`;
  const label = (part, x, y, s, { size = crop ? 7.5 : 10.5, show = 1 } = {}) => !inside(x, y) ? "" : `<g data-part="${part}" style="opacity:${show}">${k.faceTextSvg(k.topMatrix([x, y], 0.2, P, "x"), s, { size, tone: "hi" })}</g>`;
  const write = (x, y, z, s, size, cls) => `<text class="iso-face-text ${cls}" transform="${k.topMatrix([x, y], z, P, "x")}" font-size="${size}">${s}</text>`;
  const path = (cls, pts) => `<path class="${cls}" pathLength="1" d="M${pts.map(pt).join("L")}"/>`;
  // everything that stands on the floor is collected, then painted from the far side to the near side
  const things = [];
  const add = (part, anchor, html, { bias = 0, show = 1 } = {}) => inside(anchor[0], anchor[1]) &&
    things.push({ d: depthOf([anchor[0], anchor[1], 0], P) + bias, html: `<g data-part="${part}" style="opacity:${show}">${html}</g>` });
  // a card of text riding on the belt: white when it is right, red when it is wrong
  const card = (part, x, w, kind, lines, { size = 7, show = 1 } = {}) => add(part, [x + w / 2, 0],
    res(kind, slab({ x, y: -12, w, d: 24, r: 2 }, BZ, 2.5, { bevel: 0.3 })) + lines.map((s, i) => write(x + 3.5, lines.length > 1 ? -1 + i * 9.5 : 3.5, BZ + 2.7, s, size, kind === "bad" ? "on-bad" : "on-card")).join(""), { show });

  /* the floor, the names on it, the wires along it and the belt */
  const ground = crop ? { ...crop, r: 6 } : FLOOR, from = Math.max(BELT.x, ground.x), to = Math.min(BELT.x + BELT.w, ground.x + ground.w);
  const floor = [res("base", slab(ground, -5, 5, { tone: "mid", bevel: 1 })), k.lineSvg(k.planOutline(k.insetPlan(ground, 5), 0, P), { tone: "lo" })];
  floor.push(label("base", 40, -36, "public speech data"), label("base", 40, 50, "company lectures"), label("base", 398, -70, "evaluate"), label("base", 530, 92, "rules + lookup"), label("base", 598, -64, "local LLM"));
  for (const [x, y, name] of CRATES) floor.push(label("base", x, y + 44, name));
  if (!crop) floor.push(`<g data-part="loop" style="opacity:0">${path("route", [[692, 20, 0.3], [692, 108, 0.3], [504, 108, 0.3], [504, 74, 0.3]])}${path("route", [[504, 108, 0.3], [296, 108, 0.3], [296, 46, 0.3]])}${k.faceTextSvg(k.topMatrix([548, 121], 0.2, P, "x"), "reviewers' fixes", { size: 10.5, tone: "hi" })}</g>`);
  const wire = (a, b) => (inside(...a) || inside(...b) ? path("feed", [[...a, 0.3], [...b, 0.3]]) : "");
  floor.push(wire([572, -46], [572, -18]), wire([464, -48], [428, -34]), ...CRATES.map(([x, y]) => wire([712, 0], [x, y + 16])));
  floor.push(slab({ ...BELT, x: from, w: to - from }, 0, BZ, { tone: "mid" }));
  // the recording: a waveform lying on the belt, quiet where the speech pauses
  const loud = (x) => Math.min(...CUTS.map((c) => Math.min(1, Math.abs(x - c) / 9))) * (0.3 + 0.7 * Math.abs(Math.sin(x * 0.83) * Math.cos(x * 0.29)));
  const bars = []; for (let x = 54; x <= 242; x += 3.5) if (inside(x, 0)) { const a = 1 + 13 * loud(x); bars.push(`M${pt([x, -a, BZ + 0.3])}L${pt([x, a, BZ + 0.3])}`); }
  floor.push(`<path class="wave" d="${bars.join("")}"/>`);
  floor.push(`<g data-part="cuts" style="opacity:0">${CUTS.filter((c) => inside(c, 0)).map((c) => path("cutline", [[c, -25, BZ + 0.3], [c, 25, BZ + 0.3]])).join("")}</g>`);

  /* in: two sources of recordings */
  for (const y of [-40, 40]) add("base", [16, y], cyl(16, y, 4, 0, 16) + cyl(16, y, 20, 16, 5) + cyl(16, y, 6, 21, 2.5));

  /* the model: Whisper, a block the belt runs through; on top a board with the adapter (the only part that trains) and six GPUs */
  const M = [295, 0];
  add("base", M, slab({ x: 250, y: -44, w: 90, d: 88, r: 4 }, 0, 46) + k.faceTextSvg(k.sideMatrix([257, 44], 31, P, "left"), "whisper-large-v3", { size: 7.5, tone: "hi" }));
  add("base", M, res("board", slab({ x: 244, y: -50, w: 102, d: 100, r: 3 }, 46, 4, { bevel: 0.4 })) + [-14, 0, 14].map((y) => path("trace", [[288, y, 50.3], [294, y, 50.3], [294, y * 1.6, 50.3], [300, y * 1.6, 50.3]])).join("")
    + write(300, 43, 50.3, "GPU ×6", 7.5, "on-board"), { bias: 0.2 });
  add("base", M, hot(slab({ x: 254, y: -26, w: 34, d: 44, r: 2 }, 50, 5, { bevel: 0.4 })) + write(257, 15, 55.2, "adapter", 7, "on-card"), { bias: 0.4 });
  for (let i = 0; i < 6; i++) add("base", M, slab({ x: 300 + i * 6.5, y: -30, w: 3.5, d: 58, r: 0.5 }, 50, 26, { bevel: 0.2 }), { bias: 0.5 + i * 0.01 });

  /* out: text. What comes out of the model, first when it would not stop, then when it did */
  card("c1-bad", 356, 40, "bad", ["안안안안안"], { show: 0 });
  card("c1-good", 356, 40, "card", ["안녕하세요"]);

  /* evaluation: a scanner over the belt, and the meter it reports to */
  add("base", [424, -32], cyl(424, -32, 3, 0, 54));
  add("base", [424, -14], slab({ x: 421, y: -35, w: 6, d: 38, r: 1 }, 52, 4), { bias: 0.6 });
  add("base", [424, 0], slab({ x: 415, y: -9, w: 18, d: 18, r: 2 }, 34, 18) + hot(cyl(424, 0, 3.5, 31, 3)), { bias: 0.5 });
  add("base", [424, 0], [[404, -12], [444, -12], [444, 12], [404, 12]].map((c) => path("beam", [[424, 0, 31], [...c, BZ + 2.6]])).join(""), { bias: 0.7 });
  add("base", [464, -63], slab({ x: 446, y: -78, w: 36, d: 30, r: 2 }, 0, 26) + res("board", slab({ x: 444, y: -80, w: 40, d: 34, r: 2 }, 26, 3, { bevel: 0.4 }))
    + res("card", [[451, 6], [461, 15], [471, 10]].map(([x, h]) => slab({ x, y: -70, w: 6, d: 14, r: 0.5 }, 29, h, { bevel: 0.2 })).join("")));
  card("base", 404, 40, "bad", ["미분 개수"]);

  /* correction: an arm with a stamp, standing on a cabinet that keeps the rules and the dictionary */
  add("base", [504, 54], slab({ x: 484, y: 36, w: 40, d: 36, r: 3 }, 0, 20) + res("board", slab({ x: 482, y: 34, w: 44, d: 40, r: 3 }, 20, 3, { bevel: 0.4 }))
    + res("card", [0, 3.6, 7.2].map((z) => slab({ x: 509, y: 55, w: 12, d: 14, r: 1 }, 23 + z, 3, { bevel: 0.2 })).join("")) + cyl(493, 46, 3, 23, 42));
  add("base", [493, 20], slab({ x: 490, y: -5, w: 6, d: 54, r: 1 }, 63, 4), { bias: 1.2 });
  add("base", [504, 0], slab({ x: 490, y: -9, w: 18, d: 18, r: 2 }, 48, 15) + hot(cyl(499, 0, 4.5, 17, 31)), { bias: 1 });
  card("c3-bad", 484, 40, "bad", ["미분 개수"]);
  card("c3-good", 484, 40, "card", ["미분 계수"], { show: 0 });

  /* the language model: a cabinet of its own, behind the belt, for one job */
  add("base", [572, -63], slab({ x: 552, y: -80, w: 40, d: 34, r: 3 }, 0, 30) + res("board", slab({ x: 550, y: -82, w: 44, d: 38, r: 3 }, 30, 3, { bevel: 0.4 })) + res("card", slab({ x: 563, y: -72, w: 18, d: 18, r: 1.5 }, 33, 4, { bevel: 0.3 })));
  card("c4-said", 548, 50, "card", ["에이 제곱", "더하기 비 제곱"], { size: 6.2 });
  card("c4-written", 548, 50, "card", ["A² + B²"], { size: 10, show: 0 });
  card("base", 612, 40, "card", ["미분 계수"]);

  /* the end of the belt: an open crate, and the three things made from what lands in it */
  add("base", [692, 0], res("crate", slab({ x: 672, y: -20, w: 40, d: 40, r: 2 }, 0, 14)) + res("base", slab({ x: 677, y: -15, w: 30, d: 30, r: 1 }, 14, 0.2, { bevel: 0 })));
  for (const [x, y, , ext] of CRATES) add("base", [x + 16, y + 16], res("crate", slab({ x, y, w: 32, d: 32, r: 2 }, 0, 22)) + write(x + 4, y + 20, 22.3, ext, 9, "on-bad"));

  things.sort((a, b) => a.d - b.d);
  // readouts: plain text in the corner of the picture
  const read = (name, s) => `<text data-part="${name}" class="read" x="14" y="${P.height - 12}" style="opacity:0">${s}</text>`;
  const reads = [read("r-same", "pad = eos = bos = 50257"), read("r-own", "pad has its own id · eos = 50257")];
  return k.figureSvg({ width: P.width, height: P.height, className: `view ${id}`, label: "A conveyor belt drawn in dots. A recording rides in as a waveform and is cut into utterances; it passes through a speech model that carries a small adapter and six GPUs; cards of text come out, are scanned, corrected by a stamping arm, and fall into three boxes: subtitles, a timeline and a summary. A line on the floor carries reviewers' fixes back to the correction step and to training.", body: [...floor, ...things.map((t) => t.html), ...reads] })
    .replace("<svg", `<svg data-view="${id}"`);
}
const fit = (w, h, azimuth) => Object.assign(k.fitProjection(k.boxCorners(FLOOR, -5, 66), w, h, { pad: 12, azimuth }), { width: w, height: h });
const P_WIDE = fit(900, 500, 47), P_TALL = fit(440, 560, 24);
const cut = (crop) => Object.assign(k.fitProjection(k.boxCorners(crop, -5, 64), 620, 420, { pad: 14, azimuth: 47 }), { width: 620, height: 420 });
// the nearer views, in the order the story walks the line: in, the model, checking and fixing, out
const NEAR = { in: { x: -22, y: -80, w: 270, d: 164 }, model: { x: 192, y: -92, w: 204, d: 176 }, fix: { x: 392, y: -100, w: 276, d: 204 }, out: { x: 600, y: -116, w: 232, d: 232 } };

/* ---- measuring: the reviewer's lines and the model's lines, cut at different places on the same time axis ---- */
const PAD_M = { x: -10, y: -76, w: 420, d: 152, r: 6 };
const P_M = Object.assign(k.fitProjection([...k.boxCorners(PAD_M, -6, 0), [200, 0, 24]], 620, 420, { pad: 22, azimuth: 40 }), { width: 620, height: 420 });
function cuts(count, seed) {                                                // pieces of uneven length that fill the time axis, 10 to 390
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const w = Array.from({ length: count }, () => 0.5 + rnd()), sum = w.reduce((a, b) => a + b, 0);
  let x = 10; return w.map((v) => { const from = x; x += v / sum * 380; return [from, x]; });
}
function measure() {
  const P = P_M, at = (p) => iso(p, P), pt = (p) => at(p).map((v) => v.toFixed(1)).join(" ");
  const REF = cuts(11, 5), OUT = cuts(16, 23), centre = ([a, b]) => (a + b) / 2;
  const piece = ([a, b], y) => S(k.slabOf({ x: a + 1, y, w: b - a - 2, d: 20, r: 1.5 }, 0, 5, P, 3, 0.3), { tone: "hi", crease: "lo" });
  const text = (x, y, s) => k.faceTextSvg(k.topMatrix([x, y], 0.2, P, "x"), s, { size: 9, tone: "hi" });
  const link = (cls, o, r) => `<path class="link ${cls}" d="M${pt([centre(o), 26, 5.3])}L${pt([centre(r), -26, 5.3])}"/>`;
  const overlap = (o, r) => Math.max(0, Math.min(o[1], r[1]) - Math.max(o[0], r[0]));
  const best = (o) => REF.reduce((b, r) => (overlap(o, r) > overlap(o, b) ? r : b), REF[0]);
  const lost = OUT.slice(REF.length).map((o) => { const [x, y] = at([centre(o), 36, 5.6]); return `<circle class="cell" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4"/>`; }).join("");
  const out = [`<g data-res="base">${S(k.slabOf(PAD_M, -6, 6, P, 6, 1.2), { tone: "mid" })}</g>`, k.lineSvg(k.planOutline(k.insetPlan(PAD_M, 5), 0, P), { tone: "lo" })];
  out.push(text(10, -54, "reviewer's lines"), text(10, 64, "model's lines"), text(352, 64, "time →"));
  out.push(`<g data-res="card">${REF.map((r) => piece(r, -46)).join("")}</g>`, `<g data-res="card">${OUT.map((o) => piece(o, 26)).join("")}</g>`);
  out.push(`<g data-part="m-naive" style="opacity:0">${OUT.slice(0, REF.length).map((o, i) => link("bad", o, REF[i])).join("")}${lost}</g>`);
  out.push(`<g data-part="m-overlap" style="opacity:0">${OUT.map((o) => link("good", o, best(o))).join("")}</g>`);
  out.push(`<text data-part="m-r1" class="read" x="18" y="388" style="opacity:0">by line number: the same sentence lands on different lines</text>`, `<text data-part="m-r2" class="read" x="18" y="388" style="opacity:0">by time: each line goes to the one it overlaps most</text>`);
  return k.figureSvg({ width: P.width, height: P.height, className: "view measure", label: "Two rows of subtitle lines on one time axis, cut at different places. Matched by line number the links slant and some lines have no partner; matched by overlap in time each line finds its own.", body: out })
    .replace("<svg", `<svg data-view="measure" style="opacity:0"`);
}

/* ---- the history strip: one dot for about ten commits, a column block per month ---- */
function history() {
  const pitch = 6, rows = 6, H = rows * pitch;
  let x = 2; const parts = [];
  MONTHS.forEach(([name, n], i) => {
    const dots = n ? Math.max(1, Math.round(n / 10)) : 0, cols = Math.max(1, Math.ceil(dots / rows));
    const circles = dots ? Array.from({ length: dots }, (_, j) => `<circle cx="${x + (Math.floor(j / rows) + 0.5) * pitch}" cy="${12 + H - (j % rows + 0.5) * pitch}" r="${n < 5 ? 1.2 : 2.1}"/>`).join("") : `<circle class="none" cx="${x + pitch / 2}" cy="${12 + H - pitch / 2}" r="0.8"/>`;
    parts.push(`<g data-m="${i}">${circles}<text x="${x + cols * pitch / 2}" y="${12 + H + 11}" text-anchor="middle">${name}</text>${i === 0 || i === 7 ? `<text class="yr" x="${x}" y="8">${i ? 2026 : 2025}</text>` : ""}</g>`);
    x += cols * pitch + 5;
  });
  return `<div class="commits"><svg viewBox="0 0 ${x} ${12 + H + 14}" role="img" aria-label="${COMMITS} commits from June 2025 to June 2026: most of them in July 2025, a second wave from December to April.">${parts.join("")}</svg><p>${COMMITS} commits · Jun 2025 – Jun 2026 · one dot ≈ ten</p></div>`;
}

/* ---- dot fills (the same look as the rest of the site) ---- */
const ramps = { n: ["#35423c", "#465650", "#5a6b63", "#6f8178", "#899b91"], d: ["#222c27", "#2a3630", "#323f39", "#3b4942", "#45544c"], w: ["#7d8a84", "#97a39c", "#b4c0b9", "#ccd6cf", "#e6ebe4"],
  g: ["#16261e", "#1d2f26", "#2a4637", "#37604b", "#5f9478"], r: ["#5a2a22", "#7a372c", "#9c4637", "#bb5744", "#d2654e"], b: ["#2a2622", "#3a332c", "#544a3f", "#6a5e51", "#8a7b69"] };
const radii = [0.42, 0.56, 0.72, 0.9, 1.08], PITCH = 2.6;
const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ramps).map(([id, cols]) => cols.map((c, i) => `<pattern id="${id}${i}" width="${PITCH}" height="${PITCH}" patternUnits="userSpaceOnUse"><circle cx="${PITCH / 2}" cy="${PITCH / 2}" r="${radii[i]}" fill="${c}"/></pattern>`).join("")).join("")}</defs></svg>`;
const fills = (sel, id) => [0, 1, 2, 3].map((i) => `${sel} .iso-shade[data-shade="${i}"]{fill:url(#${id}${i})}`).join("") + `${sel} .iso-top{fill:url(#${id}4)}`;

/* ---- the formula: how the third station decides that one term should replace another ---- */
const tex = (s) => katex.renderToString("\\displaystyle " + s, { throwOnError: true });
const formula = `<div class="formula" aria-label="The score that decides whether one term replaces another: sound similarity weighted more than meaning similarity, accepted above a threshold">
  <span class="term" data-term="s">${tex("s(a, b)\\ =")}</span>
  <span class="term hot" data-term="sound">${tex("\\underbrace{\\alpha\\cdot\\text{sound}(a, b)}_{\\text{letters inside each syllable}}")}</span>
  <span class="term" data-term="mean">${tex("+\\ \\underbrace{(1-\\alpha)\\cdot\\text{meaning}(a, b)}_{\\text{sentence embeddings}}")}</span>
  <span class="term" data-term="rule">${tex("\\alpha > \\tfrac{1}{2},\\qquad s \\ge \\tau\\ \\Longrightarrow\\ \\text{write } b \\text{ for } a")}</span>
  <span class="check" data-term="num"><span lang="ko">미분 개수 → 미분 계수</span><span class="arrowword">sound</span><span lang="ko">ㄱㅐㅅㅜ · ㄱㅖㅅㅜ</span><span>in 개수 · 계수, 3 of 4 letters the same</span><span class="arrowword">an example made up for this page</span></span>
</div>`;

const MORE = `<p class="more fade"><a href="../index.html">More detail →</a><a href="../../index.html">All experience</a></p>`;
const words = steps.map(([kick, h, lines], i) => `<section class="step"><p class="kick">${kick}</p><${i ? "h2" : "h1"}>${h}</${i ? "h2" : "h1"}><p class="body">${lines.map((l) => `<span class="ln">${l}</span>`).join("")}</p>${i === steps.length - 1 ? MORE : ""}</section>`).join("");
const tags = steps.map(([, , , , tag]) => `<span class="tag">${tag}</span>`).join("");
const crumb = `<p class="crumb"><span><a href="../../../index.html">Rainyforest</a> / <a href="../../index.html">Experience</a> / Hiconsy</span><a href="../index.html">Write-up →</a></p>`;
const TALL_Q = "(max-width: 44rem), (max-aspect-ratio: 4/5)";

const CSS = `
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#0a0f0d;color:#e6ebe4;font:400 clamp(.94rem,.9rem + .2vw,1.06rem)/1.6 "Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif}
.iso{--anatomy-page:#0a0f0d;--anatomy-card:#0a0f0d;--anatomy-paper:#0a0f0d;--anatomy-face:#0a0f0d;--anatomy-hi:#c9d4cd;--anatomy-mid:#7d8c84;--anatomy-lo:#55635c;--anatomy-faint:#36433d;--anatomy-lit:#e0b84c;--anatomy-dot:#c9d4cd}
.iso-halo{display:none}
${fills(".iso-svg", "n")}${fills('.iso-svg [data-res="base"]', "d")}${fills('.iso-svg [data-res="card"]', "w")}${fills('.iso-svg [data-res="board"]', "g")}${fills('.iso-svg [data-res="bad"]', "r")}${fills('.iso-svg [data-res="crate"]', "b")}
[data-res="card"] .iso-edge{stroke:#e6ebe4}[data-res="bad"] .iso-edge{stroke:#d2654e}[data-res="board"] .iso-edge{stroke:#5f9478}[data-res="crate"] .iso-edge{stroke:#8a7b69}
.iso-face-text.on-card{fill:#0a0f0d;font-weight:700}.iso-face-text.on-bad{fill:#fff}.iso-face-text.on-board{fill:#e6ebe4}
.wave{fill:none;stroke:#a9c4b8;stroke-width:1.5px;stroke-linecap:round}.cutline{fill:none;stroke:#e0b84c;stroke-width:1.8px;stroke-dasharray:.12 .08}
.trace{fill:none;stroke:#e6ebe4;stroke-width:1px}.beam{fill:none;stroke:#e0b84c;stroke-width:1px;stroke-dasharray:.05 .06}.hot .iso-top,.hot .iso-shade{fill:#e0b84c}.hot .iso-edge{stroke:#e0b84c}
.iso-face-text{font-weight:600;letter-spacing:.05em}.iso-face-text[data-tone="hi"]{fill:#e6ebe4}
.cell{fill:#d2654e}.ink{fill:#0a0f0d}
.view path{vector-effect:non-scaling-stroke}
.feed{fill:none;stroke:#93a199;stroke-width:1.2px;stroke-linejoin:round}.feed.bad{stroke:#d2654e}.feed.good{stroke:#e0b84c}
.link{fill:none;stroke-width:1.4px;stroke-linecap:round}.link.bad{stroke:#d2654e}.link.good{stroke:#e0b84c}
.route{fill:none;stroke:#e0b84c;stroke-width:2px;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:var(--left,0)}
.read{font:600 12px ui-monospace,Menlo,Consolas,monospace;fill:#e6ebe4;letter-spacing:.02em}
.tags{position:absolute;left:0;right:0;bottom:0;margin:0;min-height:2.6em;font:500 clamp(.66rem,.6rem + .2vw,.78rem)/1.35 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#93a199;letter-spacing:.02em}
.tags .tag{position:absolute;left:0;bottom:0;opacity:0;transition:opacity .5s}.tags .tag.on{opacity:1}
.story{position:relative;height:calc(var(--n) * 100svh)}
.stage{position:sticky;top:0;height:100svh;overflow:hidden;display:grid;grid-template-columns:minmax(14rem,23rem) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:.25rem 1.5rem;padding:.75rem clamp(16px,3vw,40px) 1rem}
.crumb{grid-column:1 / -1;margin:0;display:flex;justify-content:space-between;gap:1rem;font:500 .78rem/1.4 ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:#5d6b64}.crumb a{color:#93a199;text-decoration:none}.crumb a:hover{color:#e6ebe4}
.words{position:relative;grid-column:1;grid-row:2;align-self:center;min-height:25rem}
.fig{grid-column:2;grid-row:2;min-height:0;position:relative}.fig .view{position:absolute;inset:0 0 3em 0;width:100%;height:calc(100% - 3em);transition:opacity .6s cubic-bezier(.2,.7,.2,1)}
.view.tall{display:none}
[data-part]{transition:opacity .25s linear}
.step{position:absolute;inset:0 0 auto 0;pointer-events:none}.step.on{pointer-events:auto}
.kick{margin:0 0 .5rem;font:600 clamp(.66rem,.6rem + .2vw,.78rem)/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;color:#e0b84c}
.step h1,.step h2{margin:0;font-size:clamp(1.4rem,.95rem + 1.5vw,2.15rem);font-weight:700;line-height:1.1;letter-spacing:-.03em}
.step p.body{margin:.7rem 0 0;color:#93a199;line-height:1.45}.body .ln{display:block}.body .ln + .ln{margin-top:.45em}
.step .more{margin:1rem 0 0;display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;font-size:.9rem}.step .more a{color:#e6ebe4;text-underline-offset:.3em;text-decoration-style:dotted}.step .more a + a{color:#93a199}
/* each block of words is one unit and brightens from its bottom edge upward */
.step .kick,.step h1,.step h2,.step .ln,.step .more{-webkit-mask-image:linear-gradient(to top,#000 33.4%,transparent 66.6%);mask-image:linear-gradient(to top,#000 33.4%,transparent 66.6%);-webkit-mask-size:100% 300%;mask-size:100% 300%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:0 0%;mask-position:0 0%;transition:-webkit-mask-position .3s linear,mask-position .3s linear}
.step h1,.step h2{padding:.12em 0;margin:-.12em 0}
.step.on .kick,.step.on h1,.step.on h2,.step.on .ln,.step.on .more{-webkit-mask-position:0 100%;mask-position:0 100%;transition:-webkit-mask-position .9s cubic-bezier(.3,0,.2,1) calc(var(--i,0) * .14s),mask-position .9s cubic-bezier(.3,0,.2,1) calc(var(--i,0) * .14s)}
/* under the picture: the history at the left, the formula at the right */
.band{grid-column:1 / -1;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.6rem 2.5rem;min-height:7.8em;padding-top:.8rem;border-top:1px dotted #2c3833}
.commits svg{display:block;height:4.4rem;width:auto;overflow:visible}
.commits circle{fill:#5d6b64;transition:fill .5s}.commits circle.none{fill:#36433d}.commits text{font:500 8px ui-monospace,"SF Mono",Menlo,Consolas,monospace;fill:#5d6b64;transition:fill .5s}.commits text.yr{font-size:7.5px;letter-spacing:.08em}
.commits g.on circle{fill:#e0b84c}.commits g.on text{fill:#e6ebe4}
.commits p{margin:.35rem 0 0;font:500 clamp(.62rem,.58rem + .15vw,.72rem)/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.04em;color:#5d6b64}
.formula{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:.4rem 1.1em;font-size:clamp(.8rem,.58rem + .52vw,1.04rem);color:#e6ebe4}
.formula .katex{font-size:1.2em}.formula .hot{color:#e0b84c}
.formula [data-term]{opacity:0;transition:opacity .6s cubic-bezier(.2,.7,.2,1)}.formula [data-term].on{opacity:1}
.formula .check{flex-basis:100%;display:flex;justify-content:center;align-items:baseline;flex-wrap:wrap;gap:.2rem 1em;color:#93a199;font-size:.9em}
.formula .check .arrowword{font:500 .72em/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;color:#5d6b64}
.ticks{position:absolute;right:calc(clamp(16px,3vw,40px) / 2);top:42%;transform:translate(50%,-50%);display:grid;gap:.6rem}
.ticks span{width:5px;height:5px;border-radius:50%;background:#5d6b64;transition:background .3s,transform .3s}.ticks span.on{background:#e0b84c;transform:scale(1.6)}
.after{padding:clamp(3rem,8vw,6rem) clamp(16px,4vw,48px) 1rem;max-width:44rem}.after h2{margin:0;font-size:clamp(1.4rem,1rem + 1.6vw,2.1rem);letter-spacing:-.02em}.after p{color:#93a199;margin:.7rem 0 0}.after .links{display:flex;flex-wrap:wrap;gap:.4rem 1.6rem;margin-top:1.3rem}.after .links a{color:#e6ebe4;text-underline-offset:.3em;text-decoration-style:dotted}.after .links a + a{color:#93a199}
footer{padding:2rem clamp(16px,4vw,48px) 3rem;color:#5d6b64;font-size:.8rem;max-width:60rem}
@media ${TALL_Q}{
  .stage{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto;gap:.4rem;padding:.7rem 16px .8rem}
  .words{grid-column:1;grid-row:2;align-self:start;min-height:20rem}.fig{grid-column:1;grid-row:3}
  .kick{margin-bottom:.3rem}.step h1,.step h2{font-size:clamp(1.25rem,1rem + 1.4vw,1.7rem)}.step p.body{margin-top:.45rem;font-size:.9rem;line-height:1.4}.body .ln + .ln{margin-top:.35em}
  .view.wide{display:none}.view.tall{display:block}.read{display:none}
  .band{grid-template-columns:minmax(0,1fr);align-items:start;gap:.3rem;min-height:7.6rem;padding-top:.5rem}
  .commits{display:flex;align-items:flex-end;gap:.8rem}.commits svg{height:2.9rem}.commits p{margin:0 0 .15rem}
  .formula{justify-content:flex-start;gap:.2rem .7em;font-size:.72rem}.formula .check{display:none}
  .ticks{top:50%}
}
.nofx *{transition:none!important}
@media (prefers-reduced-motion:reduce){.step h1,.step h2,.step .ln,.step .more,.fig .view,.formula [data-term],[data-part]{transition:opacity .2s linear}}
`;

const live = `
const N = ${steps.length}, LIT = ${JSON.stringify(steps.map(([, , , months]) => months))};
const story = document.querySelector(".story"), stage = story.querySelector(".stage");
const stepEls = [...stage.querySelectorAll(".step")], ticks = [...stage.querySelectorAll(".ticks span")], tagEls = [...stage.querySelectorAll(".tags .tag")];
const months = [...stage.querySelectorAll(".commits [data-m]")], terms = [...stage.querySelectorAll(".formula [data-term]")];
for (const st of stepEls) [...st.querySelectorAll("h1, h2, .ln, .more")].forEach((e, i) => e.style.setProperty("--i", i + 1));
const parts = {}; for (const e of stage.querySelectorAll("[data-part]")) (parts[e.dataset.part] ??= []).push(e);
const shown = {}, show = (name, v) => { v = Math.round(v * 100) / 100; if (shown[name] === v) return; shown[name] = v; for (const e of parts[name] || []) e.style.opacity = v; };
const view = (n) => stage.querySelector('[data-view="' + n + '"]'), lines = [view("wide"), view("tall")], measure = view("measure"), loops = [...stage.querySelectorAll('[data-part="loop"] path')];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ramp = (p, a, b) => clamp((p - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t);
const still = matchMedia("(prefers-reduced-motion: reduce)"), forced = new URLSearchParams(location.search).get("p");
if (forced !== null) document.documentElement.classList.add("nofx");
let p = 0, raf = 0, last = 0;
const target = () => { if (forced !== null) return clamp(parseFloat(forced), 0, N - 1); const b = story.getBoundingClientRect(); return clamp(-b.top / Math.max(1, b.height - innerHeight)) * (N - 1); };
const TERMS = { s: 5.72, sound: 5.8, mean: 5.88, rule: 5.94, num: 5.98 };
// which picture is on stage: [view, from scene, to scene]. The whole line opens and closes; in between the story walks along it
const STAGE = [["in", 1, 1], ["model", 2, 4], ["measure", 5, 5], ["fix", 6, 7], ["out", 8, 8]].map(([n, a, b]) => [view(n), a, b]);
function draw() {
  const on = (a, b) => ease(ramp(p, a, b)), off = (a, b) => 1 - ease(ramp(p, a, b));
  let near = 0;
  for (const [v, a, b] of STAGE) { const o = on(a - 0.55, a - 0.3) * off(b + 0.45, b + 0.7); v.style.opacity = o; near += o; }
  for (const v of lines) v.style.opacity = clamp(1 - near);
  show("cuts", on(0.75, 0.95));
  // the card just out of the model: at first it would not stop; after the fix it reads as it should
  const stuck = on(2.55, 2.8) * off(3.22, 3.38);
  show("c1-bad", stuck); show("c1-good", off(1.5, 1.7) + on(3.3, 3.46));
  show("r-same", on(2.8, 2.92) * off(3.2, 3.28)); show("r-own", on(3.32, 3.42) * off(3.55, 3.65));
  show("m-naive", off(5.08, 5.18)); show("m-overlap", on(5.16, 5.3));
  show("m-r1", on(4.7, 4.8) * off(5.08, 5.14)); show("m-r2", on(5.18, 5.28));
  // under the stamp a wrong term becomes the right one; at the language model a spoken formula becomes a written one
  show("c3-bad", off(5.82, 5.92)); show("c3-good", on(5.86, 5.98));
  show("c4-said", off(6.8, 6.9)); show("c4-written", on(6.84, 6.98));
  show("loop", p > 8.7 ? 1 : 0);
  const undrawn = String(1 - on(8.72, 9)); for (const l of loops) l.style.setProperty("--left", undrawn);
  const scene = Math.round(p);
  stepEls.forEach((st, i) => st.classList.toggle("on", Math.abs(p - i) < 0.42));
  tagEls.forEach((t, i) => t.classList.toggle("on", Math.abs(p - i) < 0.5));
  ticks.forEach((tk, i) => tk.classList.toggle("on", scene === i));
  months.forEach((m, i) => m.classList.toggle("on", LIT[scene].includes(i)));
  for (const e of terms) e.classList.toggle("on", p > TERMS[e.dataset.term] && p < 6.55);
}
function frame(ms) {
  raf = 0;
  const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms;
  const goal = target();
  p = still.matches || forced !== null ? goal : p + (goal - p) * (1 - Math.exp(-dt * 5.5));
  if (Math.abs(goal - p) < 0.0005) p = goal;
  draw();
  if (p !== goal) raf = requestAnimationFrame(frame);
}
const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick);
kick();
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hiconsy lecture subtitles, in seven steps — Rainyforest</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css">
<style>${k.ISO_CSS}${CSS}</style></head><body class="iso" data-theme="dark">${defs}
<main class="story" style="--n:${steps.length}"><div class="stage">
${crumb}
<div class="words">${words}</div>
<div class="fig">${line(P_WIDE, "wide")}${line(P_TALL, "tall")}${Object.entries(NEAR).map(([name, crop]) => line(cut(crop), name, crop).replace("<svg", '<svg style="opacity:0"')).join("")}${measure()}<p class="tags">${tags}</p></div>
<div class="band">${history()}${formula}</div>
<div class="ticks" aria-hidden="true">${steps.map(() => "<span></span>").join("")}</div>
</div></main>
<section class="after"><h2>The picture is the short version.</h2><p>The write-up has the rest: what each station does, what broke on the way, what was measured and what could not be.</p><p class="links"><a href="../index.html">More detail →</a><a href="../../index.html">All experience</a><a href="../../../index.html">Home</a></p></section>
<footer>A preview. The line is a drawing of how the system is organised, not of real machines. The company's data, lecture text and internal screens are left out, counts are rounded, and the words on the cards were made up for this page. The dated lines under the picture are from my own commit history and notes, translated.</footer>
<script type="module">${(kitScript() + live).replace(/<\/(script)/gi, "<\\/$1")}</script></body></html>`;
const OUT = join(HERE, "..", "work", "hiconsy-lecture-asr", "story");
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "index.html"), html);
console.log("wrote work/hiconsy-lecture-asr/story/index.html", html.length);
