// Builds the Work pages of the concept spike from one list of experiences and one page template:
//   work/index.html                 every experience, with a link to its write-up and to its visual explanation if it has one
//   work/<slug>/index.html          the write-up: the same eight steps for every experience (spec §7.2)
// The visual explanation of an experience lives at work/<slug>/story/index.html and is built by its own script.
// Run: node build-pages.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import * as EN from "./writeups/en.mjs";
import * as KO from "./writeups/ko.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

/* ---- the experiences. tier: deep | standard | brief (brief has no page). story: has a visual explanation ---- */
export const EXPERIENCES = [
  { slug: "sdij-forest", lane: "Work", title: "SDIJ Forest Team", org: "Sidae Injae", role: "Project Lead and sole developer, 4-person team", when: "Feb 2023 – Jun 2025", tier: "deep", story: false,
    summary: "Internal tools for a university-entrance academy: student question classification, learning analytics, forum monitoring." },
  { slug: "hiconsy-lecture-asr", lane: "Work", title: "Hiconsy lecture ASR", org: "Hiconsy Inc.", role: "AI R&D Intern", when: "Jun 2025 – Jul 2026", tier: "deep", story: true,
    summary: "Korean lecture subtitles, end to end: a fine-tuned speech model, a four-step correction line, and the tools reviewers use." },
  { slug: "energy-cost-model", lane: "Research", title: "Energy cost model for AI workloads", org: "Ewha Womans University", role: "Co-first author", when: "Sep 2025 – Jun 2026", tier: "standard", story: true,
    summary: "Splits a shared server's measured energy between the workloads on it, to within about 5 %." },
  { slug: "tesla-jr", lane: "Project", title: "Tesla Jr.", org: "Ewha Womans University, Intelligent Robotics", role: "One-person project", when: "May – Jun 2026", tier: "standard", story: true,
    summary: "A car-like robot that drives to a goal using only cameras and no map, in simulation." },
  { slug: null, lane: "Club", title: "ACC Ewha (AWS Cloud Club)", org: "", role: "Member", when: "Mar – Aug 2026", tier: "brief",
    summary: "A cross-university cloud club of about 15 schools. Took an open-source project and redesigned it to run natively on AWS at lower cost." },
  { slug: null, lane: "Club", title: "GDGoC Ewha", org: "", role: "AI track · SoundSight PM and AI developer", when: "Sep 2025 – Aug 2026", tier: "brief",
    summary: "Machine-learning sessions. Led SoundSight, sound visualisation for deaf and hard-of-hearing people, for the Google Solution Challenge 2026." },
  { slug: null, lane: "Club", title: "UMC", org: "", role: "iOS track", when: "Mar – Aug 2025", tier: "brief",
    summary: "A cross-university IT club of 25 schools. Swift study and a toy project." },
  { slug: null, lane: "Club", title: "Ewha Taekwondo", org: "", role: "Member", when: "Sep 2023 – Feb 2025", tier: "brief",
    summary: "A central club of about 50. Second place, women's team poomsae, at the 44th Seoul National University President's Cup (2023)." },
  { slug: null, lane: "Awards", title: "Boeing Capstone Innovation Award, Grand Prize and Poster Excellence Award", org: "Ewha Womans University", role: "1st of 41", when: "Jun 2026", tier: "brief", summary: "" },
  { slug: null, lane: "Awards", title: "Ewha Startup Exploration Competition, Encouragement Award", org: "Ewha Womans University", role: "4th of 20", when: "Nov 2025", tier: "brief", summary: "" },
];

/* ---- page shell ---- */
const CSS = `
:lang(ko){word-break:keep-all;overflow-wrap:break-word}   /* Korean breaks between words, not inside them */
:root{--bg:#0a0f0d;--ink:#e6ebe4;--ink-2:#93a199;--ink-3:#5d6b64;--line:#1f2a25;--now:#72b98e;--snake:#e0b84c;
  --dot:#1a231f;--leaf-lo:#1d2f26;--leaf:#37604b;--leaf-hi:#5f9478;--bark-lo:#1f1c19;--bark-hi:#74695b;--rain:#a9c4b8;
  --font:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --step--1:clamp(.75rem,.72rem + .15vw,.84rem);--step-0:clamp(.97rem,.92rem + .22vw,1.08rem);--step-1:clamp(1.1rem,1rem + .5vw,1.4rem);--gutter:clamp(16px,4vw,48px)}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);font:400 var(--step-0)/1.65 var(--font)}
a{color:inherit;text-underline-offset:.25em;text-decoration-style:dotted}
/* the forest stays behind the page: trees beside the text on wide screens, a band of canopy under the nav on narrow ones */
.forest{position:fixed;top:0;left:0;width:100%;pointer-events:none;z-index:0}.nav,main,footer{position:relative;z-index:1}
.nav{display:flex;flex-wrap:wrap;align-items:baseline;gap:.25rem 1.25rem;padding:1rem var(--gutter);font-size:var(--step--1)}
.nav .me{font-weight:600;text-decoration:none;margin-right:auto}.nav ul{display:flex;flex-wrap:wrap;gap:.25rem 1.1rem;list-style:none;margin:0;padding:0}
.nav ul a,.nav .lang{color:var(--ink-2);text-decoration:none}.nav ul a:hover,.nav ul a[aria-current],.nav .lang:hover{color:var(--ink)}
@media (max-width:40rem){.nav ul{order:3;flex-basis:100%;gap:.25rem .85rem}}
@media (max-width:69rem){.nav{padding-bottom:4.5rem}}   /* room for the band of canopy when there is no space for trees beside the text */
main{padding:clamp(1.5rem,4vw,3rem) var(--gutter) 4rem}.wrap{max-width:60rem;margin:0 auto}
.crumb{font:var(--step--1) var(--mono);color:var(--ink-3);margin:0 0 1.2rem;display:flex;flex-wrap:wrap;justify-content:space-between;gap:.4rem 1.5rem}
/* the language switch of a write-up: at the top, under the list of steps, and in the corner on screens too narrow for that list */
.langs{font:var(--step--1) var(--mono);color:var(--ink-3);white-space:nowrap}.langs b{color:var(--ink);font-weight:600;border-bottom:2px solid var(--snake);padding-bottom:.1em}.langs i{font-style:normal;margin:0 .5em}
.langs a{color:var(--ink-2);text-decoration:none;border-bottom:1px dotted var(--ink-3);padding-bottom:.1em}.langs a:hover{color:var(--ink)}
.rail .langs{display:block;margin:1.4rem 0 0}.rail .langs a{display:inline;gap:0}.rail .langs a::before{content:none}
.langs.corner{position:fixed;right:var(--gutter);bottom:1rem;z-index:5;padding:.45rem .7rem;background:var(--bg);border:1px solid var(--ink-3)}
@media (min-width:62rem){.langs.corner{display:none}}.crumb a{color:var(--ink-2);text-decoration:none}.crumb a:hover{color:var(--ink)}
h1{margin:0;font-size:clamp(1.8rem,1.2rem + 3vw,3.1rem);line-height:1.08;letter-spacing:-.03em;text-wrap:balance}
.lead{margin:1rem 0 0;max-width:44rem;color:var(--ink-2);font-size:var(--step-1);line-height:1.5}
.meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:.9rem 1.5rem;margin:1.8rem 0 0;padding:1rem 0;border-block:1px dotted var(--line)}
.meta dt{font:var(--step--1) var(--mono);color:var(--ink-3)}.meta dd{margin:.1rem 0 0;font-size:var(--step--1);color:var(--ink)}
.see{display:flex;flex-wrap:wrap;gap:.4rem 1.6rem;margin:1.2rem 0 0;font-size:var(--step--1)}
.see a{color:var(--ink)}.see .visual::before{content:"";display:inline-block;width:.5em;height:.6em;background:var(--now);clip-path:polygon(0 0,100% 50%,0 100%);margin-right:.5em}
.soon{color:var(--ink-3)}
.draft{font:500 .72em/1 var(--mono);letter-spacing:.02em;color:var(--snake);white-space:nowrap;vertical-align:.12em;cursor:help}
.draft-note{margin:1rem 0 0;max-width:44rem;font-size:var(--step--1);color:var(--ink-3)}

/* write-up: a rail of the eight steps beside the text on wide screens */
.writeup{display:grid;grid-template-columns:minmax(0,1fr);gap:2rem;margin-top:clamp(2rem,5vw,3.5rem)}
.rail{display:none}
@media (min-width:62rem){.writeup{grid-template-columns:11rem minmax(0,44rem);gap:3rem}.rail{display:block;position:sticky;top:1.5rem;align-self:start}}
.rail ol{list-style:none;margin:0;padding:0;display:grid;gap:.55rem;font-size:var(--step--1)}
.rail a{display:flex;align-items:center;gap:.7rem;color:var(--ink-3);text-decoration:none}
.rail a::before{content:"";width:5px;height:5px;border-radius:50%;background:currentColor;flex:none;transition:transform .2s}
.rail a:hover{color:var(--ink-2)}.rail a.on{color:var(--ink)}.rail a.on::before{background:var(--snake);transform:scale(1.7)}
.step{padding:0 0 clamp(2rem,4vw,3rem);margin:0 0 clamp(2rem,4vw,3rem);border-bottom:1px dotted var(--line);scroll-margin-top:1.5rem}
.step:last-of-type{border-bottom:0}
.step header{display:grid;grid-template-columns:auto 1fr;column-gap:.9rem;align-items:baseline;margin-bottom:1rem}
.step .no{font:var(--step--1) var(--mono);color:var(--snake)}
.step h2{margin:0;font-size:var(--step-1);font-weight:600;letter-spacing:-.01em}
.step .ask{grid-column:2;margin:.15rem 0 0;font-size:var(--step--1);color:var(--ink-3)}
.step p{margin:0 0 .8em;max-width:42rem}.step p:last-child{margin-bottom:0}.step b{font-weight:600}
.step ul{margin:0 0 .9em;padding-left:1.1rem;max-width:42rem}.step li{margin:.3em 0}.step li::marker{color:var(--ink-3)}
.empty{color:var(--ink-2);max-width:42rem}
.objects{margin:0 0 1rem;display:grid;gap:.75rem}.objects div{display:grid;grid-template-columns:minmax(0,1fr);gap:.1rem}
@media (min-width:44rem){.objects div{grid-template-columns:11.5rem minmax(0,1fr);gap:1rem}}
.objects dt{font-weight:600}.objects dd{margin:0;color:var(--ink-2)}
.map{margin:1.4rem 0;display:none}@media (min-width:44rem){.map{display:block}}
.map svg{width:100%;height:auto;display:block}
.map rect{fill:var(--bg);stroke:var(--ink-3);stroke-dasharray:1.5 3;stroke-linecap:round}
.map line{stroke:var(--ink-3);stroke-dasharray:1.5 4;stroke-linecap:round}.map circle{fill:var(--ink-2)}
.map text{font-family:var(--font);fill:var(--ink)}.map .n{font-size:14px;font-weight:600}.map .s{font-size:11px;fill:var(--ink-2)}.map .e{font:11px var(--mono);fill:var(--ink-3)}
.map figcaption{margin-top:.6rem;font-size:var(--step--1);color:var(--ink-3);max-width:42rem}
.tree,.tree ul{list-style:none;margin:0;padding:0}.tree{margin:1rem 0 1.1rem}
.tree ul{margin-left:.45rem;padding-left:1.1rem;border-left:1px dotted var(--ink-3)}
.tree li{margin:.35rem 0;position:relative}.tree ul>li::before{content:"";position:absolute;left:-1.1rem;top:.85em;width:.8rem;border-top:1px dotted var(--ink-3)}
.tree>li{font-weight:600}.tree>li>ul>li{font-weight:400}.tree ul ul li{color:var(--ink-2);font-size:var(--step--1)}
table{border-collapse:collapse;margin:.4rem 0 1rem;width:100%;max-width:42rem;font-size:var(--step--1)}
th,td{text-align:left;padding:.55rem .8rem .55rem 0;border-bottom:1px dotted var(--line);vertical-align:top}th{color:var(--ink-3);font-weight:500}
.now{margin:1.2rem 0 0;padding:.9rem 1rem;border-left:2px dotted var(--now);background:#0e1512;font-size:var(--step--1);color:var(--ink-2)}
.now strong{display:block;font:var(--step--1) var(--mono);color:var(--now);margin-bottom:.3rem;font-weight:500}
.next{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.6rem 2rem;margin-top:2.5rem;padding-top:1.2rem;border-top:1px dotted var(--line);font-size:var(--step--1)}

/* work index */
.lane{margin-top:clamp(2rem,5vw,3rem)}.lane h2{margin:0 0 .4rem;font:var(--step--1) var(--mono);color:var(--ink-3);font-weight:500}
.row{display:grid;grid-template-columns:minmax(0,1fr);gap:.2rem;padding:1rem 0;border-top:1px dotted var(--line)}
@media (min-width:48rem){.row{grid-template-columns:9rem minmax(0,1fr) auto;gap:1.5rem;align-items:baseline}}
.row .when{font:var(--step--1) var(--mono);color:var(--ink-3)}
.row h3{margin:0;font-size:var(--step-1);font-weight:600;letter-spacing:-.01em}.row h3 a{text-decoration:none}.row h3 a:hover{text-decoration:underline dotted}
.row .who{margin:.1rem 0 0;font-size:var(--step--1);color:var(--ink-2)}.row .sum{margin:.4rem 0 0;color:var(--ink-2);max-width:40rem}
.row .see{margin:.5rem 0 0}@media (min-width:48rem){.row .see{margin:0;flex-direction:column;align-items:flex-end;gap:.3rem}}
footer{padding:1.5rem var(--gutter) 3rem;color:var(--ink-3);font-size:var(--step--1)}
`;

/* ---- sections that are not built yet: each gets the "under construction" page ---- */
const SOON = [
  ["study", "Study", "Notes from what I am studying, with code you can run in the page."],
  ["principles", "Principles", "The rules I work by, each traced to where it came from and where it was used."],
  ["blog", "Blog", "Older posts, moving over from the previous site."],
];
const MENU = [...SOON.slice(0, 2), ["keynotes", "Keynotes"], ...SOON.slice(2)];   // menu order: Study, Principles, Keynotes, Blog
const nav = (root, current, other = { href: "#", code: "ko", label: "한국어" }) => `<nav class="nav" aria-label="Site"><a class="me" href="${root}index.html">Rainyforest</a><ul>
<li><a href="${root}work/index.html"${current === "work" ? ' aria-current="page"' : ""}>Experience</a></li>${MENU.map(([slug, name]) => `<li><a href="${root}${slug}/index.html"${current === slug ? ' aria-current="page"' : ""}>${name}</a></li>`).join("")}<li><a href="#">CV</a></li>
</ul><a class="lang" href="${other.href}" lang="${other.code}">${other.label}</a></nav>`;
const soonPage = ([slug, name, what]) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${name} — Rainyforest</title><style>${CSS}
:root{--floor-lo:#18211d;--floor-hi:#2c3b34;--snake-2:#8a6a22;--snake-hi:#f3dd92;--tongue:#d2654e}
html,body{height:100%}body{overflow:hidden}.soon{position:fixed;inset:0;width:100%;height:100%;z-index:0}
main.soon-main{padding:clamp(2.5rem,9vh,6rem) var(--gutter) 0}
.soon-text{width:fit-content;max-width:min(30rem,62%)}@media (min-width:45rem){.soon-text{max-width:min(30rem,52%)}}   /* the tree stands to the right of the words */
.soon-text .kicker{margin:0 0 .5rem;font:var(--step--1) var(--mono);color:var(--snake);letter-spacing:.12em;text-transform:uppercase}
.soon-text h1{font-size:clamp(2rem,1.3rem + 3.6vw,3.6rem)}
.soon-text p{margin:1rem 0 0;color:var(--ink-2);text-wrap:pretty}
.soon-text .links{display:flex;flex-wrap:wrap;gap:.4rem 1.5rem;margin-top:1.4rem;font-size:var(--step--1)}.soon-text .links a{color:var(--ink)}
</style></head><body>
<canvas class="soon" aria-hidden="true"></canvas>
${nav("../", slug)}<main class="soon-main"><div class="soon-text"><p class="kicker">${name}</p><h1>Under construction</h1>
<p>${what}</p><p>Not built yet. The snake is on it.</p>
<p class="links"><a href="../work/index.html">See the experience →</a><a href="../index.html">Home</a></p></div></main>
<script src="../soon.js"></script></body></html>`;
const shell = ({ root, title, body, script = "", rain = "none", lang = "en", other, footer = EN.UI.footer }) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} — Rainyforest</title><style>${CSS}</style></head><body>
<canvas class="forest" aria-hidden="true" data-rain="${rain}"></canvas>
${nav(root, "work", other)}${body}<footer>${footer}</footer><script src="${root}forest.js"></script>${script ? `<script>${script}</script>` : ""}</body></html>`;
const out = (path, html) => { mkdirSync(dirname(join(HERE, path)), { recursive: true }); writeFileSync(join(HERE, path), html); console.log("wrote", path); };

/* ---- where a click on an experience goes: the visual explanation if there is one, otherwise the write-up ---- */
export const hrefOf = (e, root) => (e.slug ? `${root}work/${e.slug}/${e.story ? "story/" : ""}index.html` : null);

for (const section of SOON) out(`${section[0]}/index.html`, soonPage(section));

/* ---- Keynotes: an outdoor cinema in the forest. The deck plays on a screen held between two posts;
        the caption for each animation step sits under the screen, between the posts, never on it.
        If the deck has been prepared from Keynote's HTML export (keynotes/prepare-deck.mjs) it plays with its
        builds and transitions; otherwise the page falls back to one still image per slide ---- */
const DECKS = JSON.parse(readFileSync(join(HERE, "keynotes", "decks.json"), "utf8"));   // only decks the author has approved for the site are listed there
for (const DECK of DECKS) {
const deckDir = join(HERE, "keynotes", DECK.slug), LIVE = existsSync(join(deckDir, "deck", "index.html"));
const DECK_STEPS = LIVE ? JSON.parse(readFileSync(join(deckDir, "deck.json"), "utf8")).steps : DECK.stills;
DECK.steps = DECK_STEPS; DECK.previews = LIVE ? JSON.parse(readFileSync(join(deckDir, "deck.json"), "utf8")).previews || 0 : 0;
const CAPTIONS = LIVE ? JSON.parse(readFileSync(join(deckDir, "captions.json"), "utf8")) : {};   // one caption per animation step, keyed by step number; written by the author
out(`keynotes/${DECK.slug}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${DECK.title} — Keynotes — Rainyforest</title><style>${CSS}
:root{--floor-lo:#18211d;--floor-hi:#2c3b34;--snake-2:#8a6a22;--snake-hi:#f3dd92}
body{position:relative;min-height:100svh;display:flex;flex-direction:column}
.rig{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
.cinema-main{flex:1;padding:0 var(--gutter) 6.5rem}
.cinema{width:100%;max-width:max(18rem,calc((100svh - 21rem) * 16 / 9));margin:0 auto}
.bill{margin:.2rem 0 .8rem;font:var(--step--1) var(--mono);color:var(--ink-3);text-align:center}.bill b{color:var(--ink);font-weight:600}.bill a{color:var(--ink-2);text-decoration:none}.bill a:hover{color:var(--ink)}
.screen{position:relative;aspect-ratio:16/9;background:#000;cursor:pointer}
.screen img,.screen iframe{display:block;width:100%;height:100%;border:0;object-fit:contain}
.under{padding:.9rem 1rem 0;min-height:8rem;display:grid;grid-template-rows:1fr auto;gap:.4rem}
.caption{margin:0 auto;width:100%;max-width:46rem;min-height:4.4rem;display:flex;align-items:center;justify-content:center;text-align:center;font-size:var(--step-1);line-height:1.4}
.caption.empty{font:var(--step--1) var(--mono);color:var(--ink-3)}
@media (min-width:60rem){.cinema{max-width:max(18rem,min(calc((100svh - 21rem) * 16 / 9),calc(100vw - 20rem)))}}   /* always leave room for the trees */
.reel{display:flex;justify-content:center;align-items:center;gap:1.1rem;font:var(--step--1) var(--mono);color:var(--ink-2)}
.reel button{background:none;border:0;color:var(--ink);font:inherit;cursor:pointer;padding:.3rem .6rem}.reel button:disabled{color:var(--ink-3);cursor:default}
.reel .hint{color:var(--ink-3)}@media (max-width:40rem){.reel .hint{display:none}}
</style></head><body>
<canvas class="forest" aria-hidden="true" data-rain="none" data-column=".cinema"></canvas>
<canvas class="rig" aria-hidden="true"></canvas>
${nav("../../", "keynotes")}<main class="cinema-main"><div class="cinema">
<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">${DECK.title}</h1>
<p class="bill"><a href="../index.html">← Programme</a> · Now showing · <b>${DECK.title}</b> · ${DECK.where}, ${DECK.when}</p>
<div class="screen">${LIVE
  ? `<iframe src="deck/index.html" title="${DECK.title}: slide deck with its animations. Click it or press the right arrow for the next step." allow="fullscreen"></iframe>`
  : `<img alt="" src="01.jpg">`}</div>
<div class="under"><p class="caption" aria-live="polite"></p>
<div class="reel"><button type="button" data-go="-1" aria-label="Previous step">←</button><span class="count"></span><button type="button" data-go="1" aria-label="Next step">→</button><span class="hint">click the screen, or press →</span></div></div>
</div></main>
<script src="../../forest.js"></script>
<script>
(() => {   // the deck
  const LIVE = ${LIVE}, CAP = ${JSON.stringify(CAPTIONS)}, slug = "${DECK.slug}";
  const screen = document.querySelector(".screen"), cap = document.querySelector(".caption"), count = document.querySelector(".count"), [prev, next] = document.querySelectorAll(".reel button");
  let at = 1, of = ${DECK_STEPS};
  function show() {
    const text = (CAP[at] || "").trim();
    cap.textContent = text || (LIVE ? "caption for step " + at : "");                 // captions are still to be written
    cap.classList.toggle("empty", !text);
    count.textContent = at + " / " + of; prev.disabled = at <= 1; next.disabled = at >= of;
  }
  let go;
  if (LIVE) {      // Keynote's own player runs in the frame. It says which step it is on, and moves when asked (see prepare-deck.mjs)
    const frame = screen.querySelector("iframe");
    addEventListener("message", (e) => { if (e.source === frame.contentWindow && e.data && e.data.keynote === "step") { at = e.data.step; of = e.data.of; show(); } });
    go = (d) => frame.contentWindow.postMessage(d > 0 ? "keynote:next" : "keynote:prev", "*");
  } else {         // stills: one image per slide
    const img = screen.querySelector("img"), src = (i) => String(i).padStart(2, "0") + ".jpg";
    go = (d) => { at = Math.min(of, Math.max(1, at + d)); img.src = src(at); img.alt = "Slide " + at + " of " + of; show(); };
    screen.addEventListener("click", (e) => { const b = screen.getBoundingClientRect(); go(e.clientX - b.left < b.width / 2 ? -1 : 1); });
  }
  prev.onclick = () => go(-1); next.onclick = () => go(1);
  addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } });
  show();
})();
(() => {   // the rig, in the same dot grid as the forest: two posts holding the screen, the forest floor, a row of log seats, and one of the audience
  const cv = document.querySelector("canvas.rig"), ctx = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
  const hex = (n) => { const h = css.getPropertyValue(n).trim().slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(",") + ")";
  const K = { bg: hex("--bg"), bark: [hex("--bark-lo"), hex("--bark-hi")], floor: [hex("--floor-lo"), hex("--floor-hi")], snake: hex("--snake"), band: hex("--snake-2"), hi: hex("--snake-hi") };
  const noise = (c, r) => { let h = Math.imul(c | 0, 374761393) ^ Math.imul(r | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function draw() {
    const W = document.documentElement.clientWidth, H = document.body.offsetHeight, dpr = Math.min(2, devicePixelRatio || 1), s = W < 520 ? 6 : W < 1000 ? 7 : 8;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const cols = Math.ceil(W / s), rows = Math.floor(H / s), ox = (W - cols * s) / 2, ground = rows - 3;
    const dot = (c, r, rad, colour, cover) => { if (cover) { ctx.fillStyle = "rgb(" + K.bg.join(",") + ")"; ctx.fillRect(ox + c * s, r * s, s, s); } ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(ox + (c + 0.5) * s, (r + 0.5) * s, rad * s, 0, 6.2832); ctx.fill(); };
    // floor and seats: logs laid across, seen from behind
    const pitch = 11, off = (cols % pitch) / 2, seatTop = (dx) => ground - 3.4 * Math.sqrt(Math.max(0, 1 - (dx / 4.2) ** 2));
    for (let r = ground - 4; r < rows; r++) for (let c = 0; c < cols; c++) {
      const dx = ((c + 0.5 - off) % pitch + pitch) % pitch - pitch / 2;
      if (r >= ground) { const l = 0.25 + 0.3 * (r - ground) / 3 + 0.4 * noise(c, r); dot(c, r, 0.08 + 0.4 * l, mix(K.floor[0], K.floor[1], l)); }
      else if (Math.abs(dx) < 4.2 && r + 0.5 >= seatTop(dx)) { const l = 0.4 + 0.45 * (1 - (r + 0.5 - seatTop(dx)) / 3.4) - 0.07 * dx; dot(c, r, 0.2 + 0.26 * Math.max(0, Math.min(1, l)), mix(K.bark[0], K.bark[1], l), true); }
    }
    // the two posts, just outside the screen's edges, from above its top down to the ground
    const b = document.querySelector(".screen").getBoundingClientRect(), top = Math.floor((b.top + scrollY) / s) - 1;
    for (const c0 of [Math.floor((b.left - ox) / s) - 2, Math.ceil((b.right - ox) / s)]) for (let r = top; r < ground; r++) for (let i = 0; i < 2; i++) {
      const l = (i ? 0.38 : 0.78) * (0.8 + 0.4 * noise(c0 + i, Math.floor(r / 3)));
      dot(c0 + i, r, 0.16 + 0.3 * l, mix(K.bark[0], K.bark[1], l), true);
    }
    // someone in the audience: the snake, coiled on a log with its head up toward the screen
    const seat = Math.max(1, Math.round(cols * 0.24 / pitch)), cx = Math.floor(off + pitch / 2 + seat * pitch), base = ground - 4;
    const body = [[0, -3, 3], [1, -2, 2], [2, 1, 2], [3, 2, 2], [4, 2, 3], [5, 2, 3]];           // [rows up from the log, first column, last column]
    for (const [up, from, to] of body) for (let d = from; d <= to; d++) {
      const head = up >= 4, band = !head && (d + up * 2 + 12) % 4 === 0;
      dot(cx + d, base - up, head ? 0.46 : 0.42, mix(band ? K.band : head && d === to && up === 5 ? K.hi : K.snake, K.hi, !band && up === 1 ? 0.35 : 0), true);
    }
  }
  let timer = 0; addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(draw, 120); }); addEventListener("load", draw); draw();
})();
</script></body></html>`);
}

/* ---- the programme: the page you choose a deck from. One deck is featured at the top, large, with a Play button;
        under it the decks sit in rows by kind, each row a strip that scrolls sideways. Pointing at a deck flips
        through a few of its slides. A deck opens its cinema ---- */
const yearOf = (d) => (String(d.when).match(/\d{4}/) || ["—"])[0];
const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
const dateOf = (d) => Number(yearOf(d)) * 12 + Math.max(0, MONTHS.indexOf(String(d.when).slice(0, 3)) / 3);
const programme = (decks, { root, poster, preview, href, note = "" }) => {
  // the shelves: every deck first, newest on the left; then one shelf per kind, once a kind has enough decks to be worth its own
  const kinds = [...new Set(decks.map((d) => d.row).filter(Boolean))].filter((r) => decks.filter((d) => d.row === r).length >= 3);
  const rows = [["All keynotes", decks], ...kinds.map((r) => [r, decks.filter((d) => d.row === r)])], first = decks[0];
  const meta = (d) => [d.when, d.where, d.steps ? `${d.steps} steps` : "", d.note].filter(Boolean).join(" · ");
  const pic = (d) => `<img alt="" src="${poster(d)}"${d.previews ? ` data-previews="${Array.from({ length: d.previews }, (_, i) => preview(d, i + 1)).join(" ")}"` : ""}><img class="pv" alt="">`;
  return shell({ root, title: "Keynotes", rain: "none", body: `<style>
.wrap.browse{max-width:76rem}
.hero{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(1.2rem,3vw,2.5rem);align-items:center;margin-top:.5rem}
.hero .kicker{margin:0 0 .6rem;font:600 var(--step--1) var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--snake)}
.hero h1{font-size:clamp(2rem,1.2rem + 3.2vw,3.6rem);margin:0}
.hero .facts{margin:.7rem 0 0;font:var(--step--1) var(--mono);color:var(--ink-3)}
.hero .blurb{margin:.9rem 0 0;color:var(--ink-2);max-width:32rem}
.play{display:inline-block;margin-top:1.3rem;padding:.6rem 1.3rem;background:var(--ink);color:var(--bg);font-weight:600;text-decoration:none}.play:hover,.play:focus-visible{background:var(--snake)}
.pic{position:relative;display:block;aspect-ratio:16/9;background:#000;outline:1px solid var(--ink-3);overflow:hidden}
.pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.pic .pv{opacity:0;transition:opacity .45s}.pic .pv.on{opacity:1}
.shelf{margin-top:clamp(2.2rem,5vw,3.2rem)}.shelf h2{margin:0 0 .8rem;font-size:var(--step-1);font-weight:600}
.strip{display:grid;grid-auto-flow:column;grid-auto-columns:clamp(13.5rem,24vw,18rem);gap:1rem;overflow-x:auto;padding:.7rem .25rem 1rem;margin:0 -.25rem;scroll-snap-type:x proximity;scrollbar-width:thin}
.card{display:block;text-decoration:none;scroll-snap-align:start;transition:transform .3s cubic-bezier(.2,.7,.2,1)}
.card h3{margin:.65rem 0 0;font-size:var(--step-0);font-weight:600;color:var(--ink)}
.card p{margin:.15rem 0 0;font:var(--step--1) var(--mono);color:var(--ink-3)}.card .flag{color:#d2654e}
.card:hover,.card:focus-visible{transform:scale(1.045)}.card:hover .pic,.card:focus-visible .pic{outline-color:var(--ink)}
@media (max-width:48rem){.hero{grid-template-columns:minmax(0,1fr)}.hero .pic{order:-1}}
@media (prefers-reduced-motion:reduce){.card{transition:none}.card:hover,.card:focus-visible{transform:none}.pic .pv{transition:none}}
</style><main><div class="wrap browse">
<section class="hero"><div><p class="kicker">Keynotes · now showing</p><h1>${first.title}</h1><p class="facts">${meta(first)}</p><p class="blurb">${first.blurb || ""}</p><a class="play" href="${href(first)}">▶ Play</a></div>
<a class="pic" href="${href(first)}" data-auto aria-label="Play ${first.title}">${pic(first)}</a></section>${note}
${rows.map(([r, list]) => `<section class="shelf"><h2>${r}</h2><div class="strip">${[...list].sort((p, q) => dateOf(q) - dateOf(p)).map((d) => `<a class="card" href="${href(d)}"><span class="pic">${pic(d)}</span><h3>${d.title}</h3><p>${[d.when, d.row].filter(Boolean).join(" · ")}</p><p>${[d.steps ? `${d.steps} steps` : "", d.note].filter(Boolean).join(" · ")}</p>${d.flag ? `<p class="flag">${d.flag}</p>` : ""}</a>`).join("")}</div></section>`).join("")}
</div></main>`, script: `// pointing at a deck flips through a few of its slides; the featured one does so by itself
const still = matchMedia("(prefers-reduced-motion: reduce)");
for (const pic of document.querySelectorAll(".pic")) {
  const base = pic.querySelector("img[data-previews]"), pv = pic.querySelector(".pv"); if (!base) continue;
  const list = base.dataset.previews.split(" "), host = pic.closest(".card") || pic; let at = 0, timer = 0;
  const step = () => { const img = new Image(); img.onload = () => { pv.src = img.src; pv.classList.add("on"); }; img.src = list[at++ % list.length]; };
  const start = () => { if (timer || still.matches) return; step(); timer = setInterval(step, 1500); };
  const stop = () => { clearInterval(timer); timer = 0; at = 0; pv.classList.remove("on"); };
  if (pic.hasAttribute("data-auto")) { if (!still.matches) { at = 1; timer = setInterval(step, 2600); } continue; }
  host.addEventListener("pointerenter", start); host.addEventListener("pointerleave", stop); host.addEventListener("focus", start); host.addEventListener("blur", stop);
}` }).replace('aria-current="page">Experience', '>Experience').replace('keynotes/index.html">Keynotes', 'keynotes/index.html" aria-current="page">Keynotes');
};
out("keynotes/index.html", DECKS.length ? programme(DECKS, { root: "../", poster: (d) => `${d.slug}/poster.jpg`, preview: (d, n) => `${d.slug}/preview/${n}.jpg`, href: (d) => `${d.slug}/index.html` }) : soonPage(["keynotes", "Keynotes", "Talks, playable in the page."]));

// Local review only: KEYNOTE_REVIEW=<folder with review-decks.json, posters/ and the exports> lays out every candidate
// deck the same way, so the author can choose before anything goes online. Nothing here is published.
if (process.env.KEYNOTE_REVIEW) {
  const dir = process.env.KEYNOTE_REVIEW, list = JSON.parse(readFileSync(join(dir, "review-decks.json"), "utf8"));
  writeFileSync(join(dir, "programme.html"), programme(list, { root: relative(dir, HERE) + "/", poster: (d) => `posters/${d.slug}.jpg`, preview: (d, n) => `${d.slug}/preview/${n}.jpg`, href: (d) => `${d.slug}/index.html`,
    note: `<p class="lead" style="color:#d2654e">Local review: candidates only, not online. Red notes are what to check before choosing.</p>` }));
  console.log("wrote", join(dir, "programme.html"));
}

/* ---- Study: the outline of the section. Private for now: publish.mjs puts it online only as an encrypted page
        (see there). This plain copy is for looking at locally. Notes themselves must not be written into this
        public repository; where they live is still to be decided ---- */
const TRACKS = [
  ["Foundry deep dive", "How Palantir Foundry works, taken apart piece by piece from the public documentation: the ontology, pipelines, lineage, actions.", "Starts here."],
  ["Hands-on", "What I did in Palantir Learning courses and in AIP exercises, written up as a log: what the task was, what I built, what I got wrong.", ""],
  ["Foundry in Python", "Building a small Foundry of my own in Python, one part at a time, to find out what each part is actually for.", ""],
];
out("study/notes.html", shell({ root: "../", title: "Study", body: `<main><div class="wrap">
<p class="crumb">Study</p><h1>Study</h1>
<p class="lead">Notes from studying Palantir Foundry, in three tracks. Nothing from interviews goes here.</p>
${TRACKS.map(([name, what, note], i) => `<section class="lane"><h2>Track ${i + 1}</h2><article class="row"><span class="when">${note || "Not started"}</span><div><h3>${name}</h3><p class="sum">${what}</p></div><p class="see soon">No notes yet</p></article></section>`).join("")}
</div></main>` }).replace('aria-current="page">Experience', '>Experience').replace('study/index.html">Study', 'study/index.html" aria-current="page">Study'));

/* ---- work index ---- */
const lanes = [...new Set(EXPERIENCES.map((e) => e.lane))];
out("work/index.html", shell({ root: "../", title: "Experience", rain: "sides", body: `<main><div class="wrap">
<h1>Experience</h1><p class="lead">Everything on the timeline: work, research, projects, clubs and awards. Some have a visual explanation; everything with a page is written up in the same eight steps.</p>
${lanes.map((lane) => `<section class="lane"><h2>${lane}</h2>${EXPERIENCES.filter((e) => e.lane === lane).map((e) => `<article class="row"><span class="when">${e.when}</span><div>
<h3>${e.slug ? `<a href="${hrefOf(e, "../")}">${e.title}</a>` : e.title}</h3><p class="who">${[e.org, e.role].filter(Boolean).join(" · ")}</p>${e.summary ? `<p class="sum">${e.summary}</p>` : ""}</div>
${e.slug ? `<p class="see">${e.story ? `<a class="visual" href="${e.slug}/story/index.html">Visual explanation →</a>` : ""}<a href="${e.slug}/index.html">Write-up →</a></p>` : `<p class="see soon">One line only</p>`}</article>`).join("")}</section>`).join("")}
</div></main>` }));

/* ---- write-ups: one page per experience and language. English is at work/<slug>/, Korean at ko/work/<slug>/.
        A Korean page exists only where the Korean text has been written; the two versions link to each other ---- */
const railScript = `const links=[...document.querySelectorAll('.rail ol a')];
for(const a of document.querySelectorAll('a.sw'))a.addEventListener('click',()=>{const on=links.find(l=>l.classList.contains('on'));if(on&&scrollY>200)a.hash=on.getAttribute('href')});
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))},{rootMargin:'-20% 0px -65% 0px'});
document.querySelectorAll('.step').forEach(s=>io.observe(s));`;
const paged = EXPERIENCES.filter((e) => e.slug);
const writeup = (e, i, L) => {
  const { STEPS, UI, CONTENT } = L, ko = UI.lang === "ko", c = CONTENT[e.slug], id = (n) => `step-${n + 1}`;
  const base = ko ? "../../../" : "../../", en = `${base}work/`;                    // the site's root, and the English experience pages
  const DRAFT = `<span class="draft" title="${UI.draftTitle}">${UI.draft}</span>`;
  const meta = c ? c.meta : [[UI.meta.Kind, UI.lanes[e.lane] ?? e.lane], [UI.meta.Where, e.org], [UI.meta.When, e.when], [UI.meta.Role, e.role]];
  // the next write-up: in this language if it has been written, otherwise wherever a click on that experience goes
  const nextE = paged[(i + 1) % paged.length], nextC = CONTENT[nextE.slug];
  const nextHref = ko && nextC ? `../${nextE.slug}/index.html` : `${en}${nextE.slug}/${nextE.story ? "story/" : ""}index.html`;
  const next = `<p class="next"><a href="${en}index.html">${UI.all}</a><a href="${nextHref}">${UI.next(nextC ? nextC.title : nextE.title)}</a></p>`;
  const other = ko ? { href: `${en}${e.slug}/index.html`, code: "en", label: "English" } : KO.CONTENT[e.slug] ? { href: `../../ko/work/${e.slug}/index.html`, code: "ko", label: "한국어" } : undefined;
  // the switch between the two versions of this write-up. It keeps the reader's place: the step being read is carried over
  const here = `<b aria-current="true">${ko ? "한국어" : "English"}</b>`, there = other ? `<a class="sw" href="${other.href}" lang="${other.code}" hreflang="${other.code}">${other.label}</a>` : "";
  const langs = (cls = "") => (other ? `<span class="langs${cls}" aria-label="${ko ? "언어" : "Language"}">${ko ? there : here}<i>/</i>${ko ? here : there}</span>` : "");
  out(`${ko ? "ko/" : ""}work/${e.slug}/index.html`, shell({ root: base, title: c ? c.title : e.title, script: railScript, lang: UI.lang, other, footer: UI.footer, body: `<main><div class="wrap">
<p class="crumb"><span><a href="${en}index.html">${UI.crumb}</a> / ${UI.lanes[e.lane] ?? e.lane}</span>${langs()}</p>
<h1>${c ? c.title : e.title}</h1>
<p class="lead">${c ? c.outcome : e.summary}${c && c.draft && c.draft.lead ? " " + DRAFT : ""}</p>
<dl class="meta">${meta.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>
<p class="see">${e.story ? `<a class="visual" href="${en}${e.slug}/story/index.html">${UI.visual}</a>` : `<span class="soon">${e.tier === "deep" ? UI.visualPlanned : UI.visualNone}</span>`}</p>
${c && c.draft ? `<p class="draft-note">${UI.draftNote(DRAFT, c.draft.from)}</p>` : ""}
${c ? "" : `<div class="writeup"><div><p class="empty">${UI.empty(STEPS.map(([name]) => name).join(", "))}</p>${next}</div></div>`}
${!c ? "" : `<div class="writeup"><nav class="rail" aria-label="Steps"><ol>${STEPS.map(([name], n) => `<li><a href="#${id(n)}">${name}</a></li>`).join("")}</ol>${langs()}</nav>
<div>${STEPS.map(([name, ask], n) => `<section class="step" id="${id(n)}"><header><span class="no">${String(n + 1).padStart(2, "0")}</span><h2>${name}${c.draft && c.draft.steps[n] ? " " + DRAFT : ""}</h2><p class="ask">${ask}</p></header>
${c.steps[n]}</section>`).join("")}
${c.part ? `<p class="who" style="color:var(--ink-2);font-size:var(--step--1)"><b style="color:var(--ink)">${UI.myPart}</b> ${c.part}</p>` : ""}
${c.now ? `<aside class="now"><strong>${UI.redone(c.now.date)}</strong>${c.now.text}</aside>` : ""}
${next}
</div></div>${langs(" corner")}`}</div></main>` }));
};
paged.forEach((e, i) => { writeup(e, i, EN); if (KO.CONTENT[e.slug]) writeup(e, i, KO); });
